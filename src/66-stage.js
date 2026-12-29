/* =====================================================================
 *  66—the stage: fetches what the place is made of, sets it up, and draws
 *  it at whatever pace the machine can keep.
 *
 *  A moving picture is drawn once, at as many pixels as there is time for.
 *  One that has come to rest is drawn over and over at full size, each time
 *  a fraction of a pixel to one side, and the results averaged, until no
 *  edge is ragged; after that nothing is drawn at all, but for the fire
 *  and its smoke, which are laid over the finished picture.
 * ===================================================================== */

/* ------------------------------------------------------------ the parcels -- */
/* The data comes as scripts, since a page opened from disk may load scripts and nothing else.
 * util/web/ship.py writes them; each hands over its piece by calling parcel(). */
const PARCELS = {};
function parcel(name, i, text){ (PARCELS[name] = PARCELS[name] || [])[i] = text; }                 // eslint-disable-line no-unused-vars
const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.async = true; s.src = src; s.onload = () => { s.remove(); ok(); }; s.onerror = () => { s.remove(); no(new Error('Could not load '+src.split('?')[0])); }; document.head.appendChild(s); });
const pause = ms => new Promise(r => setTimeout(r, ms));
async function fetchScript(src){ for (let n = 0;; n++) try { return await script(src); } catch (e) { if (n > 2) throw e; await pause(600*2**n); } }
/* one file: its pieces side by side, put together and unpacked */
async function bring(name, list, step = () => {}){
  await Promise.all(Array.from({ length: list[name] }, (_, i) => fetchScript(`data/${name}-${i}.js?v=${list.tag}`).then(step))); const bits = PARCELS[name].map(t => { const s = atob(t), o = new Uint8Array(s.length); for (let i = 0; i < o.length; i++) o[i] = s.charCodeAt(i); return o; }); delete PARCELS[name];
  const all = new Uint8Array(bits.reduce((a, b) => a+b.length, 0)); let at = 0; for (const b of bits){ all.set(b, at); at += b.length; } return inflate(all);
}
/* all that the first picture needs, asked for in one breath; come() is told of every piece that arrives */
function order(list, names){
  const o = { list, got: 0, total: names.reduce((a, k) => a+list[k], 0), come: () => {} }; for (const k of names){ o[k] = bring(k, list, () => { o.got++; o.come(); }); o[k].catch(() => {}); } return o;
}
/* let the page breathe: give way whenever this has gone on for longer than ms */
function breather(ms){ let t = performance.now(); return async () => { if (performance.now()-t < ms) return; await new Promise(r => { let done = false; const go = () => { if (!done){ done = true; r(); } }; requestAnimationFrame(() => setTimeout(go, 0)); setTimeout(go, 90); }); t = performance.now(); }; }

/* ------------------------------------------------------------- the picture -- */
const SHEET = `out vec2 vT; void main(){ vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0); vT = p*0.5+0.5; gl_Position = vec4(p, 0.0, 1.0); }`;
const ADD = `uniform sampler2D uPic; out vec4 o; void main(){ o = vec4(texelFetch(uPic, ivec2(gl_FragCoord.xy), 0).rgb, 1.0); }`;
/* how deep the picture is at one pixel; where that is sky, at the nearest thing a few pixels round it */
const PROBE = `uniform sampler2D uPic; uniform ivec4 uAt; out vec4 o; void main(){
  float d = texelFetch(uPic, uAt.xy, 0).r; if (d >= 1.0) for (int j = -3; j <= 3; j++) for (int i = -3; i <= 3; i++) d = min(d, texelFetch(uPic, clamp(uAt.xy+ivec2(i, j)*2, ivec2(0), uAt.zw), 0).r);
  uint u = floatBitsToUint(d); o = vec4(uvec4(u>>24, u>>16, u>>8, u) & 255u)/255.0; }`;
/* onto the page: enlarged if it was drawn small, a little crisper as a phone's own pictures are, and with a grain too fine to see where a smooth sky would show its steps */
const SHOW = `uniform sampler2D uPic; uniform vec4 uUse; uniform float uCrisp; in vec2 vT; out vec4 o;                                           // uUse: how much of the sheet is filled; a pixel of it
vec3 at(vec2 d){ return texture(uPic, clamp(vT*uUse.xy+d*uUse.zw, uUse.zw*0.5, uUse.xy-uUse.zw*0.5)).rgb; }
void main(){
  vec3 c = at(vec2(0.0)), a = at(vec2(1.0, 0.0)), b = at(vec2(-1.0, 0.0)), d = at(vec2(0.0, 1.0)), e = at(vec2(0.0, -1.0)), lo = min(c, min(min(a, b), min(d, e))), hi = max(c, max(max(a, b), max(d, e)));
  c = clamp(c+(c-(a+b+d+e)*0.25)*uCrisp, lo-0.02, hi+0.02); float g = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); o = vec4(c+(g-0.5)/255.0, 1.0);
}`;
const NUDGE = Array.from({ length: 16 }, (_, i) => { const h = b => { let f = 1, r = 0, k = i; while (k){ f /= b; r += f*(k % b); k = k/b|0; } return r; }; return i ? [h(2)-.5, h(3)-.5] : [0, 0]; });
const FAR = 24000, EXPOSURE = .53, PACE = [1, .86, .74, .63, .54, .46, .40];

class Stage {
  constructor(canvas){
    this.canvas = canvas; this.site = new Site(canvas); const gl = this.gl = this.site.gl, S = this.site; this.hand = matchMedia('(pointer:coarse)').matches; this.add = S.program(SHEET, ADD); this.show = S.program(SHEET, SHOW); this.probe = S.program(SHEET, PROBE);
    const C = Country.programs(S), L = Life.programs(S), P = S.P, soon = [P.tile, P.round, P.depth, C.land, C.leaf, C.leafDepth, C.card, C.cardDepth, C.scrub, P.post, P.postDepth, C.far, P.sky, C.grass, L.body, L.bodyDepth, P.tileCut, P.depthCut, L.puff, this.show, this.add, L.mark]; for (const p of [C.leaf, C.card, C.scrub, C.grass]) p.soft = true; this.built = 0; this.tell = () => {}; this.warming = S.warm(soon, f => { this.built = f; this.tell(); }).then(() => null, e => e);
    this.cssW = this.cssH = 1; this.W = this.H = 0; this.vp = M4.create(); this.was = new Float32Array(16); this.inv = M4.create(); this.proj = M4.create(); this.step = 0; this.rest = 1; this.passes = 16; this.k = 0; this.stamp = 0; this.seenStamp = -1; this.beat = 0; this.times = []; this.beats = []; this.took = PACE.map(() => Infinity); this.tick = this.bear = this.easy = this.first = this.slowed = 0; this.raised = -1e9; this.wait = 8000; this.finest = 1; this.idle = this.lost = false; this.drawn = 0;
    this.gain = this.want = 1; this.tint = this.wantTint = 0; this.rendererName = S.name.replace(/, or similar$/, '').replace(/^ANGLE \((.*)\)$/, '$1').split(',').slice(0, 2).join(',').replace(/ Direct3D.*$/, '');
    this.maps = this.hand || S.widest < 8192 ? [2048, 1024, 2048] : [4096, 2048, 4096]; if (this.hand) S.detail = .75;
    document.addEventListener('visibilitychange', () => { this.again = true; });                                                  // some browsers forget a picture that was out of sight
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; if (this.onlost) this.onlost(); });
  }
  /* -------------------------------------------------------- setting it up -- */
  async load(say, P){
    const S = this.site, rest = breather(24); this.tell = () => say(.02+.60*(.55*P.got/P.total+.45*this.built), 'bringing the stone'); P.come = () => this.tell(); this.tell(); const head = this.head = JSON.parse(new TextDecoder().decode(await P.head)); this.list = P.list;
    const C = new Country(S), hills = P.land.then(land => C.shape(openStore(land, head.land.table), head.land, breather(24))), [far, sky] = await Promise.all([P.far, P.sky, hills]);                                 // the hills are few bytes and much work, so they are shaped while the stones are still coming in
    this.tell = () => {}; const q = openStore(sky, head.sky.table)('sky'), m = q.length/3, px = new Float32Array(3*m); for (let i = 0; i < m; i++) for (let c = 0; c < 3; c++) px[3*i+c] = 2**(q[c*m+i]/512); S.setSky(px, head.sky.w, head.sky.h, head.site.sun, head.site.dir); S.setSkins(head.site.skins); say(.64, 'laying out the city'); await rest();
    const T = openStore(far, head.site.tables.far); let n = 0; for (const _ of S.lay(T, head.site, 2)){ if (!(++n & 7)) await rest(); } say(.70, 'raising the walls'); for (const _ of S.lay(T, head.site, 1)){ if (!(++n & 7)) await rest(); } S.layRounds(T, head.site); await rest();
    S.country = C; const O = openStore(far, head.site.tables.far), f = head.site.floor, H = O('floor'); this.deck = { ...f, h: H }; this.vaults = head.site.vaults; S.life = this.life = new Life(S, O, head.site); await rest();
    this.tell = () => say(.76+.08*this.built, 'dressing the stone'); if (this.built < 1) this.tell(); const bad = await this.warming; if (bad) throw bad; say(.85, 'planting the olives'); await rest(); this.maps.forEach((n, k) => S.map(k, n)); S.country.portraits(); await rest(); say(.89, 'letting in the sun'); await rest(); this.cast(0); this.cast(2); this.around = null; say(.94, 'gilding the front'); await rest(); S.look([190, 40, 257], 3); this.touch(); return head;
  }
  /* what is under a pair of feet: a floor where something is built, and otherwise the ground */
  floor(x, z){
    const d = this.deck, i = Math.round(x-d.x0), j = Math.round(z-d.z0); if (i >= 0 && j >= 0 && i < d.nx && j < d.nz){ const h = d.h[j*d.nx+i]; if (h !== -32768) return h/100; } return this.site.country.height(x, z);
  }
  /* and what nobody can be under: the hillside, or the pavement the platform is filled up to, but for
     the passages behind the two southern gates, whose stairs it goes up at the height of a head.
     How low the eye can be at a place, and how high */
  under(x, z, y = 1e9){
    for (const v of this.vaults) if (x > v[0] && x < v[1] && z > v[2] && z < v[3] && y < v[5]+2.5) return [v[4]+(v[6] && v[6]*(v[3]-z)+1.2), v[5]-.25];
    return [this.solid(x, z), 1e9];
  }
  solid(x, z){
    let k = false; for (let i = 0, j = 3; i < 4; j = i++){ const a = PLAT_RING[i], b = PLAT_RING[j]; if (a[1] > z !== b[1] > z && x < (b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]) k = !k; } return k ? 0 : this.site.country.height(x, z);
  }
  /* every stone, once there is a use for it: when the eye first comes within sight of one */
  async nearer(){
    if (this.asked) return; this.asked = true; const S = this.site, h = this.head; try { const T = openStore(await bring('near', this.list), h.site.tables.near), rest = breather(5); let n = 0; for (const _ of S.lay(T, h.site, 0)){ if (!(++n & 3)) await rest(); } this.touch(); } catch (e){ console.warn(e); this.asked = false; await pause(20000); }
  }
  cast(k, at){ const c = [[160, 10, 245], at || [170, 10, 240], [-150, 0, 250]][k]; this.site.shadow(k, this.maps[k], c, [300, 60, 950][k]); }
  /* something is not as it was: draw it again */
  touch(maps){ this.stamp++; if (maps) this.recast = true; }
  /* ---------------------------------------------------------- the switches -- */
  set(o){
    const S = this.site, w = S.show, L = this.life; let maps = false; const put = (t, k, v, m) => { if (t[k] !== v){ t[k] = v; this.stamp++; maps = maps || m; } }; put(w, 'roofs', o.roofs, true); put(w, 'city', o.city, true); put(L.show, 'people', o.people, true); put(L.show, 'fire', o.fire, false);
    if (!!S.knife !== o.section){ S.section(o.section ? o.plane : null); this.stamp++; maps = true; } for (const k of ['square', 'grid']) if (L.marks[k]) put(L.marks[k], 'on', o[k], false); if (maps) this.recast = true;
  }
  pick(lo, hi){ if (lo || this.life.picked) this.stamp++; this.life.pick(lo, hi); }
  /* --------------------------------------------------------------- sheets -- */
  fit(){
    const c = this.canvas, w = c.clientWidth || innerWidth, h = c.clientHeight || innerHeight; if (w === this.cssW && h === this.cssH && devicePixelRatio === this.dpr && this.W) return false; this.cssW = w; this.cssH = h; this.dpr = devicePixelRatio;
    const most = this.hand ? 3.2e6 : 5.6e6, r = Math.min(Math.min(this.dpr || 1, 2), Math.sqrt(most/(w*h))), W = Math.max(2, Math.round(w*r)), H = Math.max(2, Math.round(h*r)); if (W === this.W && H === this.H) return false; this.W = c.width = W; this.H = c.height = H; this.sheets(W, H); return true;
  }
  sheets(W, H){
    const gl = this.gl, S = this.site, old = this.buf; if (old){ for (const t of old.t) gl.deleteTexture(t); for (const f of old.f) gl.deleteFramebuffer(f); for (const r of old.r) gl.deleteRenderbuffer(r); }
    const tex = (inner, fmt, type, how) => S.texture(W, H, inner, fmt, type, null, { MIN_FILTER: how, MAG_FILTER: how }), frame = (color, depth) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, color, 0); if (depth) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0); gl.depthMask(true); gl.clear(depth ? gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT : gl.COLOR_BUFFER_BIT); return f; }, whole = () => gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    const pic = tex('RGBA8', 'RGBA', 'UNSIGNED_BYTE', 'LINEAR'), deep = tex('DEPTH_COMPONENT24', 'DEPTH_COMPONENT', 'UNSIGNED_INT', 'NEAREST'), flat = frame(pic, deep), b = this.buf = { pic, deep, flat, t: [pic, deep], f: [flat], r: [] };
    let sum = S.half ? tex('RGBA16F', 'RGBA', 'HALF_FLOAT', 'LINEAR') : null, sf = sum && frame(sum); if (!sum || !whole()){ if (sum){ gl.deleteTexture(sum); gl.deleteFramebuffer(sf); } sum = tex('RGB10_A2', 'RGBA', 'UNSIGNED_INT_2_10_10_10_REV', 'LINEAR'); sf = frame(sum); } b.sum = sum; b.sumFrame = sf; b.t.push(sum); b.f.push(sf);
    const many = S.samples; if (many > 1){ const f = gl.createFramebuffer(), rb = [['RGBA8', 'COLOR_ATTACHMENT0'], ['DEPTH_COMPONENT24', 'DEPTH_ATTACHMENT']].map(([k, a]) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, many, gl[k], W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl[a], gl.RENDERBUFFER, r); return r; }); b.f.push(f); b.r.push(...rb); if (whole() && !gl.getError()) b.many = f; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); this.k = 0;
  }
  /* ------------------------------------------------------------- drawing -- */
  /* the place itself, w by h of the sheet, moved by a fraction of a pixel; deep: say how far away everything is as well */
  scene(v, w, h, nudge, deep, dither){
    const gl = this.gl, b = this.buf, P = this.proj, PV = M4.create(), inv = M4.create(); M4.perspective(P, v.fov*Math.PI/180, this.cssW/this.cssH, v.near, FAR); P[8] += nudge[0]*2/w; P[9] += nudge[1]*2/h; M4.mul(PV, P, v.view); M4.invert(inv, PV);
    this.site.render({ eye: v.eye, PV, inv, V: v.view, w, h, near: v.near, far: FAR, tall: this.H/(2*Math.tan(v.fov*Math.PI/360)), dither, soft: !!b.many, target: b.many || b.flat }); this.drawn++;
    if (b.many){ gl.bindFramebuffer(gl.READ_FRAMEBUFFER, b.many); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, b.flat); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST); if (deep) gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.DEPTH_BUFFER_BIT, gl.NEAREST); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
  }
  sheet(p, tex, target, w, h){ const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, target); gl.viewport(0, 0, w, h); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.useProgram(p.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(p.u.uPic, 0); }
  /* the place in the world that is seen at a point of the page, from the last picture's own depths; null for the sky */
  point(x, y){
    const gl = this.gl, w = this.w, h = this.h; if (!w || this.lost) return null; const u = x/this.cssW, t = 1-y/this.cssH; if (!(u >= 0 && u < 1 && t >= 0 && t < 1)) return null;
    if (!this.dot){ const c = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, c); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, 1, 1); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, c, 0); this.dot = f; }
    this.sheet(this.probe, this.buf.deep, this.dot, 1, 1); gl.uniform4i(this.probe.u.uAt, Math.floor(u*w), Math.floor(t*h), w-1, h-1); gl.drawArrays(gl.TRIANGLES, 0, 3); const q = new Uint8Array(4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, q); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
    const d = new DataView(q.buffer).getFloat32(0); return d < 1 ? M4.xformPoint(M4.invert(M4.create(), this.vp), u*2-1, t*2-1, d*2-1, [0, 0, 0]) : null;
  }
  /* How bright is the picture? A small copy of it is fetched back when the card has it ready. An eye that comes in under a roof opens by up to two stops and a half, and closes again outside, where the stills' own exposure holds. */
  meter(w, h, now){
    const gl = this.gl; let m = this.gauge; if (!m){ const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 4, gl.RGBA8, 256, 128); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_NEAREST); const f = [0, 3].map(l => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, l); return f; }), b = gl.createBuffer(); m = this.gauge = { t, f, b, px: new Uint8Array(2048), sync: null, w: Float32Array.from({ length: 512 }, (_, i) => { const x = (i%32-15.5)/16, y = ((i>>5)-7.5)/8; return 1-.45*Math.min(1, x*x*.8+y*y*.8); }) }; }
    if (m.sync && !now) return; gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.buf.flat); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, m.f[0]); gl.blitFramebuffer(0, 0, w, h, 0, 0, 256, 128, gl.COLOR_BUFFER_BIT, gl.LINEAR); gl.bindTexture(gl.TEXTURE_2D, m.t); gl.generateMipmap(gl.TEXTURE_2D); gl.bindFramebuffer(gl.FRAMEBUFFER, m.f[1]); m.gain = this.gain; m.tint = this.tint;
    if (now){ gl.readPixels(0, 0, 32, 16, gl.RGBA, gl.UNSIGNED_BYTE, m.px); this.judge(); } else { gl.bindBuffer(gl.PIXEL_PACK_BUFFER, m.b); gl.bufferData(gl.PIXEL_PACK_BUFFER, 2048, gl.STREAM_READ); gl.readPixels(0, 0, 32, 16, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); m.sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); } gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  heed(){ const m = this.gauge, gl = this.gl; if (!m || !m.sync) return; const s = gl.clientWaitSync(m.sync, 0, 0); if (s === gl.TIMEOUT_EXPIRED) return; gl.deleteSync(m.sync); m.sync = null; if (s === gl.WAIT_FAILED) return; gl.bindBuffer(gl.PIXEL_PACK_BUFFER, m.b); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, m.px); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); this.judge(); }
  judge(){ const m = this.gauge, p = m.px; let a = 0, b = 0; for (let i = 0; i < 512; i++){ a += m.w[i]*Math.min(.60, (p[4*i]*.2126+p[4*i+1]*.7152+p[4*i+2]*.0722)/255); b += m.w[i]; } const g = Math.max(1, Math.min(5.6, m.gain*2**((.30-a/b)/.115))); if (Math.abs(Math.log2(g/this.want)) > .07) this.want = g;
    /* and what color is the light? Where the eye has opened, everything it sees but the sky says so together; if that is blue, two thirds of the way back */
    let r = 0, u = 0; for (let i = 0; i < 512; i++) if (p[4*i+3] > 242){ r += p[4*i]; u += p[4*i+2]; } const cast = r+u > 4000 ? Math.log2(r/u)-.5*m.tint : 1, t = Math.max(0, Math.min(1, 1.5*(.20-cast)))*Math.min(1, Math.log2(g)/.8); if (Math.abs(t-this.wantTint) > .04) this.wantTint = t; }
  /* the fine shadows go where the eye does, and the plants that throw them with it */
  follow(v){
    const C = this.site.country, E = v.eye, up = E[1]-this.floor(E[0], E[2]), tall = this.H/(2*Math.tan(v.fov*Math.PI/360)); if (this.recast){ this.recast = false; this.cast(0); this.cast(2); this.around = null; } if (up > 150) return; const f = v.view, c = [E[0]-f[2]*36, E[1]-f[6]*36, E[2]-f[10]*36], a = this.around, fresh = C.gather(E, C.span_(tall)); if (!fresh && a && Math.hypot(c[0]-a[0], c[1]-a[1], c[2]-a[2]) < 9) return; this.around = c; this.cast(1, c);
  }
  /* v: view (a matrix), eye, fov (upright, degrees), near, time */
  frame(v, dt){
    if (this.lost) return; if (this.idle && dt) this.listen(dt); this.idle = false; const gl = this.gl, grown = this.fit(), W = this.W, H = this.H, P = this.proj; M4.perspective(P, v.fov*Math.PI/180, this.cssW/this.cssH, v.near, FAR); M4.mul(this.vp, P, v.view); this.heed(); let moved = grown || this.stamp !== this.seenStamp; this.seenStamp = this.stamp; for (let i = 0; i < 16 && !moved; i++) moved = this.vp[i] !== this.was[i]; this.was.set(this.vp);
    if (this.gain !== this.want){ const e = Math.log2(this.want/this.gain), t = 1-Math.exp(-Math.min(80, dt || 16)/170); this.gain = Math.abs(e) < .03 ? this.want : this.gain*2**(e*t); moved = true; } this.site.exposure = EXPOSURE*this.gain;
    if (this.tint !== this.wantTint){ const e = this.wantTint-this.tint; this.tint = Math.abs(e) < .02 ? this.wantTint : this.tint+e*(1-Math.exp(-Math.min(80, dt || 16)/170)); moved = true; } this.site.tint = this.tint;
    const L = this.life, fire = L.burning(this.vp); let w, h;
    if (moved){ this.stirred = performance.now(); const s = PACE[this.step]; w = this.w = Math.max(2, Math.round(W*s)); h = this.h = Math.max(2, Math.round(H*s)); if (this.k === 0 && dt) this.pace(dt); this.k = 0; this.follow(v); this.scene(v, w, h, NUDGE[0], true, 0); this.meter(w, h); this.from = this.buf.pic; }
    else if (this.k < this.passes){ const s = this.rest; w = this.w = Math.max(2, Math.round(W*s)); h = this.h = Math.max(2, Math.round(H*s)); this.follow(v); this.scene(v, w, h, NUDGE[this.k], !this.k, this.k*.618 % 1); if (!this.k) this.meter(w, h); this.k++; this.sheet(this.add, this.buf.pic, this.buf.sumFrame, w, h); if (this.k > 1){ gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, 1/this.k); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); } gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); this.from = this.buf.sum; this.times.length = 0; }
    else { if (!this.again && (!fire || ++this.beat & 1)){ this.idle = true; return; } w = this.w; h = this.h; }                                       // thirty pictures a second are enough for smoke
    this.again = false;
    this.sheet(this.show, this.from, null, W, H); gl.uniform4f(this.show.u.uUse, w/W, h/H, 1/W, 1/H); gl.uniform1f(this.show.u.uCrisp, w < W ? .55 : .32); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (fire) L.flames({ PV: this.vp, V: v.view, near: v.near, far: FAR, w: W*W/w, h: H*H/h }, this.buf.deep, v.time); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
  }
  /* ---------------------------------------------------------------- pace -- */
  /* What the clock does when there is nothing to draw: sixty beats a second on most screens, and thirty where a battery is being spared. A frame that comes on the beat is not late. */
  listen(dt){ const B = this.beats; if (dt > 100 || B.push(dt) < 9) return; const t = B.sort((a, b) => a-b)[4]; B.length = 0; if (!this.tick && t > 20){ this.step = this.first; this.site.detail = this.finest; } this.tick = t; }
  /* Fewer pixels when a dozen moving frames in a row come late, and more again when they come easily, but never so soon as to hunt. Where fewer pixels have gained nothing they are given back and there are fewer plants and stones instead; where that gains nothing either, this is as fast as it goes here. */
  pace(dt){
    const T = this.times, S = this.site, last = PACE.length-1; if (T.push(dt) < 12) return; const m = T.sort((a, b) => a-b)[6], now = performance.now(), due = Math.max(25, this.tick*1.5, this.bear); T.length = 0;
    if (m > due){
      this.easy = 0; this.slowed = now; this.took[this.step] = m; if (now-this.raised < 4000) this.wait = Math.min(120000, this.wait*2); if (this.step < last){ this.step = Math.min(last, this.step+(m > due*2 ? 2 : 1)); return; }
      this.step = this.took.findIndex(t => t < m*1.1); this.took.fill(Infinity); if (S.detail > .45) S.detail *= .8; else this.bear = m*1.25;
    } else if (m < Math.max(18.5, this.tick*1.12) && (this.step || S.detail < this.finest) && ++this.easy > 3 && now-this.slowed > this.wait){ if (this.step) this.step--; else S.detail = Math.min(this.finest, S.detail/.8); this.easy = this.bear = 0; this.raised = now; }
  }
  /* before anyone has touched it: how long does one whole frame take here? The first few are slow everywhere, while the driver makes up its mind, so it is asked until the answer stops falling */
  /* The cutaway's programs, once the first picture stands. A browser that builds in the background is given them at once; in one that does not the picture would stop for a second or two, so there they wait until nobody has moved for a while. */
  async spare(){
    const S = this.site, P = S.P, names = ['tileKnife', 'roundKnife', 'depthKnife']; if (S.done) return S.warm(names.map(k => P[k]));
    for (const k of names){ while (this.lost || document.hidden || this.k < this.passes || performance.now()-this.stirred < 4000) await pause(500); await S.warm([P[k]]); }
  }
  /* the first picture, with the eye used to the light: what a visitor is shown while the rest goes on */
  open(v){
    this.fit(); this.follow(v); for (let i = 0; i < 4; i++){ this.scene(v, this.W, this.H, NUDGE[0], true, 0); this.meter(this.W, this.H, true); if (this.gain === this.want && this.tint === this.wantTint) break; this.gain = this.want; this.site.exposure = EXPOSURE*this.gain; this.site.tint = this.tint = this.wantTint; } this.touch(); this.frame(v, 0);
  }
  measure(v){
    const gl = this.gl, px = new Uint8Array(4), once = i => { const t = performance.now(); this.scene(v, this.W, this.H, NUDGE[i%16], true, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, this.buf.flat); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return performance.now()-t; };
    let best = once(0), stale = 0; const t0 = performance.now(); for (let i = 1; i < 14 && stale < 4 && (i < 3 || performance.now()-t0 < 420); i++){ const t = once(i); if (t < best*.93) stale = 0; else stale++; best = Math.min(best, t); }
    const s = Math.sqrt(13/best); this.step = 0; while (this.step < PACE.length-1 && PACE[this.step] > s) this.step++; if (best > 150){ this.rest = Math.max(.5, Math.sqrt(150/best)); this.passes = 6; this.site.detail = Math.min(this.site.detail, .6); } this.first = this.step; this.finest = this.site.detail; this.cost = best; this.touch(); return best;
  }
}
