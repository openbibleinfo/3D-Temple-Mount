/* =====================================================================
 *  62—what things are made of, and how light falls on them. The light a
 *  surface has from the sky and from other stones was worked out before
 *  hand (util/web/bake.cpp) and comes with it; the sun is added here.
 * ===================================================================== */

/* ---------------------------------------------------------------- shaders -- */
const GLSL_HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler3D; precision highp sampler2DShadow; precision highp samplerCube;
`;

/* what every surface needs once its color and its normal are known */
const GLSL_LIGHT = `
uniform vec3 uEye, uSun, uSunE, uExp; uniform float uDither, uRaw, uSoft;
uniform sampler2DShadow uShA, uShB, uShC; uniform mat4 uMA, uMB, uMC; uniform vec4 uShPar; uniform vec2 uShFar;   // texel in meters and in uv: about the eye, the platform, the whole town
uniform sampler2D uSky; uniform sampler3D uFilm; uniform sampler2D uNoise, uGrain;
uniform vec3 uHaze; uniform vec3 uAir;
const float PI = 3.14159265;

float tap(sampler2DShadow s, vec3 c, float r){
  return (texture(s, c)*2.0 + texture(s, c+vec3(r,0,0)) + texture(s, c-vec3(r,0,0)) + texture(s, c+vec3(0,r,0)) + texture(s, c-vec3(0,r,0)))/6.0;
}
float shade(vec3 p, vec3 n){
  float c = dot(n, uSun); if (c <= 0.0) return 0.0;
  float s = 0.6+1.4*sqrt(max(1.0-c*c, 0.0)), left = 1.0, r = 0.0; vec3 q = (uMB*vec4(p+n*uShPar.z*s, 1.0)).xyz; vec2 e = abs(q.xy-0.5); float w = 1.0-smoothstep(0.44, 0.49, max(e.x, e.y));
  if (w > 0.0){ r = w*tap(uShB, q, uShPar.w); left -= w; }
  if (left > 0.0){ q = (uMA*vec4(p+n*uShPar.x*s, 1.0)).xyz; e = abs(q.xy-0.5); w = left*(1.0-smoothstep(0.47, 0.495, max(e.x, e.y))); if (w > 0.0){ r += w*tap(uShA, q, uShPar.y); left -= w; }
    if (left > 0.001){ q = (uMC*vec4(p+n*uShFar.x*s, 1.0)).xyz; e = abs(q.xy-0.5); r += left*(max(e.x, e.y) > 0.495 ? 1.0 : tap(uShC, q, uShFar.y)); } }
  return r;
}
vec3 skyAt(vec3 d, float lod){ return textureLod(uSky, vec2(atan(d.z, d.x)/(2.0*PI), acos(clamp(d.y, -1.0, 1.0))/PI), lod).rgb; }

/* air: scattering takes the blue out of what is far off and puts skylight in */
vec3 haze(vec3 d){ float w = 0.5+0.5*dot(normalize(d.xz+1e-5), normalize(uSun.xz)); return mix(vec3(1.16, 1.40, 1.50), vec3(1.95, 2.15, 2.08), w*w*w)*uHaze; }
vec3 air(vec3 c, float z, vec3 d){ vec3 T = exp(-z*uAir); return c*T + haze(d)*(1.0-T)*mix(0.30, 1.0, min(1.0, 1.6*(1.0-T.g))); }                                         // d: from the eye

/* the film: scene light in, the picture out (the stills' own curve, util/photo/grade.py) */
/* how much of the pixel a cut-out covers: all or nothing, or, where every pixel is several samples (uSoft), as much as the edge leaves */
float edge(float a, float at){ return uSoft > 0.5 ? clamp((a-at)/max(fwidth(a), 0.004)+0.5, 0.0, 1.0) : a < at ? 0.0 : 1.0; }
vec3 develop(vec3 c){
  if (uRaw > 0.5) return sqrt(clamp(c/16.0, 0.0, 1.0));                          // for the gold's eyes only
  vec3 x = (log2(max(c*uExp, 1e-6)/0.18)+9.0)/16.0; const float N = 48.0;
  vec3 v = texture(uFilm, clamp(x, 0.0, 1.0)*((N-1.0)/N)+0.5/N).rgb;
  float g = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))+uDither)-0.5; return v + g/255.0;
}
`;

const KINDS = { stone: 0, paving: 1, lime: 2, lead: 3, tile: 4, gold: 5, wood: 6, water: 7, lattice: 8, house: 9, plain: 10, veil: 11, rubble: 12, crag: 13, flag: 14 };

/* a color as one picks it from a photograph, written as light for a shader */
const sRGB = (r, g, b) => 'vec3('+[r, g, b].map(v => { v /= 255; return (v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4).toFixed(4); }).join(',')+')';

/* the color of a surface and the lie of it, from which skin it wears and where on its stone a point is */
const GLSL_SKIN = `
/* how much of a pixel f wide, d inside an edge, a joint of half-width w covers */
float cov(float d, float f, float w){ return clamp((min(d+0.5*f, w)-max(d-0.5*f, -w))/f, 0.0, 1.0); }
float ramp(float a, float b, float x, float lo, float hi){ return mix(lo, hi, smoothstep(a, b, x)); }
struct Surf { vec3 c; vec3 n; float J, rough, metal, shut, weed; };
#ifdef HAS
/* A program says which kinds it ever meets (HAS) and is built without the others: getting programs ready is most of the wait before the first picture. */
#define IS(k) (HAS(k) && kind == k)
#define TRI(m, p, k, o) (u.x*texture(m, (p).zy*(k)+o)+u.y*texture(m, (p).xz*(k)+o)+u.z*texture(m, (p).xy*(k)+o))
#ifdef ROUND
/* a joint of the rock: an upright crack from one bed to the next, at uneven distances, and none on a face that it would run along. As in the stills (crag() in materials.py) */
float upright(float at, float facing, float lev, float wander, float px3){
  float u = (at+wander)*0.46+floor(lev)*7.31, i = floor(u), f = u-i, d = 9.0; for (int k = -1; k <= 1; k++) d = min(d, abs(f-float(k)-0.15-0.70*fract(sin((i+float(k))*127.1)*43758.5453)));
  return (1.0-smoothstep(0.003, 0.019+px3*0.45, d))*(1.0-smoothstep(0.60, 0.85, abs(facing)));
}
#endif
Surf skin(int kind, vec3 P, vec3 N, vec3 T, vec2 st, vec2 size, vec2 px, vec3 base, vec4 j, vec4 w, vec4 a, vec3 V){
  Surf s; s.c = base; s.n = N; s.J = 0.0; s.rough = w.w; s.metal = 0.0; s.shut = 1.0; s.weed = 0.0; vec3 B = cross(N, T); vec2 f = max(px, 1e-4), lo = st, hi = size-st, d = min(lo, hi), way = vec2(lo.x < hi.x ? -1.0 : 1.0, lo.y < hi.y ? -1.0 : 1.0); float fm = max(f.x, f.y);
  float k = a.w; vec2 own = st+vec2(k*91.0, k*57.0);
#if defined(POST)
  const bool level = false; vec2 wall = own;                                                       // round a shaft: st is already how far along its skin a point is
#elif defined(ROUND)
  bool level = abs(N.y) > 0.6; vec2 wall = level ? P.xz : abs(N.x) > abs(N.z) ? P.zy : P.xy;            // no coordinate is made of a normal that turns from point to point: it would swirl like marble
#else
  bool level = abs(N.y) > 0.6; vec2 wall = level ? P.xz : vec2(P.x*N.z-P.z*N.x, P.y);
#endif
  vec2 tilt = vec2(0.0); float near = 1.0-smoothstep(0.010, 0.045, fm);
  if (IS(1)){                                                                // the great court: one floor, broad and soft
    vec4 a1 = texture(uNoise, own*0.22), w1 = texture(uNoise, P.xz*0.0026), w2 = texture(uNoise, P.xz*0.0217+0.37), w3 = texture(uNoise, P.xz*0.0121+0.71), w4 = texture(uNoise, P.xz*0.066+0.11), r = texture(uNoise, vec2(P.x+P.z*0.35, P.z*0.16-P.x*0.056)*0.044);
    float g = ramp(0.28, 0.74, a1.r, 0.93, 1.06)*ramp(0.28, 0.72, w1.r, 0.96, 1.05)*ramp(0.30, 0.70, w2.r, 0.96, 1.05), tide = w3.g; g *= 1.0-0.07*smoothstep(0.575, 0.63, tide)*(1.0-smoothstep(0.60, 0.74, tide)); g *= 1.0-0.03*smoothstep(0.63, 0.69, tide); g *= 1.0-0.06*smoothstep(0.56, 0.72, r.r); g *= 1.0-0.10*smoothstep(0.62, 0.74, w4.g);
    s.c = base*g; float dust = clamp(ramp(0.40, 0.68, w3.r, 0.0, 1.0)*(0.05+a.z*1.4), 0.0, 1.0); s.c = mix(s.c, vec3(0.511, 0.441, 0.341), dust); s.c = mix(s.c, vec3(0.238, 0.187, 0.122), a.z*0.75); s.rough = ramp(0.3, 0.7, w4.r, 0.42, 0.80); if (near > 0.0){ vec4 n3 = texture(uGrain, own*0.43); tilt += (n3.ba-0.5)*0.35*near+(a1.ba-0.5)*0.22; s.c *= mix(1.0, mix(0.93, 1.07, n3.r), near); }
  } else if (IS(2)){                                                         // walked roofs: lime, floated on in lots, with tide lines where water stands
    vec4 a1 = texture(uNoise, P.xz*0.018), a2 = texture(uNoise, P.xz*0.18+0.2), a3 = texture(uNoise, P.xz*0.031+0.6); float pool = a3.g; vec2 q = floor(P.xz*0.17+a1.rg*0.6); float lot = fract(sin(dot(q, vec2(12.98, 78.23)))*43758.5);
    float high = smoothstep(38.0, 42.0, P.y), soft = 1.0-0.55*high; s.c = mix(base, vec3(0.768, 0.748, 0.688), high)*(0.90+0.20*lot)*ramp(0.28, 0.72, a1.r, 0.88, 1.10)*ramp(0.25, 0.75, a2.r, 0.94, 1.05);                 // the Sanctuary's was kept white (War 5.223)
    s.c *= 1.0-0.22*soft*smoothstep(0.47, 0.60, pool)*(1.0-smoothstep(0.56, 0.70, pool)); s.c = mix(s.c, vec3(0.30, 0.268, 0.214), 0.30*soft*smoothstep(0.54, 0.70, pool)); s.c = mix(s.c, vec3(0.18, 0.145, 0.10), a.z*0.8); tilt += (a2.ba-0.5)*0.25*near;
  } else if (IS(3)){                                                         // cast sheets, dressed over rolls, gone gray and chalky
    vec4 a1 = texture(uNoise, wall*0.010), a2 = texture(uNoise, vec2(st.x*1.3+k*17.0, st.y*0.11+k*3.0)*0.2), a3 = texture(uNoise, wall*0.09); s.c = base*ramp(0.3, 0.7, a1.r, 0.82, 1.12)*ramp(0.3, 0.7, a3.r, 0.93, 1.05);
    s.c = mix(s.c, vec3(0.423, 0.440, 0.456), 0.34*smoothstep(0.52, 0.74, a2.r)); s.c = mix(s.c, vec3(0.084, 0.089, 0.098), 0.24*(1.0-smoothstep(0.28, 0.48, a2.r))); s.c = mix(s.c, vec3(0.188, 0.159, 0.153), 0.46*smoothstep(0.48, 0.66, a1.g)); s.c = mix(s.c, vec3(0.352, 0.314, 0.262), 0.24*smoothstep(0.46, 0.72, a3.g)); s.c = mix(s.c, vec3(0.054, 0.053, 0.054), a.z*0.7);
    float R = 0.072, show = 1.0-smoothstep(0.05, 0.16, f.x), x = min(d.x, R)/R; if (d.x < R) tilt.x += -way.x*min(x, 0.92)/sqrt(1.0-min(x*x, 0.85))*show; float side = way.x*dot(uSun, T); s.J = 0.95*cov(d.x-R-0.02, f.x, 0.045+0.09*max(0.0, side))*step(R, d.x+f.x)+0.5*cov(lo.y, f.y, 0.014); tilt += (a3.ba-0.5)*0.20; s.rough = ramp(0.3, 0.7, a2.r, 0.46, 0.64);
  } else if (IS(4)){                                                         // pan and cover, a row to each half meter
    float row = floor(lo.y/0.52), ry = fract(lo.y/0.52)*0.52, h1 = fract(sin(row*37.1+k*917.0+(d.x < 0.09 ? 5.1 : 0.0))*43758.5), h2 = fract(h1*91.7); vec4 a1 = texture(uNoise, P.xz*0.02), a2 = texture(uNoise, P.xz*0.26); s.c = base*(0.84+0.32*h1); s.c = mix(s.c, vec3(0.515, 0.332, 0.209), 0.6*step(0.93, h2)); s.c = mix(s.c, vec3(0.246, 0.102, 0.061), 0.6*step(h2, 0.05));
    s.c = mix(s.c, vec3(0.305, 0.223, 0.144), 0.46*smoothstep(0.42, 0.70, a1.r)); s.c = mix(s.c, vec3(0.138, 0.117, 0.084), 0.36*smoothstep(0.55, 0.75, a2.r)); float R = 0.088, show = 1.0-smoothstep(0.05, 0.16, f.x), x = min(d.x, R)/R; if (d.x < R) tilt.x += -way.x*min(x, 0.92)/sqrt(1.0-min(x*x, 0.85))*show;
    float side = way.x*dot(uSun, T)/max(dot(uSun, N), 0.1); s.J = 0.80*cov(d.x-R, f.x, 0.02+0.13*max(0.0, side))*step(R, d.x+f.x)+0.65*cov(ry, f.y, 0.022);
  } else if (IS(5)){                                                         // gilding: plate over a core, dulled where the altar's smoke has been at it
    vec4 a1 = texture(uNoise, wall*0.015), a2 = texture(uNoise, wall*0.11); float film = a1.r; s.c = mix(base, vec3(0.402, 0.195, 0.054), 0.10*smoothstep(0.46, 0.72, film)); s.c = mix(s.c, vec3(0.117, 0.058, 0.019), a.z*0.4); s.rough = ramp(0.36, 0.70, film, 0.26, 0.36)+k*0.03; s.metal = 1.0; tilt += (a2.ba-0.5)*0.03;
  } else if (IS(6)){
    vec4 a1 = texture(uNoise, own*vec2(0.06, 1.1).yx*vec2(size.x > size.y ? 0.06 : 1.0, size.x > size.y ? 18.0 : 1.0)); s.c = base*ramp(0.3, 0.7, a1.r, 0.78, 1.12); s.c = mix(s.c, vec3(0.042, 0.027, 0.018), a.z*0.7); tilt += (a1.ba-0.5)*0.3*near;
  } else if (IS(8)){                                                         // the soreg's screen: two sets of bars, cut right through
    vec2 q = vec2(st.x+st.y, st.x-st.y)*0.7071/0.1131; vec2 e = abs(fract(q)-0.5)*0.1131, fw = max(fwidth(q)*0.1131, 1e-4); float bar = 1.0-(1.0-cov(0.0566-e.x, fw.x, 0.020))*(1.0-cov(0.0566-e.y, fw.y, 0.020)); s.shut = bar;
  } else if (IS(9)){                                                         // a wall seen from across a valley
    float course = 0.42; vec2 cell = vec2(wall.x/(course*1.9), wall.y/course); cell.x += floor(cell.y)*0.37; vec2 id = floor(cell); float each = fract(sin(dot(id, vec2(12.98, 78.23))+k*53.0)*43758.5), fade = 1.0-smoothstep(0.25, 0.9, fm/course); each = mix(0.5, each, fade); vec4 a1 = texture(uNoise, own*0.11), a2 = texture(uNoise, wall*vec2(0.26, 0.028)); s.c = base*(0.86+0.26*each)*ramp(0.25, 0.75, a1.r, 0.84, 1.10); if (!level) s.c *= 1.0-smoothstep(0.50, 0.74, a2.r)*(0.10+a.z*0.45); s.c = mix(s.c, vec3(0.202, 0.150, 0.093), a.z*0.7*ramp(0.3, 0.7, a1.g, 0.3, 1.0)); vec2 g = abs(fract(cell)-0.5); s.J = 0.35*fade*max(smoothstep(0.44, 0.49, g.x), smoothstep(0.40, 0.48, g.y)); tilt += (a1.ba-0.5)*0.3*near;
  } else if (IS(12)){                                                        // stones picked off the fields, laid dry
    const vec2 S = vec2(0.37, 0.19); vec2 q = wall/S, c, at = vec2(0.0), id = vec2(0.5); q += (texture(uNoise, wall*0.11).rg-0.5)*0.9; c = floor(q); float d1 = 9.0, d2 = 9.0, show = 1.0-smoothstep(0.04, 0.20, fm);
    if (show > 0.0) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec2 t = c+vec2(x, y), h = fract(sin(vec2(dot(t, vec2(127.1, 311.7)), dot(t, vec2(269.5, 183.3))))*43758.5453), e = (t+0.5+0.86*(h-0.5)-q)*vec2(S.x, S.y*1.25); float D = dot(e, e); if (D < d1){ d2 = d1; d1 = D; at = e; id = h; } else if (D < d2) d2 = D; }
    vec4 a1 = texture(uGrain, wall*0.31+id), a2 = texture(uNoise, wall*0.07); float gap = sqrt(d2)-sqrt(d1), open = mix(0.004, 0.030, smoothstep(0.35, 0.75, a1.g)); id = mix(vec2(0.5), id, show); s.J = show*0.8*(1.0-smoothstep(open*0.4, open+0.010, gap))+0.10*(1.0-show);
    tilt += show*(-at*vec2(1.6, 2.6)*(1.0-smoothstep(0.0, 0.075, gap))*2.0+(a1.ba-0.5)*0.9+(id-0.5)*0.35); s.c = base*(0.74+0.46*id.x)*mix(0.80, 1.16, a1.r)*mix(0.86, 1.10, a2.r); s.c = mix(s.c, vec3(0.42, 0.33, 0.22), 0.30*id.y); s.c = mix(s.c, vec3(0.10, 0.10, 0.06), 0.35*smoothstep(0.55, 0.72, a2.g));
  } else if (IS(13)){                                                        // living rock, the same as the hillside's own; a.y is how rough it was left, 0 where it was dressed
    vec2 q = level ? P.xz : abs(N.x) > abs(N.z) ? vec2(P.z, P.y) : vec2(P.x, P.y); vec4 b = 0.5+(texture(uGrain, q*0.045+0.13)-0.5)*0.78, c = texture(uNoise, q*0.032+0.41), e = 0.5+(texture(uGrain, vec2(q.x*0.93-q.y*0.37, q.y*0.93+q.x*0.37)*0.21)-0.5)*0.78, r = texture(uNoise, vec2((P.x+P.z)*0.013, P.y*0.186+(c.g-0.5)*0.45)), t = texture(uGrain, vec2(q.x*0.9+q.y*0.7, (q.y-q.x)*0.11)); float raw = smoothstep(0.15, 0.60, a.y), tool = 1.0-smoothstep(0.14, 0.30, a.y), tone = a.x, fine = 1.0-smoothstep(0.008, 0.045, fm);             // the marks of the pick only where it was dressed
#if !defined(ROUND)
    if (a.y > 0.02){                                                             // a face cut in steps is one rock: its weather does not stop at the edge of a block, and comes down from the brink in streaks
      vec4 o = texture(uNoise, vec2(q.x, q.y*1.5)*0.019+0.19); float run = level ? 0.5 : texture(uNoise, vec2(q.x*0.19, q.y*0.014)+0.63).r; raw = smoothstep(0.15, 0.60, a.y*0.52+0.40*smoothstep(0.30, 0.70, o.r)+0.34*(run-0.5)+(level ? 0.30*smoothstep(0.12, 0.30, a.y) : 0.0)); tone = mix(a.x, smoothstep(0.25, 0.75, o.g), 0.62); }
#endif
    vec4 h = 0.5+(texture(uGrain, vec2(q.x*0.8-q.y*0.6, q.y*0.8+q.x*0.6)*0.93+0.61)-0.5)*0.78;
    vec3 wild = mix(mix(vec3(0.2384, 0.2270, 0.1981), vec3(0.4342, 0.4072, 0.3467), smoothstep(0.3, 0.7, b.r)), vec3(0.5647, 0.5210, 0.4287), smoothstep(0.62, 0.78, c.r))*mix(0.62, 1.08, smoothstep(0.2, 0.7, e.r))*(0.80+0.34*smoothstep(0.35, 0.65, r.r)), cut = vec3(0.5520, 0.4969, 0.3916)*ramp(0.3, 0.7, b.r, 0.92, 1.06)*mix(1.0, ramp(0.25, 0.75, t.r, 0.93, 1.05), tool);
    if (w.z > 0.9 && level){                                                     // the brink of a cutting, a.z of it under the hillside's soil: rock in backs and thin earth between them by the hillside's own rule (landF), so that the one goes on as the other
      vec4 k = 0.5+(texture(uGrain, vec2(P.x*0.62+P.z*0.78, P.z*0.62-P.x*0.78)*0.095+0.29)-0.5)*0.78, l = 0.5+(texture(uNoise, P.xz*0.009)-0.5)*0.74; c = 0.5+(c-0.5)*0.74; float q1 = clamp(1.0-a.z, 0.004, 0.985), r1 = 0.5+0.473*(pow(1.0-q1, 0.14)-pow(q1, 0.14)), v1 = (0.5+(texture(uGrain, vec2(P.x*0.50+P.z*0.87, P.z*0.50-P.x*0.87)*0.030+0.5).r-0.5)*0.78)*0.62+k.r*0.38, bare = mix(smoothstep(r1-0.035, r1+0.035, v1), q1, smoothstep(0.6, 2.0, fm));
      vec3 earth = mix(${sRGB(129,115,95)}, ${sRGB(166,152,129)}, smoothstep(0.32, 0.68, l.r))*ramp(0.25, 0.75, b.r, 0.80, 1.12); earth = mix(earth, ${sRGB(188,179,159)}, 0.36*smoothstep(0.47, 0.63, k.r*0.4+e.g*0.6)); earth = mix(earth, ${sRGB(131,117,96)}, 0.50*smoothstep(0.46, 0.66, l.g))*ramp(0.30, 0.70, c.g, 0.80, 1.09); earth = mix(earth, ${sRGB(144,132,107)}*ramp(0.25, 0.75, e.r, 0.82, 1.12), 0.62*smoothstep(0.30, 0.62, b.g));
      earth = mix(earth, ${sRGB(97,90,70)}, 0.38*smoothstep(0.585, 0.665, e.g)); earth = mix(earth, ${sRGB(194,185,162)}, 0.53*smoothstep(0.535, 0.635, k.g*0.45+e.r*0.55)); vec3 back = mix(mix(${sRGB(146,140,126)}, ${sRGB(190,181,161)}, smoothstep(0.3, 0.7, e.g)), ${sRGB(210,200,178)}, smoothstep(0.50, 0.70, c.r))*ramp(0.2, 0.7, e.r, 0.62, 1.08);
      s.c = mix(earth, back, bare); raw = 0.45+0.55*bare;
    } else { s.c = mix(cut, wild, raw)*(0.86+0.28*tone); s.c = mix(s.c, vec3(0.188, 0.138, 0.084), clamp(a.z*0.8*ramp(0.25, 0.75, e.g, 0.2, 1.0), 0.0, 0.8)); }
    s.c *= mix(1.0, ramp(0.3, 0.7, h.r, 0.78, 1.20), fine*(0.25+0.75*raw));
#if defined(ROUND)
    { vec3 u = pow(abs(N), vec3(4.0)); u /= u.x+u.y+u.z; float px3 = length(fwidth(P)), nr = 1.0-smoothstep(0.03, 0.16, px3), e3 = max(px3*0.7, 0.008); vec4 A3, B3, C3, D3 = TRI(uNoise, P, 0.021, 0.17); float seam, crack, hole; vec3 h3;                             // the rock left standing at Golgotha: the stills' crag(), looked at from three sides at once so that nothing smears where it turns
      for (int i = 2; i >= 0; i--){                                              // how high it stands here and a hair to either side: a slope taken from neighboring pixels comes out in squares
        vec3 p = P+(i == 1 ? T*e3 : i == 2 ? B*e3 : vec3(0.0)); A3 = 0.5+(TRI(uGrain, p, 0.17, 0.31)-0.5)*0.9; B3 = 0.5+(TRI(uGrain, p, 0.61, 0.07)-0.5)*0.9; C3 = TRI(uNoise, p, 0.045, 0.53);
        float lev = (p.y+(D3.r-0.5)*1.6+p.x*0.07+(A3.r-0.5)*0.22)*1.55, saw = fract(lev), wide = max(px3*1.55, 0.02);
        seam = (1.0-smoothstep(0.03, 0.05+wide, min(saw, 1.0-saw)))*smoothstep(0.42, 0.56, C3.g)*(1.0-smoothstep(0.15, 0.5, wide)); crack = max(upright(p.x*0.905-p.z*0.426, N.x*0.905-N.z*0.426, lev, (D3.r-0.5)*5.3+(A3.r-0.5)*0.30, px3), upright(-p.x*0.426-p.z*0.905, -N.x*0.426-N.z*0.905, lev, (D3.r-0.5)*5.3+(A3.r-0.5)*0.30, px3))*smoothstep(0.44, 0.56, D3.g); hole = smoothstep(0.58, 0.72, A3.g)*smoothstep(0.42, 0.58, C3.g);
        h3[i] = (0.55+0.60*a.y)*(0.115*(A3.r-0.5)+0.030*(B3.r-0.5)*nr-0.045*seam-0.060*crack-0.030*hole); }
      vec2 G = (h3.yz-h3.x)/e3; G *= min(1.0, 1.1/max(length(G), 1e-4)); tilt -= G*(1.0-smoothstep(0.10, 0.40, px3));
      vec3 rk = mix(${sRGB(143,136,122)}, ${sRGB(176,165,145)}, smoothstep(0.32, 0.68, C3.r)); rk = mix(rk, ${sRGB(204,195,175)}, 0.75*smoothstep(0.55, 0.72, A3.r)); rk *= ramp(0.28, 0.72, A3.g, 0.78, 1.12)*mix(1.0, ramp(0.28, 0.72, B3.r, 0.76, 1.16), nr)*(0.86+0.22*a.x);
      rk = mix(rk, ${sRGB(104,102,95)}, smoothstep(0.50, 0.62, C3.g*0.5+A3.g*0.3+B3.g*0.2)*ramp(-0.35, 0.55, N.y, 0.22, 0.62)); float run = texture(uNoise, vec2((P.x+P.z)*0.17, P.y*0.016)+0.4).r; rk = mix(rk, ${sRGB(88,82,73)}, 0.48*smoothstep(0.50, 0.68, run)*(1.0-smoothstep(0.15, 0.60, abs(N.y))));
      rk = mix(rk, ${sRGB(108,94,76)}, 0.45*smoothstep(0.25, 0.9, a.z)); s.c = rk*(1.0-clamp(0.42*seam+0.62*crack+0.40*hole, 0.0, 0.85)); }
#else
    tilt += (b.ba-0.5)*0.30*raw+(e.ba-0.5)*0.55*raw*(0.4+0.6*near)+(h.ba-0.5)*0.40*raw*fine+(t.ba-0.5)*0.12*near*tool;
#endif
  } else if (IS(10) || IS(7)){ vec4 a1 = texture(uNoise, own*0.17); s.c = base*mix(0.86, 1.14, a1.r); tilt += (a1.ba-0.5)*0.25*near; }
  else {                                                                         // the local limestone: every block its own bed, run-off below ledges, soil where a wall meets a floor
    vec4 n1 = texture(uNoise, own*0.19), n2 = texture(uNoise, wall*0.0113+0.3), n4 = texture(uNoise, level ? wall*0.093 : wall*vec2(0.33, 0.031)); float g = ramp(0.25, 0.78, n1.r, 0.90, 1.09)*ramp(0.28, 0.72, n2.r, 1.0-w.z, 1.0+w.z*0.55);
    if (!level) g *= 1.0-clamp(smoothstep(0.46, 0.76, n4.g)*(w.y*0.25+a.z*w.y*1.6), 0.0, 0.85); s.c = base*g; s.c = mix(s.c, vec3(0.188, 0.138, 0.084), clamp(a.z*w.x*2.2*ramp(0.2, 0.8, n4.r, 0.35, 1.0), 0.0, 0.85)); tilt += (n1.ba-0.5)*0.22;
    if (near > 0.0){ vec4 n3 = texture(uGrain, own*0.47); tilt += (n3.ba-0.5)*0.40*near; s.c *= mix(1.0, mix(0.92, 1.08, n3.r), near); } }
  if (IS(14)){                                                                   // slabs, in rows along the longer edge of what they pave, uneven in width and length. A step is one row. As slabs() in util/photo/materials.py
#define LOT(x, y) fract(sin(dot(vec2(x, y), vec2(127.1, 311.7))+k*61.7)*43758.5453)
    bool turn = size.y > size.x; float run = dot(P, turn ? B : T), at = turn ? st.x : st.y, wide = turn ? size.x : size.y; vec2 g = turn ? f.yx : f; float show = 1.0-smoothstep(0.35, 1.20, max(g.x/1.15, g.y/0.66));
    if (show > 0.0){ float n = max(1.0, floor(wide/0.66+0.5)), r = at/wide*n, i = floor(r+0.5), b = i+(i > 0.5 && i < n-0.5 ? 0.36*(LOT(i, 3.0)-0.5) : 0.0), row = r < b ? i-1.0 : i;          // the seam nearest to a point, and which row that puts it in; then the same along the row
      float l = 0.75+0.85*LOT(row, 7.0), m = run/l+9.0*LOT(row, 11.0), c = floor(m+0.5), t = c+0.5*(LOT(c, row+0.3)-0.5), id = m < t ? c-1.0 : c, h1 = LOT(id, row+0.7), h2 = fract(h1*91.7), open = 0.005+0.009*smoothstep(0.35, 0.70, texture(uGrain, P.xz*0.41+P.y*0.3).g);
      s.J = max(s.J, 0.70*show*(1.0-(1.0-cov(abs(m-t)*l, g.x, open))*(1.0-(n > 1.5 ? cov(abs(r-b)*wide/n, g.y, open) : 0.0)))); s.c *= mix(vec3(1.0), (0.88+0.24*h1)*mix(vec3(0.985, 1.0, 1.02), vec3(1.025, 1.0, 0.955), h2), show); tilt += show*(vec2(h1, h2)-0.5)*0.05; } }
  if (IS(1) && a.y < 2.0){ float g = smoothstep(0.52, 0.66, texture(uNoise, P.xz*0.037+0.17).r)*0.75+0.25*smoothstep(0.55, 0.75, texture(uNoise, P.xz*0.0071+0.5).g), t = texture(uGrain, vec2(P.x+P.z, P.z-P.x)*0.061).r; float grown = smoothstep(0.78-0.17*g, 0.90-0.17*g, t)*step(0.10, g); if (grown > 0.0){ vec4 h = texture(uGrain, P.xz*0.83); float w = 0.012+0.060*grown*smoothstep(0.25, 0.75, h.g); vec2 e = d+(h.r-0.5)*0.05*near; s.weed = (0.45+0.55*grown)*max(cov(e.x, f.x+0.012*near, w), cov(e.y, f.y+0.012*near, w))*mix(1.0, smoothstep(0.30, 0.62, h.r), near); } }   // weeds along the seams
  if (j.x+j.y > 0.0){ vec2 h = j.xy*0.5+step(1e-4, j.xy)*(level ? 0.011 : 0.004); s.J = max(s.J, 1.0-(1.0-(h.x > 0.0 ? cov(d.x, f.x, h.x) : 0.0))*(1.0-(h.y > 0.0 ? cov(d.y, f.y, h.y) : 0.0))); }
  if (near > 0.0 && j.z > 0.0){ vec2 h = j.xy*0.5, e = clamp(1.0-(d-h)/max(j.z, 0.004), 0.0, 1.0)*step(h, d); if (kind != 5) tilt += way*e*0.8*near; if (w.x < 0.0){ } }
  s.n = normalize(N+T*tilt.x+B*tilt.y); return s;
}
#endif
`;

/* the outer face of the platform's north wall: a point on it, the way it looks, and how high it stands */
const NORTH = (() => { const [a, b] = [PLAT.NW, PLAT.NE], l = Math.hypot(b[0]-a[0], b[1]-a[1]), out = [(b[1]-a[1])/l, -(b[0]-a[0])/l]; return { out, at: [a[0]+out[0]*WALLS.thick/2, a[1]+out[1]*WALLS.thick/2], top: 18 }; })();
const GLSL_LIT = `
uniform samplerCube uSeen; uniform vec3 uSeenAt; uniform float uSeenY, uMirror;
vec3 mirror(vec3 p, vec3 r, float rough){                                        // the court as it was seen from its middle, brought to where the ray meets the floor
  if (uMirror < 0.5) return skyAt(vec3(r.x, max(r.y, 0.01), r.z), 3.0);
  vec3 d = r; if (r.y < -0.02 && p.y > uSeenY){ float t = (uSeenY-p.y)/r.y; d = p+r*min(t, 400.0)-uSeenAt; } vec3 q = textureLod(uSeen, d, rough*7.0+0.6).rgb; return q*q*16.0;
}
/* what still water shows: the sky, and along the foot of it whatever stands round the pool, bluer than it is, or the water turns brown. The Pool of
   Israel lies under the platform's north wall, so there it is that wall, with the Temple behind it and out
   of sight. mirror() is the court seen from its own middle, and belongs to the court. */
vec3 still(vec3 p, vec3 r, vec3 E){
  const vec2 out_ = vec2(${NORTH.out.map(v => v.toFixed(5))}); vec2 h = normalize(r.xz+1e-5); float up = r.y/max(length(r.xz), 1e-3), c = -dot(h, out_), d = dot(p.xz-vec2(${NORTH.at.map(v => v.toFixed(2))}), out_), away = 60.0, sky = smoothstep(0.08, 0.20, up);
  if (d > 0.0 && c > 0.02){ float k = (${NORTH.top.toFixed(1)}-p.y)*c/d; away = d/c; sky = min(sky, smoothstep(k*0.97, k*1.03+0.005, up)); }
  vec2 q = vec2(dot((p.xz+h*away), vec2(-out_.y, out_.x)), p.y+up*away); float tone = mix(0.75, 1.25, textureLod(uNoise, q*0.045, 2.5).r)*mix(0.90, 1.09, textureLod(uNoise, q*vec2(0.10, 0.021)+0.3, 2.5).g);
  vec3 bank = vec3(0.25, 0.30, 0.37)*tone/PI*(E*0.5+uSunE*0.55*max(-dot(h, uSun.xz), 0.0)); return mix(bank, skyAt(vec3(r.x, max(r.y, 0.01), r.z), 2.0), sky);
}
/* the slope of a surface hardly stirred: five trains of small waves, each let go where it is finer than a pixel */
vec2 stir(vec2 p, float px){
  vec2 g = vec2(0.0); for (int i = 0; i < 5; i++){ float k = 2.1*pow(1.62, float(i)), a = float(i)*2.39996+0.7; vec2 d = vec2(cos(a), sin(a)); g += d*cos(dot(d, p)*k+float(i)*1.9+1.3*sin(dot(p, vec2(-d.y, d.x))*k*0.37))*(1.0-smoothstep(0.6, 2.4, k*px)); } return g*0.006;
}
/* the color of the water itself. The reservoirs hold the winter's rain, cloudy over silt; the Pool of Siloam (the rectangle) is fed by the
   spring and runs through, clear, with its steps going down into it. Here they are dark, and what is seen in
   them is the sky, so that a pool is navy; in the stills (util/photo/materials.py) the water is gray-green */
vec3 pool(vec2 p){
  float n = smoothstep(0.3, 0.7, texture(uNoise, p*0.011).r); vec2 e = vec2(17.5, 26.0)-abs(p-vec2(-63.0, 1071.5)); float d = min(e.x, e.y), fine = fwidth(d); vec3 rain = mix(vec3(0.009, 0.023, 0.057), vec3(0.013, 0.031, 0.071), n);
  if (d < -0.3) return rain; float k = d < 3.5 ? 0.0 : 1.0, q = max(d-3.5*k, 0.0), i = min(floor(q/0.45), 4.0), f = i < 3.5 ? fract(q/0.45) : 0.0, sharp = 1.0-smoothstep(0.10, 0.35, fine), deep = mix(min(0.18+d*0.42, 2.43), 0.25*(5.0*k+i+1.0)-0.07, sharp);
  return mix(vec3(0.22, 0.28, 0.33)*(1.0-0.30*sharp*smoothstep(0.72, 0.92, f)), rain, 1.0-exp2(-2.6*deep));       // the steps under it are J.BASIN's in util/photo/jerusalem.py; they are drawn here, for the page has no water one sees through
}
float graze(float c){ c = clamp(1.0-c, 0.0, 1.0); float q = c*c; return q*q*c; }            // clamped: a cosine can round to a little over one, and what pow() makes of a number below zero is anyone's guess
vec3 lit(Surf s, vec3 P, vec3 N, vec3 V, vec3 E, float open){
  s.J = min(s.J, 1.0); E = max(E, 0.0);                                                               // where a stone covers only a corner of a pixel, the pixel's middle lies off it, and the light is carried on past its last value (reading it with centroid costs a quarter of the frame)
  float m = shade(P, N), nl = max(dot(s.n, uSun), 0.0), nv = max(dot(s.n, V), 0.02); vec3 h = normalize(V+uSun); float a = s.rough*s.rough, a2 = a*a, nh = max(dot(s.n, h), 0.0), t = nh*nh*(a2-1.0)+1.0, D = a2/(PI*t*t), G = 0.5/mix(2.0*nl*nv, nl+nv, a);
  if (s.metal > 0.5){ vec3 r = reflect(-V, s.n); float in_ = clamp(dot(E, vec3(0.3333))*1.6, 0.0, 1.0); vec3 F = pow(max(s.c, 0.0), vec3(1.30)); F += (1.0-F)*graze(nv); vec3 L = mix(E/PI, mirror(P, r, s.rough), in_); L = mix(L, vec3(dot(L, vec3(0.2126, 0.7152, 0.0722))), 0.70); L = L*F*(1.0-0.65*s.J)+uSunE*nl*m*min(D*G, 30.0)*F; return L; }
  E *= 1.0+0.30*(s.n.y-N.y); float F = 0.04+0.96*graze(nv)*(1.0-s.rough);
  vec3 c = mix(s.c, s.c*vec3(0.34, 0.30, 0.25), s.J*0.85); c = mix(c, vec3(0.052, 0.058, 0.026), s.weed*0.92); vec3 L = c*(E*(1.0-0.5*s.J)*0.97+uSunE*nl*m*(1.0-0.55*s.J))/PI; return L+uSunE*nl*m*min(D*G, 20.0)*0.04*(1.0-s.J)+F*0.35*E/PI*(1.0-s.J);
}
`;

const TILE_IN = `
uniform mat4 uPV; uniform vec4 uO; uniform highp float uUnit;                                               // where the lattice begins, and how fine it is
layout(location=0) in uvec2 aP; layout(location=1) in uint aS;
vec3 place(){ return uO.xyz+uO.w*vec3(float(aP.x & 0x7FFFFu), float(aP.x >> 19 | (aP.y & 15u) << 13), float(aP.y >> 4 & 0x7FFFFu)); }
`;
/* a corner hands on as little as it can: what it passes is most of what a small tile costs */
const GLSL_SKINS = `
layout(std140) uniform Skins { vec4 K[640]; };                                   // five rows to a skin
vec4 four(uint x){ return vec4(uvec4(x, x >> 8, x >> 16, x >> 24) & 255u)/255.0; }
vec3 facing(uint x){ return normalize(vec3(ivec3(int(x << 22), int(x << 12), int(x << 2)) >> 22)); }
vec3 across(vec3 n, uint s){ float g = float(s >> 26)*0.09817477; vec3 t = n.y*n.y < 0.98 ? normalize(vec3(n.z, 0.0, -n.x)) : normalize(vec3(n.y, -n.x, 0.0)); return t*cos(g)+cross(n, t)*sin(g); }
vec3 dye(int k, vec4 a){ vec4 c = K[k], w = K[k+1]; return mix(mix(c.rgb, w.rgb, a.y), K[k+2].rgb, smoothstep(0.80, 1.0, a.x))*mix(c.w, w.w, a.x); }
`;
const SHADERS = {
tileV: TILE_IN+`layout(location=2) in uint aA; layout(location=3) in vec4 aL; layout(location=4) in uint aN; uniform vec3 uLift;                        // uLift: the least light there is, for when the roofs are off
out vec3 vP, vE; out vec2 vS; flat out uvec4 vF;
#ifdef ROUND
out vec3 vN;
#endif
void main(){
  vP = place(); vS = vec2(float(aP.y >> 23 & 1u)*float(aS & 8191u), float(aP.y >> 24 & 1u)*float(aS >> 13 & 8191u))*uUnit; vE = max(aL.rgb*aL.rgb*aL.rgb*12.0, uLift); vF = uvec4(aP.y >> 25, aS, aA, aN); gl_Position = uPV*vec4(vP, 1.0);
#ifdef ROUND
  vN = vec3(ivec3(int(aN << 22), int(aN << 12), int(aN << 2)) >> 22)/511.0;
#endif
}`,
tileF: `
#if defined(CUT)
#define HAS(k) (k == 8)
#elif defined(ROUND)
#define HAS(k) (k == 5 || k == 10 || k == 13)
#else
#define HAS(k) (k != 8)
#endif
`+GLSL_SKINS+GLSL_SKIN+GLSL_LIT+`
uniform float uUnit; uniform vec4 uKnife; in vec3 vP, vE; in vec2 vS; flat in uvec4 vF; out vec4 o;
#ifdef ROUND
in vec3 vN;
#endif
void main(){
#ifdef KNIFE
  if (dot(vP.xz, uKnife.xy) > uKnife.z && vP.y > uKnife.w) discard;
#endif
#ifdef ROUND
  vec3 N = normalize(vN);
#else
  vec3 N = facing(vF.w);
#endif
  int k = int(vF.x)*5; vec4 A = four(vF.z), J = K[k+4]; int kind = int(K[k+2].w); vec2 size = vec2(float(vF.y & 8191u), float(vF.y >> 13 & 8191u))*uUnit, st = vS, px = fwidth(vS), lean = vec2(0.0); float many = 0.0; vec3 T = across(N, vF.y), V = uEye-vP; float z = length(V); V /= z;
#if !defined(CUT) && !defined(ROUND)
  if (J.z < 0.0){                                                                // stones run together for the distance, told apart again
    uint c = vF.z >> 24; vec2 each = 0.15*pow(vec2(1.28), vec2(float(c & 15u), float(c >> 4))); each = size/max(floor(size/each+0.5), 1.0); float row = floor(st.y/each.y), seed = fract(size.x*0.371+size.y*0.733); if (kind != 3 && kind != 4) st.x += fract(sin(row*17.31+seed*91.7)*7919.3)*each.x;                                     // a roof's sheets and tiles lie in line up the slope
    vec2 id = floor(st/each); st -= id*each; vec2 h = fract(sin(vec2(dot(id, vec2(127.1, 311.7)), dot(id, vec2(269.5, 183.3)))+seed*61.7)*43758.5453), w = px/each; float show = 1.0-smoothstep(0.30, 1.0, max(w.x, w.y)); h = (h-0.5)*(kind == 3 ? 0.35*show : show); vec2 wide = J.xy+step(1e-4, J.xy)*(abs(N.y) > 0.6 ? 0.022 : 0.008); many = min(0.5, wide.x/each.x*smoothstep(0.4, 1.4, w.x)+wide.y/each.y*smoothstep(0.4, 1.4, w.y));
    A.x = clamp(A.x-3.46*(J.z+0.001)*h.x, 0.0, 1.0); A.y = clamp(A.y-3.46*J.w*h.y, 0.0, 1.0); A.w = fract(h.x*7.0+seed); if (kind == 5) lean = h*0.042; size = each; J.zw = vec2(0.0); }
#endif
  Surf s = skin(kind, vP, N, T, st, size, px, dye(k, A), vec4(J.xyz, 0.0), K[k+3], A, V); s.J = max(s.J, many); if (lean.x != 0.0) s.n = normalize(s.n+T*lean.x+cross(N, T)*lean.y);
#ifdef CUT
  if (s.shut < 0.5) discard;
#endif
  if (J.w > 0.0 && min(size.x, size.y) > J.w*5.0){                               // the drafted margin, and the step from it up to the boss
    vec2 lo = st, hi = size-st, d = min(lo, hi); float fm = max(px.x, px.y), m = min(d.x, d.y), near = 1.0-smoothstep(0.012, 0.055, fm); vec2 e = d.x < d.y ? vec2(lo.x < hi.x ? -1.0 : 1.0, 0.0) : vec2(0.0, lo.y < hi.y ? -1.0 : 1.0); float g = clamp(1.0-abs(m-J.w)/0.022, 0.0, 1.0)*near; s.n = normalize(s.n+(T*e.x+cross(N, T)*e.y)*g*0.95); s.c *= 1.0-0.10*g; }
  if (IS(7)){ vec2 w = stir(vP.xz, max(px.x, px.y)); vec3 r = reflect(-V, normalize(N+vec3(w.x, 0.0, w.y))); float F = 0.02+0.98*graze(dot(N, V)); vec3 L = mix(pool(vP.xz)/PI*(vE+uSunE*shade(vP+vec3(0.0, 0.8, 0.0), N)*max(uSun.y, 0.0)), still(vP, r, vE)*clamp(dot(vE, vec3(0.5)), 0.0, 1.0), F); o = vec4(develop(air(L, z, -V)), 1.0); return; }
  o = vec4(develop(air(lit(s, vP, N, V, vE, 1.0), z, -V)), 1.0);
}`,
depthV: TILE_IN+`
#ifdef CUT
out vec2 vS;
#endif
#ifdef KNIFE
out vec3 vG;
#endif
void main(){ vec3 p = place(); gl_Position = uPV*vec4(p, 1.0);
#ifdef CUT
  vS = vec2(float(aP.y >> 23 & 1u), float(aP.y >> 24 & 1u))*vec2(float(aS & 8191u), float(aS >> 13 & 8191u))*uUnit;
#endif
#ifdef KNIFE
  vG = p;
#endif
}`,
depthF: `
#ifdef CUT
in vec2 vS; void main(){ vec2 e = abs(fract(vec2(vS.x+vS.y, vS.x-vS.y)*0.7071/0.1131)-0.5); if (max(e.x, e.y) < 0.323) discard; }
#elif defined(KNIFE)
in vec3 vG; uniform vec4 uKnife; void main(){ if (dot(vG.xz, uKnife.xy) > uKnife.z && vG.y > uKnife.w) discard; }
#else
void main(){}
#endif`,
postV: `uniform mat4 uPV; uniform vec3 uLift; uniform float uScale; uniform highp sampler2D uProbe;
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aA; layout(location=3) in vec4 iP; layout(location=4) in vec4 iA; layout(location=5) in float iL; uniform float uTall;
out vec3 vP, vN, vE; out vec4 vQ; flat out vec4 fA;
vec3 probe(int i, int h, vec3 n){ vec3 w = n*n; ivec2 q = ivec2(0, i); return (w.x*texelFetch(uProbe, q+ivec2(h*4+(n.x > 0.0 ? 0 : 1), 0), 0).rgb+w.z*texelFetch(uProbe, q+ivec2(h*4+(n.z > 0.0 ? 2 : 3), 0), 0).rgb+w.y*0.25*(n.y > 0.0 ? 1.3 : 0.7)*(texelFetch(uProbe, q+ivec2(h*4, 0), 0).rgb+texelFetch(uProbe, q+ivec2(h*4+1, 0), 0).rgb+texelFetch(uProbe, q+ivec2(h*4+2, 0), 0).rgb+texelFetch(uProbe, q+ivec2(h*4+3, 0), 0).rgb)); }
void main(){ vec3 p = aP*uScale; float c = cos(iP.w), s = sin(iP.w); vP = iP.xyz+vec3(p.x*c+p.z*s, p.y, p.z*c-p.x*s); vec3 n = aN*2.0-1.0; vN = vec3(n.x*c+n.z*s, n.y, n.z*c-n.x*s); vec3 m = normalize(vN); float h = clamp(p.y/uTall, 0.0, 1.0); int i = int(iL+0.5);
  vec3 a = probe(i, 0, m), b = probe(i, 1, m), t = probe(i, 2, m); vE = (h < 0.5 ? mix(a, b, h*2.0) : mix(b, t, h*2.0-1.0))*(0.25+0.75*aA.x)*1.15; vE = max(vE, uLift*(0.25+0.75*aA.x)); vQ = vec4(p, aA.y); fA = iA; gl_Position = uPV*vec4(vP, 1.0); }`,
postF: '#define HAS(k) (k == 5)\n'+GLSL_SKIN+GLSL_LIT+`
in vec3 vP, vN, vE; in vec4 vQ; flat in vec4 fA; out vec4 o; uniform vec3 uCool, uWarm, uPale; uniform vec2 uTone; uniform vec4 uWear; uniform float uFlutes, uGold, uWide;
void main(){ vec3 N = normalize(vN), V = uEye-vP; float z = length(V); V /= z; vec3 T = normalize(vec3(N.z, 0.0, -N.x)+1e-5); float ang = atan(vQ.z, vQ.x); vec2 st = vec2(abs(ang)*uWide*0.5, vQ.y); vec3 base = mix(mix(uCool, uWarm, fA.y), uPale, smoothstep(0.80, 1.0, fA.x))*mix(uTone.x, uTone.y, fA.x);
  Surf s = skin(uGold > 0.5 ? 5 : 0, vP, N, T, st, vec2(1e3), fwidth(st), base, vec4(0.0), uWear, vec4(fA.x, fA.y, 0.12+0.35*exp(-vQ.y*0.9), fA.w), V);
  if (uFlutes > 0.5 && vQ.w > 0.01){ float q = ang*uFlutes/6.2831853, x = fract(q)-0.5, fw = fwidth(q); if (fw > 0.5) fw = 0.02; float show = vQ.w*(1.0-smoothstep(0.12, 0.55, fw)); float in_ = 1.0-smoothstep(0.36, 0.42, abs(x)); vec3 R = normalize(vec3(vQ.x, 0.0, vQ.z)); s.n = normalize(s.n+T*(x*2.6*in_*show)*sign(dot(cross(vec3(0,1,0), N), T))); s.c *= 1.0-0.30*in_*show*(1.0-abs(x)*1.6); s.J = max(s.J, 0.25*in_*show); }
  o = vec4(develop(air(lit(s, vP, N, V, vE, 1.0), z, -V)), 1.0); }`,
postDV: `uniform mat4 uPV; uniform float uScale; layout(location=0) in vec3 aP; layout(location=3) in vec4 iP; void main(){ vec3 p = aP*uScale; float c = cos(iP.w), s = sin(iP.w); gl_Position = uPV*vec4(iP.xyz+vec3(p.x*c+p.z*s, p.y, p.z*c-p.x*s), 1.0); }`,
skyV: `uniform mat4 uInv; out vec3 vD; void main(){ vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0); vec4 q = uInv*vec4(p, 1.0, 1.0); vD = q.xyz/q.w; gl_Position = vec4(p, 1.0, 1.0); }`,
skyF: `in vec3 vD; out vec4 o; void main(){ vec3 d = normalize(vD-uEye); vec3 c = skyAt(vec3(d.x, max(d.y, 0.004), d.z), 0.0); c = mix(haze(d), c, smoothstep(-0.005, 0.045, d.y)); o = vec4(develop(c), 0.0); }`,                                     // no alpha: the light meter is not to take the sky for a wall
};

/* ------------------------------------------------------------------- noise -- */
function tileNoise(n, cells, octaves, rough, seed){
  const out = new Float32Array(n*n), lo = new Int32Array(n), hi = new Int32Array(n), at = new Float32Array(n), ease = new Float32Array(n); let amp = 1, s = seed;
  const rnd = () => { s = (s*1664525+1013904223) >>> 0; return s/4294967296; };
  for (let q = 0; q < octaves && cells <= n/2; q++, cells *= 2, amp *= rough){
    const g = new Float32Array(cells*cells*2); for (let i = 0; i < cells*cells; i++){ const a = rnd()*6.2831853; g[2*i] = Math.cos(a); g[2*i+1] = Math.sin(a); }
    for (let x = 0; x < n; x++){ const u = x/n*cells, c = Math.floor(u), f = u-c; lo[x] = 2*c; hi[x] = 2*((c+1)%cells); at[x] = f; ease[x] = f*f*f*(f*(f*6-15)+10); }                        // the same along either side of the square, and in every row
    for (let y = 0, i = 0; y < n; y++){ const a = lo[y]*cells, b = hi[y]*cells, fy = at[y], gy = fy-1, wy = ease[y];
      for (let x = 0; x < n; x++, i++){ const p = lo[x], r = hi[x], fx = at[x], gx = fx-1, wx = ease[x], l0 = g[a+p]*fx+g[a+p+1]*fy, h0 = g[b+p]*fx+g[b+p+1]*gy, l = l0+(g[a+r]*gx+g[a+r+1]*fy-l0)*wx, h = h0+(g[b+r]*gx+g[b+r+1]*gy-h0)*wx; out[i] += amp*(l+(h-l)*wy); } }
  }
  let m = 0, v = 0; for (const q of out) m += q; m /= out.length; for (const q of out) v += (q-m)*(q-m); v = Math.sqrt(v/out.length); for (let i = 0; i < out.length; i++) out[i] = (out[i]-m)/v; return out;
}
/* r, g: two clouds, mean one half and spread .17; b, a: the slope of the first, for lighting it. Broad: five lumps to a tile; fine: twenty, for what is seen near by, so that it is long before the tile comes round again */
function noiseTexture(gl, n, cells, octaves, rough, steep){
  const A = tileNoise(n, cells, octaves, rough, 11+cells), C = tileNoise(n, Math.max(4, cells-1), octaves, rough+.04, 97), d = new Uint8Array(n*n*4), q = v => Math.max(0, Math.min(255, v*255+.5));
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++){ const i = y*n+x, dx = A[y*n+(x+1)%n]-A[y*n+(x+n-1)%n], dy = A[((y+1)%n)*n+x]-A[((y+n-1)%n)*n+x]; d[4*i] = q(.5+A[i]*.17); d[4*i+1] = q(.5+C[i]*.17); d[4*i+2] = q(.5-dx*steep); d[4*i+3] = q(.5-dy*steep); }
  const t = gl.createTexture(); t.data = d; gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameteri(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t;
}

/* -------------------------------------------------------------------- film -- */
/* util/photo/grade.py's curve and color, as a table from log light to signal */
function filmTexture(gl, sat = 1.17, cold = .40){
  const X = [-9, -6.5, -5, -4, -3, -2, -1, 0, 1, 1.8, 2.6, 3.4, 4.5, 7], Y = [0, .012, .034, .070, .136, .238, .356, .482, .622, .745, .865, .945, .987, 1], K = X.length, m = new Array(K), D = [];
  for (let i = 0; i < K-1; i++) D.push((Y[i+1]-Y[i])/(X[i+1]-X[i])); m[0] = D[0]; m[K-1] = D[K-2];
  for (let i = 1; i < K-1; i++){ const h0 = X[i]-X[i-1], h1 = X[i+1]-X[i], w1 = 2*h1+h0, w2 = h1+2*h0; m[i] = D[i-1]*D[i] <= 0 ? 0 : (w1+w2)/(w1/D[i-1]+w2/D[i]); }
  const curve = v => { const s = Math.max(-9, Math.min(7, Math.log2(Math.max(v, 1e-6)/.18))); let i = 0; while (i < K-2 && s > X[i+1]) i++; const h = X[i+1]-X[i], t = (s-X[i])/h, t2 = t*t, t3 = t2*t; return (2*t3-3*t2+1)*Y[i]+(t3-2*t2+t)*h*m[i]+(3*t2-2*t3)*Y[i+1]+(t3-t2)*h*m[i+1]; };
  const N = 48, d = new Uint8Array(N*N*N*4), lin = new Float32Array(N), cu = new Float32Array(N), W = [.2126, .7152, .0722], T = [.985, .99, 1.055], F = [1.008, 1, .985];
  for (let i = 0; i < N; i++){ lin[i] = .18*2**(-9+16*i/(N-1)); cu[i] = curve(lin[i]); }
  const v = [0, 0, 0]; let o = 0; const cl = x => x < 0 ? 0 : x > 1 ? 1 : x;
  for (let b = 0; b < N; b++) for (let g = 0; g < N; g++) for (let r = 0; r < N; r++){
    const c = [lin[r], lin[g], lin[b]], p = [cu[r], cu[g], cu[b]], L = W[0]*c[0]+W[1]*c[1]+W[2]*c[2], q = curve(L); let y = 0;
    for (let k = 0; k < 3; k++){ v[k] = cl(.72*p[k]+.28*Math.min(1.2, q*Math.pow(c[k]/L, .8))); y += v[k]*W[k]; }
    const s = sat-.30*cl((y-.72)/.28); for (let k = 0; k < 3; k++) v[k] = y+(v[k]-y)*s;
    const e = cl((v[2]-v[0])/.10)*cl((.62-y)/.25)*cold; for (let k = 0; k < 3; k++) d[o+k] = cl(cl(v[k]+(y*T[k]-v[k])*e)*F[k])*255+.5; d[o+3] = 255; o += 4; }
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, t); gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, N, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); for (const [a, b] of [['MIN_FILTER', 'LINEAR'], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE'], ['WRAP_R', 'CLAMP_TO_EDGE']]) gl.texParameteri(gl.TEXTURE_3D, gl['TEXTURE_'+a], gl[b]); return t;
}

