/* =====================================================================
 *  64—the site as it is drawn. Cut stone, one tile to a stone, where the
 *  eye is near; the same stones run together into large faces where it is
 *  not; the town in one level only.
 * ===================================================================== */
/* How the corners of each kind of thing are laid out. Every row is a buffer: bytes from one entry to the next, whether an entry is a corner (0) or a whole copy of the thing (1), and what is in it: place, how many, of what, taken whole or as a part of one or as it stands, from which byte. */
const FORMS = {
  tile: [[24, 0, [0, 2, 'UNSIGNED_INT', 'whole', 0], [1, 1, 'UNSIGNED_INT', 'whole', 8], [2, 1, 'UNSIGNED_INT', 'whole', 12], [3, 4, 'UNSIGNED_INT_2_10_10_10_REV', 'part', 16], [4, 1, 'UNSIGNED_INT', 'whole', 20]]],
  post: [[12, 0, [0, 3, 'SHORT', 'part', 0], [1, 3, 'UNSIGNED_BYTE', 'part', 6], [2, 2, 'UNSIGNED_BYTE', 'part', 10]], [24, 1, [3, 4, 'FLOAT', '', 0], [4, 4, 'UNSIGNED_BYTE', 'part', 16], [5, 1, 'FLOAT', '', 20]]],
  far: [[24, 0, [0, 3, 'FLOAT', '', 0], [1, 3, 'FLOAT', '', 12]]],
  patch: [[8, 0, [0, 2, 'FLOAT', '', 0]], [16, 1, [1, 4, 'FLOAT', '', 0]]],
  card: [[12, 0, [0, 3, 'UNSIGNED_SHORT', 'whole', 0], [1, 4, 'UNSIGNED_BYTE', 'whole', 6]]],
  plant: [[48, 0, [0, 3, 'FLOAT', '', 0], [1, 3, 'FLOAT', '', 12], [2, 2, 'FLOAT', '', 24], [3, 4, 'FLOAT', '', 32]], [32, 1, [4, 4, 'FLOAT', '', 0], [5, 4, 'FLOAT', '', 16]]],
  body: [[12, 0, [0, 3, 'SHORT', 'part', 0], [1, 4, 'UNSIGNED_BYTE', 'part', 8]], [4, 1, [2, 1, 'FLOAT', '', 0]]],
  puff: [[8, 0, [0, 2, 'FLOAT', '', 0]], [28, 1, [1, 3, 'FLOAT', '', 0], [2, 4, 'FLOAT', '', 12]]],
  mark: [[12, 0, [0, 3, 'FLOAT', '', 0]]],
};
class Site {
  constructor(canvas){
    const gl = this.gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: true, stencil: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('This browser has no WebGL 2, which the model is drawn with.');
    /* What there is to ask is asked before anything is given out to be done, since an answer has to wait for all that went before it. */
    this.canvas = canvas; this.half = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'); for (const k of ['OES_texture_float_linear', 'EXT_texture_filter_anisotropic']) gl.getExtension(k); this.many = gl.getExtension('WEBGL_multi_draw'); this.done = gl.getExtension('KHR_parallel_shader_compile'); const d = gl.getExtension('WEBGL_debug_renderer_info'); this.name = String(gl.getParameter(d ? d.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || ''); this.samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)); this.widest = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    this.noise = noiseTexture(gl, 512, 5, 7, .62, .55); this.grain = noiseTexture(gl, 512, 20, 4, .66, .30); this.film = filmTexture(gl);                                                                    // made while the processor has nothing else to do
    this.cells = new Map(); this.near = false; this.rounds = []; this.posts = []; this.maps = []; this.counts = new Int32Array(4096); this.starts = new Int32Array(4096); this.detail = 1; this.exposure = .53; this.tint = 0; this.knife = null; this.show = { roofs: true, sanct: true, city: true, interior: false, section: false };
    this.made = new Map(); const P = this.P = {}; for (const [k, v, form, lit, ...d] of [['tile', 'tile', 'tile', 1], ['tileCut', 'tile', 'tile', 1, 'CUT'], ['round', 'tile', 'tile', 1, 'ROUND'], ['post', 'post', 'post', 1, 'POST'], ['sky', 'sky', '', 1], ['depth', 'depth', 'tile', 0], ['depthCut', 'depth', 'tile', 0, 'CUT'], ['tileKnife', 'tile', 'tile', 1, 'KNIFE'], ['roundKnife', 'tile', 'tile', 1, 'ROUND', 'KNIFE'], ['depthKnife', 'depth', 'tile', 0, 'KNIFE']]){
      const def = d.map(x => '#define '+x+'\n').join(''), make = () => this.program(def+SHADERS[v+'V'], def+(lit ? GLSL_LIGHT : '')+SHADERS[v+'F'], form); if (!d.includes('KNIFE')) P[k] = make(); else Object.defineProperty(P, k, { configurable: true, get: () => { const p = make(); Object.defineProperty(P, k, { value: p }); return p; } }); }                 // the cutaway's are three more, and are not made before there is a use for them
    P.postDepth = this.program(SHADERS.postDV, SHADERS.depthF, 'post');
  }
  /* A program is asked for its errors and its uniforms only when it is first used, so that they can all be built side by side meanwhile. The same sources give the same program. */
  program(vs, fs, form = ''){
    const gl = this.gl, key = vs+'\u0001'+fs, kept = this.made.get(key); if (kept) return kept; const p = gl.createProgram(), hs = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([t, s]) => { const h = gl.createShader(t); gl.shaderSource(h, GLSL_HEAD+s); gl.compileShader(h); gl.attachShader(p, h); return h; }); gl.linkProgram(p); let u = null;
    const it = { p, form, dark: !/\bout vec4\b/.test(fs), get u(){ if (u) return u; if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error([gl.getProgramInfoLog(p), ...hs.map(h => gl.getShaderInfoLog(h)), fs.slice(0, 200)].filter(Boolean).join('\n')); u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++){ const a = gl.getActiveUniform(p, i); u[a.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(p, a.name); } return u; } };
    this.made.set(key, it); return it;
  }
  /* A driver finishes building a program when something is first drawn with it, and for just that layout of corners and that sort of picture. All of them together take a second or two, so each draws one triangle that nobody sees, of the kind it will be used for, while the stones are still on the road. */
  async warm(list, say = () => {}){
    let n = 0; const gl = this.gl, done = this.done, pause = ms => new Promise(r => setTimeout(r, ms)), sheet = rows => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); for (const [k, at, n] of rows){ const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl[k], 4, 4); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl[at], gl.RENDERBUFFER, r); } return f; };
    const lit = sheet([['RGBA8', 'COLOR_ATTACHMENT0', this.samples], ['DEPTH_COMPONENT24', 'DEPTH_ATTACHMENT', this.samples]]), dark = sheet([['DEPTH_COMPONENT16', 'DEPTH_ATTACHMENT', 0]]); if (!this.skins){ const b = gl.createBuffer(); gl.bindBuffer(gl.UNIFORM_BUFFER, b); gl.bufferData(gl.UNIFORM_BUFFER, 640*16, gl.STATIC_DRAW); gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, b); }
    const unit = { [gl.SAMPLER_2D]: 15, [gl.SAMPLER_3D]: 10, [gl.SAMPLER_CUBE]: 14, [gl.SAMPLER_2D_SHADOW]: 13, [gl.UNSIGNED_INT_SAMPLER_2D]: 12, [gl.INT_SAMPLER_2D]: 11 }, like = {}, point = Uint16Array.of(0, 1, 2), asked = [];
    for (const q of list){                                                       // everything there is to ask is asked first: after a draw an answer has to wait for it
      if (done) while (!gl.isContextLost() && !gl.getProgramParameter(q.p, done.COMPLETION_STATUS_KHR)) await pause(6); else await pause(0); if (gl.isContextLost()) return;
      const u = q.u; asked.push([q, Array.from({ length: gl.getProgramParameter(q.p, gl.ACTIVE_UNIFORMS) }, (_, i) => gl.getActiveUniform(q.p, i)).filter(a => unit[a.type]).map(a => [u[a.name.replace(/\[0\]$/, '')], new Int32Array(a.size).fill(unit[a.type])])]); say(.7*++n/list.length);
    }
    n = 0;
    for (const [q, samplers] of asked){
      await pause(0); const f = FORMS[q.form], copies = f && f.some(b => b[1]); if (f && !like[q.form]) like[q.form] = this.array(q.form, f.map(b => new Uint8Array(3*b[0])), point).vao;
      for (const t of Object.values(unit)){ gl.activeTexture(gl.TEXTURE0+t); for (const k of [gl.TEXTURE_2D, gl.TEXTURE_3D, gl.TEXTURE_CUBE_MAP]) gl.bindTexture(k, null); }                                      // every time, for the page goes on with other things in between
      gl.bindFramebuffer(gl.FRAMEBUFFER, q.dark ? dark : lit); gl.viewport(0, 0, 4, 4); gl.enable(gl.DEPTH_TEST); gl.useProgram(q.p); for (const [l, n] of samplers) gl.uniform1iv(l, n); gl.bindVertexArray(f ? like[q.form] : null); if (q.soft) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
      if (copies) gl.drawElementsInstanced(gl.TRIANGLES, 3, gl.UNSIGNED_SHORT, 0, 1); else if (f) gl.drawElements(gl.TRIANGLES, 3, gl.UNSIGNED_SHORT, 0); else gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.bindVertexArray(null); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.flush(); say(.7+.3*++n/list.length);
    }
    for (const v of Object.values(like)) gl.deleteVertexArray(v);
  }
  /* corners ready to be drawn: what goes into each buffer of its form, or only how many bytes to keep for what will change; and the order they are taken in */
  array(form, data, index){
    const gl = this.gl, vao = gl.createVertexArray(); gl.bindVertexArray(vao); const buf = FORMS[form].map(([step, each, ...rows], i) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data[i], typeof data[i] === 'number' ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); for (const [at, n, type, how, from] of rows){ gl.enableVertexAttribArray(at); if (how === 'whole') gl.vertexAttribIPointer(at, n, gl[type], step, from); else gl.vertexAttribPointer(at, n, gl[type], how === 'part', step, from); if (each) gl.vertexAttribDivisor(at, 1); } return b; });
    if (index instanceof WebGLBuffer) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index); else if (index){ gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW); } gl.bindVertexArray(null); return { vao, buf };
  }
  texture(w, h, inner, fmt, type, px, set = {}){ const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl[inner], w, h, 0, gl[fmt], gl[type], px); for (const [k, v] of Object.entries({ MIN_FILTER: 'NEAREST', MAG_FILTER: 'NEAREST', WRAP_S: 'CLAMP_TO_EDGE', WRAP_T: 'CLAMP_TO_EDGE', ...set })) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_'+k], gl[v]); return t; }
  setSky(px, w, h, sun, dir){
    const gl = this.gl; this.sun = dir; this.sunE = sun; const q = new Float32Array(w*h*4); for (let i = 0; i < w*h; i++){ q[4*i] = px[3*i]; q[4*i+1] = px[3*i+1]; q[4*i+2] = px[3*i+2]; q[4*i+3] = 1; } this.sky = this.texture(w, h, 'RGBA16F', 'RGBA', 'FLOAT', q, { MIN_FILTER: 'LINEAR_MIPMAP_LINEAR', MAG_FILTER: 'LINEAR', WRAP_S: 'REPEAT' }); gl.generateMipmap(gl.TEXTURE_2D);
  }
  setSkins(S){
    const gl = this.gl, d = new Float32Array(640*4); this.skins = S; S.forEach((s, i) => d.set([...s.cool, s.tone[0], ...s.warm, s.tone[1], ...s.pale, KINDS[s.kind], s.patina, s.streak, s.blotch, s.rough, ...s.joint, ...(s.far && s.far[0] ? [-s.far[2]-.001, -s.far[3]] : [s.edge, s.draft])], i*20)); const b = gl.createBuffer(); gl.bindBuffer(gl.UNIFORM_BUFFER, b); gl.bufferData(gl.UNIFORM_BUFFER, d, gl.STATIC_DRAW); gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, b);
  }
  quadIndex(){ if (this.quads) return this.quads; const gl = this.gl, n = BATCH, e = new Uint16Array(n*6); for (let i = 0; i < n; i++) e.set([4*i, 4*i+1, 4*i+2, 4*i+2, 4*i+1, 4*i+3], 6*i); this.quads = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.quads); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, e, gl.STATIC_DRAW); return this.quads; }
  tileArray(W, index = this.quadIndex()){ return this.array('tile', [W], index).vao; }
  /* one level of the stones, from pack.py's file; yields now and then so that the page stays alive */
  *lay(store, head, level){
    const vaos = [], it = layTiles(store, level, head.groups.filter(g => g[14] === level), head.skins, (i, W) => { vaos[i] = this.tileArray(W); }); let r; while (!(r = it.next()).done) yield;
    for (const g of r.value){ let c = this.cells.get(g.parent); if (!c) this.cells.set(g.parent, c = { lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], levels: [[], [], []] }); g.vao = vaos[g.chunk]; for (let k = 0; k < 3; k++){ c.lo[k] = Math.min(c.lo[k], g.lo[k]); c.hi[k] = Math.max(c.hi[k], g.hi[k]); } g.back = g.cone > 0 ? Math.sqrt(1-g.cone*g.cone) : 2; c.levels[level].push(g); }
    if (level === 0) this.near = true;
  }
  /* what is not a tile: rock, ash, the veil, the columns */
  layRounds(store, head){
    const { o, q: fine } = LEVELS[0];                                                                        // on the lattice of the stones, but each counted from its own corner: Golgotha lies past the end of theirs
    for (const m of head.rounds){ const at = m.lo.map((t, i) => o[i]+fine*Math.floor((t-o[i])/fine)), q = roundMesh(store, m, head.skins.findIndex(s => s.name === m.skin && !s.joint[0] && !s.joint[1] && !(s.far && s.far[0])), fine, at); this.rounds.push({ vao: this.tileArray(q.W, q.I), n: q.I.length, o: at, lo: q.lo, hi: q.hi, layer: LAYERS[m.layer] }); }
    this.setPosts(store, head.columns);
  }
  setPosts(store, cols){
    const gl = this.gl; let total = cols.reduce((a, c) => a+c.n, 0), at = 0; const px = new Float32Array(12*total*4), S = n => this.skins.find(s => s.name === n) || this.skins[0];
    cols.forEach((c, i) => { const l = store('col'+i+'.l'), c1 = store('col'+i+'.c1'), c2 = store('col'+i+'.c2'), p = store('col'+i+'.p'), y = store('col'+i+'.y'), a = store('col'+i+'.a'), inst = new ArrayBuffer(c.n*24), F = new Float32Array(inst), B = new Uint8Array(inst);
      for (let k = 0; k < c.n; k++){ F.set([p[3*k], p[3*k+1], p[3*k+2], y[k]], 6*k); B.set(a.subarray(4*k, 4*k+4), 24*k+16); F[6*k+5] = at+k; for (let q = 0; q < 12; q++){ const h = q/4|0, u = k*3+h, e = 2**(l[4*u+q%4]/20-8), r = 2**((c1[u]-32)/20), b = 2**((c2[u]-32)/12); px.set([e*r, e*(1-.2126*r-.0722*b)/.7152, e*b, 1], ((at+k)*12+q)*4); } }
      const post = { ...c, inst: F, skin: S(c.mat), lv: c.levels.map(([nv, nf], q) => { const key = 'col'+i+'.'+q+'.', v = store(key+'v'), n = store(key+'n'), f = store(key+'f'), A = store(key+'a'), W = new ArrayBuffer(nv*12), I = new Int16Array(W), U = new Uint8Array(W); for (let k = 0; k < nv; k++){ I.set([v[3*k], v[3*k+1], v[3*k+2]], 6*k); U.set([n[3*k], n[3*k+1], n[3*k+2], 0, A[2*k], A[2*k+1]], 12*k+6); }
        const { vao, buf: [, dyn] } = this.array('post', [W, inst.byteLength], Uint16Array.from(f)); return { vao, dyn, n: nf*3, buf: new Float32Array(F.length), count: 0 }; }) }; this.posts.push(post); at += c.n; });
    this.probe = this.texture(12, total, 'RGBA32F', 'RGBA', 'FLOAT', px);
  }
  on(g){ return g.layer === 'base' || this.show[g.layer]; }
  /* a map of what the sun sees, over a sphere */
  map(k, size){
    const gl = this.gl, m = this.maps[k]; if (m && m.size === size) return; const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, k === 2 ? gl.DEPTH_COMPONENT24 : gl.DEPTH_COMPONENT16, size, size); for (const [a, b] of [['MIN_FILTER', 'LINEAR'], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE'], ['COMPARE_MODE', 'COMPARE_REF_TO_TEXTURE'], ['COMPARE_FUNC', 'LEQUAL']]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_'+a], gl[b]); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); this.maps[k] = { t, f, size, M: M4.create(), tx: 1 };                     // emptied at once: a browser would otherwise fill it with zeros by hand before anything reads it, a third of a second for a large one
  }
  shadow(k, size, c, r){
    const gl = this.gl; this.map(k, size); this.lone(k, c, r, PV => { const s = this.sun, L = this.pick(PV, null, 3, s), any = q => q[0].back > 1; this.tiles(L.filter(q => !any(q)), 'depth', { PV, bare: true }); const T = L.filter(any); this.tiles(T, 'depth', { PV }); gl.cullFace(gl.FRONT); gl.polygonOffset(-1.5, -2); this.tiles(T, 'depth', { PV }); gl.cullFace(gl.BACK); gl.polygonOffset(1.5, 2);                     // hewn rock and cloth have one side only, and shut out the light from either. Seen from behind they are set a little nearer to the sun, or it would shine in along their feet
      const p = this.P.postDepth; gl.useProgram(p.p); gl.uniformMatrix4fv(p.u.uPV, false, PV); for (const c of this.posts){ if (!this.on(c)) continue; const v = c.lv[k === 1 ? 1 : 2]; gl.uniform1f(p.u.uScale, c.h/32000*32767); gl.bindVertexArray(v.vao); this.fill(v, c.inst, c.n); gl.drawElementsInstanced(gl.TRIANGLES, v.n, gl.UNSIGNED_SHORT, 0, c.n); }
      if (this.life) this.life.shadow(k, PV); if (this.country && this.show.city) this.country.shadow(k, PV); });
  }
  /* set a map over a sphere and have something drawn into it */
  lone(k, c, r, draw){
    const gl = this.gl, m = this.maps[k], size = m.size, s = this.sun, D = 420, deep = Math.max(420, r*1.3), V = M4.create(), O = M4.create(), PV = M4.create(); M4.lookAt(V, [s[0]*D, s[1]*D, s[2]*D], [0, 0, 0], [0, 1, 0]);
    const tx = 2*r/size, q = [V[0]*c[0]+V[4]*c[1]+V[8]*c[2], V[1]*c[0]+V[5]*c[1]+V[9]*c[2], V[2]*c[0]+V[6]*c[1]+V[10]*c[2]+V[14]].map((v, i) => i < 2 ? Math.round(v/tx)*tx : v); M4.ortho(O, q[0]-r, q[0]+r, q[1]-r, q[1]+r, -q[2]-deep, -q[2]+deep); M4.mul(PV, O, V);
    gl.bindFramebuffer(gl.FRAMEBUFFER, m.f); gl.viewport(0, 0, size, size); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
    draw(PV); gl.disable(gl.POLYGON_OFFSET_FILL); const B = M4.create(); B.set([.5, 0, 0, 0, 0, .5, 0, 0, 0, 0, .5, 0, .5, .5, .5, 1]); M4.mul(m.M, B, PV); m.tx = tx;
  }
  fill(v, F, n){ const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, v.dyn); gl.bufferSubData(gl.ARRAY_BUFFER, 0, F, 0, n*6); v.count = n; }
  seen(PV, g){ let a = 63; for (let i = 0; i < 8; i++){ const x = i & 1 ? g.hi[0] : g.lo[0], y = i & 2 ? g.hi[1] : g.lo[1], z = i & 4 ? g.hi[2] : g.lo[2], X = PV[0]*x+PV[4]*y+PV[8]*z+PV[12], Y = PV[1]*x+PV[5]*y+PV[9]*z+PV[13], Z = PV[2]*x+PV[6]*y+PV[10]*z+PV[14], W = PV[3]*x+PV[7]*y+PV[11]*z+PV[15]; a &= (X < -W)|(X > W) << 1|(Y < -W) << 2|(Y > W) << 3|(Z < -W) << 4|(Z > W) << 5; if (!a) return true; } return false; }
  /* does any of it face the eye? every normal lies within a cone; the eye may be anywhere outside the box */
  faces(g, E){
    if (g.back > 1) return true; const N = g.N, x = (g.lo[0]+g.hi[0])/2-E[0], y = (g.lo[1]+g.hi[1])/2-E[1], z = (g.lo[2]+g.hi[2])/2-E[2], r = Math.hypot(g.hi[0]-g.lo[0], g.hi[1]-g.lo[1], g.hi[2]-g.lo[2])/2, d = Math.hypot(x, y, z);
    if (g.cone > .9995) return (E[0]-(N[0] > 0 ? g.lo[0] : g.hi[0]))*N[0]+(E[1]-(N[1] > 0 ? g.lo[1] : g.hi[1]))*N[1]+(E[2]-(N[2] > 0 ? g.lo[2] : g.hi[2]))*N[2] > -.01*r; if (d <= r) return true;
    const sb = r/d, cb = Math.sqrt(1-sb*sb), a = -(N[0]*x+N[1]*y+N[2]*z)/d; return a > -(g.back*cb+g.cone*sb)-.01;
  }
  /* what to draw, near things first. which: 0 what suits the distance, 1 the large faces, 3 those and the town. s: seen by the sun, not from E */
  pick(PV, E, which, s){
    const out = [], cells = []; for (const c of this.cells.values()){ if (!this.seen(PV, c)) continue; if (E){ const x = Math.max(c.lo[0]-E[0], 0, E[0]-c.hi[0]), y = Math.max(c.lo[1]-E[1], 0, E[1]-c.hi[1]), z = Math.max(c.lo[2]-E[2], 0, E[2]-c.hi[2]); c.z = Math.sqrt(x*x+y*y+z*z); } cells.push(c); } if (E) cells.sort((a, b) => a.z-b.z);
    for (const c of cells){ const near = !which && this.near && c.z < this.reach, L = c.levels[near ? 0 : 1]; const add = (g, n) => { if (this.on(g) && (s ? g.back > 1 || g.N[0]*s[0]+g.N[1]*s[1]+g.N[2]*s[2] > -g.back-.01 : this.faces(g, E)) && this.seen(PV, g)) out.push([g, n]); };
      for (const g of L) add(g, g.n); if (which !== 1) for (const g of c.levels[2]) add(g, E && c.z > this.fine ? g.big : g.n); }
    return out;
  }
  /* the house cut open: what is south of a plane through its middle and stands above its floor is let go, and the cut faces and the furniture come out */
  section(plane){ this.knife = plane || null; this.show.interior = this.show.section = !!plane; }
  /* runs that follow on from one another in one buffer go out as one, and those that do not as one call where the browser can */
  tiles(L, which, st){
    const gl = this.gl, many = this.many, C = this.counts, S = this.starts, flat = which === 'depth', own = m => this.knife && m.layer === 'sanct' ? 2 : 0; let calls = 0, tri = 0;
    const ready = (p, level, o = LEVELS[level].o) => { const q = LEVELS[level]; gl.uniform4f(p.u.uO, o[0]/1000, o[1]/1000, o[2]/1000, q.q/1000); gl.uniform1f(p.u.uUnit || null, q.s/1000); }, use = p => { if (flat){ gl.useProgram(p.p); gl.uniformMatrix4fv(p.u.uPV, false, st.PV); } else this.common(p, st); if (p.u.uKnife) gl.uniform4fv(p.u.uKnife, this.knife || [0, 0, 1, 1e4]); };
    for (const kind of [0, 1, 2]){ if (kind === 2 && !this.knife) break; const p = this.P[which+['', 'Cut', 'Knife'][kind]]; let set = -1, vao = null, n = 0, end = -1; const flush = () => { if (!n) return; if (many) many.multiDrawElementsWEBGL(gl.TRIANGLES, C, 0, gl.UNSIGNED_SHORT, S, 0, n); else for (let i = 0; i < n; i++) gl.drawElements(gl.TRIANGLES, C[i], gl.UNSIGNED_SHORT, S[i]); calls += many ? 1 : n; n = 0; };
      for (const [g, m] of L) if (m && (g.cut ? 1 : own(g)) === kind){ if (set < 0) use(p); if (g.vao !== vao || n > 4090){ flush(); gl.bindVertexArray(vao = g.vao); end = -1; } if (g.level !== set){ flush(); ready(p, set = g.level); end = -1; } if (g.from === end){ C[n-1] += m*6; } else { C[n] = m*6; S[n++] = g.from*12; } end = m === g.n ? g.from+m : -1; tri += m*2; } flush();
      if (kind !== 1 && !st.bare) for (const m of this.rounds) if (own(m) === kind && this.on(m) && this.seen(st.PV, m)){ const q = flat ? p : this.P[kind ? 'roundKnife' : 'round']; use(q); ready(q, 0, m.o); gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0); calls++; tri += m.n/3; } }
    return [calls, tri];
  }
  common(p, st){
    const gl = this.gl, u = p.u, T = (n, t, l, k = gl.TEXTURE_2D) => { if (!l) return; gl.activeTexture(gl.TEXTURE0+n); gl.bindTexture(k, t); gl.uniform1i(l, n); }, e = this.exposure, s = 2.7/45000; gl.useProgram(p.p); gl.uniformMatrix4fv(u.uPV || null, false, st.PV); gl.uniform3fv(u.uEye || null, st.eye); gl.uniform3fv(u.uSun || null, this.sun); gl.uniform3fv(u.uSunE || null, this.sunE);
    gl.uniform3f(u.uExp || null, e*.965*2**(.54*this.tint), e*2**(-.06*this.tint), e*1.055*2**(-.46*this.tint));                            // in the shade everything is lit by a blue sky, and an eye, like a phone, makes most of that good (Stage.judge)
    gl.uniform1f(u.uDither || null, st.dither || 0); gl.uniform1f(u.uRaw || null, st.raw ? 1 : 0); gl.uniform1f(u.uSoft || null, st.soft ? 1 : 0); if (u.uLift) gl.uniform3fv(u.uLift, this.show.roofs === false ? [.42, .58, .80] : [0, 0, 0]); gl.uniform3f(u.uHaze || null, .92, .92, .96); gl.uniform3f(u.uAir || null, s*.86, s, s*1.22);
    T(0, this.maps[0].t, u.uShA); T(1, this.maps[1].t, u.uShB); T(8, this.maps[2].t, u.uShC); if (u.uMC) gl.uniformMatrix4fv(u.uMC, false, this.maps[2].M); gl.uniform2f(u.uShFar || null, this.maps[2].tx, 1/this.maps[2].size); T(2, this.sky, u.uSky); T(3, this.film, u.uFilm, gl.TEXTURE_3D); T(4, this.noise, u.uNoise); T(13, this.grain, u.uGrain); T(6, st.raw ? this.dark : this.cube || this.dark, u.uSeen, gl.TEXTURE_CUBE_MAP); T(7, this.probe, u.uProbe); if (u.uMA) gl.uniformMatrix4fv(u.uMA, false, this.maps[0].M); if (u.uMB) gl.uniformMatrix4fv(u.uMB, false, this.maps[1].M); gl.uniform4f(u.uShPar || null, this.maps[0].tx, 1/this.maps[0].size, this.maps[1].tx, 1/this.maps[1].size);
    gl.uniform1f(u.uMirror || null, this.cube && !st.raw ? 1 : 0); if (this.cube) gl.uniform3fv(u.uSeenAt || null, this.cubeAt), gl.uniform1f(u.uSeenY || null, this.cubeY);
  }
  /* what stands about the court, seen once from the middle of it, for the gold to give back */
  /* Somewhere to draw that is smoothed as the page itself is. A driver builds a program over again for a picture that is not, so everything is drawn this way, and copied from here to where it is wanted. */
  smooth(w, h){
    const gl = this.gl, f = gl.createFramebuffer(), rb = [['RGBA8', 'COLOR_ATTACHMENT0'], ['DEPTH_COMPONENT24', 'DEPTH_ATTACHMENT']].map(([k, a]) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, this.samples, gl[k], w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl[a], gl.RENDERBUFFER, r); return r; });
    const to = g => { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, g); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, null); };
    let flat = null; const into = (t, x, y) => { if (!flat){ flat = { t: this.texture(w, h, 'RGBA8', 'RGBA', 'UNSIGNED_BYTE', null), f: gl.createFramebuffer() }; gl.bindFramebuffer(gl.FRAMEBUFFER, flat.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, flat.t, 0); } to(flat.f); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, flat.f); gl.bindTexture(gl.TEXTURE_2D, t); gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, x, y, 0, 0, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, null); };                      // samples may only be put together where they lie, so a corner of a larger sheet is reached in two steps
    return { f, to, into, free: () => { gl.deleteFramebuffer(f); for (const r of rb) gl.deleteRenderbuffer(r); if (flat){ gl.deleteFramebuffer(flat.f); gl.deleteTexture(flat.t); } } };
  }
  look(at, floor, size = 256){
    const gl = this.gl; if (!this.dark){ this.dark = gl.createTexture(); gl.bindTexture(gl.TEXTURE_CUBE_MAP, this.dark); for (let i = 0; i < 6; i++) gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X+i, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); }
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_CUBE_MAP, t); gl.texStorage2D(gl.TEXTURE_CUBE_MAP, Math.log2(size)+1, gl.RGBA8, size, size); const f = gl.createFramebuffer(), D = this.smooth(size, size);
    const P = M4.create(), V = M4.create(); M4.perspective(P, Math.PI/2, 1, .5, 12000); [[1, 0, 0, 0, -1, 0], [-1, 0, 0, 0, -1, 0], [0, 1, 0, 0, 0, 1], [0, -1, 0, 0, 0, -1], [0, 0, 1, 0, -1, 0], [0, 0, -1, 0, -1, 0]].forEach(([x, y, z, a, b, c], i) => { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X+i, t, 0); const PV = M4.create(), inv = M4.create(); M4.lookAt(V, at, [at[0]+x, at[1]+y, at[2]+z], [a, b, c]); M4.mul(PV, P, V); M4.invert(inv, PV); this.render({ eye: at, PV, inv, raw: true, target: D.f, w: size, h: size }); D.to(f); });
    gl.bindTexture(gl.TEXTURE_CUBE_MAP, t); gl.generateMipmap(gl.TEXTURE_CUBE_MAP); for (const [a, b] of [['MIN_FILTER', 'LINEAR_MIPMAP_LINEAR'], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE']]) gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl['TEXTURE_'+a], gl[b]); gl.deleteFramebuffer(f); D.free(); this.cube = t; this.cubeAt = at; this.cubeY = floor;
  }
  heavens(st){ const gl = this.gl; this.common(this.P.sky, st); gl.uniformMatrix4fv(this.P.sky.u.uInv, false, st.inv); gl.bindVertexArray(null); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  render(st){
    const gl = this.gl, E = st.eye, W = st.w || this.canvas.width, H = st.h || this.canvas.height; gl.bindFramebuffer(gl.FRAMEBUFFER, st.target || null); gl.viewport(0, 0, W, H); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); const wide = this.country && this.show.city; if (wide){ this.country.skyline(st); this.heavens(st); gl.clear(gl.DEPTH_BUFFER_BIT); }                           // the far hills have a depth of their own, so the sky has to go in behind them before that is thrown away
    const tall = st.raw ? 300 : st.tall || H*1.1; this.reach = Math.min(420, Math.max(60, tall/6))*this.detail*(st.raw ? 0 : 1); this.fine = Math.max(250, tall/3)*this.detail; let [n, tri] = this.tiles(this.pick(st.PV, E, 0), 'tile', st);
    const p = this.P.post; this.common(p, st); const near = st.raw ? 0 : tall; for (const c of this.posts){ if (!this.on(c)) continue; const F = c.inst, B = c.lv.map(v => { v.count = 0; return v; }), K = c.layer === 'sanct' && this.knife; for (let i = 0; i < c.n; i++){ const x = F[6*i], y = F[6*i+1], z = F[6*i+2]; if (K && x*K[0]+z*K[1] > K[2] || !this.seen(st.PV, { lo: [x-c.d, y, z-c.d], hi: [x+c.d, y+c.h, z+c.d] })) continue; const px = c.d*near/Math.max(1, Math.hypot(x-E[0], y+c.h*.7-E[1], z-E[2])), q = B[px > 55 ? 0 : px > 13 ? 1 : 2]; q.buf.set(F.subarray(6*i, 6*i+6), 6*q.count++); }
      const s = c.skin, u = p.u; gl.uniform1f(u.uScale, c.h/32000*32767); gl.uniform1f(u.uTall, c.h); gl.uniform1f(u.uWide, c.d); gl.uniform1f(u.uFlutes, c.flutes); gl.uniform1f(u.uGold, s.metal ? 1 : 0); gl.uniform3fv(u.uCool, s.cool); gl.uniform3fv(u.uWarm, s.warm); gl.uniform3fv(u.uPale, s.pale); gl.uniform2fv(u.uTone, s.tone); gl.uniform4f(u.uWear, s.patina, s.streak, s.blotch, s.rough);
      for (const v of B) if (v.count){ this.fill(v, v.buf, v.count); gl.bindVertexArray(v.vao); gl.drawElementsInstanced(gl.TRIANGLES, v.n, gl.UNSIGNED_SHORT, 0, v.count); n++; tri += v.n/3*v.count; } }
    if (this.life) tri += this.life.draw(st); if (wide) tri += this.country.draw(st); else this.heavens(st); this.stats = { groups: n, tri };
  }
}
