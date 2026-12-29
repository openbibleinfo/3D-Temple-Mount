/* =====================================================================
 *  65—what is not stone or ground: the figures, the fires and their smoke,
 *  and what is laid over the place to explain it (the 500-cubit square, the
 *  grid, the box round something picked).
 *
 *  Where the figures stand, how they are made and where the fires are all
 *  come from the builder, by way of util/web/extras.js.
 * ===================================================================== */
const CLOTH = [[190, 177, 154], [138, 121, 102], [121, 106, 122], [160, 139, 117]], linear = c => c.map(v => { v /= 255; return v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4; });

const LIFE = {
/* A figure is one of nine shapes, and a row of seven texels says the rest: where, which way, how tall, in what; and the light on it from five sides */
bodyV: `uniform mat4 uPV; uniform highp sampler2D uWho; layout(location=0) in vec3 aP; layout(location=1) in vec4 aN; layout(location=2) in float iWho;
out vec3 vP, vN, vE, vC, vO;
void main(){
  int i = int(iWho); vec4 w = texelFetch(uWho, ivec2(0, i), 0), q = texelFetch(uWho, ivec2(1, i), 0); float c = cos(w.w), s = sin(w.w); mat3 R = mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); vec3 p = aP*1.1*q.x; vec3 n = normalize(aN.xyz*2.0-1.0);
  vO = p; vP = w.xyz+R*p; vN = R*n; int m = int(aN.w*255.0+0.5); float dab = fract(sin(float(i)*12.9898)*43758.5);
  vec3 cloth[4]; cloth[0] = CLOTH0; cloth[1] = CLOTH1; cloth[2] = CLOTH2; cloth[3] = CLOTH3;
  vC = m == 0 ? SKIN*(0.8+0.4*dab) : m == 1 ? HAIR : m == 2 ? LEATHER : m == 3 ? cloth[int(q.y)]*(0.86+0.28*dab) : m == 4 ? cloth[int(q.z)]*(0.86+0.28*fract(dab*7.3)) : LINEN;
  vec3 a = vN*vN, e = a.x*texelFetch(uWho, ivec2(vN.x > 0.0 ? 2 : 3, i), 0).rgb+a.z*texelFetch(uWho, ivec2(vN.z > 0.0 ? 4 : 5, i), 0).rgb, up = texelFetch(uWho, ivec2(6, i), 0).rgb; e += a.y*(vN.y > 0.0 ? up : 0.42*up); vE = e*mix(0.62, 1.0, smoothstep(0.0, 0.5, aP.y*1.1));
  gl_Position = uPV*vec4(vP, 1.0);
}`,
bodyF: GLSL_SKIN+GLSL_LIT+`
in vec3 vP, vN, vE, vC, vO; out vec4 o;
void main(){
  vec3 N = normalize(vN), V = uEye-vP; float z = length(V); V /= z; if (dot(N, V) < 0.0) N = N-V*dot(N, V)*1.02; float near = 1.0-smoothstep(12.0, 45.0, z); vec4 w = texture(uGrain, vec2(vO.x+vO.z, vO.y)*1.9);
  Surf s; s.c = vC*mix(1.0, mix(0.86, 1.12, w.r), near); s.n = normalize(N+vec3(w.b-0.5, 0.0, w.a-0.5)*0.35*near); s.J = 0.0; s.rough = 0.9; s.metal = 0.0; s.shut = 1.0; s.weed = 0.0;
  o = vec4(develop(air(lit(s, vP, N, V, vE, 1.0), z, -V)), 1.0);
}`,
bodyDV: `uniform mat4 uPV; uniform highp sampler2D uWho; layout(location=0) in vec3 aP; layout(location=2) in float iWho;
void main(){ int i = int(iWho); vec4 w = texelFetch(uWho, ivec2(0, i), 0), q = texelFetch(uWho, ivec2(1, i), 0); float c = cos(w.w), s = sin(w.w); vec3 p = aP*1.1*q.x; gl_Position = uPV*vec4(w.xyz+vec3(p.x*c+p.z*s, p.y, p.z*c-p.x*s), 1.0); }`,
/* flat things laid over the place */
markV: `uniform mat4 uPV; layout(location=0) in vec3 aP; out vec3 vP; void main(){ vP = aP; gl_Position = uPV*vec4(aP, 1.0); }`,
markF: `uniform vec4 uTint; in vec3 vP; out vec4 o; void main(){ vec3 n = cross(dFdx(vP), dFdy(vP)); n /= max(length(n), 1e-12); o = vec4(uTint.rgb*(uTint.a > 1.5 ? 1.0 : 0.62+0.38*abs(n.y)), min(uTint.a, 1.0)); }`,
/* A puff faces the eye and lives over and over; a flame is torn at the edge and licks upward, smoke swells and thins as it climbs */
puffV: `uniform mat4 uPV; uniform vec3 uRight, uUp; uniform float uTime; layout(location=0) in vec2 aC; layout(location=1) in vec3 iP; layout(location=2) in vec4 iQ;
out vec2 vC; out vec3 vL;
void main(){
  float seed = iQ.x, size = iQ.y, rise = iQ.z, smoke = iQ.w, life = fract(uTime/mix(0.95+0.5*seed, 13.0+6.0*seed, smoke)+seed*7.0); vC = aC; vL = vec3(life, smoke, seed); vec3 p = iP; float h = life*rise;
  p.y += h; float k = h/60.0; p.x += smoke*(16.0*pow(k, 1.6)+0.045*h*sin(h*0.11))+sin(seed*31.4+uTime*0.55)*mix(0.16, 0.7, smoke)*life; p.z += smoke*(5.0*pow(k, 1.6)+0.035*h*cos(h*0.085+1.0))+cos(seed*17.7+uTime*0.47)*mix(0.16, 0.7, smoke)*life;     // the pillar leans east, as in the stills
  float grow = mix(1.0-0.55*life, 0.55+3.4*life, smoke); gl_Position = uPV*vec4(p+(uRight*aC.x+uUp*aC.y*mix(1.45, 1.0, smoke))*size*grow, 1.0);
}`,
puffF: `uniform highp sampler2D uDeep; uniform sampler2D uNoise; uniform vec2 uSize, uNearFar; uniform float uTime, uSoft; in vec2 vC; in vec3 vL; out vec4 o;
float away(float d){ return uNearFar.x*uNearFar.y/(uNearFar.y-d*(uNearFar.y-uNearFar.x)); }
void main(){
  float r = length(vC), life = vL.x, seed = vL.z; if (r > 1.0) discard; float rim = 1.0-smoothstep(mix(0.70, 0.45, vL.y), 1.0, r), fade = smoothstep(0.0, 0.12, life)*(1.0-smoothstep(mix(0.45, 0.30, vL.y), 1.0, life)), here = away(gl_FragCoord.z), back = away(texture(uDeep, gl_FragCoord.xy/uSize).r), clear = uSoft > 0.5 ? clamp((back-here)/mix(0.25, 1.6, vL.y), 0.0, 1.0) : 1.0; if (clear <= 0.0) discard;
  if (vL.y < 0.5){ float n = texture(uNoise, vec2(vC.x*0.10+seed*3.0, vC.y*0.06-uTime*0.16+seed)).r, a = (1.0-smoothstep(0.15, 0.95, length(vec2(vC.x*(1.25+0.9*max(vC.y, 0.0)), vC.y))+(n-0.5)*2.2))*fade*clear; vec3 c = mix(vec3(1.0, 0.86, 0.52), vec3(1.0, 0.40, 0.08), smoothstep(0.0, 0.75, r+life*0.5)); a *= rim; o = vec4(c*a*0.90, a*0.60); }
  else { float n = texture(uNoise, vC*0.13+seed*5.0+vec2(0.0, -uTime*0.006)).r, m = texture(uNoise, vC*0.31+seed*9.0).r, a = (1.0-smoothstep(0.1, 1.0, r+(n-0.5)*1.9+(m-0.5)*0.7))*rim*fade*clear*0.20; vec3 c = mix(vec3(0.60, 0.585, 0.57), vec3(0.86, 0.86, 0.87), smoothstep(-0.6, 0.8, vC.y*0.6+vC.x*0.5+(n-0.5)*2.0)); o = vec4(c*a, a); }
}`,
};
LIFE.bodyV = LIFE.bodyV.replace(/CLOTH([0-3])/g, (_, i) => sRGB(...CLOTH[i])).replace(/\bSKIN\b/, sRGB(170, 132, 102)).replace(/\bHAIR\b/, sRGB(48, 35, 27)).replace(/\bLEATHER\b/, sRGB(79, 54, 34)).replace(/\bLINEN\b/, sRGB(228, 224, 213));

class Life {
  static programs(site){ return { body: site.program(LIFE.bodyV, GLSL_LIGHT+LIFE.bodyF, 'body'), bodyDepth: site.program(LIFE.bodyDV, 'void main(){}', 'body'), mark: site.program(LIFE.markV, LIFE.markF, 'mark'), puff: site.program(LIFE.puffV, LIFE.puffF, 'puff') }; }
  constructor(site, store, head){
    const gl = this.gl = site.gl; this.site = site; this.show = { people: true, fire: true }; this.P = Life.programs(site);
    /* who, and the light on them */
    const W = this.who = head.people, n = W.length, l = store('people.l'), c1 = store('people.c1'), c2 = store('people.c2'), px = new Float32Array(7*n*4);
    W.forEach((w, i) => { px.set([w[0], w[1], w[2], w[3], w[4], w[6], w[7], 0], 28*i); for (let k = 0; k < 5; k++){ const e = 2**(l[5*i+k]/20-8), r = 2**((c1[i]-32)/20), b = 2**((c2[i]-32)/12); px.set([e*r, e*(1-.2126*r-.0722*b)/.7152, e*b, 1], 28*i+8+4*k); } });
    this.table = site.texture(7, n, 'RGBA32F', 'RGBA', 'FLOAT', px); this.casts = head.shape.map((_, i) => {
      const v = store('form'+i+'.v'), q = store('form'+i+'.n'), m = store('form'+i+'.m'), f = store('form'+i+'.f'), k = m.length, A = new ArrayBuffer(k*12), I = new Int16Array(A), U = new Uint8Array(A); for (let j = 0; j < k; j++){ I.set([v[3*j], v[3*j+1], v[3*j+2]], 6*j); U.set([q[3*j], q[3*j+1], q[3*j+2], m[j]], 12*j+8); }
      const { vao, buf: [, ids] } = site.array('body', [A, n*4], Uint16Array.from(f)); return { vao, ids, n: f.length, who: new Float32Array(n), count: 0 }; });
    /* the fires. Smoke is drawn first and flames over it */
    const R = random(90210), F = [], S = []; for (const [x, y, z, size, rise, kind] of head.puffs){ const big = size > .5; if (kind) S.push([x, y, z, R(), size*(big ? .62 : 1), rise*(big ? 1.35 : 1), 1]); else F.push([x, y, z, R(), size*(big ? .58 : 1), rise*(big ? .55 : 1), 0]); }
    const all = [...S, ...F]; this.puffs = { vao: site.array('puff', [new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), new Float32Array(all.flat())]).vao, n: all.length };
    const big = all.filter(p => p[4] > .3), low = q => Math.min(...big.map(p => p[q])), high = q => Math.max(...big.map(p => p[q])); this.pillar = { lo: [low(0)-4, low(1)-1, low(2)-4], hi: [high(0)+22, high(1)+70, high(2)+12] };
    this.marks = {}; this.picked = null;
  }
  /* boxes, each [x0, y0, z0, x1, y1, z1] turned by a level pair of axes (east, south) about the origin given; or a list of plain triangles */
  mark(name, tris, tint){ const gl = this.gl, P = new Float32Array(tris); let m = this.marks[name]; if (m){ gl.bindBuffer(gl.ARRAY_BUFFER, m.buf); gl.bufferData(gl.ARRAY_BUFFER, P, gl.STATIC_DRAW); } else { const { vao, buf: [buf] } = this.site.array('mark', [P]); m = this.marks[name] = { vao, buf, on: false }; } m.n = tris.length/3; m.tint = tint; return m; }
  pick(lo, hi){ if (!lo){ this.picked = null; return; } const c = i => [i & 1 ? hi[0] : lo[0], i & 2 ? hi[1] : lo[1], i & 4 ? hi[2] : lo[2]], L = []; for (let i = 0; i < 8; i++) for (const b of [1, 2, 4]) if (!(i & b)) L.push(...c(i), ...c(i | b)); this.picked = Object.assign(this.mark('picked', L, [.98, .84, .50, 2]), { lo, hi }); }
  /* which figures are to be seen, and how finely each is wanted */
  sort(PV, E, tall){
    for (const c of this.casts) c.count = 0; this.who.forEach((w, i) => { const x = w[0], y = w[1], z = w[2]; if (!this.site.seen(PV, { lo: [x-.6, y, z-.6], hi: [x+.6, y+1.9, z+.6] })) return; const px = 1.7*tall/Math.max(.5, Math.hypot(x-E[0], y+1-E[1], z-E[2])); if (px < 1.5) return; const c = this.casts[w[5]+(px > 190 ? 0 : px > 55 ? 9 : 18)]; c.who[c.count++] = i; });
  }
  bodies(p){
    const gl = this.gl; let tri = 0; gl.activeTexture(gl.TEXTURE9); gl.bindTexture(gl.TEXTURE_2D, this.table); gl.uniform1i(p.u.uWho, 9); for (const c of this.casts) if (c.count){ gl.bindVertexArray(c.vao); gl.bindBuffer(gl.ARRAY_BUFFER, c.ids); gl.bufferSubData(gl.ARRAY_BUFFER, 0, c.who, 0, c.count); gl.drawElementsInstanced(gl.TRIANGLES, c.n, gl.UNSIGNED_SHORT, 0, c.count); tri += c.n/3*c.count; } gl.bindVertexArray(null); return tri;
  }
  shadow(k, PV){ if (!this.show.people || k === 2) return; const gl = this.gl, p = this.P.bodyDepth, m = this.site.maps[k]; for (const c of this.casts) c.count = 0; this.who.forEach((w, i) => { const c = this.casts[w[5]+(k === 1 ? 9 : 18)]; c.who[c.count++] = i; }); gl.useProgram(p.p); gl.uniformMatrix4fv(p.u.uPV, false, PV); this.bodies(p); }
  draw(st){
    const gl = this.gl; let tri = 0; if (this.show.people && !st.raw){ this.sort(st.PV, st.eye, st.tall || st.h*1.1); this.site.common(this.P.body, st); tri = this.bodies(this.P.body); }
    const p = this.P.mark, q = this.picked, about = q && st.eye.every((v, i) => v > q.lo[i]-1 && v < q.hi[i]+1);                     // a box one is standing in is only lines across the view
    for (const [name, m] of Object.entries(this.marks)) if (!st.raw && (name === 'picked' ? q && !about : m.on)){ gl.useProgram(p.p); gl.uniformMatrix4fv(p.u.uPV, false, st.PV); gl.uniform4fv(p.u.uTint, m.tint); gl.bindVertexArray(m.vao); gl.disable(gl.CULL_FACE); if (name !== 'picked'){ gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2, -4); } gl.drawArrays(name === 'picked' ? gl.LINES : gl.TRIANGLES, 0, m.n); gl.disable(gl.POLYGON_OFFSET_FILL); gl.enable(gl.CULL_FACE); gl.bindVertexArray(null); }
    return tri;
  }
  /* is there a fire in the picture? */
  burning(PV){ return this.show.fire && (this.site.seen(PV, this.pillar) || !!this.site.knife); }
  /* laid over the finished picture, so that it can move while nothing else does; deep: how far away everything is */
  flames(st, deep, time){
    const gl = this.gl, p = this.P.puff, u = p.u, V = st.V; gl.useProgram(p.p); gl.uniformMatrix4fv(u.uPV, false, st.PV); gl.uniform3f(u.uRight, V[0], V[4], V[8]); gl.uniform3f(u.uUp, V[1], V[5], V[9]); gl.uniform1f(u.uTime, time); gl.uniform2f(u.uSize, st.w, st.h); gl.uniform2f(u.uNearFar, st.near, st.far); gl.uniform1f(u.uSoft, deep ? 1 : 0); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, deep || this.site.noise); gl.uniform1i(u.uDeep, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.site.noise); gl.uniform1i(u.uNoise, 1);
    if (deep) gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(this.puffs.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.puffs.n); gl.bindVertexArray(null); gl.disable(gl.BLEND); gl.depthMask(true); gl.enable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST);
  }
}

/* a box as triangles: from lo to hi along the axes X (east) and Z (south) of a level frame that begins at O */
function boxTris(O, X, Z, lo, hi){
  const at = (a, b, c) => [O[0]+X[0]*a+Z[0]*c, b, O[1]+X[1]*a+Z[1]*c], c = []; for (let i = 0; i < 8; i++) c.push(at(i & 1 ? hi[0] : lo[0], i & 2 ? hi[1] : lo[1], i & 4 ? hi[2] : lo[2]));
  return [[0, 1, 3, 2], [4, 6, 7, 5], [0, 2, 6, 4], [1, 5, 7, 3], [2, 3, 7, 6]].flatMap(([a, b, d, e]) => [c[a], c[b], c[d], c[a], c[d], c[e]].flat());
}
