/* =====================================================================
 *  55—the sacred precinct
 *
 *  Everything here is built in the precinct's own frame: origin at the
 *  northwest corner of the 500-cubit square, local +X east, +Z south,
 *  rotated 4.223° from the Herodian walls because the old square was
 *  set out parallel to the eastern wall.
 *
 *  Local distances are written cu(<cubits>) throughout so that every
 *  number can be checked against Middot.
 * ===================================================================== */
'use strict';

/* the courts, as one rectangle: the Azarah plus the Court of the Women */
const CT = { x0:cu(AZ.x0), x1:cu(CW.x1), z0:cu(AZ.z0), z1:cu(AZ.z1) };
const STEP_RUN = 12*cu(0.5);          // 3.15 m—the twelve steps of the Chel
/* Half the thickness of the courts' wall. Everything outside the courts is set
   out from the wall's FACE, not from the center line CT gives, or it ends up
   buried three cubits deep in the masonry. */
const CT_FACE  = cu(3);
/* The twelve steps from the Court of the Priests up to the porch, Middot 3:6.
   Taken from where they are actually built: their head is at the front face of
   the foundation, three cubits east of the porch itself, not at the porch. */
const PORCH_STEP_W = cu(EW.templeE+3), PORCH_STEP_E = PORCH_STEP_W + 12*cu(1);
const CHEL_W   = cu(10);              // 5.25 m
/* Middot 2:3 has the Soreg, then the Chel ten cubits broad, then the twelve
   steps. So the fence stands ten cubits clear of the FOOT of the steps, which
   is measured from the wall's face like everything else out here. */
const SOREG_OFF = CT_FACE + STEP_RUN + CHEL_W;   // 9.98 m from the center line

/* The flight inside each Azarah gatehouse: twenty treads of half a cubit,
   starting at the wall's inner face. `AZ_WELL` is how far the hole in the
   Azarah's floor has to reach from the wall's CENTER LINE, which is what the
   floor is set out from—the flight's run plus the half-thickness in front of
   it. Derived and not written down, because the two have already come apart
   once: the run was shortened from fourteen cubits to ten and the well was left
   at fourteen, which left a cubit of open hole beyond the top tread. */
const AZ_FLIGHT_N = 20, AZ_TREAD = cu(0.5);
const AZ_RUN  = AZ_FLIGHT_N * AZ_TREAD;
const AZ_WELL = CT_FACE + AZ_RUN;
const AZ_WELL_HALF = cu(5) + 0.35;    // the flight is ten cubits wide, the hole a little more

const AZ_GATE_X = [cu(AZ.x0+43), cu(AZ.x0+88), cu(AZ.x0+138)];   // three north, three south
const CW_GATE_X = cu((CW.x0+CW.x1)/2);
const AXIS = cu(AXIS_Z);

/* ------------------------------------------------------------------ *
 *  HOW A GUARD GETS UP. Priests kept watch in rooms over the gates (Tamid 1:1;
 *  Middot 1:5, "an upper room was built over it, where the priests kept watch
 *  above and the Levites below"), and Josephus has the gates of the courts as
 *  towers with rooms in them, over forty cubits high (War 5.203). Nobody says
 *  how they were reached. Here the courts' walls, six cubits through, carry a
 *  walk between two parapets; a stair climbs to it inside the court on the
 *  north and another on the south, in the Azarah and in the Court of the Women;
 *  and the walk goes in at one end of each upper room and out at the other.
 * ------------------------------------------------------------------ */
const WALK = { drop:0.98, para:0.50 };             // the parapet's height and thickness
const AZ_TOP = ESP+cu(40), CW_TOP = ESP+cu(30);    // the wall heads
const AZ_WALK = AZ_TOP-WALK.drop, CW_WALK = CW_TOP-WALK.drop;

/* THE TEN GATEHOUSES, and no two alike. `half` is half the breadth and `out`
   how far the faces stand from the wall's center line, in cubits; `up` the
   height of the upper room and `para` of the parapet on its roof, in meters;
   `lights` how many windows a long side has, their width and height; `hatch` or
   `stairhead` where one comes out on the roof, as a fraction of the half-breadth
   and the half-depth. */
const GATEHOUSES = (()=>{
  const sill = LEV.women, gate = {ow:cu(10), head:sill+cu(20), out:7};
  const az = (i,side,o) => ({...gate, id:side+(i+1), x:AZ_GATE_X[i], z:side==='N'?CT.z0:CT.z1,
    along:'x', inward:side==='N'?1:-1, walk:AZ_WALK, ...o});
  const cw = (side,o) => ({...gate, id:'C'+side, x:CW_GATE_X, z:side==='N'?CT.z0:CT.z1,
    along:'x', inward:side==='N'?1:-1, walk:CW_WALK, ...o});
  return [
    az(0,'N',{half:11, up:5.3, para:1.25, lights:[3,0.9,1.6], hatch:[-0.55,0.20]}),
    az(1,'N',{half:12, up:6.0, para:0.80, lights:[4,0.8,1.7], stairhead:[0.50,-0.10,1]}),
    az(2,'N',{half:11, up:5.6, para:1.05, lights:[2,1.1,1.9], hatch:[0.50,0.25]}),
    az(0,'S',{half:11, up:5.8, para:0.85, lights:[2,1.0,1.8]}),
    az(1,'S',{half:12, up:5.4, para:1.20, lights:[4,0.8,1.5], hatch:[0.35,-0.30]}),
    az(2,'S',{half:11, up:6.1, para:0.95, lights:[3,1.0,1.9], stairhead:[-0.50,0.15,1]}),
    cw('N',{half:11, up:5.2, para:1.10, lights:[3,0.9,1.7], stairhead:[0.52,0.10,1]}),
    cw('S',{half:11, up:5.7, para:0.80, lights:[2,1.1,1.7], hatch:[-0.50,-0.25]}),
    {id:'E', x:CT.x1, z:AXIS, along:'z', inward:-1, ow:cu(14), head:sill+cu(26), out:7, walk:CW_WALK,
      half:14, up:7.6, para:1.15, lights:[4,0.9,1.9], hatch:[0.55,0.15]},
    {id:'Nicanor', x:cu(AZ.x1), z:AXIS, along:'z', inward:-1, ow:cu(10), head:AZ_WALK-0.5, out:4, walk:AZ_WALK,
      half:13, up:6.23, para:0.95, lights:[3,1.0,1.8], hatch:[-0.40,0]},
  ];
})();

/* THE FOUR STAIRS TO THE WALK, against the inner faces of the north and south
   walls. `foot` and `head` are where the first and last risers stand; they climb
   west, and `land` is the far side of the landing at the head. In the Azarah
   the only clear length is east of the last gate, from the Court of Israel to
   that gate's own tower; in the Court of the Women it is the outer wall of the
   two eastern corner courts, which stand open to the sky. */
const WALL_STAIRS = [1,-1].flatMap(sg=>{
  const z = sg>0 ? CT.z0+CT_FACE : CT.z1-CT_FACE;
  return [ {z, sg, w:2.0, foot:cu(AZ.x1-5),  head:cu(AZ.x0+151), land:cu(AZ.x0+149), y0:LEV.israel, y1:AZ_WALK},
           {z, sg, w:2.0, foot:cu(CW.x1-5),  head:cu(CW.x1-36),  land:cu(CW.x1-39),  y0:LEV.women,  y1:CW_WALK} ];
});
/* and the flight along the wall's own head from the lower walk to the higher */
const WALK_FLIGHT = { n:26, tread:0.28, w:cu(6)-2*WALK.para, from:cu(AZ.x1)+CT_FACE };

function inPrecinct(B, fn){
  B.pushT(SQ_NW[0], 0, SQ_NW[1]);
  B.pushRotY(PRECINCT_ROT);
  fn();
  B.pop(); B.pop();
}

/* =====================================================================
 *  the Soreg, the Chel, and the twelve steps
 * ===================================================================== */
function buildSoregAndChel(B){
  inPrecinct(B,()=>{

    /* ---- the Soreg: a lattice ten handbreadths high, with thirteen
       breaches, and the Greek and Latin notices beside them ---------- */
    B.part('soreg',{name:INFO.soreg.n, key:'soreg',
                    at:[0,0,0], atLocal:[CT.x1+SOREG_OFF, 1.4, AXIS]},()=>{
      const h = 10*HB;                                   // 0.875 m
      const o = SOREG_OFF;
      const R = [[CT.x0-o,CT.z0-o],[CT.x1+o,CT.z0-o],[CT.x1+o,CT.z1+o],[CT.x0-o,CT.z1+o]];
      /* thirteen gaps, spaced round the circuit */
      const perim = 2*((R[1][0]-R[0][0]) + (R[2][1]-R[1][1]));
      const gaps = [];
      for(let i=0;i<13;i++) gaps.push(perim*(i+0.5)/13);
      let run = 0;
      for(let s=0;s<4;s++){
        const a=R[s], b=R[(s+1)%4];
        const L=Math.hypot(b[0]-a[0], b[1]-a[1]);
        const ops = gaps.filter(g=>g>run+2 && g<run+L-2).map(g=>({at:g-run, w:3.2, h:h}));
        wallOpen(B,'lattice','base',{from:a,to:b,y0:ESP+0.24,y1:ESP+h,
          thick:0.16, uv:1/1.6, ao:1, openings:ops, top:false});
        /* the stone curb it stands on */
        B.wall('ashlarFine','base',{from:a,to:b,y0:ESP,y1:ESP+0.24,thick:0.6,
          uv:0.5, caps:false, ao:0.9});
        /* posts */
        const nP = Math.round(L/3.2);
        for(let i=0;i<=nP;i++){
          const t=i/nP;
          B.box('ashlarFine','base',{x:lerp(a[0],b[0],t), z:lerp(a[1],b[1],t),
            y:ESP+0.24, sx:0.34, sy:h+0.14, sz:0.34, uv:1.2, ao:1, skip:'B'});
        }
        /* a notice at each breach: "no foreigner is to enter within" */
        for(const g of ops){
          const p=[lerp(a[0],b[0],(g.at+2.4)/L), lerp(a[1],b[1],(g.at+2.4)/L)];
          B.box('ashlarFine','base',{x:p[0],z:p[1],y:ESP+0.24,sx:0.9,sy:1.35,sz:0.28,
            uv:1.1, ao:1, skip:'B'});
        }
        run += L;
      }
    });

    /* ---- the Chel, ten cubits broad, and the twelve steps ---------- */
    B.part('chel',{name:INFO.chel.n, key:'chel',
                   atLocal:[CT.x1+STEP_RUN+2, 1.0, AXIS]},()=>{
      /* the terrace itself */
      B.frame('paving','base',{
        x:(CT.x0+CT.x1)/2, z:(CT.z0+CT.z1)/2,
        sx:(CT.x1-CT.x0)+2*(CT_FACE+STEP_RUN+CHEL_W),
        sz:(CT.z1-CT.z0)+2*(CT_FACE+STEP_RUN+CHEL_W),
        ix:(CT.x1-CT.x0), iz:(CT.z1-CT.z0), y:ESP+0.10, uv:1/6.4, ao:1 });

      /* THE TWELVE STEPS, as concentric rings and not as four flights.
         Four straight flights, each made wide enough to reach the corners,
         run THROUGH each other where they meet: two sets of treads at
         different heights crossing at right angles, which is the little
         stair to nowhere that stood at every corner. Rings mitre.

         And they are set out from the OUTER FACE of the courts' wall, not
         from its center line. Measured from the center, the top six steps
         were buried in the six-cubit thickness of the wall, so the flight
         arrived at the face only half-way up and every gate opened a cubit
         and a half above the last tread anyone could stand on. */
      const rise=cu(0.5), tread=cu(0.5), n=12;
      const iX0=CT.x0-CT_FACE, iX1=CT.x1+CT_FACE;
      const iZ0=CT.z0-CT_FACE, iZ1=CT.z1+CT_FACE;
      for(let k=0;k<n;k++){
        /* counting from the bottom: the lowest tread is the widest and the
           shortest, and each ring above reaches back over the one below so
           that no riser shows a gap */
        const out = (n-k)*tread, sy = rise*(k+1);
        const X0=iX0-out, X1=iX1+out, Z0=iZ0-out, Z1=iZ1+out;
        const sh = lerp(0.80, 1, k/(n-1));
        for(const [bx,bz,bsx,bsz] of [
              [(X0+X1)/2,   (Z0+iZ0)/2,  X1-X0,    iZ0-Z0],
              [(X0+X1)/2,   (iZ1+Z1)/2,  X1-X0,    Z1-iZ1],
              [(X0+iX0)/2,  (iZ0+iZ1)/2, iX0-X0,   iZ1-iZ0],
              [(iX1+X1)/2,  (iZ0+iZ1)/2, X1-iX1,   iZ1-iZ0]])
          B.box('paving','base',{x:bx, z:bz, y:ESP, sx:bsx, sy, sz:bsz,
                                 uv:0.7, ao:sh, aoTop:lerp(0.86,1,k/(n-1)),
                                 skip:'B'});
      }
    });
  });
}

/* =====================================================================
 *  the walls of the courts, and their ten gates
 * ===================================================================== */
/* A WALL WITH OPENINGS AT ANY HEIGHT, one over another if need be, which is
   what `wallOpen` cannot do: `holes` are {at, w, y0, y1}, `at` from the `from`
   end. What is left under a window has a top. */
function pierced(B,mat,layer,o){
  const {from:[ax,az], to:[bx,bz], holes, ...rest} = o;
  const len=Math.hypot(bx-ax,bz-az), P=t=>[lerp(ax,bx,t/len), lerp(az,bz,t/len)];
  const cuts=[0,len, ...holes.flatMap(h=>[h.at-h.w/2, h.at+h.w/2])].sort((p,q)=>p-q);
  for(let i=1;i<cuts.length;i++){
    const a=cuts[i-1], b=cuts[i], m=(a+b)/2;
    if(b-a < 1e-6) continue;
    let y=o.y0;
    const solid=(lo,hi)=>{ if(hi-lo > 1e-6) B.wall(mat,layer,{...rest, from:P(a), to:P(b), y0:lo, y1:hi,
      uStart:a+(o.uStart||0), top:hi<o.y1 ? true : o.top}); };
    for(const h of holes.filter(h=>Math.abs(h.at-m)<h.w/2).sort((p,q)=>p.y0-q.y0)){
      solid(y,h.y0); y=Math.max(y,h.y1); }
    solid(y,o.y1);
  }
}

/* ------------------------------------------------------------------ *
 *  THE PARAPETS OF A WALK. They follow the OUTLINE of everything at one level
 *  taken together, walls that meet and the landings where a stair comes up, so
 *  no corner has to be thought about twice. Rectangles are [x0,x1,z0,z1].
 *  `over` is what stands on the walk and takes the parapet's place, a gatehouse
 *  or a taller wall; `gaps` are lengths of edge left open for a stair; `through`
 *  is a gateway higher than the walk, which has no paving hanging across it.
 *  Runs along x own the corners and runs along z butt against them. `outer`,
 *  `turn` (1 at an outside corner, -1 at an inside one) and `open` are for the
 *  stills, which miter the coping.
 * ------------------------------------------------------------------ */
function wallWalk(B,{walk, rects, over, gaps, through=[]}){
  const p=WALK.para, crown=0.14, lip=0.07, belt=0.12, all=rects.concat(over);
  const inside=(x,z)=>all.some(r=>r[0]<=x && x<=r[1] && r[2]<=z && z<=r[3]);
  const edges=new Map(), key=(side,at)=>side+at.toFixed(3);
  for(const [x0,x1,z0,z1] of rects)
    for(const [side,at,lo,hi,out] of [['W',x0,z0,z1,-1],['E',x1,z0,z1,1],['N',z0,x0,x1,-1],['S',z1,x0,x1,1]]){
      const X = side==='N'||side==='S', skip=gaps.filter(g=>g.side===side && Math.abs(g.at-at)<1e-6);
      const cuts=[lo,hi, ...all.flatMap(r=>X?r.slice(0,2):r.slice(2)), ...skip.flatMap(g=>[g.lo,g.hi])]
        .filter(v=>v>=lo && v<=hi).sort((a,b)=>a-b);
      for(let i=1;i<cuts.length;i++){
        const a=cuts[i-1], b=cuts[i], m=(a+b)/2, q=at+out*0.05;
        if(b-a<1e-6 || (X?inside(m,q):inside(q,m)) || skip.some(g=>g.lo<=m && m<=g.hi)) continue;
        const k=key(side,at), e=edges.get(k) || {side,at,out,X,runs:[]};
        edges.set(k,e);
        const last=e.runs[e.runs.length-1];
        if(last && Math.abs(last[1]-a)<1e-6) last[1]=b; else e.runs.push([a,b]);
      }
    }
  const either=(r,h)=>h[0]>=r[1] || h[1]<=r[0] || h[2]>=r[3] || h[3]<=r[2] ? [r]
    : r[1]-r[0] > r[3]-r[2] ? [[r[0],h[0],r[2],r[3]], [h[1],r[1],r[2],r[3]]] : [[r[0],r[1],r[2],h[2]], [r[0],r[1],h[3],r[3]]];
  for(const [x0,x1,z0,z1] of through.reduce((a,h)=>a.flatMap(r=>either(r,h)), rects))
    B.poly('paving','base',[[x0,z0],[x1,z0],[x1,z1],[x0,z1]], walk, 1/5, 1);
  const ends=gaps.flatMap(g=>[g.lo,g.hi].map(v=>g.side==='N'||g.side==='S'?[v,g.at]:[g.at,v]));
  for(const {at,out,X,runs} of edges.values()) for(const [a,b] of runs.sort((p,q)=>p[0]-q[0])){
    const pt=(s,d)=>X?[s,at+out*d]:[at+out*d,s];
    const open=[a,b].map(v=>ends.some(e=>Math.hypot(e[0]-pt(v,0)[0], e[1]-pt(v,0)[1])<1e-3));
    const turn=[[a,-1],[b,1]].map(([v,w],i)=>open[i] ? 0
      : !inside(...pt(v+w*0.05,-0.05)) ? 1 : inside(...pt(v+w*0.05,0.05)) ? -1 : 0);
    /* how far a course laid `d` proud of the face runs past the end of the face */
    const past=(t,w,d,own)=> t===0 ? 0 : X===own ? (t>0 ? d : w+d) : (t>0 ? -w-d : -d);
    const span=(w,d)=>[a-past(turn[0],w,d,true), b+past(turn[1],w,d,true)];
    const body=span(p,0), cap=span(p,lip), mid=-p/2;
    if(body[1]-body[0] > 0.02)
      B.wall('ashlarFine','base',{as:'parapet', from:pt(body[0],mid), to:pt(body[1],mid), y0:walk,
        y1:walk+WALK.drop-crown, thick:p, uv:1/4.8, uStart:body[0], ao:1, top:false,
        outer:[pt(a,0),pt(b,0)], turn, open, out, crown});
    if(cap[1]-cap[0] > 0.02)
      B.wall('ashlarFine','base',{as:'drawn', from:pt(cap[0],mid), to:pt(cap[1],mid),
        y0:walk+WALK.drop-crown, y1:walk+WALK.drop, thick:p+2*lip, uv:1/4.8, ao:1});
    /* and a string course at the level of the walk */
    const f = X ? [a-(turn[0]>0?belt:0), b+(turn[1]>0?belt:0)] : [a+(turn[0]<0?belt:0), b-(turn[1]<0?belt:0)];
    B.wall('ashlarFine','base',{as:'drawn', from:pt(f[0],belt/2-0.02), to:pt(f[1],belt/2-0.02),
      y0:walk-0.16, y1:walk+0.14, thick:belt+0.04, uv:1/4.8, ao:1});
  }
}

/* A STAIR UP TO THE WALK, a solid flight against the inner face of the wall,
   with a low curb on the open side, low enough that the treads are seen from
   above. The landing at its head is part of the walk and is railed with it. */
function wallStair(B,s){
  const rise0=s.y1-s.y0, n=Math.round(rise0/0.2), rise=rise0/n, run=s.foot-s.head, tread=run/n;
  const rail=0.36, zc=s.z+s.sg*(s.w-0.06)/2, ground=s.y0-0.6;
  /* the masonry under the treads, a hand's breadth inside the parapet's face */
  B.wall('ashlarFine','base',{from:[s.foot,zc], to:[s.head,zc], y0:ground, y1:s.y0-0.15, y1b:s.y1-0.15,
    thick:s.w-0.06, uv:1/9.6, ao:1, grad:0.1, top:false});
  for(let i=0;i<n;i++)
    B.box('paving','base',{x:s.foot-(i+0.5)*tread, z:s.z+s.sg*(s.w-rail+0.04)/2, y:s.y0+rise*(i+1)-0.5,
      sx:tread, sy:0.5, sz:s.w-rail+0.04, uv:0.4, ao:lerp(0.86,1,i/n), aoTop:1, skip:'B'});
  B.wall('ashlarFine','base',{from:[s.foot,s.z+s.sg*(s.w-rail/2)], to:[s.head,s.z+s.sg*(s.w-rail/2)],
    y0:s.y0-0.4, y0b:s.y1-0.4, y1:s.y0+rise+0.34, y1b:s.y1+0.34, thick:rail, uv:1/4.8, ao:1});
  B.box('ashlarFine','base',{x:(s.head+s.land)/2, z:s.z+s.sg*s.w/2, y:ground, sx:s.head-s.land,
    sy:s.y1-ground, sz:s.w, uv:1/9.6, ao:1, grad:0.1, skip:'BT'});
}

/* ------------------------------------------------------------------ *
 *  A GATEHOUSE: a tower through which the gate passes, standing on the ground
 *  on both sides of the wall, with a room over the gateway. It is drawn in the
 *  wall's own terms, `s` along it and `d` across.
 * ------------------------------------------------------------------ */
function gatehouse(B,g){
  const aX = g.along==='x', H=g.ow/2, W=cu(g.half), D=cu(g.out), top=g.walk+g.up;
  const at=(s,d)=>aX ? [g.x+s,g.z+d] : [g.x+d,g.z+s];
  const block=(s0,s1,d0,d1)=>{ const [x,z]=at((s0+s1)/2,(d0+d1)/2), a=s1-s0, b=d1-d0;
    return {x,z, sx:aX?a:b, sz:aX?b:a}; };
  /* The same 1/9.6 the court walls are built at. A gatehouse and a pair of jambs
     given a scale of their own put masonry three times finer immediately beside
     the wall they are bonded into, and the join reads as a change of material. */
  const wall = {uv:1/9.6, ao:1};
  const T=D-CT_FACE, t=Math.min(cu(2),D-cu(2.5)), sill=g.walk+g.up*0.40, [nL,wL,hL]=g.lights;
  const lights=[];
  for(let i=0;i<nL;i++) lights.push({at:W+((i+0.5)/nL-0.5)*(2*W-1.4), w:wL, y0:sill+(g.head>g.walk?1.1:0), y1:sill+(g.head>g.walk?1.1:0)+hL});

  for(const sg of [-1,1]){
    const foot = sg===g.inward ? (g.id==='Nicanor' ? LEV.israel-0.6 : LEV.women) : g.id==='Nicanor' ? LEV.women : ESP;
    /* THE GROUND FLOOR, solid from the courts' wall out to the tower's face. The
       opening goes right down, because what fills it is the steps outside or the
       flight within, and a sill would be a step of three meters. */
    pierced(B,'ashlarFine','base',{...wall, from:at(-W,sg*(CT_FACE+T/2)), to:at(W,sg*(CT_FACE+T/2)),
      y0:foot, y1:g.walk, thick:T, grad:0.12, top:false,
      holes:[{at:W, w:g.ow, y0:foot, y1:Math.min(g.head,g.walk)}]});
    /* and the upper room's long walls */
    pierced(B,'ashlarFine','base',{...wall, from:at(-W,sg*(D-t/2)), to:at(W,sg*(D-t/2)),
      y0:g.walk, y1:top, thick:t, top:false,
      holes:[...lights, ...(g.head>g.walk ? [{at:W, w:g.ow, y0:g.walk, y1:g.head}] : [])]});
    for(const l of lights){                        // a sill under each light, a hood over it
      const s=l.at-W, d=sg*(D+0.02);
      B.box('ashlarFine','base',{...block(s-l.w/2-0.16, s+l.w/2+0.16, Math.min(d,d+sg*0.11), Math.max(d,d+sg*0.11)),
        y:l.y0-0.15, sy:0.15, uv:0.5, ao:1});
      B.box('ashlarFine','base',{...block(s-l.w/2-0.22, s+l.w/2+0.22, Math.min(d,d+sg*0.09), Math.max(d,d+sg*0.09)),
        y:l.y1, sy:0.2, uv:0.5, ao:1});
    }
  }
  /* THE TWO ENDS, where the walk goes in at a door and out at another */
  const door={w:1.15, h:2.25};
  for(const e of [-1,1]){
    pierced(B,'ashlarFine','base',{...wall, from:at(e*(W-t/2),-(D-t)), to:at(e*(W-t/2),D-t), y0:g.walk,
      y1:top, thick:t, top:false, holes:[{at:D-t, w:door.w, y0:g.walk, y1:g.walk+door.h}]});
    const f=e*(W+0.02), o=e*(W+0.13);
    B.box('ashlarFine','base',{...block(Math.min(f,o),Math.max(f,o),-door.w/2-0.28,door.w/2+0.28),
      y:g.walk+door.h, sy:0.28, uv:0.5, ao:1});
    B.box('paving','base',{...block(e>0?W-t:-W-0.12, e>0?W+0.12:-(W-t), -door.w/2-0.1, door.w/2+0.1),
      y:g.walk-0.1, sy:0.16, uv:0.5, ao:1});
  }
  /* the dark of the room, just inside its walls and clear of the gateway */
  const dark=(s0,s1,y0)=>B.box('shadow','base',{...block(s0,s1,-(D-t)+0.02,D-t-0.02), y:y0, sy:top-y0, uv:0.4, ao:0.07});
  if(g.head > g.walk){
    dark(-(W-t)+0.02, -H-0.3, g.walk+0.07); dark(H+0.3, W-t-0.02, g.walk+0.07); dark(-H-0.3, H+0.3, g.head+0.05);
  } else dark(-(W-t)+0.02, W-t-0.02, g.walk+0.07);

  /* the roof, behind a parapet set back on its cornice, and the way out on it */
  const c=at(0,0), roof={x:c[0], z:c[1], y:top, sx:aX?2*W:2*D, sz:aX?2*D:2*W};
  B.slabRoof('paving','roofs',{...roof, t:0.55, cornice:0.55, set:0.5, parapet:g.para, uv:0.3});
  const up=top+0.55, on=(f)=>at(f[0]*(W-1.6), f[1]*(D-1.4));
  if(g.hatch){
    const [x,z]=on(g.hatch);
    B.box('ashlarFine','roofs',{x,z,y:up,sx:aX?1.5:1.3,sy:0.34,sz:aX?1.3:1.5,uv:0.5,ao:1,skip:'B'});
    B.box('cedar','roofs',{x,z,y:up+0.30,sx:aX?1.2:1.0,sy:0.12,sz:aX?1.0:1.2,uv:0.6,ao:1});
  }
  if(g.stairhead){
    const [x,z]=on(g.stairhead), a=2.9, b=1.9, h=2.15, e=g.stairhead[2];
    B.box('ashlarFine','roofs',{x,z,y:up,sx:aX?a:b,sy:h,sz:aX?b:a,uv:1/4.8,ao:1,grad:0.1,skip:'B'});
    const q = aX ? [x+e*(a/2+0.01),z] : [x,z+e*(a/2+0.01)];
    B.box('shadow','roofs',{x:q[0],z:q[1],y:up,sx:aX?0.08:0.95,sy:1.95,sz:aX?0.95:0.08,uv:0.4,ao:0.07});
    B.slabRoof('paving','roofs',{x,z,y:up+h,sx:aX?a:b,sz:aX?b:a,t:0.24,cornice:0.16,uv:0.4});
  }

  if(g.id==='Nicanor') return;                     // whose doors are bronze, and its own
  /* THE JAMBS STAND PROUD OF THE TOWER AND A LITTLE INSIDE THE OPENING. Flush
     with either they share a plane with the masonry beside them, and flicker. */
  const jIn=0.06, jd=D+0.15;
  for(const e of [-1,1])
    B.box('ashlarFine','base',{...block(e>0?H-jIn:-H+jIn-cu(2.4), e>0?H-jIn+cu(2.4):-H+jIn, -jd, jd),
      y:LEV.women, sy:g.head-LEV.women, ...wall, grad:0.12});
  /* The soffit reaches past both faces: what is over the opening is wall, and
     `B.wall` gives a wall no underside. */
  B.box('cedar','base',{...block(-H,H,-D-0.05,D+0.05), y:g.head-0.5, sy:0.5, uv:0.5, ao:0.82, aoBot:0.55});
  const th=CT_FACE+0.45;
  B.box('paving','base',{...block(-H-0.45,H+0.45,-th,th), y:LEV.women-0.5, sy:0.55, uv:0.5, ao:0.92});
  /* THE LEAVES, hung at the jambs, back in the reveal, and MEETING in the
     middle. A shut door is shut: at anything less than half the opening each,
     what showed between them was whatever happened to stand behind. */
  const lw=H-0.01, lt=0.42, dh=(g.head-LEV.women)*0.97, dd=CT_FACE*0.52*-g.inward;
  B.box('gold','base',{...block(-0.10,0.10,dd-lt/2-0.05,dd+lt/2+0.05), y:LEV.women+0.05, sy:dh, uv:1.6, ao:1});
  for(const e of [-1,1]){
    const s0=e>0?H-lw:-H, leaf=(a,k,y,sy,uv)=>B.box('gold','base',{...block(s0+a, s0+lw-a, dd-lt/2-k, dd+lt/2+k), y, sy, uv, ao:1});
    leaf(0, 0, LEV.women+0.05, dh, 0.7);
    for(let k=1;k<=4;k++) leaf(0.175, 0.08, LEV.women+dh*k/5-0.18, 0.36, 1.6);   // rails, so a tall leaf reads
  }
}

function buildCourtWalls(B){
  inPrecinct(B,()=>{
    const gw = cu(10), gh = cu(20);          // Middot 2:3—gateways 20 x 10
    const azTop = AZ_WALK, cwTop = CW_WALK;  // the masonry stops at the walk

    /* --- the north and south walls --------------------------------- */
    /* North/south runs own the outer corners. End walls stop at their inner
       faces; the taller dividing wall owns its two junctions. Each exposed
       wall top is covered once, without coplanar overlapping corner caps. */
    const azFrom = CT.x0 - cu(3), cwTo = CT.x1 + cu(3);
    for(const [zLine, sideName] of [[CT.z0,'north'],[CT.z1,'south']]){
      /* the Azarah stretch */
      wallOpen(B,'ashlarFine','base',{
        from:[azFrom, zLine], to:[cu(AZ.x1)-cu(3), zLine], y0:ESP, y1:azTop,
        thick:cu(6), uv:1/9.6, ao:1, grad:0.16, top:false,
        /* Twenty cubits from the threshold you cross. The Azarah floor stands
           ten cubits higher than the Chel outside, and across a difference like
           that no single opening reads as twenty cubits from both faces; hung
           at the Azarah level instead the leaves stood five meters up at the
           head of the flight and stopped looking like doors at all. They belong
           on the threshold. The stair is behind them. */
        openings: AZ_GATE_X.map(x=>({at:x-azFrom, w:gw, h:gh, sill:cu(6)}))
      });
      /* the Court of the Women stretch, a little lower */
      wallOpen(B,'ashlarFine','base',{
        from:[cu(AZ.x1), zLine], to:[cwTo, zLine], y0:ESP, y1:cwTop,
        thick:cu(6), uv:1/9.6, ao:1, grad:0.16, top:false,
        openings:[{at:CW_GATE_X-cu(AZ.x1), w:gw, h:gh, sill:cu(6)}]
      });
      /* The Azarah floor stands ten cubits above the Chel, so each of its
         six gates needed its own flight inside the gatehouse. The Mishnah
         does not describe them; this is the usual reconstruction. */
      for(const gx of AZ_GATE_X){
        /* The flight begins at the INNER face, so the gateway itself is level
           and the doors have a threshold to stand on; the climb to the Azarah
           happens beyond them, inside the gatehouse. */
        const inward = sideName==='north' ? 'S' : 'N';
        const zStart = sideName==='north' ? zLine+CT_FACE : zLine-CT_FACE;
        /* A NOSING, AND A SHORTER RUN. The top tread finished exactly level with
           the Azarah's floor, so two surfaces at the same height fought all
           along the head of every flight—and because the floor is laid at
           1/6.3 and the treads at 0.6, the two read as different stone as they
           alternated. Three centimetres of nosing settles it.
           And at a 0.7-cubit tread the flight drove 7.35 m into the court, out
           under the guard wall and the slaughtering tables, which then stood on
           the sloping surface of a stair instead of on the pavement. Half a
           cubit brings it back to 5.25 m, inside the gatehouse's own reach. */
        const azRise = (LEV.priests - LEV.women + 0.03)/AZ_FLIGHT_N;
        B.stairs('marbleFloor','base',{x:gx, z:zStart, y:LEV.women, n:AZ_FLIGHT_N,
          rise:azRise, tread:AZ_TREAD, w:cu(10), dir:inward, uv:1/6.3});
        /* CHEEK WALLS EITHER SIDE OF IT. The Azarah's floor has a well at each
           gate for the flight to rise in, and the well was open at its sides—
           so walking up through the doors you looked straight past the treads
           into the fill under the court. The flight is ten cubits wide; the
           cheeks run its whole length, from the level it starts at to the level
           it arrives at. */
        const inSgn = sideName==='north' ? 1 : -1;
        /* AND THEY LINE THE HOLE RATHER THAN SPREADING OUT UNDER THE FLOOR.
           Built four cubits thick, a cheek was mostly buried beneath the
           Azarah's pavement, and topped out at exactly LEV.priests it put its
           head in the plane of that pavement over a strip 1.75 m wide and the
           whole 5.25 m of the flight—on both sides of all six gates. That is
           the flicker to the left and right of every one of these stairs.

           Dropping the head below the floor only trades it for a slot: the
           floor is a single-sided sheet with nothing under it, so an eight
           centimetre gap at the top of a cheek is a view into that void. Only
           the INNER face of a cheek is ever seen, so it becomes the lining of
           the well and nothing more—from just inside the treads, which buries
           their side faces, out to the well's own edge, where the curb takes
           over. Its top and the floor now meet edge to edge instead of
           overlapping, and neither is in the other's plane. */
        /* They begin where the tower ends: inside it the jambs line the well. */
        const cIn = cu(5) - 0.05, cOut = AZ_WELL_HALF, cRun = AZ_RUN - cu(4);
        for(const sd of [-1,1])
          B.box('ashlarFine','base',{
            x: gx + sd*(cIn + cOut)/2,
            z: zStart + inSgn*(cu(4) + cRun/2),
            y: LEV.women, sx: cOut - cIn, sy: LEV.priests-LEV.women, sz: cRun,
            uv:1/9.6, ao:0.95, grad:0.12});
      }
    }

    /* --- the eastern wall, with the outer eastern gate ------------- */
    wallOpen(B,'ashlarFine','base',{
      from:[CT.x1, CT.z0+cu(3)], to:[CT.x1, CT.z1-cu(3)], y0:ESP, y1:cwTop,
      thick:cu(6), uv:1/9.6, ao:1, grad:0.16, top:false,
      openings:[{at:AXIS-CT.z0-cu(3), w:cu(14), h:cu(26), sill:cu(6)}]
    });
    B.part('easternGate',{name:'The eastern gate of the Court of the Women',
                          key:'nicanor', atLocal:[CT.x1+1, cu(30), AXIS]},()=>
      gatehouse(B, GATEHOUSES.find(g=>g.id==='E')));

    /* --- the western wall of the Azarah ---------------------------- */
    B.wall('ashlarFine','base',{from:[CT.x0,CT.z0+cu(3)],to:[CT.x0,CT.z1-cu(3)],
      y0:ESP,y1:azTop,thick:cu(6),uv:1/9.6,caps:false,ao:1,grad:0.16,top:false});

    /* --- the gatehouses, the stairs, and the walk that joins them --- */
    for(const g of GATEHOUSES) if(g.along==='x') gatehouse(B,g);
    for(const s of WALL_STAIRS) wallStair(B,s);
    const f=CT_FACE, xD=cu(AZ.x1), xF=WALK_FLIGHT.from, xU=xF+WALK_FLIGHT.n*WALK_FLIGHT.tread;
    const rect=g=>{ const a=cu(g.half), d=cu(g.out); return g.along==='x' ? [g.x-a,g.x+a,g.z-d,g.z+d] : [g.x-d,g.x+d,g.z-a,g.z+a]; };
    const land=s=>[s.land, s.head, Math.min(s.z,s.z+s.sg*s.w), Math.max(s.z,s.z+s.sg*s.w)];
    const mouth=s=>({side:'E', at:s.head, lo:land(s)[2], hi:land(s)[3]});
    const mouths=g=>{ const h=g.ow/2, d=cu(g.out); return g.along==='x' ? [g.x-h,g.x+h,g.z-d,g.z+d] : [g.x-d,g.x+d,g.z-h,g.z+h]; };
    const on=y=>{ const at=GATEHOUSES.filter(g=>g.walk===y);
      return [at.map(rect), WALL_STAIRS.filter(s=>s.y1===y), at.filter(g=>g.head>y).map(mouths)]; };
    const dividing=[xD-f, xD+f, CT.z0-f, CT.z1+f], lines=[CT.z0,CT.z1], hw=WALK_FLIGHT.w/2;
    {
      const [towers,stairs,through]=on(AZ_WALK);
      wallWalk(B,{walk:AZ_WALK, through, over:towers, rects:[...lines.map(z=>[CT.x0-f, xD-f, z-f, z+f]),
          [CT.x0-f, CT.x0+f, CT.z0+f, CT.z1-f], dividing, ...stairs.map(land)],
        gaps:[...stairs.map(mouth), ...lines.map(z=>({side:'E', at:xF, lo:z-hw, hi:z+hw}))]});
    }
    {
      const [towers,stairs,through]=on(CW_WALK);
      wallWalk(B,{walk:CW_WALK, through, over:[...towers,dividing], rects:[...lines.map(z=>[xF, CT.x1+f, z-f, z+f]),
          [CT.x1-f, CT.x1+f, CT.z0+f, CT.z1-f], ...stairs.map(land)],
        gaps:[...stairs.map(mouth), ...lines.flatMap(z=>[{side:'N', at:z-f, lo:xF, hi:xU}, {side:'S', at:z+f, lo:xF, hi:xU}])]});
    }
    /* and at each end of the dividing wall, ten cubits higher, the walk of the
       lower court goes up to it by a flight along the wall's own head */
    for(const z of lines){
      B.stairs('paving','base',{x:xU, z, y:CW_WALK, n:WALK_FLIGHT.n, rise:(AZ_WALK-CW_WALK)/WALK_FLIGHT.n,
        tread:WALK_FLIGHT.tread, w:WALK_FLIGHT.w, dir:'W', uv:0.4});
      for(const sd of [-1,1]){
        const zp=z+sd*(f-WALK.para/2);
        B.wall('ashlarFine','base',{from:[xU,zp], to:[xF,zp], y0:CW_WALK, y1:CW_TOP, y1b:AZ_TOP,
          thick:WALK.para, uv:1/4.8, ao:1});
      }
    }
  });
}

/* =====================================================================
 *  the Court of the Women
 * ===================================================================== */
function buildCourtOfWomen(B){
  inPrecinct(B,()=>{
    const x0=cu(CW.x0), x1=cu(CW.x1), z0=cu(CW.z0), z1=cu(CW.z1);
    B.part('women',{name:INFO.women.n, key:'women',
                    atLocal:[(x0+x1)/2, LEV.women+cu(6), (z0+z1)/2]},()=>{
      /* THE COURT'S FLOOR IS CUT ROUND THE FOUR CORNER COURTS, which pave
         themselves. Laid as one slab with theirs six centimeters over the top
         of it, the two were a decal and its backing: they held on a desktop's
         24-bit depth buffer and tore apart on an iPad's 16-bit one, where at a
         hundred meters a whole meter of depth rounds to the same number. Six
         centimeters is not a step anyone meant to build, either—the chambers
         are level with the court, and the marble simply stops where their
         paving starts. Minus four corners a rectangle is a cross, and a cross
         is three rectangles. */
      const cc = cu(40);
      for(const r of [[x0, z0+cc, x1, z1-cc],       // the middle band, full width
                      [x0+cc, z0, x1-cc, z0+cc],    // between the north pair
                      [x0+cc, z1-cc, x1-cc, z1]])   // between the south pair
        B.poly('marbleFloor','base',
               [[r[0],r[1]],[r[2],r[1]],[r[2],r[3]],[r[0],r[3]]],
               LEV.women, 1/6.3, 1);

      /* Four chambers of forty cubits in the corners, and Middot 2:5 states in
         so many words that they were NOT ROOFED—"ve-lo hayu mekorot"—and
         then troubles to prove it from Ezekiel 46:22, where the four corner
         enclosures of the Temple to come are hazerot keturot: "and keturot
         means nothing other than that they were not roofed." Ezekiel calls
         them courts, not chambers, for the same reason. They are open courts
         of forty cubits, which is also what their uses want: boiling, sorting
         timber, and immersion are none of them indoor work. */
      const c=cu(40), corners=[
        [x1-c/2, z1-c/2, 'Chamber of the Nazirites', 'nazirite'],  // southeast
        [x1-c/2, z0+c/2, 'Wood Chamber',             'wood'],      // northeast
        [x0+c/2, z0+c/2, 'Chamber of the Lepers',    'leper'],     // northwest
        [x0+c/2, z1-c/2, 'Chamber of Oil',           'oil'],       // southwest
      ];
      const dw = cu(8), dh = cu(16);          // a doorway, 8 by 16 cubits
      for(const [cx,cz,,use] of corners){
        /* Low enclosing walls only: the Mishnah says they were unroofed. Each
           north/south run owns its corners; east/west runs butt against its
           inner faces, so the wall tops never overlap at the junctions—
           and each chamber is given a doorway off the court, on whichever of
           its two inner faces looks toward the middle of the court. */
        const t = cu(2), h = t/2;
        const inX = (cx < (x0+x1)/2) ? 1 : -1;    // toward the court's center
        const inZ = (cz < (z0+z1)/2) ? 1 : -1;
        const W=cx-c/2, E=cx+c/2, N=cz-c/2, S=cz+c/2;
        /* the two sides facing the court get the door; the outer two are solid */
        const runs = [
          { from:[W-h,N], to:[E+h,N], door: inZ<0 },   // north face
          { from:[W-h,S], to:[E+h,S], door: inZ>0 },   // south face
          { from:[W,N+h], to:[W,S-h], door: inX>0 },   // west face
          { from:[E,N+h], to:[E,S-h], door: inX<0 },   // east face
        ];
        let placed=false;
        for(const r of runs){
          const L = Math.hypot(r.to[0]-r.from[0], r.to[1]-r.from[1]);
          const ops = (r.door && !placed) ? (placed=true,
                        [{at:L/2, w:dw, h:dh}]) : [];
          wallOpen(B,'ashlarFine','base',{from:r.from, to:r.to,
            y0:LEV.women, y1:LEV.women+cu(14), thick:t, uv:0.22, ao:1,
            grad:0.12, openings:ops});
        }
        /* level with the court, in the hole the court's floor leaves for it */
        B.poly('paving','base',[[W,N],[E,N],[E,S],[W,S]],LEV.women,1/5,0.9);

        /* And what Middot 2:5 says each of them was FOR. Because they are open
           courts they are looked straight down into from the gallery and from
           the twelve steps, and a walled square of forty cubits with nothing in
           it reads as something unfinished rather than as a working yard. Only
           what the Mishnah names is here. */
        const fy = LEV.women;
        if(use==='nazirite'){
          /* "there the Nazirites boil their peace offerings, shave their hair,
             and throw it under the pot"—so: a hearth, and a pot over it */
          B.box('ashlarFine','base',{x:cx,z:cz,y:fy,sx:2.8,sy:0.80,sz:2.8,
                                     uv:0.6,ao:0.95,grad:0.2});
          B.cyl('bronze','base',{x:cx,z:cz,y:fy+0.80,r0:0.82,r1:0.94,h:0.92,
                                 seg:16,uvU:1,uvV:1,ao:0.88});
          B.box('ashlarFine','base',{x:cx+4.4,z:cz-1.2,y:fy,sx:2.2,sy:0.55,sz:1.0,
                                     uv:0.7,ao:0.95});     // the barber's bench
        } else if(use==='wood'){
          /* "there the priests with blemishes wormed the wood"—sorting the
             sound logs from the worm-eaten, which could not go on the altar */
          for(let s=0;s<3;s++){
            const sx=cx+(s-1)*4.0;
            for(let r=0;r<3;r++)
              B.box('cedar','base',{x:sx,z:cz-1.0,y:fy+r*0.46,sx:3.6,sy:0.44,
                                    sz:1.9,uv:0.8,ao:1-r*0.06});
          }
          B.pushT(cx+1.2,fy+0.30,cz+4.2); B.pushRotZ(Math.PI/2);
          for(let i=0;i<4;i++)
            B.cyl('cedar','base',{x:0,z:i*0.62,y:-1.4,r0:0.15,r1:0.14,h:2.8,
                                  seg:8,capTop:true,uvU:1,uvV:1,ao:0.9});
          B.pop(); B.pop();
        } else if(use==='leper'){
          /* "there the lepers immerse themselves"—the seven-day rite of
             Leviticus 14 ended in this corner. Sunk into a solid floor a basin
             is invisible, so it sits in a raised coping like those under the
             southern steps. */
          waterBasin(B,{x:cx,z:cz,w:3.6,d:3.6,rim:fy+0.54,depth:2.2,
                        lining:'plaster',curb:0.58,curbH:0.54,
                        freeboard:0.36,uv:0.5});
          B.stairs('ashlarFine','base',{x:cx,z:cz+3.4,y:fy,n:3,rise:0.18,
                                        tread:0.55,w:2.2,dir:'N',uv:0.6});
        } else if(use==='oil'){
          /* Rabbi Eliezer ben Jacob said he had forgotten what this one was
             for; Abba Shaul said they kept wine and oil in it, and it was
             called the Chamber of the House of Oils. Jars, on Abba Shaul. */
          for(let r=0;r<3;r++) for(let q=0;q<6;q++){
            const jx=cx-4.4+q*1.75, jz=cz-2.6+r*2.4;
            B.cyl('roofTile','base',{x:jx,z:jz,y:fy,r0:0.30,r1:0.34,h:0.62,
                                     seg:10,uvU:1,uvV:1,ao:0.92});
            B.cyl('roofTile','base',{x:jx,z:jz,y:fy+0.62,r0:0.34,r1:0.17,h:0.46,
                                     seg:10,capTop:true,uvU:1,uvV:1,ao:1});
          }
        }
      }

      /* THE GALLERY for the women to look down from at the Feast of Tabernacles
         (Sukkah 5:2, Middot 2:5): boards on beams, out from the wall's own face,
         on columns under the front edge. It stops at the towers of the two side
         gates, whose doors are higher than its floor, and each of the four
         lengths has a stair of its own down the outside of the corner court. */
      const deck=0.21, deep=cu(5), gy=LEV.women+cu(14), cwg=GATEHOUSES.find(g=>g.id==='CN'), gap=1.35;
      for(const sg of [1,-1]) for(const e of [-1,1]){
        const f = sg>0 ? z0+CT_FACE : z1-CT_FACE;                    // the wall's inner face
        const near=CW_GATE_X+e*cu(cwg.half), far=e<0 ? x0+cu(41) : x1-cu(41), dir=Math.sign(near-far);
        const a=Math.min(near,far), b=Math.max(near,far), xm=(a+b)/2, L=b-a, front=f+sg*deep;
        B.box('cedar','base',{as:'balcony', x:xm, z:f+sg*deep/2, y:gy-0.06, sx:L, sy:deck+0.06, sz:deep,
          uv:0.5, ao:1, aoBot:0.6, front:sg, mouth:[Math.min(far,far+dir*gap), Math.max(far,far+dir*gap)]});
        B.box('cedar','base',{as:'drawn', x:xm, z:front-sg*0.37, y:gy-0.36, sx:L, sy:0.30, sz:0.30, uv:0.5, ao:0.9});
        /* the rail, open at the head of the stair */
        const r0=Math.min(near,far+dir*gap), r1=Math.max(near,far+dir*gap), rail=(y,h)=>
          B.box('cedar','base',{as:'drawn', x:(r0+r1)/2, z:front-sg*0.11, y:gy+y, sx:r1-r0, sy:h, sz:0.10, uv:0.6, ao:1});
        rail(1.16,0.10); rail(0.72,0.06); rail(0.32,0.07);
        const nP=Math.round((r1-r0)/1.6);
        for(let i=0;i<=nP;i++)
          B.box('cedar','base',{as:'drawn', x:lerp(r0+0.05,r1-0.05,i/nP), z:front-sg*0.11, y:gy+deck, sx:0.10, sy:1.0, sz:0.10, uv:0.6, ao:1});
        const nC=Math.round(L/3.4);
        for(let i=0;i<=nC;i++)
          B.column({mat:'marble',x:lerp(a+0.5,b-0.5,i/nC),z:front-sg*0.37,y:LEV.women,d:0.72,
            h:cu(14)-0.36,order:'ionic',seg:10,uvU:0.5});
        /* its stair, of timber */
        const n=36, rise=(gy+deck-LEV.women)/n, tread=0.25, xs=far+dir*gap/2, w=gap-0.16;
        const zAt=k=>front+sg*(n-k)*tread;
        for(let k=0;k<n-1;k++)
          B.box('cedar','base',{x:xs, z:zAt(k+0.5), y:LEV.women+rise*(k+1)-0.06, sx:w-0.1, sy:0.06, sz:tread+0.03, uv:0.6, ao:1});
        for(const q of [-1,1]){
          const x=xs+q*(w/2-0.05), run={from:[x,zAt(0)], to:[x,zAt(n)]}, y1=gy+deck;
          B.wall('cedar','base',{as:'timber', ...run, y0:LEV.women-0.30, y0b:y1-0.42, y1:LEV.women+0.08, y1b:y1-0.04, thick:0.09, uv:0.5, ao:1});
          if(q!==dir) continue;                                      // a rail on the open side
          B.wall('cedar','base',{as:'timber', ...run, y0:LEV.women+rise+0.86, y0b:y1+0.86, y1:LEV.women+rise+0.95, y1b:y1+0.95, thick:0.08, uv:0.5, ao:1});
          for(let k=0;k<n;k+=5)
            B.box('cedar','base',{x, z:zAt(k+0.5), y:LEV.women+rise*(k+1)-0.05, sx:0.07, sy:0.95, sz:0.07, uv:0.6, ao:1});
        }
      }

      /* thirteen chests shaped like trumpets—the widow's two mites */
      for(let i=0;i<13;i++){
        const t=(i+0.5)/13;
        const cxx=lerp(x0+cu(44), x1-cu(44), t);
        const czz = z1 - cu(30);
        B.cyl('bronze','base',{x:cxx,z:czz,y:LEV.women,r0:0.30,r1:0.13,h:1.15,
          seg:12,capTop:true,uvU:1,uvV:1,ao:1});
        B.cyl('bronze','base',{x:cxx,z:czz,y:LEV.women+1.15,r0:0.13,r1:0.20,h:0.22,
          seg:12,capTop:true,uvU:1,uvV:1,ao:1});
      }
    });
  });
}

/* =====================================================================
 *  the Nicanor Gate and the fifteen semicircular steps
 * ===================================================================== */
function buildNicanor(B){
  inPrecinct(B,()=>{
    const gx=cu(AZ.x1), g=GATEHOUSES.find(q=>q.id==='Nicanor');
    B.part('nicanor',{name:INFO.nicanor.n, key:'nicanor',
                      atLocal:[gx+2, LEV.israel+cu(24), AXIS]},()=>{
      /* The dividing wall between the two courts, with the gate in it. It is
         run three cubits past the courts at both ends on purpose: the Azarah
         wall is forty cubits high and the Court of the Women's only thirty,
         and wallOpen leaves its segment ends uncapped, so stopping this wall
         flush with the courts left an open notch at the junction—visible
         from the southeast as a hole above the Court of the Women's wall. */
      /* PAST THE FACE, NOT FLUSH WITH IT. Run exactly three cubits—half the
         courts' wall thickness—this wall's end faces landed in the same plane
         as the north and south walls' outer faces, two coplanar surfaces the
         width of a six-cubit wall, and the junction of the Court of the Women
         with the Azarah flickered from outside. Half a meter proud reads as the
         buttress such a step in height wants anyway. */
      wallOpen(B,'ashlarFine','base',{
        from:[gx,CT.z0-cu(3)-0.5], to:[gx,CT.z1+cu(3)+0.5], y0:ESP, y1:AZ_WALK,
        thick:cu(6), uv:1/9.6, ao:1, grad:0.16, top:false,
        openings:[{at:AXIS-(CT.z0-cu(3)-0.5), w:cu(10), h:g.head-LEV.israel, sill:LEV.israel-ESP}]
      });
      /* The gatehouse stands a cubit proud of the wall on each face and no more:
         the fifteen steps come out of it on one side, and on the other the Court
         of Israel is only eleven cubits deep. Josephus makes this gate fifty
         cubits high, with doors of forty, and of Corinthian bronze (War 5.204);
         the tower is fifty, and the doors as tall as it leaves room for. */
      gatehouse(B,g);
      for(const sd of [-1,1]){                       // the ends of the wall, outside the walk's parapet
        const a=AXIS+sd*(AXIS-CT.z0+cu(3)), b=a+sd*0.5;
        B.poly('ashlarFine','base',[[gx-cu(3),Math.min(a,b)],[gx+cu(3),Math.min(a,b)],
          [gx+cu(3),Math.max(a,b)],[gx-cu(3),Math.max(a,b)]], AZ_WALK, 1/4.8, 1);
      }
      B.box('cedar','base',{x:gx,z:AXIS,y:g.head-0.5,sx:cu(8)+0.1,sy:0.5,sz:cu(10),uv:0.5,ao:0.82,aoBot:0.55});
      /* The doors themselves, of Corinthian brass. At this size a bare leaf
         reads as a sheet of polished metal, so each is panelled with rails and
         stiles, which is also how large ancient doors were actually built up. */
      for(const sd of [-1,1]){
        const dz = AXIS + sd*cu(2.5), dw = cu(4.95), dh = g.head-0.55-LEV.israel;     // shut: the leaves meet
        B.box('bronze','base',{x:gx+cu(3.2), z:dz, y:LEV.israel,
          sx:0.5, sy:dh, sz:dw, uv:0.9, ao:1});
        /* five raised rails across each leaf, and a stile up each edge */
        for(let k=1;k<=5;k++)
          B.box('bronze','base',{x:gx+cu(3.2)+0.30, z:dz, y:LEV.israel+dh*k/6-0.22,
            sx:0.14, sy:0.44, sz:dw-0.5, uv:1.6, ao:1});
        for(const e of [-1,1])
          B.box('bronze','base',{x:gx+cu(3.2)+0.30, z:dz+e*(dw/2-0.24),
            y:LEV.israel+0.2, sx:0.14, sy:dh-0.4, sz:0.48, uv:1.6, ao:1});
      }

      /* The fifteen steps, "like the half of a round threshing floor"—and
         with the same three centimetres of nosing the Azarah's own flights
         take. At a flat half-cubit rise the fifteenth finished exactly level
         with the Court of Israel's floor, and the innermost ring reaches a
         cubit inside that floor's western edge, so the two fought in a band
         across the whole width of the gate. */
      B.box('marbleFloor','base',{x:gx+cu(0.5)-0.2, z:AXIS, y:LEV.israel-0.5, sx:cu(1)+0.4, sy:0.53,
        sz:cu(10), uv:0.55, ao:0.95});                                  // the threshold under the doors
      B.ringStairs('marbleFloor','base',{x:gx+cu(1), z:AXIS, y:LEV.women,
        n:15, rise:(LEV.israel-LEV.women+0.03)/15, tread:cu(1), rInner:cu(4),
        seg:26, uv:0.55});
    });
  });
}

/* =====================================================================
 *  the Azarah—Court of Israel, Court of the Priests, the altar,
 *  the slaughtering floor, the laver, and the chambers
 * ===================================================================== */
function buildAzarah(B){
  inPrecinct(B,()=>{
    const x0=cu(AZ.x0), x1=cu(AZ.x1), z0=cu(AZ.z0), z1=cu(AZ.z1);

    /* the Court of Israel: a strip eleven cubits broad inside the gate */
    B.part('israel',{name:INFO.israel.n, key:'israel',
                     atLocal:[cu(EW.israelW+5), LEV.israel+2, AXIS]},()=>{
      B.poly('marbleFloor','base',[[cu(EW.israelW),z0],[x1,z0],[x1,z1],[cu(EW.israelW),z1]],
             LEV.israel, 1/6.3, 1);
      /* the duchan: three steps up to the priests' court, where the
         Levites stood to sing */
      B.stairs('marbleFloor','base',{x:cu(EW.israelW)+cu(3), z:(z0+z1)/2,
        y:LEV.israel, n:3, rise:cu(2.5)/3, tread:cu(1), w:z1-z0, dir:'W', uv:0.6});
    });

    /* the Court of the Priests. It reaches east as far as cubit 238, where
       the Court of Israel begins—not merely to the west edge of the
       priests' own eleven-cubit strip. */
    /* THE FLOOR, WITH A WELL AT EACH GATE. Laid as one sheet it ran over the
       six flights that climb from the gateways, so from inside the court the
       stairs were under the pavement and invisible, and from the doorway they
       climbed and disappeared into it. A stair from a lower level needs a hole
       in the floor it arrives through.

       The wells are the gate's width and the flight's run, along the north and
       south edges; the floor is built as the middle of the court plus the
       strips between them. */
    /* THE WELL IS THE FLIGHT'S OWN REACH. At a flat cu(14) it outran the top
       tread by a cubit once the flight was shortened, and that cubit was an
       open hole in the pavement at the head of every one of these stairs. */
    const well = AZ_WELL, wHalf = AZ_WELL_HALF;
    B.poly('marbleFloor','base',
      [[x0,z0+well],[cu(EW.priestE),z0+well],[cu(EW.priestE),z1-well],[x0,z1-well]],
      LEV.priests, 1/6.3, 1);
    for(const [za,zb] of [[z0,z0+well],[z1-well,z1]]){
      let cur = x0;
      for(const gx of AZ_GATE_X.filter(g=>g>x0 && g<cu(EW.priestE)).sort((a,b)=>a-b)){
        if(gx-wHalf > cur)
          B.poly('marbleFloor','base',[[cur,za],[gx-wHalf,za],[gx-wHalf,zb],[cur,zb]],
                 LEV.priests, 1/6.3, 1);
        cur = gx+wHalf;
      }
      if(cur < cu(EW.priestE))
        B.poly('marbleFloor','base',
          [[cur,za],[cu(EW.priestE),za],[cu(EW.priestE),zb],[cur,zb]],
          LEV.priests, 1/6.3, 1);
    }
    /* and a curb round each well, so its edge is not a raw seam in the paving */
    for(const gx of AZ_GATE_X.filter(g=>g>x0 && g<cu(EW.priestE)))
      for(const [za,zb] of [[z0,z0+well],[z1-well,z1]])
        for(const sd of [-1,1])
          B.box('ashlarFine','base',{x:gx+sd*(wHalf+0.2), z:(za+zb)/2, y:LEV.priests-0.45,
            sx:0.4, sy:0.5, sz:zb-za, uv:0.5, ao:1, skip:'B'});

    /* ---- the six chambers, three north and three south ------------
       Set between the towers of the gates, west of the porch, each with a door
       on the court. The Rinsers' Chamber had a stair up to the roof of the
       Chamber of Parvah (Middot 5:3), so those two stand together. */
    const room=({x,z,w,d,h,door,roof})=>{
      const t=cu(1.5), y=LEV.priests, run={y0:y, y1:y+h, thick:t, uv:0.22, ao:1, grad:0.12, top:false};
      for(const sg of [-1,1]){
        const zf=z+sg*(d-t)/2, S=sg===door;
        pierced(B,'ashlarFine','base',{...run, from:[x-w/2,zf], to:[x+w/2,zf], holes:S ? [
          {at:w/2, w:cu(3), y0:y, y1:y+cu(6)}, ...[-1,1].map(k=>({at:w/2+k*w*0.3, w:0.8, y0:y+cu(8), y1:y+cu(11)}))] : []});
        B.wall('ashlarFine','base',{...run, from:[x+sg*(w-t)/2,z-d/2+t], to:[x+sg*(w-t)/2,z+d/2-t]});
      }
      B.box('shadow','base',{x,z,y:y+0.02,sx:w-2*t-0.04,sy:h-0.02,sz:d-2*t-0.04,uv:0.4,ao:0.07});
      B.slabRoof('paving','roofs',{x,z,y:y+h,sx:w,sz:d,t:0.4,cornice:0.4,parapet:roof,uv:0.24});
    };
    for(const [side,xc,wc,h,para] of [
      [ 1, AZ.x0+10.5, 13, 15,  0.7],  // the Rinsers' Chamber
      [ 1, AZ.x0+24.5, 13, 16,  0.9],  // the Chamber of Parvah
      [ 1, AZ.x0+65.5, 18, 15,  0.6],  // the Chamber of Salt
      [-1, AZ.x0+10.5, 13, 14,  0.8],  // the Wood Chamber
      [-1, AZ.x0+24.5, 13, 15,  0.6],  // the Chamber of the Exile
      [-1, AZ.x0+65.5, 18, 17,  0.9],  // the Chamber of Hewn Stone
    ]) room({x:cu(xc), z:side>0 ? z0+CT_FACE+cu(7) : z1-CT_FACE-cu(7), w:cu(wc), d:cu(14), h:cu(h), door:side, roof:para});
    /* The Chamber of the Hearth, where the priests on duty slept. Middot 1:5
       names a northern gate for it, and 1:7 gives it two doors, one to the Chel
       and one to the Azarah: the way in through that gate goes through the
       chamber. So it is a hall, open to the gate behind it, with its own door on
       the court. It stands BEHIND the wall: set out from the wall's center line
       it filled the upper half of the gateway with blind masonry. */
    {
      const x=AZ_GATE_X[1], w=cu(28), d=cu(20), t=cu(2), y=LEV.priests, h=cu(18), zn=z0+CT_FACE;
      const run={y0:y, y1:y+h, thick:t, uv:0.22, ao:1, grad:0.12, top:false};
      for(const sd of [-1,1])
        B.wall('ashlarFine','base',{...run, from:[x+sd*(w-t)/2,zn], to:[x+sd*(w-t)/2,zn+d-t]});
      pierced(B,'ashlarFine','base',{...run, from:[x-w/2,zn+d-t/2], to:[x+w/2,zn+d-t/2], holes:[
        {at:w/2, w:cu(6), y0:y, y1:y+cu(11)}, ...[-1,1].map(k=>({at:w/2+k*cu(8), w:1.0, y0:y+cu(9), y1:y+cu(13)}))]});
      B.slabRoof('paving','roofs',{x, z:zn+d/2, y:y+h, sx:w, sz:d, t:0.45, cornice:0.45, parapet:0.8, uv:0.24});
    }

    /* ---- THE ALTAR—Middot 3:1 ----------------------------------- */
    B.part('altar',{name:INFO.altar.n, key:'altar',
                    atLocal:[cu((ALTAR.x0+ALTAR.x1)/2), LEV.priests+cu(12), AXIS]},()=>{
      const cx=cu((ALTAR.x0+ALTAR.x1)/2), cz=AXIS;
      let y=LEV.priests;
      for(const t of ALTAR.tiers){
        B.box('ashlarFine','base',{x:cx,z:cz,y,sx:cu(t.side),sy:cu(t.rise),
          sz:cu(t.side),uv:0.34,ao:1,grad:0.10,skip:'TB'});
        /* the molded set-back at each stage */
        B.box('ashlarFine','base',{as:'ledge', x:cx,z:cz,y:y+cu(t.rise)-0.12,sx:cu(t.side)+0.2,
          sy:0.14,sz:cu(t.side)+0.2,uv:0.5,ao:1});
        y+=cu(t.rise);
      }
      /* the hearth, and a horn at each corner */
      B.poly('ashlarFine','base',[[cx-cu(12),cz-cu(12)],[cx+cu(12),cz-cu(12)],
                                  [cx+cu(12),cz+cu(12)],[cx-cu(12),cz+cu(12)]],
             y, 1/2.4, 0.82);
      for(const sx of [-1,1]) for(const sz of [-1,1])
        B.box('ashlarFine','base',{x:cx+sx*cu(12.5),z:cz+sz*cu(12.5),y:y-cu(1),
          sx:cu(1),sy:cu(2),sz:cu(1),uv:1,ao:1,skip:'B'});
      /* the wood pile, and the fire that never went out */
      B.box('cedar','base',{as:'woodpile', x:cx,z:cz,y:y+0.05,sx:cu(14),sy:0.9,sz:cu(14),
        uv:0.6,ao:0.9,skip:'B'});
      /* a bed of embers, not a lid: at 13 cubits square this read as a flat
         glowing pad covering the whole hearth */
      B.box('fire','base',{as:'embers', x:cx,z:cz,y:y+0.84,sx:cu(9),sy:0.2,sz:cu(9),
        uv:0.5,ao:1,skip:'B'});
      /* the cones that used to stand here are gone: the flames are billboards
         now (see PUFFS). What stays is the bed of embers they rise from. */

      /* The ramp, thirty-two cubits by sixteen, on the south, because Exodus
         forbids going up to an altar by steps. Its head has to land on the
         ledge at the top of the 28-cubit course—center + 14 cubits, not
         center + 16, which is where the base is. Taking it to 16 left a
         two-cubit gap in mid-air between the ramp and the altar. */
      const rz0=cz+cu(14), rz1=rz0+cu(ALTAR.ramp.len);
      const rTop=LEV.priests+cu(9);
      const rw=cu(ALTAR.ramp.wide), rL=cu(ALTAR.ramp.len);
      /* The sloping surface itself: wound so its normal faces up and south.
         Emitted the other way round it was back-facing and invisible, which is
         why the priests climbing it appeared to be walking on nothing. */
      B.quad('ashlarFine','base',
        [cx-rw/2,rTop,rz0],[cx-rw/2,LEV.priests,rz1],[cx+rw/2,LEV.priests,rz1],[cx+rw/2,rTop,rz0],
        [0,0, 0,rL*0.3, rw*0.3,rL*0.3, rw*0.3,0], 1);
      /* and the two flanks—the winding has to follow the side it is on */
      for(const sg of [-1,1]){
        const A=[cx+sg*rw/2,LEV.priests,rz1], Bv=[cx+sg*rw/2,rTop,rz0],
              C=[cx+sg*rw/2,LEV.priests,rz0];
        const uv=[0,0, rL*0.3,cu(9)*0.3, rL*0.3,0];
        if(sg>0) B.tri('ashlarFine','base', A,C,Bv, uv, 0.9, [1,0,0]);
        else     B.tri('ashlarFine','base', A,Bv,C, uv, 0.9, [-1,0,0]);
      }
      B.box('ashlarFine','base',{x:cx,z:(rz0+rz1)/2,y:LEV.priests-0.4,sx:rw,sy:0.5,
        sz:cu(ALTAR.ramp.len),uv:0.4,ao:0.7});
    });

    /* ---- the slaughtering floor, north of the altar—Middot 5:2 --- */
    B.part('shambles',{name:'The slaughtering floor', key:'altar',
                       atLocal:[cu((ALTAR.x0+ALTAR.x1)/2), LEV.priests+2, AXIS-cu(26)]},()=>{
      const cx=cu((ALTAR.x0+ALTAR.x1)/2);
      let z = AXIS - cu(16) - cu(SHAMBLES.toRings);
      /* twenty-four rings set in the pavement */
      for(let i=0;i<6;i++) for(let j=0;j<4;j++){
        B.cyl('bronze','base',{x:cx-cu(9)+i*cu(3.6), z:z-j*cu(3.0),
          y:LEV.priests+0.02, r0:0.22, r1:0.22, h:0.10, seg:10,
          capTop:true, uvU:1.5, uvV:1.5, ao:0.8});
      }
      /* MEASURED FROM THE ROWS OF RINGS, NOT FROM THEIR NUMBER. Four rows three
         cubits apart is nine cubits; stepping back cu(24) instead put the tables
         and the flaying rail nineteen cubits north of where the rings end, and
         the rail landed 11.5 cubits from the wall's line—inside the flight that
         climbs out of the middle northern gate, which ends 13 cubits from it.
         Its posts stood on the treads, and the tables' northern edge
         came within a hand's breadth of the top step. The group sits four cubits
         further south now—the rail at 15.5 cubits and the tables at 19.5, which
         still fills the court's northern half. Four and not the two that clear
         the treads: a priest coming up out of that gate has to walk out of it,
         and at two he stepped off the top tread into the rail. */
      z -= cu(3.0)*3 + cu(SHAMBLES.ringsToTables);
      /* eight marble tables for rinsing and laying out the pieces */
      for(let i=0;i<8;i++){
        const tx=cx-cu(13)+i*cu(3.6);
        B.box('marbleFloor','base',{x:tx,z,y:LEV.priests+0.78,sx:cu(2.6),sy:0.16,
          sz:cu(4.4),uv:0.6,ao:1});
        for(const s of [-1,1]) for(const q of [-1,1])
          B.box('marbleFloor','base',{x:tx+s*cu(1),z:z+q*cu(1.8),y:LEV.priests,
            sx:0.14,sy:0.78,sz:0.14,uv:2,ao:0.8});
      }
      z -= cu(SHAMBLES.toPillars);
      /* low pillars with cedar beams and iron hooks, for flaying */
      for(let i=0;i<8;i++){
        const px=cx-cu(13)+i*cu(3.6);
        B.box('ashlarFine','base',{x:px,z,y:LEV.priests,sx:cu(1.2),sy:cu(3),
          sz:cu(1.2),uv:0.6,ao:1,skip:'B'});
      }
      B.box('cedar','base',{x:cx,z,y:LEV.priests+cu(3),sx:cu(28),sy:0.3,sz:0.3,
        uv:0.8,ao:1});
    });

    /* ---- the laver, between the porch and the altar, "a little to
       the south" (Middot 3:6). The twenty-two cubits of that gap are not all
       free: the twelve steps up to the porch take the western twelve of them,
       so the laver goes in the eastern ten, clear of the steps. ---------- */
    const lavX = cu(ALTAR.x0-3.5);
    B.cyl('bronze','base',{x:lavX, z:AXIS+cu(7), y:LEV.priests,
      r0:cu(2.2), r1:cu(2.6), h:cu(3), seg:18, capTop:true, uvU:0.5, uvV:0.5, ao:1});
    B.cyl('bronze','base',{x:lavX, z:AXIS+cu(7), y:LEV.priests+cu(3),
      r0:cu(2.7), r1:cu(2.7), h:0.18, seg:18, capTop:true, uvU:0.5, uvV:0.5, ao:1});
  });
}

/* =====================================================================
 *  THE SANCTUARY
 * ===================================================================== */
function buildSanctuary(B){
  inPrecinct(B,()=>{
    const yF = LEV.house;                    // the floor, +6 cubits on the foundation
    const yT = LEV.priests + cu(HOUSE_H);    // the top, a hundred cubits up
    const bodyZ0 = AXIS - cu(HOUSE_BODY_W/2),  bodyZ1 = AXIS + cu(HOUSE_BODY_W/2);
    const frontZ0 = AXIS - cu(HOUSE_FRONT_W/2), frontZ1 = AXIS + cu(HOUSE_FRONT_W/2);
    const H = HOUSE;
    const hekZ0 = AXIS - cu(10), hekZ1 = AXIS + cu(10);   // the 20-cubit interior

    /* ---- the six-cubit foundation: it follows the plan of the building
       above it, so it is a hundred cubits across under the porch and only
       seventy under the body ---- */
    /* The front block keeps its TOP. The building stands on most of it, but
       three cubits of it are left exposed between the head of the twelve steps
       and the face of the porch, and skipped they were a hole straight down
       into the foundation at the one place everyone arriving looks. */
    B.box('ashlarFine','base',{x:cu(EW.templeE-7), z:AXIS,
      y:LEV.priests, sx:cu(20), sy:cu(6), sz:cu(HOUSE_FRONT_W)+cu(2),
      uv:0.2, ao:1, grad:0.12});
    B.box('ashlarFine','base',{x:(cu(H.outerW.w)+cu(H.porch.w))/2, z:AXIS,
      y:LEV.priests, sx:cu(84)+cu(2), sy:cu(6), sz:cu(HOUSE_BODY_W)+cu(2),
      uv:0.2, ao:1, grad:0.12, skip:'T'});

    B.stairs('marbleFloor','base',{x:PORCH_STEP_E, z:AXIS,
      y:LEV.priests, n:12, rise:cu(0.5), tread:cu(1), w:cu(60), dir:'W', uv:0.55});

    /* =============== the porch block, gilded =================== */
    B.part('porch',{name:INFO.porch.n, key:'porch',
                    atLocal:[cu(H.porchWall.e), yF+cu(44), AXIS]},()=>{
      /* the east wall, five cubits thick, with the great opening */
      const pe=cu(H.porchWall.e), pw=cu(H.porchWall.w);
      const opZ0=AXIS-cu(10), opZ1=AXIS+cu(10);        // 20 cubits broad
      const opTop=yF+cu(40);                            // 40 cubits high
      for(const [z0,z1] of [[frontZ0,opZ0],[opZ1,frontZ1]])
        B.box('gold','sanct',{x:(pe+pw)/2, z:(z0+z1)/2, y:yF, sx:pe-pw,
          sy:yT-yF, sz:z1-z0, uv:0.5, ao:1, grad:0.12});
      B.box('gold','sanct',{x:(pe+pw)/2, z:AXIS, y:opTop, sx:pe-pw,
        sy:yT-opTop, sz:opZ1-opZ0, uv:0.5, ao:1, grad:0.08});

      /* the porch's own side walls. They must run right back to the body,
         so that the fifteen-cubit shoulders are solid and the porch
         interior is exactly as wide as the house behind it. */
      for(const [z0,z1] of [[frontZ0,bodyZ0],[bodyZ1,frontZ1]])
        B.box('gold','sanct',{x:(cu(H.porch.w)+pw)/2, z:(z0+z1)/2, y:yF,
          sx:pw-cu(H.porch.w), sy:yT-yF, sz:z1-z0, uv:0.5, ao:1, grad:0.12});

      /* the porch floor and its ceiling */
      B.poly('marbleFloor','sanct',[[cu(H.porch.w),bodyZ0],[pw,bodyZ0],
        [pw,bodyZ1],[cu(H.porch.w),bodyZ1]], yF+0.05, 1/4, 0.86);
      B.box('cedar','sanct',{x:(pw+cu(H.porch.w))/2, z:AXIS, y:yF+cu(50),
        sx:pw-cu(H.porch.w), sy:0.6, sz:bodyZ1-bodyZ0, uv:0.4, ao:0.8, aoBot:0.66});

      /* five oak beams set one above another over the doorway
         (Middot 3:7), each longer than the one below */
      for(let i=0;i<5;i++)
        B.box('cedar','sanct',{x:pe+0.10, z:AXIS, y:opTop+cu(1.6)+i*cu(2.2),
          sx:0.55, sy:cu(1.1), sz:cu(22)+i*cu(2), uv:0.45, ao:1});

      /* THE GOLDEN VINE, trained on poles over the doorway, with
         clusters "as tall as a man" */
      const vy=opTop-cu(2.2);
      B.cyl('gold','sanct',{x:pe+0.55, z:AXIS, y:vy, r0:0.13, r1:0.13, h:0.1,
        seg:8, uvU:1, uvV:1, ao:1});
      B.pushT(pe+0.55, vy, AXIS); B.pushRotZ(Math.PI/2);
      B.cyl('gold','sanct',{x:0,z:0,y:-cu(9),r0:0.11,r1:0.11,h:cu(18),seg:8,
        capTop:true,capBot:true,uvU:1,uvV:1,ao:1});
      B.pop(); B.pop();
      const rnd=mulberry32(917);
      for(let i=0;i<11;i++){
        const cz=AXIS-cu(8.4)+i*cu(1.68);
        const cl=1.1+rnd()*0.7;
        /* the cluster: a hanging bunch, tapering */
        for(let k=0;k<5;k++){
          const r=0.30*(1-k/6);
          B.cyl('gold','sanct',{x:pe+0.55,z:cz,y:vy-0.15-k*(cl/5),r0:r,r1:r*0.8,
            h:cl/5,seg:7,capTop:k===0,capBot:true,uvU:1.6,uvV:1.6,ao:1});
        }
        /* a leaf or two */
        B.box('gold','sanct',{x:pe+0.5,z:cz+cu(0.7),y:vy-0.1,sx:0.1,sy:0.42,sz:0.42,
          uv:2,ao:1});
      }

      /* No curtain across the porch opening, and no doors either: Josephus is
         explicit that "this gate had no doors, for it represented the
         universal visibility of heaven" (War 5.208). The Babylonian veil hung
         further in—see the Hekhal doorway below. */

      /* THE FOUR COLUMNS OF THE FACADE. Josephus says there were pillars on
         either side of the gate but does not say how many; the Bar Kokhba
         tetradrachms and several synagogue reliefs show a tetrastyle front—
         four columns, two to each side of the doorway—and Josephus has the
         golden vine trained round them. They are attached to the wall rather
         than free-standing, which is how they rise beside a doorway forty
         cubits high without needing a portico roof of their own. */
      /* Full height, to the cornice: that is how the coins show them, running
         the whole front rather than stopping at the door head, and it is the
         only way four columns can articulate a wall this tall.
         They stay GILDED—Josephus says the front was "covered all over with
         plates of gold", so a stone-colored order here would contradict him.
         Legibility comes instead from relief and from deep flutes: projecting
         two-thirds of their diameter, they cast their own shadow down the
         facade and the flutes carry vertical shadow lines all the way up. */
      const colD = cu(3.4), colH = (yT - yF) - cu(6);
      /* Clear of the five oak beams. The beams run out to fifteen cubits each
         side of the axis—Middot 3:7 has each one projecting a cubit further
         than the one below—and the inner pair of columns stood at eleven and
         a half, so the beams ran straight through them. Set outside the widest
         beam the four spread across the front the way the Bar Kokhba coins
         show them, rather than crowding the doorway. */
      for(const zc of [AXIS-cu(32), AXIS-cu(18), AXIS+cu(18), AXIS+cu(32)])
        B.column({mat:'gold', layer:'sanct', x:cu(EW.templeE+1.6), z:zc, y:yF, d:colD,
                  h:colH, order:'corinthian', seg:20, flutes:24, uvU:0.3});
      /* the entablature and cornice they carry, returned against the wall */
      B.box('gold','sanct',{as:'architrave', x:cu(EW.templeE+1.4), z:AXIS, y:yF+colH, sx:colD*1.85,
        sy:cu(3.4), sz:cu(70), uv:0.4, ao:1, aoBot:0.7});
      B.box('gold','sanct',{as:'cornice', x:cu(EW.templeE+1.8), z:AXIS, y:yF+colH+cu(3.4), sx:colD*2.3,
        sy:cu(2.0), sz:cu(72), uv:0.45, ao:1, aoBot:0.8});
    });

    /* =============== the body of the house ===================== */
    B.part('sanctuary',{name:INFO.sanctuary.n, key:'sanctuary',
                        atLocal:[cu(H.hekhal.w+20), yT, AXIS]},()=>{
      const bw=cu(H.hekhalE.e);              // east face of the body, x = 157c

      /* north and south walls, twenty-five cubits thick, containing the
         three stories of cells */
      for(const [z0,z1] of [[bodyZ0, hekZ0],[hekZ1, bodyZ1]])
        B.box('ashlarWhite','sanct',{x:(cu(H.outerW.w)+bw)/2, z:(z0+z1)/2, y:yF,
          sx:bw-cu(H.outerW.w), sy:yT-yF, sz:z1-z0, uv:1/9.6, ao:1, grad:0.14});
      /* the west end: wall, cells, wall—seventeen cubits */
      B.box('ashlarWhite','sanct',{x:(cu(H.outerW.w)+cu(H.debir.w))/2, z:AXIS, y:yF,
        sx:cu(H.debir.w)-cu(H.outerW.w), sy:yT-yF, sz:hekZ1-hekZ0,
        uv:1/9.6, ao:1, grad:0.14});
      /* the east wall of the Hekhal, with its doorway of twenty by ten */
      const de=cu(H.hekhalE.e), dw=cu(H.hekhalE.w);
      for(const [z0,z1] of [[hekZ0, AXIS-cu(5)],[AXIS+cu(5), hekZ1]])
        B.box('ashlarWhite','sanct',{x:(de+dw)/2, z:(z0+z1)/2, y:yF, sx:de-dw,
          sy:yT-yF, sz:z1-z0, uv:1/9.6, ao:1, grad:0.14});
      B.box('ashlarWhite','sanct',{x:(de+dw)/2, z:AXIS, y:yF+cu(20), sx:de-dw,
        sy:yT-yF-cu(20), sz:cu(10), uv:1/9.6, ao:1, grad:0.1});
      B.poly('marbleFloor','sanct',[[dw,AXIS-cu(5)],[de,AXIS-cu(5)],
        [de,AXIS+cu(5)],[dw,AXIS+cu(5)]], yF+0.05, 1/4, 0.86);          // its threshold, as deep as the wall
      /* The side of it that faces the porch is gilded: the inner gate was "all
         over covered with gold, as was its whole wall about it" (War 5.210). So
         the plate runs the full width of the porch and up to its ceiling. */
      const leaf=0.10, lx=de+leaf/2;
      for(const [z0,z1] of [[bodyZ0, AXIS-cu(5)],[AXIS+cu(5), bodyZ1]])
        B.box('gold','sanct',{x:lx, z:(z0+z1)/2, y:yF, sx:leaf, sy:cu(50),
          sz:z1-z0, uv:0.5, ao:1, grad:0.12});
      B.box('gold','sanct',{x:lx, z:AXIS, y:yF+cu(20), sx:leaf, sy:cu(30),
        sz:cu(10), uv:0.5, ao:1, grad:0.1});
      /* its four doors, two outer and two inner, plated with gold */
      for(const s of [-1,1]){
        B.box('gold','sanct',{x:de-0.3, z:AXIS+s*cu(2.4), y:yF, sx:0.4,
          sy:cu(19.4), sz:cu(4.6), uv:0.6, ao:1});
        B.box('gold','sanct',{x:dw+0.3, z:AXIS+s*cu(2.4), y:yF, sx:0.4,
          sy:cu(19.4), sz:cu(4.6), uv:0.6, ao:1});
      }
      /* THE BABYLONIAN VEIL, and this is where it belongs. Josephus: the
         inner house "had golden doors... but BEFORE THESE DOORS there was a
         veil of equal largeness with the doors. It was a Babylonian curtain,
         embroidered with blue, and fine linen, and scarlet, and purple"
         (War 5.211–212)—so it hangs in the porch, in front of the Hekhal's
         doors, and is seen from outside through the open porch archway. It is
         sized to the doorway, as Josephus says: 20 x 10 cubits by Middot 4:1,
         which Josephus gives instead as 55 x 16. */
      B.box('veil','sanct',{as:'curtain', x:de+0.28, z:AXIS, y:yF, sx:0.13,
        sy:cu(20.6), sz:cu(10.6), uv:0.14, ao:1, grad:0.22});

      /* a string course marking the head of the cells at forty cubits,
         and the cornice at the top */
      for(const yy of [yF+cu(40)])
        for(const [z0,z1] of [[bodyZ0,bodyZ0],[bodyZ1,bodyZ1]])
          B.box('ashlarWhite','sanct',{x:(cu(H.outerW.w)+bw)/2, z:z0, y:yy,
            sx:bw-cu(H.outerW.w)+0.5, sy:0.6, sz:0.5, uv:0.4, ao:1});

      /* the mesibbah—the winding stair that rose from the northeast
         corner to the roof and the upper chamber (Middot 4:5) */
      B.box('ashlarWhite','sanct',{x:cu(EW.templeE-27), z:bodyZ0-cu(2.4), y:yF, sx:cu(16),
        sy:cu(62), sz:cu(5), uv:0.24, ao:1, grad:0.14});

      /* ---- the roofs, and the golden spikes against the birds ---- */
      const par=cu(HEIGHT.parapet);
      B.slabRoof('paving','sanct',{x:(cu(H.outerW.w)+bw)/2, z:AXIS, y:yT-par-0.6,
        sx:bw-cu(H.outerW.w), sz:bodyZ1-bodyZ0, t:0.6, cornice:0.7,
        parapet:par, uv:0.24});
      B.slabRoof('paving','sanct',{x:(cu(H.porch.w)+cu(H.porchWall.e))/2, z:AXIS,
        y:yT-par-0.6, sx:cu(H.porchWall.e)-cu(H.porch.w),
        sz:frontZ1-frontZ0, t:0.6, cornice:0.8, parapet:par+cu(1), uv:0.24});
      /* the kelay orev: iron-and-gold spikes a cubit high along the eaves */
      for(let i=0;i<34;i++){
        const z=lerp(frontZ0+0.6, frontZ1-0.6, i/33);
        B.cyl('gold','sanct',{x:cu(H.porchWall.e)+0.55, z, y:yT+cu(1), r0:0.09,
          r1:0.01, h:cu(1), seg:6, uvU:2, uvV:2, ao:1});
      }
      for(let i=0;i<26;i++){
        const x=lerp(cu(H.outerW.w)+0.5, bw, i/25);
        for(const z of [bodyZ0-0.4, bodyZ1+0.4])
          B.cyl('gold','sanct',{x, z, y:yT+cu(1), r0:0.09, r1:0.01, h:cu(1),
            seg:6, uvU:2, uvV:2, ao:1});
      }
    });

    /* =============== what is inside ============================
       LAYERS: the fabric of the building—walls, floors, ceilings,
       paneling, the veils—goes in 'sanct', which the section plane cuts.
       The furniture goes in 'interior', which appears only when the section
       is on and is never cut, so that the menorah is not sliced off with
       the wall it stands against. */
    B.part('hekhal',{name:INFO.hekhal.n, key:'hekhal',
                     atLocal:[cu((H.hekhal.e+H.hekhal.w)/2), yF+cu(20), AXIS]},()=>{
      /* the floor of the Holy Place and the Holy of Holies */
      B.poly('cedar','sanct',[[cu(H.debir.w),hekZ0],[cu(H.hekhal.e),hekZ0],
        [cu(H.hekhal.e),hekZ1],[cu(H.debir.w),hekZ1]], yF+0.04, 1/4, 1.0);
      /* the ceiling of the Holy Place, forty cubits up */
      B.box('gold','sanct',{x:(cu(H.debir.w)+cu(H.hekhal.e))/2, z:AXIS,
        y:yF+cu(40), sx:cu(H.hekhal.e)-cu(H.debir.w), sy:0.7, sz:hekZ1-hekZ0,
        uv:0.35, ao:0.8, aoBot:0.6});
      /* the walls: boarded with cedar and then overlaid with gold—
         "he overlaid the house within with pure gold" (1 Kings 6:21) */
      for(const z of [hekZ0+0.14, hekZ1-0.14])
        B.box('gold','sanct',{x:(cu(H.debir.w)+cu(H.hekhalE.w))/2, z, y:yF,
          sx:cu(H.hekhalE.w)-cu(H.debir.w), sy:cu(40), sz:0.28, uv:0.3,
          ao:1, grad:0.18});

      /* the three stories of cells, fifteen north, fifteen south, eight
         west, widening as they rise: five cubits, six, then seven */
      for(let tier=0;tier<3;tier++){
        const yy=yF+cu(1+tier*13);
        for(const side of [-1,1]){
          for(let i=0;i<15;i++){
            const x=lerp(cu(H.debir.w)+cu(2), cu(H.hekhalE.w)-cu(2), i/14);
            B.box('ashlarFine','sanct',{x, z:AXIS+side*cu(13+tier*0.5),
              y:yy, sx:cu(3.4), sy:0.3, sz:cu(5+tier), uv:0.4, ao:0.6});
          }
        }
      }

      /* the menorah on the south, the table on the north, the golden
         altar of incense between them before the veil */
      const fx=cu(H.hekhal.w+11);
      /* --- the seven-branched lampstand --- */
      B.pushT(fx, yF+0.06, AXIS+cu(4.4));
      B.cyl('gold','interior',{x:0,z:0,y:0,r0:0.30,r1:0.20,h:0.22,seg:14,
        capTop:true,uvU:1,uvV:1,ao:1});
      B.cyl('gold','interior',{x:0,z:0,y:0.22,r0:0.07,r1:0.055,h:1.35,seg:10,
        uvU:1.4,uvV:1.4,ao:1});
      for(let b=1;b<=3;b++){
        for(const s of [-1,1]){
          const R=b*0.20, top=0.55+ (3-b)*0.02;
          /* the branch, drawn as a quarter arc of short segments */
          for(let k=0;k<7;k++){
            const a0=k/7*Math.PI/2, a1=(k+1)/7*Math.PI/2;
            const p0=[s*R*Math.sin(a0), top+R*(1-Math.cos(a0))];
            const p1=[s*R*Math.sin(a1), top+R*(1-Math.cos(a1))];
            const L=Math.hypot(p1[0]-p0[0],p1[1]-p0[1]);
            B.pushT(p0[0],p0[1],0);
            B.pushRotZ(Math.atan2(p1[1]-p0[1], p1[0]-p0[0])-Math.PI/2);
            B.cyl('gold','interior',{x:0,z:0,y:0,r0:0.042,r1:0.042,h:L,seg:6,
              uvU:2,uvV:2,ao:1});
            B.pop(); B.pop();
          }
          B.cyl('gold','interior',{x:s*R,z:0,y:top+R,r0:0.042,r1:0.042,h:1.57-top-R,
            seg:6,uvU:2,uvV:2,ao:1});
          B.cyl('gold','interior',{x:s*R,z:0,y:1.57,r0:0.085,r1:0.05,h:0.11,seg:8,
            capTop:true,uvU:2,uvV:2,ao:1});
          B.box('fire','interior',{x:s*R,z:0,y:1.68,sx:0.07,sy:0.14,sz:0.07,uv:3,ao:1});
        }
      }
      B.cyl('gold','interior',{x:0,z:0,y:1.57,r0:0.085,r1:0.05,h:0.11,seg:8,
        capTop:true,uvU:2,uvV:2,ao:1});
      B.box('fire','interior',{x:0,z:0,y:1.68,sx:0.07,sy:0.14,sz:0.07,uv:3,ao:1});
      B.pop();

      /* --- the table of the bread of the Presence --- */
      B.pushT(fx, yF+0.06, AXIS-cu(4.4));
      B.box('gold','interior',{x:0,z:0,y:0.72,sx:cu(2),sy:0.14,sz:cu(1),uv:0.8,ao:1});
      B.box('gold','interior',{x:0,z:0,y:0.86,sx:cu(2)+0.06,sy:0.07,sz:cu(1)+0.06,
        uv:1.2,ao:1});
      for(const s of [-1,1]) for(const q of [-1,1])
        B.cyl('gold','interior',{x:s*(cu(1)-0.07),z:q*(cu(0.5)-0.07),y:0,r0:0.05,
          r1:0.04,h:0.72,seg:8,uvU:2,uvV:2,ao:1});
      /* twelve loaves, in two piles of six, with air between them: Menahot 11:6
         lays them on rods so that they will not go moldy */
      for(const s of [-1,1]) for(let k=0;k<6;k++)
        B.box('plaster','interior',{x:s*cu(0.5),z:0,y:0.945+k*0.066,sx:cu(0.8)-(k%2)*0.02,
          sy:0.046,sz:cu(0.7)-((k+1)%2)*0.02,uv:1.5,ao:1});
      B.pop();

      /* --- the golden altar of incense, before the veil --- */
      B.pushT(cu(H.hekhal.w+4), yF+0.06, AXIS);
      B.box('gold','interior',{x:0,z:0,y:0,sx:cu(1),sy:cu(2),sz:cu(1),uv:1,ao:1});
      B.box('gold','interior',{x:0,z:0,y:cu(2),sx:cu(1.2),sy:0.09,sz:cu(1.2),
        uv:1.2,ao:1});
      for(const s of [-1,1]) for(const q of [-1,1])
        B.box('gold','interior',{x:s*cu(0.5),z:q*cu(0.5),y:cu(2)+0.09,sx:0.07,
          sy:0.14,sz:0.07,uv:2,ao:1});
      B.box('fire','interior',{x:0,z:0,y:cu(2)+0.1,sx:cu(0.7),sy:0.10,sz:cu(0.7),
        uv:2,ao:1});
      B.pop();
    });

    /* --- the Holy of Holies, and the two veils one cubit apart --- */
    B.part('debir',{name:INFO.debir.n, key:'debir',
                    atLocal:[cu(HOH_X), yF+cu(14), AXIS]},()=>{
      B.box('veil','sanct',{x:cu(H.traksin.e)-0.09, z:AXIS, y:yF, sx:0.12,
        sy:cu(40)-0.7, sz:hekZ1-hekZ0, uv:0.1, ao:1, grad:0.3});
      B.box('veil','sanct',{x:cu(H.traksin.w)+0.09, z:AXIS, y:yF, sx:0.12,
        sy:cu(40)-0.7, sz:hekZ1-hekZ0, uv:0.1, ao:1, grad:0.3});
      /* the floor of the innermost room, and nothing standing on it */
      B.poly('cedar','sanct',[[cu(H.debir.w),hekZ0],[cu(H.debir.e),hekZ0],
        [cu(H.debir.e),hekZ1],[cu(H.debir.w),hekZ1]], yF+0.06, 1/3, 0.92);
      /* es-Sakhra, the rock the floor is laid over. Its top comes through by
         three fingers, which is what Yoma 5:2 says of the stone in this room. */
      B.box('rock','sanct',{as:'outcrop', x:cu(HOH_X),z:AXIS,y:yF-0.5,sx:cu(11),sy:0.61,
        sz:cu(11),proud:0.05,uv:0.4,ao:0.6});
    });
  });
}

/* =====================================================================
 *  GROUND HEIGHT—one query used by the crowd placement below, by the guide's
 *  standing viewpoints, and by the near plane, which asks how far the eye is
 *  off the ground beneath it. Keep it that way: when buildPeople carried its
 *  own hardcoded heights they fell out of step with the geometry and the
 *  figures floated meters above the southern staircase.
 * ===================================================================== */
const _pl=[0,0];
function toPrecinct(x,z){
  const dx=x-SQ_NW[0], dz=z-SQ_NW[1];
  _pl[0]=dx*U_EAST[0]+dz*U_EAST[1];
  _pl[1]=dx*V_SOUTH[0]+dz*V_SOUTH[1];
  return _pl;
}
const STOA_NORTH = PLAT.SW[1]-STOA.inset-STOA.aisleS-STOA.nave-STOA.aisleN;       // where the Stoa's pavement begins
function groundHeightAt(x,z){
  const p=toPrecinct(x,z), px=p[0], pz=p[1];
  const inCourts = px>CT.x0 && px<CT.x1 && pz>CT.z0 && pz<CT.z1;
  if(inCourts){
    if(px < cu(AZ.x1)){                       // the Azarah
      /* THE SANCTUARY FLOOR. Six cubits over the Court of the Priests, up the
         twelve steps at the porch; without it you walked to the door and were
         held on the pavement outside, with the whole house a solid block. The
         porch throws fifteen-cubit shoulders each side of the seventy-cubit
         body, so the footprint is wider at the front—Middot 4:7's lion,
         narrow behind and broad in front. */
      const inPorchX = px > cu(HOUSE.porch.w) && px < PORCH_STEP_W;
      const halfW = cu((inPorchX ? HOUSE_FRONT_W : HOUSE_BODY_W)/2);
      if(px > cu(EW.templeW) && px < PORCH_STEP_W && Math.abs(pz-AXIS) < halfW)
        return LEV.house;
      /* the twelve steps up to it */
      if(Math.abs(pz-AXIS) < cu(30) && px >= PORCH_STEP_W && px < PORCH_STEP_E)
        return lerp(LEV.house, LEV.priests,
                    (px-PORCH_STEP_W)/(PORCH_STEP_E-PORCH_STEP_W));

      /* THE ALTAR AND ITS RAMP. The ramp first: its head lands on the sovev at
         fourteen cubits from the center, which is inside the base's sixteen,
         so the two overlap and the ramp is the one on top. */
      const acx = cu((ALTAR.x0+ALTAR.x1)/2);
      const rz0 = AXIS+cu(14), rz1 = rz0+cu(ALTAR.ramp.len);
      if(Math.abs(px-acx) < cu(ALTAR.ramp.wide/2) && pz > rz0 && pz < rz1)
        return lerp(LEV.priests+cu(9), LEV.priests, (pz-rz0)/(rz1-rz0));
      /* and the altar itself, which steps inward as it rises: you stand on it,
         not in it. Figures placed at the court's level stood buried in solid
         stone up to the chest. */
      const half = Math.max(Math.abs(px-acx), Math.abs(pz-AXIS))/CUBIT;
      if(half < 16) return LEV.priests +
        cu(half < 13 ? 10 : half < 14 ? 9 : half < 15 ? 6 : 1);

      /* the Court of Israel, and the duchan's three steps along its west side */
      const st = Math.ceil(EW.israelW+3-px/CUBIT);
      return st > 3 ? LEV.priests : LEV.israel+(st > 0 ? cu(2.5)/3*st : 0);
    }
    return LEV.women;                          // the Court of the Women
  }
  /* the twelve steps and the chel ramp up to the courts */
  const band = STEP_RUN;
  const ox = Math.max((CT.x0-CT_FACE)-px, px-(CT.x1+CT_FACE), 0);
  const oz = Math.max((CT.z0-CT_FACE)-pz, pz-(CT.z1+CT_FACE), 0);
  const o = Math.max(ox,oz);
  if(o < band + CHEL_W && px>CT.x0-CT_FACE-band-CHEL_W-1 && px<CT.x1+CT_FACE+band+CHEL_W+1
     && pz>CT.z0-CT_FACE-band-CHEL_W-1 && pz<CT.z1+CT_FACE+band+CHEL_W+1){
    if(o < band) return lerp(LEV.women, ESP, o/band);
    return ESP;
  }
  /* the southern staircase, outside the wall, and all that goes with it */
  const so = southFloorAt(x,z);
  if(so !== null) return so;
  /* the fortress and its stairs stand over the esplanade at its northwest
     corner, so they are tested before the platform claims the ground */
  const ant = antoniaFloorAt(x,z);
  if(ant !== null) return ant;
  if(outsidePlatform(x,z) < -1.5) return z > STOA_NORTH ? ESP+0.06 : ESP;   // the Stoa's own pavement
  /* the stair on Robinson's Arch and the landing where it turns; then the
     street under the western wall, the narrow one over its shops, and the
     landings at the two gates */
  const rob = robinsonFloorAt(x,z);
  if(rob !== null) return rob;
  /* the stair at the eastern gate, and the court at its foot */
  const stair = eastStairFloorAt(x,z);
  if(stair !== null) return stair;
  /* the deck you can walk out on, Wilson's, which used to drop you through the
     roadway onto the valley floor */
  const deck = causewayDeckAt(x,z);
  const street = westStreetFloorAt(x,z);
  const g = Math.max(groundLevel(x,z), street===null ? -1e9 : street);
  return (deck !== null && deck > g) ? deck : g;
}

/* =====================================================================
 *  figures, for scale—about 1.70 m, which is the mean stature from
 *  Second Temple period burials in the Jerusalem area
 * ===================================================================== */
function buildPeople(B){
  const rand = mulberry32(31459);
  const occupied=[];
  const emit = o=>{
    const priest=o.mat==='linen';
    o.role=priest?'priest':'pilgrim';
    o.gender=priest||o.menOnly?'man':(rand()<0.46?'woman':'man');
    o.variant=Math.floor(rand()*12);
    o.mantle=['clothA','clothB','clothC','clothD'][Math.floor(rand()*4)];
    const m=B.M, wx=m[0]*o.x+m[8]*o.z+m[12], wz=m[2]*o.x+m[10]*o.z+m[14];
    const [px,pz]=toPrecinct(wx,wz);
    // Enforce the boundary after transforming EVERY placement into world space.
    const inner=px>cu(AZ.x0)-0.6 && px<cu(AZ.x1)+0.6 &&
                pz>cu(AZ.z0)-0.6 && pz<cu(AZ.z1)+0.6;
    if(inner && (o.gender==='woman' || (!priest && px<cu(EW.israelW)))) return;
    if(occupied.some(p=>Math.hypot(p[0]-wx,p[1]-wz)<0.85)) return;
    /* nor in a column, nor on its foot */
    if(B.shafts.some(c=>Math.hypot(c[0]-wx,c[1]-wz)<c[2]*0.68+0.35)) return;
    occupied.push([wx,wz]);
    B.person(o);
  };
  const put = (x,z,y,mat,face)=> emit({x,z,y,mat,face:face===undefined?rand()*6.283:face,
                                           h:1.62+rand()*0.16});
  const crowd = (n, fn) => { for(let i=0;i<n;i++) fn(rand); };
  const lay = ['clothA','clothB','clothC','clothD'];
  const pick = r => lay[(r()*lay.length)|0];

  /* on the southern steps and the plaza below */
  crowd(46, r=>{
    let x, zz, tries=0;
    do{ x = GATES.double.at - 38 + r()*70; zz = SOUTH.inner + 1.5 + r()*46; tries++; }
    while(tries<40 && SOUTH.baths.some(b=>Math.hypot(b[0]-x, b[1]-zz) < 3.4));
    put(x, zz, groundHeightAt(x,zz), pick(r));
  });
  /* on the esplanade */
  crowd(64, r=>{
    let x,z,tries=0;
    do{ x = 20+r()*280; z = 40+r()*430; tries++; }
    while(tries<80 && (outsidePlatform(x,z)>-20 || (()=>{
      const [px,pz]=toPrecinct(x,z), margin=CT_FACE+CHEL_W+STEP_RUN+2;
      return px>CT.x0-margin && px<CT.x1+margin && pz>CT.z0-margin && pz<CT.z1+margin;
    })()));
    if(tries===80) return;
    put(x,z,groundHeightAt(x,z),pick(r));
  });
  /* under the Royal Stoa */
  crowd(26, r=>{
    const x=30+r()*230, z=PLAT.SW[1]-6-r()*30;
    put(x,z,groundHeightAt(x,z),pick(r));
  });
  /* in Solomon's Porch */
  crowd(18, r=>{
    const t=r(), d=4+r()*11;
    const p=[lerp(PLAT.NE[0],PLAT.SE[0],t), lerp(PLAT.NE[1],PLAT.SE[1],t)];
    const px=p[0]-d*0.997, pz=p[1]-d*0.074;
    put(px, pz, groundHeightAt(px,pz), pick(r));
  });

  inPrecinct(B,()=>{
    /* in the Court of the Women */
    crowd(30, r=>{
      const x=cu(CW.x0+44)+r()*cu(CW.x1-CW.x0-88);
      const z=cu(CW.z0+12)+r()*cu(CW.z1-CW.z0-24);
      emit({x,z,y:LEV.women,mat:pick(r),face:-Math.PI/2+ (r()-0.5),h:1.60+rand()*0.16});
    });
    /* Israelite men in the Court of Israel, facing the altar, east of the
       duchan's steps, which were the Levites' */
    crowd(22, r=>{
      const x=cu(EW.israelW+3)+0.45+r()*cu(3.3);
      const z=cu(AZ.z0)+cu(8)+r()*(cu(135)-cu(16));
      if(Math.abs(z-AXIS)<cu(14) && x>cu(EW.israelW+5.4)) return;       // the Nicanor gatehouse stands out into the court
      emit({x,z,y:LEV.israel,menOnly:true,mat:pick(r),face:-Math.PI/2,h:1.62+rand()*0.14});
    });
    /* Priests in white ABOUT the altar—not in it. The box they were drawn
       from covered the altar's whole footprint, so a third of them stood inside
       thirty-two cubits of solid stone. */
    const acx = cu((ALTAR.x0+ALTAR.x1)/2);
    crowd(16, r=>{
      let x,z,tries=0;
      do{ x=PORCH_STEP_E+r()*cu(46); z=AXIS-cu(24)+r()*cu(48); tries++; }
      while(tries<24 && (Math.max(Math.abs(x-acx), Math.abs(z-AXIS)) < cu(17.5) ||
        (Math.abs(x-acx)<cu(ALTAR.ramp.wide/2)+0.7 && z>AXIS+cu(14))));
      if(tries===24) return;
      emit({x,z,y:LEV.priests,mat:'linen',face:r()*6.283,h:1.63+rand()*0.14});
    });
    /* On the ramp, ON it. Their height was interpolated over a span that was
       not the ramp's—it starts two cubits south of where they were being put
       down and runs thirty-two, not thirty—so they climbed a slope steeper
       than the one under them and stood a foot clear of it at the top. Both
       ends now come from the ramp's own line. */
    const rz0=AXIS+cu(14), rz1=rz0+cu(ALTAR.ramp.len), rTop=LEV.priests+cu(9);
    crowd(5, r=>{
      const q  = 0.10 + 0.82*r();
      const zz = lerp(rz0, rz1, q);
      emit({x:acx+(r()-0.5)*cu(10), z:zz,
                y:lerp(rTop, LEV.priests, q), mat:'linen', face:Math.PI, h:1.64});
    });
    /* two priests at the door of the Sanctuary */
    emit({x:cu(EW.templeE+5), z:AXIS-cu(3), y:LEV.priests, mat:'linen', face:Math.PI, h:1.66});
    emit({x:cu(EW.templeE+5), z:AXIS+cu(3), y:LEV.priests, mat:'linen', face:Math.PI, h:1.64});
  });
}

/* =====================================================================
 *  The fires, as light sources. Positions match the geometry above: the
 *  altar hearth, the menorah, the golden altar of incense. The two indoor
 *  ones are switched on only when the Sanctuary is sectioned—with no
 *  shadowing they would otherwise glow straight through its walls.
 * ===================================================================== */
/* Where the three fires burn, in cubits east, from the things that hold them:
   the altar, the lampstand and the altar of incense as buildSanctuary sets them
   out. Written down as numbers they stayed behind when the courts were moved. */
const FIRES = { altar:(ALTAR.x0+ALTAR.x1)/2, lamps:HOUSE.hekhal.w+11, incense:HOUSE.hekhal.w+4 };
const FIRE_LIGHTS = (()=>{
  const at = (xc, zc, y) => { const p = precinctToWorld(xc, zc); return [p[0], y, p[1]]; };
  return [
    { name:'altar',   indoor:false, r:20, col:[1.00,0.42,0.13],
      at: at(FIRES.altar, AXIS_Z, LEV.priests + cu(11)) },
    { name:'menorah', indoor:true,  r:11, col:[1.00,0.58,0.24],
      at: at(FIRES.lamps, AXIS_Z+4.4, LEV.house + 1.75) },
    { name:'incense', indoor:true,  r:7,  col:[1.00,0.56,0.22],
      at: at(FIRES.incense, AXIS_Z, LEV.house + 1.20) },
  ];
})();

/* =====================================================================
 *  FIRE AND SMOKE—billboard emitters.
 *
 *  These are NOT part of the main geometry buffer. Each puff is four
 *  vertices sharing one anchor point; the vertex shader expands them into a
 *  camera-facing quad and animates them from a looping life fraction, so
 *  there is no per-frame CPU work and no buffer to update. Flames are drawn
 *  additively, smoke with ordinary alpha, in that order.
 *
 *  A caution kept in the panel text as well: what the sources attest is a
 *  perpetual fire and a smoke column visible across the city. The shape and
 *  motion of flames is not evidence of anything, so this is deliberately
 *  restrained, and it can be switched off.
 * ===================================================================== */
const PUFFS = (()=>{
  const V=[], flame=[], smoke=[];
  const rnd = mulberry32(90210);
  let n=0;
  const quad = (at, size, rise, kind, list) => {
    const base=n*4, seed=rnd();
    for(const [cx,cy] of [[-1,-1],[1,-1],[1,1],[-1,1]])
      V.push(at[0],at[1],at[2], cx,cy, seed,size,rise,kind);
    list.push(base,base+1,base+2, base,base+2,base+3);
    n++;
  };
  const at = (xc,zc,y) => { const p=precinctToWorld(xc,zc); return [p[0],y,p[1]]; };

  /* ---- the altar hearth: 24 cubits square, and its column of smoke ---- */
  const hearth = LEV.priests + cu(10);
  const spread = cu(11);
  for(let i=0;i<46;i++){
    const ox=(rnd()-0.5)*spread, oz=(rnd()-0.5)*spread;
    const p=at(FIRES.altar + ox/CUBIT, AXIS_Z + oz/CUBIT, hearth + 0.25);
    quad(p, 0.85+rnd()*1.05, 2.2+rnd()*3.0, 0, flame);
  }
  for(let i=0;i<76;i++){
    const ox=(rnd()-0.5)*spread*0.8, oz=(rnd()-0.5)*spread*0.8;
    const p=at(FIRES.altar + ox/CUBIT, AXIS_Z + oz/CUBIT, hearth + 2.6);
    quad(p, 2.4+rnd()*3.4, 26+rnd()*26, 1, smoke);
  }

  /* ---- the seven lamps of the menorah ---- */
  for(let b=-3;b<=3;b++){
    const R=Math.abs(b)*0.20*Math.sign(b||1);
    const p=at(FIRES.lamps, AXIS_Z+4.4, LEV.house+1.80);
    quad([p[0]+U_EAST[0]*R, p[1], p[2]+U_EAST[1]*R], 0.085, 0.14, 0, flame);
  }
  /* ---- the golden altar of incense, and its thread of smoke ---- */
  const inc = at(FIRES.incense, AXIS_Z, LEV.house + cu(2) + 0.14);
  quad(inc, 0.10, 0.12, 0, flame);
  for(let i=0;i<10;i++) quad(inc, 0.16+rnd()*0.16, 2.4+rnd()*1.6, 1, smoke);

  return { vertices:new Float32Array(V),
           indices:new Uint16Array([...flame, ...smoke]),
           flameCount:flame.length, smokeCount:smoke.length };
})();

/* =====================================================================
 *  overlays: the 500-cubit square, and a cubit grid
 * ===================================================================== */
function buildOverlays(B){
  /* the pre-Herodian square, drawn as a low ribbon on the pavement */
  B.part('square',{name:INFO.square.n, key:'square',
                   at:[(SQ_NW[0]+SQ_SE[0])/2, 2, (SQ_NW[1]+SQ_SE[1])/2]},()=>{
    const R=[SQ_NW,SQ_NE,SQ_SE,SQ_SW];
    for(let i=0;i<4;i++)
      B.wall('marker','overlay',{from:R[i],to:R[(i+1)%4],y0:ESP+0.10,y1:ESP+0.55,
        thick:1.5,uv:0.5,caps:false,ao:1});
    /* corner posts, taller, so the square reads from the air */
    for(const p of R)
      B.box('marker','overlay',{x:p[0],z:p[1],y:ESP+0.1,sx:2.2,sy:6.5,sz:2.2,
        uv:0.4,ao:1,skip:'B'});
  });

  /* a grid of fifty cubits on the esplanade */
  inPrecinct(B,()=>{
    for(let i=0;i<=10;i++){
      const t=cu(i*50);
      B.box('marker','grid',{x:t,z:cu(250),y:ESP+0.09,sx:0.30,sy:0.06,sz:cu(500),
        uv:0.3,ao:1,skip:'B'});
      B.box('marker','grid',{x:cu(250),z:t,y:ESP+0.09,sx:cu(500),sy:0.06,sz:0.30,
        uv:0.3,ao:1,skip:'B'});
    }
  });
}

/* =====================================================================
 *  assemble
 * ===================================================================== */
/* The phases, so that the caller can yield to the browser between them and
   the progress bar actually means something. */
const SCENE_STEPS = [
  ['shaping the hill',         B=>buildTerrain(B)],
  ['cutting the retaining walls', B=>buildRetainingWalls(B)],
  ['paving the esplanade',     B=>{ buildEsplanade(B); buildStreet(B); }],
  ['the city round about',     B=>buildCity(B)],
  ['raising the colonnades',   B=>buildPorticoes(B)],
  ['the Royal Stoa',           B=>buildRoyalStoa(B)],
  ['the Antonia',              B=>buildAntonia(B)],
  ['the gates and staircases', B=>buildGates(B)],
  ['the reservoirs',            B=>buildPools(B)],
  ['the soreg and the chel',   B=>buildSoregAndChel(B)],
  ['the courts',               B=>{ buildCourtWalls(B); buildCourtOfWomen(B);
                                    buildNicanor(B); }],
  ['the altar',                B=>buildAzarah(B)],
  ['the Sanctuary',            B=>buildSanctuary(B)],
  ['the crowds',               B=>{ buildPeople(B); buildOverlays(B); }],
];

function finishScene(B){
  /* resolve precinct-local label anchors into world space */
  for(const p of B.parts){
    if(p.atLocal){
      const w = precinctToWorld(p.atLocal[0]/CUBIT, p.atLocal[2]/CUBIT);
      p.at = [w[0], p.atLocal[1], w[1]];
    }
  }
  return B.compile();
}

/* synchronous build—used by the headless checks */
function buildScene(progress){
  const B = new Builder();
  SCENE_STEPS.forEach(([label,fn],i)=>{
    if(progress) progress((i+1)/(SCENE_STEPS.length+1), label);
    fn(B);
  });
  return finishScene(B);
}
