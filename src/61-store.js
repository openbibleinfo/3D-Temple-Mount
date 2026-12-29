/* =====================================================================
 *  61—the stones as they arrive: util/web/pack.py's columns of numbers,
 *  unpacked and set out as corners the graphics card can draw from.
 * ===================================================================== */

/* one file: a table of names, and a block of bytes they point into */
function openStore(buf, table){
  const byte = new Uint8Array(buf);
  return name => { const [kind, at, n] = table[name];
    if (kind === 'b') return byte.subarray(at, at+n);
    if (kind === 'd'){ const o = new Uint8Array(n); let p = 0; for (let i = 0; i < n; i++) o[i] = p = (p+byte[at+i]) & 255; return o; }
    if (kind === 'f') return new Float32Array(buf.slice(at, at+4*n));
    const o = new Int32Array(n); let p = 0; for (let i = 0; i < n; i++){ const z = byte[at+i] | byte[at+n+i] << 8, v = z & 1 ? -(z+1 >> 1) : z >> 1; o[i] = kind === 'D' ? (p = (p+v) << 16 >> 16) : v; } return o; };
}

const LIGHT_TOP = 12;                                            // the most light a corner can say it has
const LEVEL = new Float32Array(256).map((_, i) => Math.cbrt(2**(i/20-8)/LIGHT_TOP));
/* a level and a color -> three times ten bits, as cube roots */
const RED = [], GREEN = []; for (let i = 0; i < 64; i++) RED.push(2**((i-32)/20)); const BLUE = RED.map((_, i) => 2**((i-32)/12));
const TINT = new Float32Array(64*64*3); for (let r = 0; r < 64; r++) for (let b = 0; b < 64; b++){ const g = Math.max(.02, (1-.2126*RED[r]-.0722*BLUE[b])/.7152); TINT.set([Math.cbrt(RED[r])*1023, Math.cbrt(g)*1023, Math.cbrt(BLUE[b])*1023], (r*64+b)*3); }
const lightWord = (l, t) => { const e = LEVEL[l]; let r = e*TINT[t]+.5|0, g = e*TINT[t+1]+.5|0, b = e*TINT[t+2]+.5|0; if (r > 1023) r = 1023; if (g > 1023) g = 1023; if (b > 1023) b = 1023; return r | g << 10 | b << 20; };
const s10 = v => Math.round(v*511) & 1023;

/* The three levels: every stone of the platform; the same run together into large faces, for far
 * off; and the town. Each is set on a lattice of its own: where it begins and how fine it is (mm),
 * the unit its sizes are told in (mm), and how far a jointed face reaches into the joint. */
const LEVELS = [{ key: 'n', o: [-300000, -100000, -260000], q: 2, s: 2, lap: 3 }, { key: 'f', o: [-300000, -100000, -260000], q: 2, s: 8, lap: 10 }, { key: 'T', o: [-1500000, -200000, -1300000], q: 10, s: 10, lap: 0 }];
const BATCH = 16383;                                              // four-cornered things to a buffer: corners are counted in sixteen bits, and in WebGL 2 the last of those numbers, 65535, is not a corner but a full stop
const LAYERS = ['base', 'roofs', 'sanct', 'city', 'interior', 'section'];

/* Tiles, 24 bytes a corner:
 *   2 words  where it is on the level's lattice (x 19 bits, y 17, z 19), which corner (2), which skin (7)
 *   1 word   the size of the stone, and which way its length runs
 *   1 word   tone, hue, dirt, pick (for a far face: how large its stones are)
 *   1 word   light                  1 word   normal
 * Returns the groups, each a run of tiles in one cell that face much the same way. */
function* layTiles(store, level, groups, skins, put){
  const L = LEVELS[level], S = n => store(L.key+n), ox = S('ox'), oy = S('oy'), oz = S('oz'), ux = S('ux'), uy = S('uy'), uz = S('uz'), vx = S('vx'), vy = S('vy'), vz = S('vz'), K = S('k'), t = S('t'), h = S('h'), d = S('d'), l0 = S('l0'), l1 = S('l1'), l2 = S('l2'), l3 = S('l3'), c1 = S('c1'), c2 = S('c2'), pick = level === 1 ? S('p') : null;
  const N = K.length, wi = S('wi'), wx = S('wx'), wy = S('wy'), wz = S('wz'); let odd = 0, next = wi.length ? wi[0] & 65535 : -1;
  const jointed = skins.map(s => s.far[0] || s.joint[0] > 0 || s.joint[1] > 0), sized = skins.map(s => s.far[0]), out = []; let i = 0, pl = 0, W = null, at = 0, chunk = -1, room = 0;
  const X = [0, 0, 0, 0], Y = [0, 0, 0, 0], Z = [0, 0, 0, 0], Lw = [0, 0, 0, 0]; let seed = 7;
  for (const g of groups){ const n = g[0], unit = g[2], lo = [g[3], g[4], g[5]], q = unit/L.q, su = unit/L.s, O = L.o.map(v => v/unit), run = level < 2; let px = 0, py = 0, pz = 0, left = n;
    while (left){ if (!room){ if (W) put(chunk, W); chunk++; room = Math.min(BATCH, N-i); W = new Uint32Array(room*24); at = 0; }
      const m = Math.min(left, room); out.push({ chunk, from: at/24, n: m, big: Math.max(0, Math.min(m, g[15]-(n-left))), layer: LAYERS[g[1] >> 1], cut: g[1] & 1, level, parent: g[13], lo: lo.map(v => v*unit/1000), hi: [0, 1, 2].map(k => (lo[k]+g[6+k])*unit/1000), N: [g[9]/100, g[10]/100, g[11]/100], cone: g[12]/100 });
      for (let e = i+m; i < e; i++){
        px = px+ox[i] & 65535; py = py+oy[i] & 65535; pz = pz+oz[i] & 65535; const a = ux[i], b = uy[i], c = uz[i], p = vx[i], r = vy[i], s = vz[i], U = Math.sqrt(a*a+b*b+c*c)||1, V = Math.sqrt(p*p+r*r+s*s)||1, k = K[i]; let fx = 0, fy = 0, fz = 0, J = jointed[k] ? L.lap/unit : 0;
        if (i === next){ fx = wx[odd]; fy = wy[odd]; fz = wz[odd]; J = 0; odd++; next = odd < wi.length ? next+(wi[odd] & 65535) : -1; }
        const eu = J/U, ev = J/V, x = px+lo[0], y = py+lo[1], z = pz+lo[2];
        X[0] = x-a*eu-p*ev; Y[0] = y-b*eu-r*ev; Z[0] = z-c*eu-s*ev; X[1] = x+a*(1+eu)-p*ev; Y[1] = y+b*(1+eu)-r*ev; Z[1] = z+c*(1+eu)-s*ev; X[2] = x-a*eu+p*(1+ev); Y[2] = y-b*eu+r*(1+ev); Z[2] = z-c*eu+s*(1+ev); X[3] = x+a*(1+eu)+p*(1+ev)+fx; Y[3] = y+b*(1+eu)+r*(1+ev)+fy; Z[3] = z+c*(1+eu)+s*(1+ev)+fz;
        let nx = b*s-c*r, ny = c*p-a*s, nz = a*r-b*p; const nl = Math.sqrt(nx*nx+ny*ny+nz*nz)||1; nx /= nl; ny /= nl; nz /= nl;
        let tx, ty, tz; if (ny*ny < .98){ const w = Math.sqrt(nz*nz+nx*nx); tx = nz/w; ty = 0; tz = -nx/w; } else { const w = Math.sqrt(ny*ny+nx*nx); tx = ny/w; ty = -nx/w; tz = 0; }
        const co = (a*tx+b*ty+c*tz)/U, si = (a*(ny*tz-nz*ty)+b*(nz*tx-nx*tz)+c*(nx*ty-ny*tx))/U, ang = Math.round(Math.atan2(si, co)*10.18591636) & 63;
        const w2 = Math.min(8191, U*su+.5|0) | Math.min(8191, V*su+.5|0) << 13 | ang << 26, nw = s10(nx) | s10(ny) << 10 | s10(nz) << 20; seed = (Math.imul(seed, 1664525)+1013904223) >>> 0; const w3 = t[i]*8.226|0 | (h[i]*17) << 8 | (d[i]*17) << 16 | (sized[k] ? pick[i] : seed >>> 24) << 24, tint = (c1[i]*64+c2[i])*3;
        const e0 = l0[i]+pl & 255, e1 = l1[i]+e0 & 255, e2 = l2[i]+e0 & 255, e3 = l3[i]+e1+e2-e0 & 255; pl = e1; Lw[0] = lightWord(e0, tint); Lw[1] = lightWord(e1, tint); Lw[2] = lightWord(e2, tint); Lw[3] = lightWord(e3, tint);
        for (let j = 0; j < 4; j++){ const xi = (X[j]-O[0])*q+.5|0, yi = (Y[j]-O[1])*q+.5|0, zi = (Z[j]-O[2])*q+.5|0; W[at] = xi | yi << 19; W[at+1] = yi >>> 13 | zi << 4 | j << 23 | k << 25; W[at+2] = w2; W[at+3] = w3; W[at+4] = Lw[j]; W[at+5] = nw; at += 6; }
        if (run){ px += a; py += b; pz += c; } }
      left -= m; room -= m; }
    yield out.length; }
  if (W) put(chunk, W); return out;
}

/* what is round arrives as a mesh; it is drawn with the tiles' own program, each corner with a normal of its own */
function roundMesh(store, m, skin, lattice, origin){
  const v = store(m.name+'.v'), f = store(m.name+'.f'), a = store(m.name+'.a'), l = store(m.name+'.l'), c1 = store(m.name+'.c1'), c2 = store(m.name+'.c2'), n = m.n, P = new Float32Array(3*n), N = new Float32Array(3*n), I = new Uint32Array(f.length), W = new Uint32Array(6*n), q = 1/lattice;
  for (let i = 0; i < 3*n; i++) P[i] = (v[i]+32768)*m.step+m.lo[i%3]; for (let i = 0; i < f.length; i++) I[i] = f[i] & 65535;
  for (let i = 0; i < I.length; i += 3){ const a = 3*I[i], b = 3*I[i+1], c = 3*I[i+2], ux = P[b]-P[a], uy = P[b+1]-P[a+1], uz = P[b+2]-P[a+2], vx = P[c]-P[a], vy = P[c+1]-P[a+1], vz = P[c+2]-P[a+2], x = uy*vz-uz*vy, y = uz*vx-ux*vz, z = ux*vy-uy*vx; for (const k of [a, b, c]){ N[k] += x; N[k+1] += y; N[k+2] += z; } }
  for (let i = 0; i < n; i++){ const k = 3*i, L = Math.hypot(N[k], N[k+1], N[k+2])||1, x = (P[k]-origin[0])*q+.5|0, y = (P[k+1]-origin[1])*q+.5|0, z = (P[k+2]-origin[2])*q+.5|0; W.set([x | y << 19, (y >>> 13 | z << 4 | skin << 25) >>> 0, 0, (a[4*i] | a[4*i+1] << 8 | a[4*i+2] << 16 | a[4*i+3] << 24) >>> 0, lightWord(l[i], (c1[i]*64+c2[i])*3), s10(N[k]/L) | s10(N[k+1]/L) << 10 | s10(N[k+2]/L) << 20], 6*i); }
  let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < 3*n; i++){ lo[i%3] = Math.min(lo[i%3], P[i]/1000); hi[i%3] = Math.max(hi[i%3], P[i]/1000); } return { W, I, lo, hi };
}

/* deflate, for a browser too old to have it built in (RFC 1951; util/web/pack.py wraps it as zlib does) */
function inflateHere(src){
  let p = 2, bit = 0, hold = 0, out = new Uint8Array(src.length*4), o = 0; const need = n => { while (bit < n){ hold |= src[p++] << bit; bit += 8; } }, bits = n => { if (!n) return 0; need(n); const v = hold & (1 << n)-1; hold >>>= n; bit -= n; return v; };
  const tree = len => { const c = new Uint16Array(16), f = new Uint16Array(16), s = new Uint16Array(len.length); for (const l of len) c[l]++; c[0] = 0; for (let i = 1; i < 16; i++) f[i] = f[i-1]+c[i-1]; for (let i = 0; i < len.length; i++) if (len[i]) s[f[len[i]]++] = i; return { c, s }; };
  const sym = t => { let code = 0, first = 0, index = 0; for (let l = 1; l < 16; l++){ need(1); code |= hold & 1; hold >>>= 1; bit--; const n = t.c[l]; if (code-n < first) return t.s[index+code-first]; index += n; first = first+n << 1; code <<= 1; } throw new Error('bad data'); };
  const LB = [3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258], LX = [0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0], DB = [1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577], DX = [0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13], OR = [16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];
  const room = n => { if (o+n > out.length){ const q = new Uint8Array(Math.max(out.length*2, o+n)); q.set(out); out = q; } };
  for (let last = 0; !last;){ last = bits(1); const kind = bits(2);
    if (kind === 0){ hold = bit = 0; const n = src[p] | src[p+1] << 8; p += 4; room(n); out.set(src.subarray(p, p+n), o); o += n; p += n; continue; }
    let L, D; if (kind === 1){ const l = new Uint8Array(288).fill(8); l.fill(9, 144, 256); l.fill(7, 256, 280); L = tree(l); D = tree(new Uint8Array(30).fill(5)); }
    else { const nl = bits(5)+257, nd = bits(5)+1, nc = bits(4)+4, c = new Uint8Array(19); for (let i = 0; i < nc; i++) c[OR[i]] = bits(3); const t = tree(c), l = new Uint8Array(nl+nd); for (let i = 0; i < nl+nd;){ const s = sym(t); if (s < 16) l[i++] = s; else { const v = s === 16 ? l[i-1] : 0; let n = s === 16 ? 3+bits(2) : s === 17 ? 3+bits(3) : 11+bits(7); while (n--) l[i++] = v; } } L = tree(l.subarray(0, nl)); D = tree(l.subarray(nl)); }
    for (;;){ const s = sym(L); if (s < 256){ room(1); out[o++] = s; } else if (s === 256) break; else { const n = LB[s-257]+bits(LX[s-257]), e = sym(D), d = DB[e]+bits(DX[e]); room(n); for (let i = 0; i < n; i++, o++) out[o] = out[o-d]; } } }
  return out.slice(0, o).buffer;
}
async function inflate(u8){
  if (typeof DecompressionStream === 'function') try { return await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer(); } catch (e) { /* as below */ }
  return inflateHere(u8);
}
