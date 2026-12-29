/* =====================================================================
 *  50—the platform: terrain, retaining walls, esplanade, colonnades,
 *       the Royal Stoa, the Antonia, and every way in.
 * ===================================================================== */
'use strict';

const sq2 = a => a*a;
const sstep = t => smoothstep(clamp(t,0,1));

/* ------------------------------------------------------------------ *
 *  Ground level, meters relative to the esplanade (which is 0, and in
 *  reality about 740 m above sea level).
 *  Targets: the street west of the wall, by its own levels; the Ophel plaza
 *  south of the steps ≈ -14; the Kidron bed east ≈ -80; the Upper City
 *  crest ≈ +30; the summit of the Mount of Olives ≈ +86.
 * ------------------------------------------------------------------ */
function rawGround(x,z){
  let h = -13.5;                                     // shoulder of the hill

  /* Tyropoeon valley. Its bed passes under the platform's southwest corner and
     runs up past the western wall toward the northwest, shallower as it goes,
     so the street that climbs beside the wall lies more and more above it. */
  const up = clamp((PLAT.SW[1]-z)/PLAT.SW[1], -0.4, 1);     // 0 at that corner, 1 at the next
  h -= (10.5 - 6.5*up) * Math.exp(-sq2((x + 14 + 34*up)/44));

  /* the western hill: the Upper City */
  h += 50 * sstep((-x - 30)/230);

  /* Kidron valley—north–south, about 120 m east of the eastern wall,
     deepening as it runs south past the corner */
  const kvx = 402 - (z-26)*0.03;
  const kid = Math.exp(-sq2((x - kvx)/98));
  h -= 40 * kid;
  h -= 30 * sstep((z-120)/380) * Math.exp(-sq2((x - kvx)/135));

  /* the Mount of Olives beyond it */
  h += 118 * sstep((x - 470)/340);

  /* southward, down to the saddle before the City of David */
  h -= 24 * sstep((z - 495)/250);

  /* northward, up onto Bezetha */
  h += 30 * sstep((-z - 15)/200);

  /* The street under the western wall. The ground lies just below its pavement,
     and falls away or climbs from it over the next twenty-five meters; at the
     street's southern end the two run together. */
  const beside = sstep((z-(STREET_Z1-34))/34) * (1 - sstep((z-STREET_Z0)/40)) *
                 (1 - sstep((STREET.west-6-x)/25)) * (1 - sstep((x+3)/22));
  if(beside > 0) h = lerp(h, streetLevelAt(z) - lerp(x < STREET.west ? 0.35 : 0.9, -0.03,
                                                     sstep((z-(STREET_Z0-16))/14)), beside);

  /* The plaza south of the Mount is a built terrace cut into the slope, and
     the great staircase stands on it. Carve the hillside down to it, or the
     natural ground—about -15 here—rises through the lower steps; and down to
     the slope that joins it to the street, as far as the corner. The carve is
     deliberately wider than the paving so the graded edge falls outside it. */
  const m = (1 - sstep((STREET.wall-x)/20)) * (1 - sstep((x-240)/40)) *
            (1 - sstep((Math.abs(z - (PLAT.SW[1]+32)) - 40)/34));
  if(m > 0) h = lerp(h, Math.min(h, southSlopeAt(x) - lerp(0.9, 1.9, sstep((x-20)/40))), m);

  return h;
}

/* ------------------------------------------------------------------ *
 *  THE RESERVOIRS ARE DUG, NOT STOOD ON.
 *
 *  The hillside ran straight through both of them. A sheet of water 110 m by
 *  38 m with the terrain crossing it a meter or so under the rim is not two
 *  surfaces close together, it is two surfaces INTERSECTING, and the seam of an
 *  intersection between two nearly parallel planes is a band, not a line—it
 *  shimmered across half the Pool of Israel. Depth precision only decides how
 *  wide the band is, which is why it showed on an iPad, whose default depth
 *  buffer is half the depth of a desktop's, and not here.
 *
 *  So the ground inside each basin is cut to below its own floor. The cut is
 *  taken from the RAW hillside and applied afterwards, because each pool's rim
 *  is derived from the ground its coping stands on and a carve that fed back
 *  into that reading would chase its own tail. And it stops short of the
 *  coping—`hi` is sampled on a ring outside the basin, which the cut does not
 *  reach, so the rim is exactly where it was.
 * ------------------------------------------------------------------ */
let _poolCuts = null;
function poolCuts(){
  if(_poolCuts) return _poolCuts;
  /* WORKED OUT ON FIRST USE, not at load. Everything here is constant, but
     `rawGround` reads `HULDAH_SILL` and the stair, which are declared further
     down this file: run eagerly it reached them before they existed. The first
     call comes from the build, by which time the whole file has been read. */
  const cuts=[];
  /* the Struthion, in the Antonia's frame; the Pool of Israel, in the northern
     wall's. Both footprints are fixed by constants, so both can be worked out
     before anything is built. */
  const u = [ (PLAT.NE[0]-PLAT.NW[0])/WALL_LEN.N, (PLAT.NE[1]-PLAT.NW[1])/WALL_LEN.N ];
  const out = [ u[1], -u[0] ];
  const P = POOLS.israel;
  const along = WALL_LEN.N - P.w/2 - 6, off = P.d/2 + 7;
  cuts.push({ x:PLAT.NW[0] + u[0]*along + out[0]*off,
              z:PLAT.NW[1] + u[1]*along + out[1]*off,
              ux:u[0], uz:u[1], hw:P.w/2 + 1.0, hd:P.d/2 + 1.0, drop:4.0 });
  const T = POOLS.struthion;
  const [tx,tz] = N_FRAME.toW(ANTONIA.rock.s0 + 16,
                              ANTONIA.rock.dN - (T.d/2 + 9));
  cuts.push({ x:tx, z:tz, ux:1, uz:0,
              hw:T.w/2 + 1.0, hd:T.d/2 + 1.0, drop:2.6 });
  _poolCuts = cuts.map(c=>{
    /* the deepest the cut may go: a fixed clearance under the highest raw
       ground the coping ring touches, which is what sets the rim */
    let hi=-1e9;
    for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++)
      hi = Math.max(hi, rawGround(c.x + c.ux*i*(c.hw+5.5) + c.uz*j*(c.hd+5.5),
                                  c.z + c.uz*i*(c.hw+5.5) - c.ux*j*(c.hd+5.5)));
    return {...c, to: hi - c.drop};
  });
  return _poolCuts;
}

function groundLevel(x,z){
  let h = rawGround(x,z);
  for(const c of poolCuts()){
    const dx=x-c.x, dz=z-c.z;
    const sx =  dx*c.ux + dz*c.uz;              // along the pool
    const sz = -dx*c.uz + dz*c.ux;              // across it
    /* feathered over the last two meters, so the cut's edge is a slope in the
       hillside and not a step in it */
    const m = (1-sstep((Math.abs(sx)-c.hw)/2.0)) * (1-sstep((Math.abs(sz)-c.hd)/2.0));
    if(m > 0) h = lerp(h, Math.min(h, c.to), m);
  }
  return h;
}

/* How far (x,z) lies outside the platform quadrilateral: negative inside,
   positive outside. PLAT_RING is wound so that "inside" is to the right of
   every edge, so the least signed distance, negated, is what we want. */
function outsidePlatform(x,z){
  let best = 1e9;
  const R = PLAT_RING;
  for(let i=0;i<4;i++){
    const a=R[i], b=R[(i+1)%4];
    const ex=b[0]-a[0], ez=b[1]-a[1];
    const d = (ex*(z-a[1]) - ez*(x-a[0])) / Math.hypot(ex,ez);
    if(d < best) best = d;
  }
  return -best;
}

/* the threshold of both Huldah gates, and so the head of the southern
   staircase: 2,380 feet where the esplanade is 2,420 (Warren and Conder 1884,
   pp. 158, 164-167), the passages ramping up inside the wall to the pavement */
const HULDAH_SILL = ESP - 12.2;

/* THE STREET'S LEVEL AT A STATION, and the only thing that knows it: the ground
   beside it, Robinson's stair, the shops, the upper street and the ways up to
   the gates all ask here. It is a line through the places where the height is
   known (`STREET` in 40-data). */
const STREET_Z0 = PLAT.SW[1] - STREET.levels[0][0];        // its southern end, and
const STREET_Z1 = PLAT.SW[1] - STREET.levels[STREET.levels.length-1][0];     // northern
function streetLevelAt(z){
  const L = STREET.levels, d = PLAT.SW[1] - z;
  for(let i=1;i<L.length;i++)
    if(d < L[i][0]) return lerp(L[i-1][1], L[i][1],
                                clamp((d-L[i-1][0])/(L[i][0]-L[i-1][0]), 0, 1));
  return L[L.length-1][1];
}

/* THE SOUTHERN APPROACH, set out once, from the two gates and the stair: the
   masonry, the ground it is cut into, the floor you stand on and the crowd all
   read it. Along the foot of the wall runs one paved way, level with both
   sills. The great stair climbs to it before the Double Gate. East of the stair
   two buildings stand against it with their roofs at its level, and past the
   Triple Gate it goes down a ramp to the street. At its western end the narrow
   street comes up to it from the corner in long steps, over a row of shops,
   and below those a paved slope joins the street to the plaza. */
const SOUTH = (()=>{
  const S = SOUTH_STAIR, inner = PLAT.SW[1]+1.9, sill = HULDAH_SILL;
  const treads = Array.from({length:S.n-1}, (_,i)=> i%2 ? S.treadB : S.treadA);
  const head = inner+5.9, foot = head + treads.reduce((a,b)=>a+b, 0);
  const W = GATES.double.at - S.w/2, E = GATES.double.at + S.w/2, tg = GATES.triple.at;
  const o = { inner, sill, plaza: sill - S.rise*S.n, treads,
    head, foot, W, E,                          // of the great stair
    west: W-19, east: E+19, south: foot+30.5,  // the plaza: about 100 feet of it
    land: [tg-9, tg+9], out: inner+14.5,       // the Triple Gate's landing,
    ramp: tg+9+40,                             //   and where its ramp ends
    end: PLAT.SE[0]+5,                         // of the street to the southeast corner
    houses: [[E+1.2, E+17.2], [tg-24.5, tg-11.5]], houseD: 12,
    shops: inner+3.2,                          // the front of the shops at the west end
    lane: inner+12 };                          // and the outer edge of the slope below
  const r = mulberry32(4004);
  o.baths = Array.from({length:9}, (_,i)=>
    [GATES.double.at-40 + i*10.2 + (r()-0.5)*4, foot + 8 + (i%3)*8 + (r()-0.5)*3]);
  return o;
})();
/* the paved slope from the street's corner to the plaza, and the stepped street
   over the shops beside it, by x; each starts from the street where it meets it */
const southSlopeAt = x => lerp(streetLevelAt((SOUTH.shops+SOUTH.lane)/2), SOUTH.plaza,
  clamp((x-STREET.wall)/(SOUTH.west-STREET.wall), 0, 1));
const southStepsAt = x => lerp(streetLevelAt((SOUTH.inner+SOUTH.shops)/2), SOUTH.sill,
  clamp((x-STREET.wall)/(SOUTH.W-1-STREET.wall), 0, 1));

/* All of it as a floor. */
function southFloorAt(x,z){
  const S = SOUTH;
  if(z < S.inner || z > S.south || x < STREET.wall || x > S.end) return null;
  if(z < S.head && x >= S.W-1 && x <= S.land[1]) return S.sill;               // the way
  if(z < S.out && x > S.land[0] && x < S.ramp)
    return lerp(S.sill, S.plaza, clamp((x-S.land[1])/(S.ramp-S.land[1]), 0, 1));
  if(z < S.head+S.houseD && S.houses.some(h => x>h[0] && x<h[1])) return S.sill;
  if(z < S.shops && x < S.W-1) return southStepsAt(x);
  if(z < S.foot && x > S.W-1 && x < S.E+1){                                   // the great stair
    let c = S.foot, i = 0;
    while(i < S.treads.length && z < c) c -= S.treads[i++];
    return S.plaza + SOUTH_STAIR.rise*i;
  }
  if(x < S.west) return z < S.lane ? southSlopeAt(x) : null;
  return z < S.foot || x < S.east ? S.plaza : null;
}

/* ------------------------------------------------------------------ *
 *  push a frame whose local +X runs a→b and local +Z is 90° clockwise
 *  from it. Pass endpoints in ring order (NW→NE, NE→SE, SE→SW, SW→NW)
 *  and local +Z always points into the platform.
 * ------------------------------------------------------------------ */
function frameAlong(B,a,b){
  const dx=b[0]-a[0], dz=b[1]-a[1], len=Math.hypot(dx,dz);
  B.pushT(a[0],0,a[1]);
  B.pushRotY(Math.atan2(-dz/len, dx/len));
  return len;
}
const popFrame = B => { B.pop(); B.pop(); };

/* ------------------------------------------------------------------ *
 *  a straight wall pierced by openings. Openings are given as
 *  {at, w, h, sill} where `at` is the distance along from `from`.
 * ------------------------------------------------------------------ */
function wallOpen(B,mat,layer,o){
  const [ax,az]=o.from, [bx,bz]=o.to;
  const dx=bx-ax, dz=bz-az, len=Math.hypot(dx,dz);
  const ux=dx/len, uz=dz/len;
  const P = t => [ax+ux*t, az+uz*t];
  const ops = (o.openings||[]).slice().sort((p,q)=>p.at-q.at);
  let cur = 0;
  /* Segments are capped. Two collinear segments meeting flush produce a pair
     of coincident end quads facing opposite ways, so both are back-facing from
     outside and nothing z-fights; what the caps do buy is a proper reveal at
     every gate jamb, and closed ends where wall runs meet. */
  const common = { thick:o.thick, uv:o.uv, ao:o.ao, batter:o.batter,
                   grad:o.grad, top:o.top, aoTop:o.aoTop };
  for(const op of ops){
    const a0 = op.at - op.w/2, a1 = op.at + op.w/2;
    if(a0 > cur)
      B.wall(mat,layer, Object.assign({from:P(cur), to:P(a0), y0:o.y0, y1:o.y1,
                                       uStart:cur}, common));
    const sill = op.sill||0;
    if(sill > 0)
      B.wall(mat,layer, Object.assign({from:P(a0), to:P(a1), y0:o.y0, y1:o.y0+sill,
                                       uStart:a0, top:false}, common));
    if(o.y0+sill+op.h < o.y1)
      B.wall(mat,layer, Object.assign({from:P(a0), to:P(a1), y0:o.y0+sill+op.h, y1:o.y1,
                                       uStart:a0}, common));
    cur = a1;
  }
  if(cur < len)
    B.wall(mat,layer, Object.assign({from:P(cur), to:P(len), y0:o.y0, y1:o.y1,
                                     uStart:cur}, common));
  return len;
}

/* ------------------------------------------------------------------ *
 *  The roadway carried on arches that you can walk out along. Where the
 *  ground is, is groundHeightAt(), which knew about the terrain and the built
 *  platform but not about a deck fifteen meters over the valley—so going out
 *  along it dropped you through onto the valley floor.
 *
 *  The deck only wins where it is actually ABOVE the ground, which is what
 *  ends it at the point where the hill has risen to meet it.
 * ------------------------------------------------------------------ */
/* The Antonia's floors: the great stair up to the colonnade roofs, the landing
   at its head, the walk round the rim of the rock, and the courtyard inside the
   curtain. Without it the stair was scenery—the ground under it stayed at the
   level of the esplanade, and everything stood on that.

   Everything here is in the northern colonnade's frame, which is the frame the
   fortress is built in, so the world point is put back into it first. */
function antoniaFloorAt(x,z){
  const A = ANTONIA, R = A.rock, W = A.wall, S = ANT_STAIR;
  const [s,d] = N_FRAME.toL(x,z);
  /* the great stair and its landing */
  if(d > S.d0 && d < S.d1){
    if(s >= S.s0 && s <= S.s1)   return ESP + (s-S.s0)/S.run * S.top;
    if(s > S.s1 && s <= S.sEnd)  return ESP + S.top;
  }
  if(s < R.s0 || s > R.s1 || d > R.dS || d < R.dN) return null;
  /* THE RAMPART BEHIND THE SOUTH FRONT, at the level of the two posterns, and
     their thresholds through the curtain—without these the walk stepped off
     the head of the great stair into a six-meter drop to the courtyard. The
     thresholds are only at the doors: given to the whole curtain, walking north
     into it anywhere along 122 m lifted you sixteen meters. */
  const G = ANT_GALLERY;
  if(d > G.d0 && d < G.d1) return ESP + G.y;
  if(d >= G.d1 && d <= W.dS + A.thick/2 &&
     ANT_POSTERN.some(ps => Math.abs(s - ps) < 3.4)) return ESP + G.y;
  /* inside the curtain the courtyard is paved a little over the rock; outside
     it, the walk at the rim of the scarp */
  const inside = s > W.s0+2 && s < W.s1-2 && d < W.dS-2 && d > W.dN+2;
  return A.floor + (inside ? 0.25 : 0);
}

/* ------------------------------------------------------------------ *
 *  THE STAIR AT THE EASTERN GATE. That there was one, on arches, along the
 *  outside of the wall is Ritmeyer's idea, from the arch seen in front of the
 *  Golden Gate; the design is our own. It climbs from the SOUTH, because the
 *  arch was under the left-hand portal, the southern one as one faces the gate,
 *  and a stair from that side passes over it. Three flights of low, deep steps,
 *  since the heifer went this way.
 *
 *  In the frame of the gate, `x` out from the wall and `u` along it to the
 *  south. `line` is the walk from the head down, two points to a landing.
 *  `foot` is the level of the ground at the wall there.
 * ------------------------------------------------------------------ */
const EAST_STAIR = (()=>{
  const S = { p:precinctToWorld(500, SHUSHAN_Z), x0:2.0, x1:10.0, rail:0.6, foot:-19.0,
              n:3, half:10.2, rest:4.0, tread:0.5, bay:9, ring:0.9, apron:10 };
  const drop = (ESP-S.foot)/S.n;
  S.risers = Math.round(drop/0.18);
  const run = S.risers*S.tread;
  S.line = [[-S.half, ESP]];
  let u = S.half, y = ESP;
  for(let i=0;i<S.n;i++){
    S.line.push([u, y]); u += run; y -= drop; S.line.push([u, y]);
    if(i < S.n-1) u += S.rest;
  }
  S.end = u;                                     // where the lowest riser stands
  return S;
})();
const eastStairAt = u => { const L = EAST_STAIR.line;
  for(let i=1;i<L.length;i++) if(u <= L[i][0])
    return lerp(L[i-1][1], L[i][1], clamp((u-L[i-1][0])/(L[i][0]-L[i-1][0]), 0, 1));
  return EAST_STAIR.foot; };
function eastStairFloorAt(x,z){
  const S = EAST_STAIR, a = x-S.p[0], b = z-S.p[1];
  const X = a*U_EAST[0]+b*U_EAST[1], u = a*V_SOUTH[0]+b*V_SOUTH[1];
  return X > WALLS.thick/2 && X < S.x1-S.rail && u > -S.half && u < S.end+S.apron ? eastStairAt(u) : null;
}

function causewayDeckAt(x,z){
  /* west from Wilson's Arch to the Upper City */
  const wz = PLAT.SW[1] - GATES.wilson.at;
  if(x < WALLS.thick && x > -300 && Math.abs(z-wz) < 6.2) return ESP - 0.45;
  return null;
}

/* ------------------------------------------------------------------ *
 *  The fill between an arch ring and whatever it carries.
 *
 *  An arcade built as bare rings is a row of thin ribs with daylight over
 *  every haunch: the arches read as cut paper however solid the ring itself
 *  is, because nothing above them is closed. Real arcades are a wall with
 *  holes in it, and the spandrel is the wall.
 *
 *  ITS UNDERSIDE FOLLOWS THE RING, and is not a stack of boxes. Built as boxes
 *  each slice had to drop to the LOWER of its two ends, or leave daylight over
 *  the ring; that flat bottom then stood in front of the arc it sat on, and
 *  twelve slices over a semicircle step by as much as 1.8 m at the springing.
 *  What you saw from the valley was a staircase where the arch should be, on
 *  every ring of both causeways. Setting the fill back behind the ring's face
 *  hides the steps head-on and not from anywhere else, because the steps face
 *  ALONG the arcade: obliquely you look straight into them.
 *
 *  So each slice is a panel whose lower edge is the chord of the ring's own
 *  extrados. `B.arch` walks the same angles by the same formula, so the two
 *  meet vertex for vertex—no step, no lap, and nothing to z-fight. The panel
 *  needs no underside: the ring's extrados is already that surface.
 * ------------------------------------------------------------------ */
function archSpandrel(B,mat,layer,o){
  const R=o.span/2, th=o.thick, seg=o.seg||12, aX=(o.axis||'x')==='x';
  const d2=o.depth/2, s=o.uv||0.24, ao=o.ao===undefined?1:o.ao;
  const P=(t,y,off)=> aX ? [o.x+t, y, o.z+off] : [o.x+off, y, o.z+t];
  for(let i=0;i<seg;i++){
    const a0=Math.PI*i/seg, a1=Math.PI*(i+1)/seg;
    const t0=-Math.cos(a0)*(R+th), t1=-Math.cos(a1)*(R+th);
    const h0=o.y+Math.sin(a0)*(R+th), h1=o.y+Math.sin(a1)*(R+th);
    /* the deck may be a rising flight rather than a level roadway */
    const top = o.deckAt ? o.deckAt((aX ? o.x : o.z)+(t0+t1)/2) : o.deckY;
    /* where the ring has already risen through the deck there is nothing to
       fill, and the panel would be upside down */
    const c0=Math.min(h0,top), c1=Math.min(h1,top);
    if(top-c0 < 0.02 && top-c1 < 0.02) continue;
    const u0=(t0+R+th)*s, u1=(t1+R+th)*s;
    for(const [off,sgn] of [[d2,1],[-d2,-1]]){
      const nrm = aX ? [0,0,sgn] : [sgn,0,0];
      const p = [P(t0,c0,off), P(t1,c1,off), P(t1,top,off), P(t0,top,off)];
      const q = [[u0,c0*s],[u1,c1*s],[u1,top*s],[u0,top*s]];
      /* WINDING, derived and not guessed: cross(b-a,c-a) has to point the way
         the face does. The `aX` flip is because t runs along +x on one axis and
         along +z on the other, which reverses the sense of the same ordering. */
      const k = (aX?1:-1)*sgn > 0 ? [0,1,2,3] : [0,3,2,1];
      B.quad(mat,layer, p[k[0]],p[k[1]],p[k[2]],p[k[3]],
        [q[k[0]][0],q[k[0]][1], q[k[1]][0],q[k[1]][1],
         q[k[2]][0],q[k[2]][1], q[k[3]][0],q[k[3]][1]], ao, nrm);
    }
    /* and a top, so the roadway does not sit on an open panel */
    const T=[P(t0,top,-d2), P(t1,top,-d2), P(t1,top,d2), P(t0,top,d2)];
    const tk = aX ? [0,3,2,1] : [0,1,2,3];
    B.quad(mat,layer, T[tk[0]],T[tk[1]],T[tk[2]],T[tk[3]],
      [0,0, o.depth*s,0, o.depth*s,(t1-t0)*s, 0,(t1-t0)*s], ao, [0,1,0]);
    /* NO UNDERSIDE. The panel's lower edge is the extrados chord and the ring
       has already drawn that surface, so one here would be a second quad in the
       same plane—tried, and it did nothing for the shape while shifting eight
       thousand pixels of shading where the two tied. That is a flicker waiting
       to happen, for a face nothing can see. */
  }
}

/* ------------------------------------------------------------------ *
 *  A basin that holds water: lined sides, a floor, and a water surface set
 *  down from the rim. Built as four inward-facing wall slabs rather than as
 *  a box, because a box's faces point outward and you would be looking at
 *  the backs of them. Used for the ritual baths below the southern steps
 *  and for the two great reservoirs.
 * ------------------------------------------------------------------ */
function waterBasin(B,o){
  const { x, z, w, d, rim, depth } = o;
  const lining = o.lining || 'plaster';
  const layer  = o.layer  || 'base';
  const t      = o.wallT  || 0.5;              // thickness of the lining
  const wl     = rim - (o.freeboard===undefined ? 0.45 : o.freeboard);
  const floorY = rim - depth;

  /* the four linings, inner faces on the basin's inside */
  for(const [cx,cz,sx,sz] of [
        [x, z-d/2+t/2, w,      t],
        [x, z+d/2-t/2, w,      t],
        [x-w/2+t/2, z, t, d-2*t],
        [x+w/2-t/2, z, t, d-2*t]])
    B.box(lining,layer,{x:cx, z:cz, y:floorY, sx, sy:depth, sz,
                        uv:o.uv||0.3, ao:0.62, grad:0.30, skip:'B'});

  /* the floor, and the water */
  B.poly(lining,layer,[[x-w/2+t,z-d/2+t],[x+w/2-t,z-d/2+t],
                       [x+w/2-t,z+d/2-t],[x-w/2+t,z+d/2-t]], floorY, o.uv||0.3, 0.34);
  B.poly('water',layer,[[x-w/2+t,z-d/2+t],[x+w/2-t,z-d/2+t],
                        [x+w/2-t,z+d/2-t],[x-w/2+t,z+d/2-t]], wl, 1/4, 1);

  /* a curb round the rim */
  if(o.curb){
    const k=o.curb;
    for(const [cx,cz,sx,sz] of [
          [x, z-d/2-k/2, w+2*k, k],
          [x, z+d/2+k/2, w+2*k, k],
          [x-w/2-k/2, z, k, d],
          [x+w/2+k/2, z, k, d]])
      B.box('ashlarFine',layer,{x:cx, z:cz, y:rim-0.05, sx, sy:o.curbH||0.42, sz,
                                uv:0.7, ao:1});
  }
  return this;
}

/* =====================================================================
 *  TERRAIN AND CITY
 * ===================================================================== */
/* One sheet, on a material that decides between soil and bedrock per fragment
   from the slope it is standing on—scree and outcrop where the Kidron falls
   away, thin cultivated soil where Olivet lies back. Two stacked sheets, one
   tinted for each, could only ever differ where the coarser mesh happened to
   dip through the finer one, which is a mottle rather than a landscape.

   It sits at exactly groundLevel(), the height groundHeightAt() reports, so
   walking the hillside puts you on the surface you can see rather than a third
   of a meter under it. */
function buildTerrain(B){
  B.terrain('terrain','city',{
    x0:-1100, x1:1600, z0:-1000, z1:1600, nx:160, nz:160,
    uv:1/57, fn:(x,z)=> groundLevel(x,z)
  });
}

/* ------------------------------------------------------------------ *
 *  ROBINSON'S ARCH AND THE STAIR OVER IT, set out once, because the masonry,
 *  the floor a visitor stands on and the street underneath all need it.
 *
 *  What was measured (Warren and Conder, The Survey of Western Palestine:
 *  Jerusalem, 1884, pp. 175-176): the arch springs at 2,387.5 feet, the
 *  esplanade being 2,420, over an offset course of 1 foot 3 inches; its stones
 *  are about 4 feet deep; it is 41 feet 6 inches clear at the pavement, to a pier
 *  51'6" long and 12'2" thick whose street side is five small piers of 5 feet
 *  with four openings of 6'6" between them, 7'3" high. Mazar found that the pier
 *  was the east wall of a large building, and to the south of the building the
 *  footings of six more piers in 35 m, each lower than the last.
 *
 *  So the stair climbs north from the street over seven vaults to a landing on
 *  the pier and its building, turns, and goes the rest of the way over the
 *  great arch. How deep the building ran and how wide the southern flight was
 *  are assumed.
 * ------------------------------------------------------------------ */
const ROBINSON = (()=>{
  const g = GATES.robinson, z = PLAT.SW[1] - g.at;
  const R = { z, span:g.span, depth:15.24, thick:1.2,
    face:-2.15,                                // the wall's face, leaning
    spring:-9.9,
    pierL:15.7, pierT:3.7, bodyW:8.6,          // north-south, and east-west
    shopW:1.98, shopH:2.2, shopD:2.6,
    head:-1.95,                                // where the last riser stands
    rail:0.6, bays:7, bayW:5.0, foot:7.0 };
  R.pierE = R.face - 12.65;
  R.x     = R.pierE - R.bodyW/2;               // the landing and the flight south
  R.archX = R.face - R.span/2;
  /* THE LANDING RIDES ON THE ARCH'S BACK, and its height is derived from the
     extrados rather than chosen. The flight east has to clear the arch at every
     station, and the one that binds is not the crown but west of it, where the
     ring is still climbing steeply and the stair has barely left the landing.
     So walk the flight and take the highest start any of them demands. */
  const extrados = x => R.spring + Math.sqrt(Math.max(0,
                          sq2(R.span/2+R.thick) - sq2(x-R.archX)));
  R.landing = R.spring;
  for(let k=0;k<40;k++){                       // t = 1 is the gate, and fixed
    const t = k/40, x = lerp(R.pierE, R.head, t);
    R.landing = Math.max(R.landing, (extrados(x) + 0.45 - t*ESP)/(1-t));
  }
  R.run  = R.bays*R.bayW + R.foot;             // the vaults, then solid ground
  R.zTop = z + R.pierL/2;                      // where the flight south leaves it
  R.zFoot = R.zTop + R.run;
  R.street = streetLevelAt(R.zFoot);           // and the pavement it comes down to
  return R;
})();

/* The stair as a floor: the flight over the arch, the landing, and the flight
   south, each a plane through the nosings. */
function robinsonFloorAt(x,z){
  const R = ROBINSON;
  if(x < R.head && x > R.pierE && Math.abs(z-R.z) < R.depth/2 - 0.7)
    return lerp(R.landing, ESP, (x-R.pierE)/(R.head-R.pierE));
  if(Math.abs(x-R.x) > R.bodyW/2 - 0.7) return null;
  if(Math.abs(z-R.z) <= R.pierL/2) return R.landing;
  if(z > R.zTop && z < R.zFoot)
    return lerp(R.landing, R.street, (z-R.zTop)/R.run);
  return null;
}

/* ------------------------------------------------------------------ *
 *  A flight of steps lying on something that slopes with it—a vault, a ramp
 *  of fill, the roofs of a row of shops—with its two parapets.
 *
 *  `from` is the foot and `to` the head, both on the line of the flight's
 *  middle; `y0` is the ground at the foot and `y1` the floor at the head. The
 *  last riser is the edge of that floor, so there is one tread fewer than there
 *  are risers. Every tread is its own block, exactly as deep as its going: laid
 *  to overlap, the ends of neighboring blocks shared a plane and shimmered.
 *
 *  The masonry underneath is built up to within a hand of the line through the
 *  foot of every riser.
 * ------------------------------------------------------------------ */
function flight(B,layer,o){
  const [ax,az]=o.from, [bx,bz]=o.to, run=Math.hypot(bx-ax,bz-az);
  const ux=(bx-ax)/run, uz=(bz-az)/run, alongX=Math.abs(ux) > Math.abs(uz);
  const n = o.n || Math.max(2, Math.round(Math.abs(o.y1-o.y0)/0.2));
  const rise=(o.y1-o.y0)/n, tread=run/n, deep=o.deep || rise+0.4;
  const rail = o.rail===undefined ? 0.6 : o.rail;
  for(let i=0;i<n-1;i++){
    const c=(i+0.5)*tread, wide=o.w+(rail?0.3:0);
    B.box('paving',layer,{x:ax+ux*c, z:az+uz*c, y:o.y0+rise*(i+1)-deep,
      sx:alongX?tread:wide, sz:alongX?wide:tread, sy:deep, uv:0.4,
      ao:1, skip:'B'});
  }
  if(!rail) return;
  /* the parapets, leaning with the flight. `ends` is how far each runs on past
     the foot and the head, to meet whatever stands there. */
  const px=-uz, pz=ux, e=o.ends||[0,0], h=o.railH||1.0;
  const at = s => o.y0 + (o.y1-o.y0)*s/run;
  for(const sd of (o.sides||[-1,1])){
    const off = sd*(o.w/2+rail/2), P = s=>[ax+ux*s+px*off, az+uz*s+pz*off];
    B.wall('ashlarFine',layer,{from:P(-e[0]), to:P(run+e[1]),
      y0:at(-e[0])-(o.foot||0.3), y0b:at(run+e[1])-(o.foot||0.3),
      y1:at(-e[0])+rise+h, y1b:at(run+e[1])+rise+h, thick:rail, uv:o.uv||0.4, ao:1});
  }
}

/* ------------------------------------------------------------------ *
 *  WHAT STANDS BETWEEN THE STREET AND THE WALL, as one strip of floor cut into
 *  runs, each a plane from its southern end to its northern: a flight up at the
 *  corner, the upper street over the shops, the landing at Barclay's Gate, and
 *  a flight down to the street again; then, by itself, a landing at Warren's
 *  Gate with a flight each side. `x` is the strip's outer edge.
 *
 *  The upper street, its first flight and the thirteen feet are from the dig.
 *  Warren saw a vault under Barclay's sill and the Ritmeyers restore a stair in
 *  it; here that stair runs down along the wall, in the open. Nothing is known
 *  of the one at Warren's Gate but that there must have been one: the pavement
 *  eight meters out is three meters below the threshold.
 * ------------------------------------------------------------------ */
const STRIP = (()=>{
  const S = STREET, corner = PLAT.SW[1], runs = [];
  const run = (kind, z0, y0, z1, y1, x) => runs.push({kind, z0, y0, z1, y1, x});
  const st = z => streetLevelAt(z);
  const b = GATES.barclay, zb = corner - b.at, w = GATES.warren, zw = corner - w.at;
  const steps = rise => Math.abs(rise)/0.2*0.36;           // a riser of 0.2 to 0.36 going
  const zf = corner + 2.2, zu = zf - 7.2, n = zb + 4.2, m = zb - 4.2;
  run('steps', zf, st(zf), zu, st(zu)+S.upper, S.east);
  run('upper', zu, st(zu)+S.upper, n, b.sill, S.east);
  run('landing', n, b.sill, m, b.sill, S.east);
  const zd = m - steps(b.sill - st(m-6.5));
  run('steps', m, b.sill, zd, st(zd), S.east);
  const xw = S.east - 1.2, p = zw + 5, q = zw - 5;
  const ps = p + steps(w.sill - st(p+6)), qn = q - steps(w.sill - st(q-5));
  run('steps', ps, st(ps), p, w.sill, xw);
  run('landing', p, w.sill, q, w.sill, xw);
  run('steps', q, w.sill, qn, st(qn), xw);
  return runs;
})();

/* The street and everything on it, as a floor. */
function westStreetFloorAt(x,z){
  if(x > STREET.wall || z < STREET_Z1 || z > STREET_Z0) return null;
  for(const r of STRIP)
    if(x > r.x && z <= r.z0 && z >= r.z1) return lerp(r.y0, r.y1, (r.z0-z)/(r.z0-r.z1));
  return x > STREET.west && (z < SOUTH.lane || x < STREET.east) ? streetLevelAt(z) : null;
}

/* A paved way on fill, leaning with the ground: `from` to `to` is the line of
   its middle and `w` its width. What carries it is cut into lengths, each of
   which reaches the ground under itself. */
function pavedWay(B, layer, {from, to, y0, y1, w}){
  const dx = to[0]-from[0], dz = to[1]-from[1], len = Math.hypot(dx,dz);
  const n = Math.max(1, Math.ceil(len/16)), nx = -dz/len*w/2, nz = dx/len*w/2;
  const P = t => [from[0]+dx*t, from[1]+dz*t], y = t => lerp(y0,y1,t);
  for(let i=0;i<n;i++){
    const s = i/n, t = (i+1)/n, a = P(s), b = P(t), run = {from:a, to:b, uStart:len*s};
    B.wall('paving',layer,{...run, y0:y(s)-0.5, y0b:y(t)-0.5, y1:y(s), y1b:y(t),
                           thick:w, uv:0.11, ao:0.95});
    let g = Math.min(y(s), y(t));
    for(const [x,z] of [a,b]) for(const q of [-1,0,1]) g = Math.min(g, groundLevel(x+q*nx, z+q*nz));
    B.wall('ashlar',layer,{...run, y0:g-1.6, y1:y(s)-0.5, y1b:y(t)-0.5,
                           thick:w-0.1, uv:1/7.2, ao:0.9, top:false});
  }
}

/* A ROW OF SHOPS with a street over their roofs: a front wall with a door for
   each, and walls between them going back to the great wall. `a` to `b` is the
   line of the front, the great wall on the right hand; `floor` is the pavement
   before a shop and `roof` the street over it, by the distance along. Each shop
   stands level, so the row goes up by hands; and where there is no headroom left
   the front is blind. */
function shopRow(B, layer, a, b, {deep, floor, roof}){
  const k = STREET.shop, len = frameAlong(B,a,b), front = deep - k.deep;
  const n = Math.round((len-k.wall)/(k.wide+k.wall)), p = len/n;
  for(let i=0;i<n;i++){
    const s = i*p, y = floor(s+p/2), head = Math.min(roof(s), roof(s+p)) - 0.25;
    const open = head-y > k.h+0.4;
    wallOpen(B,'ashlarFine',layer,{from:[s,front/2], to:[s+p,front/2],
      y0:Math.min(y, floor(s), floor(s+p))-0.7, y1:head, thick:front, uv:0.3, ao:1,
      openings: open ? [{at:p/2, w:k.door, h:k.h,
        sill:y+0.12-(Math.min(y, floor(s), floor(s+p))-0.7)}] : []});
    if(!open) continue;
    B.box('ashlarFine',layer,{x:s+p/2, z:-0.06, y:y+0.12+k.h, sx:k.door+0.9, sy:0.42, sz:0.3,
                              uv:0.6, ao:1});                                    // the lintel
    B.box('ashlarFine',layer,{x:s+p, z:deep-k.deep/2, y:y-0.7, sx:k.wall, sy:head-y+0.6,
                              sz:k.deep+0.1, uv:0.3, ao:0.7});
  }
  popFrame(B);
}

function buildStreet(B){
  B.part('street',{name:INFO.street.n, key:'street', at:[-10, streetLevelAt(430)+4, 430]},()=>{
    const S = STREET, corner = PLAT.SW[1], R = ROBINSON;
    const pave = (z0, z1, xa, xb) => pavedWay(B,'city',{from:[(xa+xb)/2,z0],
      to:[(xa+xb)/2,z1], y0:streetLevelAt(z0), y1:streetLevelAt(z1), w:xb-xa});
    /* it is broken where its slope changes, or a slab would bridge the bend */
    const cuts = [...S.levels.slice(1,-1).map(l=>corner-l[0]), corner+2.2];
    const paved = (z0, z1, xa, xb)=>{
      const c = [z0, ...cuts.filter(q=>q<z0-1 && q>z1+1).sort((p,q)=>q-p), z1];
      for(let i=1;i<c.length;i++) pave(c[i-1], c[i], xa, xb);
    };
    const foot = STRIP[0].z0, turn = SOUTH.lane;     // of the flight up at the corner,
                                                     // and of the way round it to the plaza
    paved(STREET_Z0, corner+2.2, S.west, S.east);
    paved(turn, foot, S.east, S.wall);
    paved(corner+2.2, STREET_Z1, S.west, S.wall+0.05);
    paved(R.zFoot+9, R.zFoot, R.x-R.bodyW/2, S.west);         // before Robinson's stair

    /* the curbs, a hand's breadth proud, wherever a side of it is open */
    const curb = (x, z0, z1)=>{
      const c = [z0, ...cuts.filter(q=>q<z0-1 && q>z1+1).sort((p,q)=>q-p), z1];
      for(let i=1;i<c.length;i++){
        const a = streetLevelAt(c[i-1]), b = streetLevelAt(c[i]);
        B.wall('ashlarFine','city',{from:[x,c[i-1]], to:[x,c[i]], y0:a-0.3, y0b:b-0.3,
          y1:a+0.2, y1b:b+0.2, thick:0.45, uv:0.4, uStart:z0-c[i-1], ao:1});
      }
    };
    curb(S.west+0.2, STREET_Z0, R.zFoot+9);
    curb(S.west+0.2, R.zFoot, STREET_Z1);
    curb(S.east-0.2, STREET_Z0, turn);
    curb(S.east-0.2, foot, STRIP[3].z1);

    /* ---- the strip under the wall ----
       One masonry from the pavement to the top of the parapet, which stands a
       little proud of what is under it. */
    for(const r of STRIP){
      const w = S.wall - r.x, x = (S.wall + r.x)/2, rail = 0.35, proud = 0.08, foot = 0.45, uv = 0.3;
      const base = Math.min(streetLevelAt(r.z0), streetLevelAt(r.z1)) - 1.0;
      const mid = {from:[x,r.z0], to:[x,r.z1]};
      if(r.kind === 'steps'){
        /* solid to the pavement, with one parapet, on the street side */
        B.wall('ashlarFine','city',{...mid, y0:base, y1:r.y0-0.1, y1b:r.y1-0.1, thick:w, uv, ao:1});
        const up = r.y1 > r.y0, cx = x + (rail-proud)/2;
        flight(B,'city',{from:[cx, up?r.z0:r.z1], to:[cx, up?r.z1:r.z0],
          y0:Math.min(r.y0,r.y1), y1:Math.max(r.y0,r.y1), w:w-rail+proud, rail,
          sides:[up?-1:1], uv, foot});
        continue;
      }
      const landing = r.kind === 'landing', edge = r.x + rail/2 - proud;
      if(landing)
        B.wall('ashlarFine','city',{...mid, y0:base, y1:r.y0-0.25, thick:w, uv, ao:1});
      B.wall('paving','city',{...mid, y0:r.y0-0.6, y0b:r.y1-0.6, y1:r.y0, y1b:r.y1,
                              thick:w-0.2, uv:0.3, ao:1});
      B.wall('ashlarFine','city',{from:[edge,r.z0], to:[edge,r.z1], y0:r.y0-foot,
        y0b:r.y1-foot, y1:r.y0+1.2, y1b:r.y1+1.2, thick:rail, uv, ao:1});
      if(!landing) shopRow(B,'city',[r.x,r.z0],[r.x,r.z1],{ deep:w, floor:s=>streetLevelAt(r.z0-s),
        roof:s=>lerp(r.y0, r.y1, s/(r.z0-r.z1)) });
    }
  });
}

/* ------------------------------------------------------------------ *
 *  The houses of the Upper City and the Ophel are OFF.
 *
 *  Unlike everything else in this model they were not evidence for
 *  anything: a seeded scatter of plausible-looking blocks, placed by slope
 *  and distance rather than by any excavated plan. Shown alongside walls
 *  measured to the centimeter they implied a precision that was not there,
 *  so they are switched off rather than deleted—flip this to true to get
 *  them back, and see the git history for the version that had them.
 *
 *  What remains in the `city` layer is all evidenced: the topography, the
 *  Herodian street and its shops along the western wall, and the causeway
 *  Wilson's Arch carried.
 * ------------------------------------------------------------------ */
const SHOW_CITY_BUILDINGS = false;

function buildCity(B){
  const rand = mulberry32(20250724);
  /* the Upper City on the western hill, and the Ophel to the south */
  let placed = 0;
  for(let i=0;i<900 && placed<230 && SHOW_CITY_BUILDINGS;i++){
    const x = -430 + rand()*760;
    const z = -180 + rand()*860;
    const out = outsidePlatform(x,z);
    if(out < 26) continue;                                  // keep clear of the walls
    const g = groundLevel(x,z);
    if(g < -34) continue;                                   // not in the valley beds
    /* slope test—nobody builds on the cliff */
    const s = Math.abs(groundLevel(x+7,z)-g) + Math.abs(groundLevel(x,z+7)-g);
    if(s > 4.4) continue;
    /* leave the Kidron and Olivet flanks empty */
    if(x > 330 && z > -60) continue;
    /* and keep the whole southern approach clear: the plaza, the great
       staircase and the ritual baths occupy it */
    if(z > PLAT.SW[1]-4 && z < SOUTH.south+20 && x > SOUTH.west-20 && x < SOUTH.east+20) continue;
    /* likewise the Herodian street and its frontage below the west wall */
    if(x > -40 && x < 6 && z > 60) continue;
    const w = 5 + rand()*9, d = 5 + rand()*9;
    const h = 3.4 + rand()*4.6;
    const rot = (rand()-0.5)*0.5;
    B.pushT(x, g-1.2, z); B.pushRotY(rot);
    B.box('house','city',{x:0,z:0,y:0,sx:w,sy:h+1.2,sz:d,uv:1/6,ao:1,grad:0.18,skip:'B'});
    B.slabRoof('paving','city',{x:0,z:0,y:h+1.2,sx:w,sz:d,t:0.35,cornice:0.35,
                                parapet:0.5,uv:0.2});
    if(rand()<0.3)   // an upper room on some houses
      B.box('house','city',{x:(rand()-0.5)*w*0.3,z:(rand()-0.5)*d*0.3,y:h+1.55,
                            sx:w*0.5,sy:2.5,sz:d*0.5,uv:1/6,ao:1,skip:'B'});
    B.pop(); B.pop();
    placed++;
  }
  /* the causeway that Wilson's Arch carried, running west to the Upper City */
  const wz = PLAT.SW[1] - GATES.wilson.at;
  B.part('wilson',{name:INFO.wilson.n, key:'wilson', at:[-60,4,wz]},()=>{
    /* Wilson's is the easternmost of fifteen arches carrying a street—and an
       aqueduct—from the Upper City. The deck is level with the pavement, so
       the gate at its eastern end opens straight onto the esplanade. */
    const span = GATES.wilson.span, deck = ESP - 0.45;
    /* ONE WIDTH FOR THE WHOLE ARCADE—ring, spandrel, piers, embankment and
       the roadway slab on top. A slab narrower than its arcade left the ring's
       crown, which rises through the slab's underside and is meant to be
       buried in it, standing clear of it down either side. */
    const W = 14.8, roadU = deck - 0.9;         // width, and the deck's underside
    /* 2,391.6 feet, twelve and a half meters above the presumed street; and
       the first arch springs from the wall's own face, as the last one does
       from the hill's. The pier across the street is five meters thick. */
    const spring = -8.66, pier = 5.0;
    let x = STREET.wall - span/2, bays = 0, west = -1;
    while(bays < 15){
      const px = x - span/2 - pier/2;
      const pg = Math.min(groundLevel(px-pier/2, wz), groundLevel(px+pier/2, wz)) - 1.2;
      if(pg > spring - 2.8) break;              // the hill has risen to the deck
      B.arch('ashlar','city',{x, z:wz, y:spring, span, thick:1.6, depth:W,
                              axis:'x', seg:12, uv:0.22});
      archSpandrel(B,'ashlar','city',{x, z:wz, y:spring, span, thick:1.6,
                                      depth:W, axis:'x', seg:12,
                                      deckY:roadU, uv:0.22, ao:0.95});
      /* THE PIER GOES UP TO THE ROADWAY, not to a meter above the springing.
         The spandrel either side reaches only R+th from its own arch's center,
         which is 8.0 m out of the 8.9 m to the pier's center, so a pier stopped
         at the springing left two meters of open sky over it running the whole
         height of the haunch—the rectangular hole you could see the hillside
         through above every pier of this arcade. The eastern causeway's piers
         already run the full height, which is why it had no such hole. */
      B.box('ashlar','city',{x:px, z:wz, y:pg, sx:pier,
                             sy:roadU-pg, sz:W, uv:0.22, ao:0.85, grad:0.2});
      west = px - pier/2;
      x -= (span + pier);
      bays++;
    }
    /* Beyond the last arch the ground is close enough to the deck that the
       causeway ran on a solid embankment. Carry it until the two meet, so the
       roadway does not simply stop in the air. */
    let ax = west;
    for(let k=0;k<90 && groundLevel(ax, wz) < deck - 0.35; k++) ax -= 3;
    if(ax < west){
      const gLo = Math.min(groundLevel(west,wz), groundLevel(ax,wz)) - 2.0;
      /* Bury the fill's top in the roadway slab. At deck height the ashlar
         and paving were coplanar, producing black patches in Cycles. */
      B.box('ashlar','city',{x:(west+ax)/2, z:wz, y:gLo, sx:west-ax,
                             sy:roadU-gLo+0.05, sz:W, uv:0.22, ao:0.9, grad:0.24});
    }
    /* the roadway, its parapets, and the aqueduct channel alongside */
    /* The roadway stops at the face of the retaining wall. Carried two meters
       past it, the deck and its parapets ran on into the masonry and came out
       looking as though the causeway had been driven through the platform. */
    const wallFace = PLAT.SW[0] - WALLS.thick/2;
    const from = Math.min(ax, west) - 4, len = wallFace - from;
    B.box('paving','city',{as:'deck', x:from+len/2, z:wz, y:roadU, sx:len, sy:deck-roadU,
                           sz:W, uv:0.14, ao:1});
    for(const sd of [-1,1])
      B.box('ashlarFine','city',{x:from+len/2, z:wz+sd*(W/2-0.4), y:deck, sx:len,
                                 sy:1.1, sz:0.8, uv:0.4, ao:0.95});
    B.box('ashlarFine','city',{x:from+len/2, z:wz+5.5, y:deck, sx:len, sy:0.8,
                               sz:1.5, uv:0.5, ao:0.9});
    /* two steps up from the deck to the pavement at the gate */
    B.stairs('paving','city',{x:wallFace-1.2, z:wz, y:deck, n:2, rise:0.24,
                              tread:1.1, w:9, dir:'E', uv:0.5});
  });
}

/* Gates that pierce the masonry standing ABOVE the esplanade—the back wall
   of the colonnades—and therefore interrupt the crowning pilaster order.
   Given along each retaining-wall run from the corner that run starts at,
   which is the frame both the wall and the order are set out in. `w` is the
   width to keep clear, not the width of the opening: at the Shushan Gate the
   whole gatehouse block stands proud of the wall face. */
const HEAD_OPENINGS = {
  N: [],
  E: [ { at:GATES.shushan.at,  w:GATES.shushan.w + 9.0 } ],
  S: [],
  W: [ { at:GATES.robinson.at, w:GATES.robinson.w + 3.4 },
       { at:GATES.wilson.at,   w:GATES.wilson.w + 9.0 } ],
};

/* One bay of a Huldah gate: its width, the clear width of its arch, how thick the
   ring is, where it springs, the underside of its crown and the top of it. */
function huldahBay(g){
  const w = g.w/g.bays, clear = w*0.82, ring = (w-clear)/2;
  const spring = HULDAH_SILL + g.h*0.55, crown = spring + clear/2;
  return { w, clear, ring, spring, crown, top:crown+ring };
}
/* And the passage behind the gate: the plane its arches stand in, flush with the
   wall; the wall's inner face; the far side of the vestibule, which is two bays
   deep; where the stairs begin; and as far up the aisles as is built. */
function huldahPassage(g){
  const { w } = huldahBay(g), front = PLAT.SW[1]+2.15, inner = PLAT.SW[1]-WALLS.thick/2+0.05;
  const hall = inner-2*w;
  return { front, inner, hall, foot:hall-1.6, rise:0.22, tread:0.435, end:hall-9 };
}

/* The masonry of the retaining wall goes fifteen meters below the ground at its
   foot and leans in by a third of a meter from there to the esplanade. */
const wallFoot = (x,z) => Math.min(groundLevel(x+(x-150)*0.02, z+(z-240)*0.02), groundLevel(x,z)) - 15;
const wallLean = (y, foot) => 0.35*(y-foot)/(ESP-foot);

/* The gates that open through the retaining wall itself, below the esplanade:
   stations along the wall as each run is built, from `a0` to `b0`, and the sill
   and head of the opening. The western gates have a second one over the first,
   which the lintel fills. */
const WALL_OPENINGS = {
  W: [GATES.barclay, GATES.warren].flatMap(g => [{ at:g.at, w:g.w, y0:g.sill, y1:g.sill+g.h },
    { at:g.at, w:g.lintel[0], y0:g.sill+g.h, y1:g.sill+g.h+g.lintel[1] }]),
  S: [GATES.double, GATES.triple].map(g => ({ at:WALL_LEN.S-g.at, w:g.w, y0:HULDAH_SILL, y1:huldahBay(g).top })),
};

/* =====================================================================
 *  RETAINING WALLS
 * ===================================================================== */
function buildRetainingWalls(B){
  const sides = [
    ['N', PLAT.NW, PLAT.NE], ['E', PLAT.NE, PLAT.SE],
    ['S', PLAT.SE, PLAT.SW], ['W', PLAT.SW, PLAT.NW],
  ];
  B.beginPart('platform',{name:INFO.platform.n, key:'platform',
                          at:[PLAT.SE[0]+8, 6, PLAT.SE[1]+8]});
  for(const [name,a0,b0] of sides){
    /* Carry each run half a wall-thickness past both corners so the four
       overlap. Built exactly corner-to-corner with caps:false, the ends were
       open and you could see straight through the corner into the fill. */
    const L0 = Math.hypot(b0[0]-a0[0], b0[1]-a0[1]);
    const ux = (b0[0]-a0[0])/L0, uz = (b0[1]-a0[1])/L0;
    /* Just far enough to reach the adjoining wall's outer face. At half a
       thickness PLUS a margin each run stuck a 2.6 m stub out past the corner,
       and the corner read as an outdent from outside. */
    const ext = WALLS.thick/2;
    const a = [a0[0]-ux*ext, a0[1]-uz*ext];
    const b = [b0[0]+ux*ext, b0[1]+uz*ext];
    const len = L0 + 2*ext;
    const n = Math.ceil(len/11);
    for(let i=0;i<n;i++){
      const t0=i/n, t1=(i+1)/n;
      const p0=[lerp(a[0],b[0],t0), lerp(a[1],b[1],t0)];
      const p1=[lerp(a[0],b[0],t1), lerp(a[1],b[1],t1)];
      /* Herodian walls run far below the contemporary surface—
         Warren found 19 more courses beneath the street */
      const base = wallFoot((p0[0]+p1[0])/2, (p0[1]+p1[1])/2);
      /* THE COURSES DIMINISH AS THE WALL RISES. Herod's masons put the great
         stones at the bottom and worked smaller upward: at the Western Wall
         the courses at the level of the ancient street run to a couple of
         meters and the master course is larger still, while those near the top
         are nearer a meter. Built at one scale the whole wall reads as a
         regular grid, which is the giveaway that nobody laid it.

         Each band is a separate run with its own `uv`, which shrinks the
         courses AND the blocks together—four blocks and four courses to a
         tile, so one number does both, which is also how it works in a quarry.
         The cuts fall at -7.2 and -21.6 because those are whole courses in
         BOTH the bands that meet there (1.2 · 6, 1.8 · 4, and 2.4 · 9), so no
         stone is left sliced through at the join. */
      const BANDS = [[ESP,    1/4.8],     // 1.2 m courses, the top 7.2 m
                     [-7.2,   1/7.2],     // 1.8 m
                     [-21.6,  1/9.6]];    // 2.4 m, and everything below
      const H = ESP - base;
      for(let bi=0; bi<BANDS.length; bi++){
        const yHi = Math.min(BANDS[bi][0], ESP);
        const yLo = Math.max(bi+1 < BANDS.length ? BANDS[bi+1][0] : base, base);
        if(yHi - yLo < 0.05) continue;
        /* the batter is one lean over the whole height, shared out between the
           bands—given to each in full, the face comes out as a flight of
           steps; and the same for the gradient that shades the foot */
        const inset = y => wallLean(y, base);
        const shade = y => lerp(0.78, 1, (y - base)/H);
        /* one length of this band, from s0 to s1 along the run */
        const put = (s0, s1, lo, hi) => B.wall('ashlar','base',{as:'retain',
          from:[a[0]+ux*s0, a[1]+uz*s0], to:[a[0]+ux*s1, a[1]+uz*s1],
          y0:lo, y1:hi, thick:WALLS.thick,
          uv:BANDS[bi][1], uStart:s0, caps:false,
          batter0:inset(lo), batter:inset(hi),
          ao:shade(hi), grad:1 - shade(lo)/shade(hi),
          /* THE TOPMOST BAND KEEPS ITS TOP FACE. The retaining wall is 4.6 m
             thick and battered, so its head stands 0.85 m proud of the 2.2 m
             head wall above it—an offset course, which Herodian walls have.
             Suppressed along with the others, that ledge had no surface at all,
             and between the pilasters (which are only 2.1 m wide every 4.4 m)
             you looked straight down into the hollow of the wall. From below it
             read as a slot running the whole way round the complex. */
          top: hi===ESP,
        });
        /* and round any gate that opens through it: the band is cut at the foot
           and the head of every opening, and each length of it runs between
           whatever is open at that height */
        const from = len*t0, to = len*t1;
        const holes = (WALL_OPENINGS[name]||[]).map(g=>({...g, a:clamp(g.at+ext-g.w/2, from, to),
          b:clamp(g.at+ext+g.w/2, from, to)})).filter(g=>g.b-g.a > 1e-6);
        const cut = [yLo, ...holes.flatMap(g=>[g.y0,g.y1]).filter(y=>y>yLo && y<yHi)
          .sort((p,q)=>p-q), yHi];
        for(let k=1;k<cut.length;k++){
          const lo = cut[k-1], hi = cut[k]; let at = from;
          if(hi-lo < 1e-6) continue;
          for(const g of holes) if(g.y0 <= lo && g.y1 >= hi){ if(g.a > at) put(at, g.a, lo, hi); at = g.b; }
          if(to > at) put(at, to, lo, hi);
        }
      }
    }

    /* THE CROWNING PILASTER ORDER—the shallow applied order Ritmeyer
       restores from the surviving upper masonry, and which survives complete
       on Herod's enclosure over the Cave of the Patriarchs at Hebron, the
       closest parallel there is: pilasters about a cubit and a half wide,
       projecting only a hand's breadth or two, with recessed panels between.
       It belongs on the courses that stand ABOVE the esplanade—the back wall
       of the colonnade—so that seen from outside it reads at the same level
       as the columns inside, capital for capital. Below it the wall is the
       plain massive ashlar the excavations show.

       Two things it must get right. The projection is shallow: given the depth
       of the retaining wall to stand on, a pilaster reads as a free rib with a
       shadow down both sides. And it steps round the gates: set out blind, a
       shaft lands in the middle of every opening and stands in the gateway. */
    if(WALLS.pilasterTop){
      const pH   = PORTICO.colH;                  // the interior column height
      const nx   = uz, nz = -ux;                  // outward normal of this run
      const face = WALLS.head/2;                  // the head wall's outer face
      const gaps = HEAD_OPENINGS[name] || [];
      const bays = Math.max(1, Math.round(L0/PORTICO.spacing));
      const bay  = L0/bays;
      for(let k=0;k<bays;k++){
        const sAt = (k+0.5)*bay;
        if(gaps.some(g => Math.abs(sAt-g.at) < g.w/2 + 1.2)) continue;
        /* AND IT STOPS AT THE ANTONIA. The order is applied to the head wall—
           the back of the colonnade—and where the fortress stands there is no
           colonnade and no head wall to apply it to. Run blind across, its
           lower ten meters were buried in the scarped rock and only the shafts'
           tops and their capitals stood out of the ledge, in a row, like a line
           of broken columns growing out of the stone. */
        if(name==='N' && sAt < ANT_JOIN.N + bay*0.5) continue;
        if(name==='W' && sAt > WALL_LEN.W - bay*0.5) continue;
        const cx0 = a0[0]+ux*sAt, cz0 = a0[1]+uz*sAt;
        /* B.wall carries the orientation, so a member is given as a short run
           along the wall, offset outward and thickened across it. */
        /* An applied order is cut from the same coursed masonry as the wall it
           is applied to, so every member is given the wall's own texture scale
—1/9.6, `ashlarFine`, as the head wall behind it. What it must NOT
           be given is u = 0.

           At 1/9.6 a block is 2.4 m and a pilaster shaft is 1.6 m wide. Started
           at u = 0 every shaft showed the same two-thirds of the same block,
           cut off mid-stone at one edge, which is why the order read as a row
           of broken pieces. `uStart` puts the short members inside a single
           block, so a shaft is one clean stone per course; the architrave is
           long enough to want real joints, so it takes its position along the
           run and the coursing carries from bay to bay. */
        const member = (w, dep, proj, y0, y1, mat, uv, uStart) => {
          const off = face + proj - dep/2;
          B.wall(mat,'base',{
            from:[cx0-ux*w/2 + nx*off, cz0-uz*w/2 + nz*off],
            to:  [cx0+ux*w/2 + nx*off, cz0+uz*w/2 + nz*off],
            y0, y1, thick:dep, uv, uStart, ao:1, grad:0.10 });
        };
        const UW = 1/9.6, INSET = 0.42;      // clear of the drafted margin
        member(2.1, 1.45, 0.68, ESP,        ESP+0.9,     'ashlarFine', UW, INSET);
        member(1.6, 1.20, 0.48, ESP+0.9,    ESP+pH-1.0,  'ashlarFine', UW, INSET);
        member(2.1, 1.45, 0.68, ESP+pH-1.0, ESP+pH,      'ashlarFine', UW, INSET);
        /* a continuous architrave over the capitals, which is what makes the
           order read as an order rather than as a row of separate ribs */
        member(bay, 1.40, 0.58, ESP+pH,     ESP+pH+0.85, 'ashlarFine', UW,
               sAt - bay/2);
      }
    }
  }

  /* ---- QUOINS AT THE THREE EXPOSED CORNERS -----------------------------
     The retaining wall runs overlap at the corners, but the CROWN above the
     esplanade does not: each colonnade's head wall is built from end to end
     along its own line and stops there, so the outside corner was a square
     notch with daylight through the joint—which is the gap you see at the
     northeast corner from below, at the level of the pilasters. Below the
     esplanade the runs overshot instead, and the corner read as an outdent.
     A quoin covers the joint at both levels and stands a little proud of both
     faces, which is what the surviving Herodian corners do anyway.

     Each is set out on the bearing of the wall running INTO the corner, so it
     sits square with the masonry at a junction that is not a right angle.
     The northwest needs none: the Antonia's rock is the corner there. */
  for(const [into, corner, top] of [
        [PLAT.NW, PLAT.NE, ESP + PORTICO.colH + 5.0],       // to the porch ridge
        [PLAT.NE, PLAT.SE, ESP + STOA.aisleRoof + 0.15],    // to the Stoa's roof
        [PLAT.SE, PLAT.SW, ESP + STOA.aisleRoof + 0.15]]){
    const dx = corner[0]-into[0], dz = corner[1]-into[1];
    const l = Math.hypot(dx,dz) || 1;
    const g = groundLevel(corner[0], corner[1]) - 15;
    const sq = WALLS.thick + 0.6;
    B.pushT(corner[0], 0, corner[1]);
    B.pushRotY(Math.atan2(-dz/l, dx/l));
    B.box('ashlar','base',{x:0, z:0, y:g, sx:sq, sy:top-g, sz:sq,
                           uv:1/9.6, ao:1, grad:0.34, skip:'TB'});
    B.box('ashlarFine','roofs',{as:'capping', x:0, z:0, y:top, sx:sq+0.9, sy:0.9, sz:sq+0.9,
                                uv:0.3, ao:1, aoBot:0.6});
    B.pop(); B.pop();
  }
  B.endPart();

  /* The valley itself carries no geometry of its own—the terrain sheet
     is it—but it needs a pickable volume, so register one that is never
     drawn. */
  B.part('kidron',{name:INFO.kidron.n, key:'kidron',
                   at:[PLAT.SE[0]+70, -26, PLAT.SE[1]-140]},()=>{
    B.box('rock','nodraw',{x:PLAT.NE[0]+120, z:260, y:-95, sx:200, sy:95, sz:520, uv:1});
  });
}

/* the esplanade pavement, and the low parapet the colonnades stood on */
function buildEsplanade(B){
  B.part('gentiles',{name:INFO.gentiles.n, key:'gentiles', at:[190,1,300]},()=>{
    B.poly('paving','base', PLAT_RING, ESP, 1/8.2, 1);
  });
}

/* =====================================================================
 *  COLONNADES—Josephus, War 5.190–192
 *  Double rows of monolithic marble columns 25 cubits high, in a
 *  portico 30 cubits deep, roofed with cedar.
 * ===================================================================== */
function buildPortico(B,a,b,o){
  const len = frameAlong(B,a,b);
  const D = PORTICO.depth, H = PORTICO.colH;
  /* clear of the architrave (H+2.35) and the cedar ceiling above it.
     A LOW PITCH, BECAUSE THE ROOF IS WALKED ON. War 2.12: at the feast "a Roman
     cohort stood over the cloisters of the temple, for they always were armed,
     and kept guard at the festivals"—and the Antonia's posterns open onto
     these roofs at eave level. At the old 3.2 m rise over a half-depth of 7.9 m
     the roof was a 22° slope and a door at the eaves opened underneath it. */
  const eave = H + 3.4, ridge = H + 5.0;
  const from = o.from||0, to = o.to===undefined?len:o.to;
  const run = to - from;
  if(run < 12){ popFrame(B); return; }

  /* The outer wall, standing on the retaining wall—pierced where a gate
     comes up from outside. `o.gates` are {at, w, h} in along-wall meters.

     `headFrom` starts the head wall short of the colonnade's own run: along the
     Antonia the back wall of the northern colonnade is the fortress's scarp,
     which is what the surviving roof-beam sockets are cut into, so the platform
     builds no head wall of its own there. */
  const gates = o.gates || [];
  /* `headFrom` runs the head wall on its OWN extent—it may begin before the
     colonnade as well as after it. Along the Antonia the scarp is the back wall
     and the platform builds none of its own; at the southwest corner the
     opposite, the crown carries on across the Royal Stoa's end (and Robinson's
     gate is in it) while the western colonnade stops short of the Stoa. */
  const hFrom = o.headFrom===undefined ? from : o.headFrom;
  if(hFrom < to - 1){
  wallOpen(B,'ashlarFine','base',{from:[hFrom,0.0], to:[to,0.0], y0:ESP, y1:eave,
    thick:WALLS.head, uv:1/9.6, ao:1, grad:0.16,
    /* `full` cuts the wall through to the head: the Shushan Gate is a
       projecting gatehouse that fills its own slot, vault and all. */
    openings: gates.map(g=>({at:g.at-hFrom, w:g.w,
                             h:g.full ? eave-ESP : g.h}))});
  }
  for(const g of gates){
    /* A `full` gate cuts the wall clean through to the head and dresses its own
       opening—the Shushan gatehouse does—so none of the reveal furniture
       below belongs to it. It also has no `h` of its own here, and every
       dimension taken from one would be a NaN. */
    if(g.full) continue;
    /* jambs, lintel and a cornice, so it reads as a gate and not a hole */
    for(const sd of [-1,1])
      B.box('ashlarFine','base',{x:g.at+sd*(g.w/2+0.85), z:0.2, y:ESP,
        sx:1.7, sy:g.h+1.1, sz:3.0, uv:0.26, ao:1, grad:0.1});
    /* Set a hand's breadth into the wall above rather than exactly at its
       foot: laid flush, the lintel's bottom face and the wall's soffit were
       coplanar and the gate head flickered between the two as the camera
       moved. */
    B.box('ashlarFine','base',{x:g.at, z:0.2, y:ESP+g.h-0.08,
      sx:g.w+3.4, sy:1.58, sz:3.0, uv:0.26, ao:1});
    B.box('ashlarFine','roofs',{as:'capping', x:g.at, z:0.2, y:ESP+g.h+1.5,
      sx:g.w+5.0, sy:0.9, sz:3.8, uv:0.3, ao:1, aoBot:0.6});
    /* A lit reveal rather than a black box: side walls, a coffered soffit and
       a threshold, with the darkness pushed back behind them. */
    B.box('paving','base',{x:g.at, z:1.6, y:ESP-0.5, sx:g.w, sy:0.55, sz:3.6,
      uv:0.5, ao:0.9});
    for(const sd of [-1,1])
      B.box('ashlarFine','base',{x:g.at+sd*(g.w/2+0.55), z:1.6, y:ESP,
        sx:1.1, sy:g.h, sz:3.6, uv:0.3, ao:1, grad:0.14});
    B.box('cedar','base',{x:g.at, z:1.6, y:ESP+g.h-0.45, sx:g.w, sy:0.45,
      sz:3.6, uv:0.5, ao:0.82, aoBot:0.55});
    /* A dark panel behind the reveal, so a gate that runs into a tunnel does
       not show the colonnade through it. Wilson's does not run into a tunnel:
       the causeway arrives level with the pavement and you should see straight
       through the opening onto the esplanade, and out of it from inside, the
       way the Shushan Gate reads. */
    if(!g.through)
      B.box('shadow','base',{x:g.at, z:3.6, y:ESP, sx:g.w, sy:g.h, sz:1.2,
        uv:0.4, ao:0.34});
  }
  /* raise it to the ridge as a gable-backed wall */
  if(hFrom < to - 1)
    B.wall('ashlarFine','roofs',{from:[hFrom,0.0],to:[to,0.0],y0:eave,y1:ridge,
      thick:WALLS.head, uv:1/9.6, uStart:hFrom, caps:false, ao:1});

  /* two rows of columns—stepping round any gate that is a way THROUGH at the
     level of the pavement. A `full` gate is a gatehouse with a road running out
     of it, and a column landed in the middle of the Wilson's Arch gateway and
     stood in the road; the same rule the Court of the Women's gallery needs. */
  const rows = [D*0.34, D*0.90];
  const nCol = Math.floor(run / PORTICO.spacing);
  const gap  = run / nCol;
  /* `noCols` are stretches where something else stands in the colonnade and a
     column would be half buried in it—the landing at the head of the Antonia's
     great stair had one sliced down the middle. */
  const bare = o.noCols || [];
  const inGateway = at => gates.some(g => g.full &&
                                     Math.abs(at - g.at) < g.w/2 + PORTICO.colD);
  const inBare = at => bare.some(([a,b]) => at > a && at < b);
  for(const rz of rows){
    for(let i=0;i<=nCol;i++){
      const at = from+i*gap;
      if(inGateway(at) || inBare(at)) continue;
      B.column({mat:'marble', x:at, z:rz, y:ESP, d:PORTICO.colD, h:H,
                order:'corinthian', seg:12, lod:0, uvU:0.34});
    }
  }
  /* architraves over each row */
  for(const rz of rows){
    B.box('ashlarFine','base',{as:'architrave', x:(from+to)/2, z:rz, y:ESP+H, sx:run, sy:1.5,
                               sz:PORTICO.colD*1.85, uv:0.22, ao:1, aoBot:0.6});
    B.box('ashlarFine','base',{as:'cornice', x:(from+to)/2, z:rz, y:ESP+H+1.5, sx:run, sy:0.85,
                               sz:PORTICO.colD*2.1, uv:0.3, ao:1, aoBot:0.7});
  }
  /* cedar-coffered ceiling over the two aisles, from the wall's face: a gap
     along the wall shows the inside of the roof to anyone who looks up */
  const c0 = WALLS.head/2 - 0.05, c1 = D*1.095;
  B.box('cedar','roofs',{x:(from+to)/2, z:(c0+c1)/2, y:ESP+eave-1.0, sx:run, sy:0.35,
                         sz:c1-c0, uv:0.5, ao:0.9, aoBot:0.66});
  /* And the roof over it, which GOES OUT OVER THE HEAD OF A CROSS-WALL where it
     is asked to. The roof stops on the wall's centerline, so the outer half of
     a 2.2 m wall is left showing between this roof and whatever stands past it.
     At the southwest that is a 0.6 m strip of bare wall head, 18 m long, lying
     between this roof and the Royal Stoa's aisle roof—from above a bright
     rectangle at the one corner, with nothing like it at the other. `roofOver`
     is per end because at the platform's corners a portico runs into a corner
     bay, which already has its own roof over the junction. */
  const over = o.roofOver || [0,0];
  /* It ends just inside the wall it leans on. A slope as long as the other
     comes out through the wall's outer face, as a ledge all along the crown.
     With `back` it falls only that far, to a gutter. */
  const at = WALLS.head/2-0.05, fall = o.back || (ridge-eave)*(D*0.5-at)/(D*0.53+0.7);
  B.pushT((from+to)/2 + (over[1]-over[0])/2, 0, 0);
  B.gableRoof('roof','roofs',{x:0, z:D*0.5, y:ESP+eave, sx:run+over[0]+over[1],
                              sz:D*1.06,
                              ridgeH:ridge-eave, ridge:'x', overhang:0.7,
                              overhangEnd:0, uv:0.22, gableMat:'ashlarFine',
                              back:{at, fall}});
  B.pop();
  /* Cross-walls closing the ends of the run, so you cannot look along the
     colonnade from outside the platform at a corner. `{y0, at, w, h}` instead
     of `true` is the Antonia end: the bottom of it is closed by the scarped
     rock, so the wall starts at the rock's top, and the descent coming out of
     the rock needs a doorway through it—built blind, the flight climbed to
     the head of the passage and stopped under nine meters of masonry. */
  const cap = o.capEnds || [false,false];
  for(const [end,on,ov] of [[from,cap[0],over[0]],[to,cap[1],over[1]]]){
    if(!on) continue;
    const c = (typeof on === 'object') ? on : {};
    /* HOW HIGH IT GOES DEPENDS ON WHETHER THE ROOF IS OVER IT. Carried to the
       ridge it is a flat head 2.2 m thick, while the roof it closes only reaches
       the ridge along one line and slopes away from it both ways—so the wall
       stands proud of its own roof for the colonnade's whole 18 m depth, which
       from above is a bare stone rectangle lying across the tiles. It goes
       unnoticed at the corners because a corner bay stands over it, and at the
       southeast because the Stoa's south wall is 1.7 m taller and in front of
       it; at the southwest there was nothing to hide it. Where the roof has
       been carried out over this end the roof closes the section above, so the
       wall stops below the eaves' own soffit and disappears under it. */
    wallOpen(B,'ashlarFine','base',{from:[end,-1.2], to:[end,D+1.4],
      y0:(c.y0 !== undefined ? c.y0 : ESP), y1:ov>0 ? ESP+eave : ridge,
      thick:2.2, uv:1/9.6, ao:1, grad:0.14,
      openings: c.w ? [{at:c.at+1.2, w:c.w, h:c.h}] : []});
  }

  /* cornice at the open edge */
  B.box('ashlarFine','roofs',{as:'eaves', x:(from+to)/2, z:D*1.03, y:ESP+eave-0.5, sx:run, sy:0.7,
                              sz:1.1, uv:0.3, ao:1, aoBot:0.6});
  popFrame(B);
}

/* ------------------------------------------------------------------ *
 *  Where two colonnades meet at a corner of the platform, neither run
 *  reaches round it and the corner stood open. A peristyle normally closes
 *  such a junction with a solid corner bay, which is what these are. The
 *  northwest corner needs none: the Antonia occupies it.
 * ------------------------------------------------------------------ */
function buildCornerBay(B, corner, aTo, bTo, id, name){
  const D = PORTICO.depth, eave = PORTICO.colH + 3.4;
  /* unit vectors from the corner along each of the two adjoining walls */
  const u = (p)=>{ const dx=p[0]-corner[0], dz=p[1]-corner[1];
                   const l=Math.hypot(dx,dz); return [dx/l, dz/l]; };
  const a = u(aTo), b = u(bTo);
  /* Its outer faces lie in those of the head walls that run into it, a hand's
     breadth proud. Set out from its middle it hung a meter and more out over
     the retaining wall, with a black joint under it. */
  const back = D*0.75 - WALLS.head/2 - 0.08;
  const cx = corner[0] + (a[0]+b[0])*back;
  const cz = corner[1] + (a[1]+b[1])*back;
  B.part(id,{name, key:'gentiles', at:[cx, eave, cz]},()=>{
    B.pushT(cx, 0, cz);
    B.pushRotY(Math.atan2(-a[1], a[0]));
    B.box('ashlarFine','base',{x:0,z:0,y:ESP,sx:D*1.5,sy:eave,sz:D*1.5,
                               uv:1/9.6,ao:1,grad:0.16,skip:'B'});
    B.slabRoof('roof','roofs',{x:0,z:0,y:ESP+eave,sx:D*1.5,sz:D*1.5,
                               t:1.0,cornice:0.9,uv:0.24});
    B.pop(); B.pop();
  });
}

function buildPorticoes(B){
  /* Only the northeast corner needs one. At the two southern corners the
     Royal Stoa runs the length of the wall and its own end walls close the
     junction—and a bay at the southwest sat squarely on top of the gate at
     the head of Robinson's stair. */
  buildCornerBay(B, PLAT.NE, PLAT.NW, PLAT.SE, 'cornerNE',
                 'The northeast corner bay');
  /* north—runs west along the FRONT of the Antonia's scarp, whose surviving
     roof-beam sockets are the evidence that it did. So it begins where the
     great stair up to its roof ends, and for its first 40 m the fortress's own
     south front is its back wall: no head wall of the platform's own until the
     scarp runs out (`headFrom`), and no cross-wall at that end either, because
     the scarp closes it. */
  B.part('northPortico',{name:'The northern colonnade', key:'gentiles',
                         at:[220,16,20]},()=>{
    buildPortico(B, PLAT.NW, PLAT.NE, {from:ANT_STAIR.sEnd, to:WALL_LEN.N,
      headFrom:ANT_JOIN.N, capEnds:[false,true],
      /* the landing at the head of the great stair stands in the first bay */
      noCols:[[0, ANT_STAIR.sEnd + 1.2]]});
  });
  /* east—Solomon's Porch, the full 460 m */
  B.part('solomons',{name:INFO.solomons.n, key:'solomons',
                     at:[...(()=>{const p=[PLAT.NE[0]-14,PLAT.NE[1]+230];return [p[0],16,p[1]];})()]},()=>{
    buildPortico(B, PLAT.NE, PLAT.SE, {from:0, to:WALL_LEN.E,
      capEnds:[true,true],
      /* The half of the roof toward the wall falls only this much below the wall's
         head, to a shallow gutter along it. Let fall to the eaves' level, as it is
         on the other two sides because the Antonia's posterns open there, it
         leaves a trench over a meter deep behind the wall for the whole length of
         the porch, and buries the head of the Shushan gatehouse in the slope. */
      back:0.30,
      gates:[{at:GATES.shushan.at, w:GATES.shushan.w, full:true}]});
  });
  /* west—interrupted by the Antonia at the north end */
  B.part('westPortico',{name:'The western colonnade', key:'gentiles',
                        at:[12,16,300]},()=>{
    /* Run right up to the corner in the north, where Josephus says the western
       and northern colonnades met and the fortress joined them both: its north
       end needs no cross-wall, because the Antonia's rock closes it below and
       the fortress's south front—which its roof runs into—closes it above.

       IN THE SOUTH IT STOPS AT THE ROYAL STOA. The Stoa is 37.6 m deep and runs
       the whole length of the south wall, so its west end fills this corner; the
       colonnade used to carry on 32 m INTO it, interleaving two sets of columns
       and standing one of them in the road at the head of Robinson's stair. The
       CROWN carries on across the corner all the same (`headFrom`), because it
       is the platform's edge and Robinson's gate is in it. */
    /* IT ENDS AGAINST THE STOA, at 40. Its cross-wall is 2.2 m thick and centered
       on this station, so it runs to z 446.1 and laps the Stoa's aisle roof at
       445.6 and its end wall at 445.8. At 41 it stopped 0.5 m short of both, and
       that 0.5 m—the full 18 m of the colonnade's depth, from the pavement to
       the roofs—was a slot; it used to be covered by a block thrown across the
       joint, which from above was a rectangle sitting north of the Stoa with no
       counterpart at the other corner. Two walls that meet need no third thing
       over the join. At 39, which is what was tried before the block, the
       cross-wall reached past the Stoa's northern row of columns. */
    /* AND THE CROWN HAS TO REACH THE QUOIN. At `headFrom` 6 it stopped six
       meters short of the corner while the quoin, half of 5.2 m square, only
       reaches 2.6 m along—so between them stood 3.4 m of no crown at all,
       open the full sixteen meters from the pavement to the head of the wall,
       immediately south of Robinson's gate. The pilaster order is applied to
       the retaining wall below and does not stop there, so one whole pilaster
       stood over the hole with nothing behind it. 1.0 puts the end of the
       crown 1.6 m inside the quoin, which is what a quoin is for. */
    buildPortico(B, PLAT.SW, PLAT.NW, {from:40, to:ANT_JOIN.W, headFrom:1.0,
      /* the two ways in from the west: the stair on Robinson's Arch, which
         opened into the Royal Stoa at the corner, and the causeway on
         Wilson's, which arrived level with the pavement */
      /* the roof out over the cross-wall's head at the Stoa end, where the
         Stoa's own aisle roof takes over 0.5 m further on */
      capEnds:[true,false], roofOver:[1.2,0],
      /* Robinson's is a way THROUGH, so no dark panel behind it. The stair on
         the arch climbs to a gate at the level of the esplanade: from the head
         of the stair you look into the porch, and from the porch you look out
         over the stair and down the valley. Panelled dark it was a black hole
         in the wall that flashed in and out of view as you moved past it, and
         it claimed the gate ran into a tunnel, which is Barclay's and Warren's,
         not this one. */
      gates:[ {at:GATES.robinson.at, w:GATES.robinson.w, h:GATES.robinson.h, through:true},
              /* `full` cuts the head wall through to its head and leaves the
                 gatehouse to dress its own opening, as at the Shushan Gate */
              {at:GATES.wilson.at, w:GATES.wilson.w, full:true} ]});
  });
}

/* =====================================================================
 *  THE ROYAL STOA—Josephus, Antiquities 15.411–416
 * ===================================================================== */
function buildRoyalStoa(B){
  B.part('royalStoa',{name:INFO.royalStoa.n, key:'royalStoa',
                      at:[150, STOA.ridge, PLAT.SE[1]-18]},()=>{
    const len = frameAlong(B, PLAT.SE, PLAT.SW);      // local +X: SE corner -> SW
    const D = STOA.aisleS + STOA.nave + STOA.aisleN;  // 34.6 m
    const inset = STOA.inset;                         // set in from the wall face

    /* ONE pair of end faces, and every element clamped to them. What was here
       before was a dozen slightly different extents—run+2, run+3, run+4,
       to+1, to+6—several of which reached past the end walls, so wall stubs
       and roof slabs cantilevered off both ends of the building into thin air. */
    /* THE SAME INSET AT BOTH ENDS, which is what keeps this building's end walls
       against the colonnade head walls that meet them. At 2.2 an end wall's outer
       face lands 0.1 m behind the head wall outside it—a hand's breadth, so the
       two read as one mass of masonry and the aisle roof laps from one onto the
       other. The west end used to be set in at 4.0, and the 1.9 m that left
       between it and the crown was a slot open to the sky for 38 m, with
       Robinson's gate a hole through both walls and nothing over the space
       between them. */
    const xE = 2.2, xW = len - 2.2;                   // the two end faces
    const xM = (xE + xW)/2, xL = xW - xE;             // center and length
    const colFrom = xE + 11, colTo = xW - 9;          // the colonnade within them
    const run = colTo - colFrom, gap = run/(STOA.perRow-1);

    const rowZ = [ inset, inset+STOA.aisleS, inset+STOA.aisleS+STOA.nave,
                   inset+D ];
    const zc = (rowZ[1]+rowZ[2])/2;                   // the nave's center line
    const R  = STOA.nave/2 + 0.6;                     // the exedra

    /* the southern wall, raised inside the Stoa, with engaged pilasters */
    B.wall('ashlarFine','base',{from:[xE-2,0], to:[xW+2,0], y0:ESP,
      y1:ESP+STOA.aisleRoof, thick:2.6, uv:1/9.6, ao:1, grad:0.14});

    /* 162 columns in four rows; the fourth engaged in the wall (Ant. 15.413) */
    for(let r=0;r<4;r++)
      for(let i=0;i<STOA.perRow;i++){
        const x = colFrom + i*gap;
        if(r===0)
          B.column({mat:'marble', x, z:rowZ[0]+0.4, y:ESP, d:STOA.colD*0.72,
                    h:STOA.colH, order:'corinthian', seg:12, lod:0, uvU:0.34});
        else
          B.column({mat:'marble', x, z:rowZ[r], y:ESP, d:STOA.colD,
                    h:STOA.colH, order:'corinthian', seg:16, flutes:20, uvU:0.3});
      }

    /* architraves along the three free rows */
    for(let r=1;r<4;r++){
      B.box('ashlarFine','base',{as:'architrave', x:xM, z:rowZ[r], y:ESP+STOA.colH,
        sx:xL, sy:1.75, sz:STOA.colD*1.9, uv:0.2, ao:1, aoBot:0.55});
      B.box('ashlarFine','base',{as:'cornice', x:xM, z:rowZ[r], y:ESP+STOA.colH+1.75,
        sx:xL, sy:0.9, sz:STOA.colD*2.2, uv:0.28, ao:1, aoBot:0.7});
    }

    /* The two side aisles: coffered cedar ceilings and shallow roofs. The
       southern aisle's roof runs back to the wall's centerline—stopping it at
       the first row of columns left a strip of open sky between the wall head
       and the roof. */
    for(const [z0,z1] of [[0, rowZ[1]], [rowZ[2], rowZ[3]+1.4]]){
      const zm=(z0+z1)/2, dz=z1-z0;
      B.box('cedar','roofs',{x:xM, z:zm, y:ESP+STOA.aisleRoof-1.7,
        sx:xL-1.0, sy:0.4, sz:dz-0.6, uv:0.45, ao:0.9, aoBot:0.66});
      /* CARRIED PAST BOTH END WALLS. The roofs ran xE to xW, which is the
         centerline of each end wall, so the outer half of both was left with no
         roof over it—at the western end that is over Robinson's gate. */
      /* THICKER THAN THE DROP TO THE WALL HEAD, so the roof buries itself in
         the southern wall instead of finishing flush with it: level, the wall's
         top face and the roof's top face were the same plane over a strip 1.7 m
         wide and 274 m long, and the gray flickered against the ashlar down the
         whole outer edge of the Stoa. */
      B.box('roof','roofs',{x:xM, z:zm, y:ESP+STOA.aisleRoof-0.9,
        sx:xL+3.0, sy:1.05, sz:dz+0.8, uv:0.22, ao:1, aoBot:0.6});
    }

    /* the clerestory over the nave, pierced by a window in every bay */
    for(const z of [rowZ[1], rowZ[2]]){
      const ops=[];
      /* AND ONE BEYOND THE END COLUMN AT EACH END. The colonnade is set in 11 m
         from the east face and 9 m from the west, but the clerestory runs the
         whole 275 m between them, so windowing only the bays BETWEEN columns
         left a blank panel a bay and a half wide standing over each end of the
         building—the two places the wall is seen end-on and foreshortened,
         where the blank read as the windows simply stopping. The rhythm has
         room for one more step past the last column at either end: the tighter
         west end still leaves 4.3 m of solid wall before the corner. */
      for(let i=-1;i<STOA.perRow;i++)
        ops.push({at:(colFrom+gap*(i+0.5))-xE, w:gap*0.42, h:4.2, sill:1.8});
      /* FOOTED BELOW THE ROOF IT STANDS ON. Started exactly at `aisleRoof` the
         clerestory's underside was the same plane as the exedra's ceiling, and
         the gray flickered in a band along the whole foot of it at the east
         end. A wall sitting on a roof has to be bedded into it. */
      wallOpen(B,'ashlarFine','roofs',{
        from:[xE,z], to:[xW,z], y0:ESP+STOA.aisleRoof-0.3, y1:ESP+STOA.cleryTop,
        thick:1.5, uv:1/9.6, ao:1, openings:ops});
    }
    B.box('cedar','roofs',{x:xM, z:zc, y:ESP+STOA.cleryTop-0.6,
      sx:xL-1.0, sy:0.5, sz:STOA.nave, uv:0.4, ao:0.9, aoBot:0.62});
    B.gableRoof('roofTile','roofs',{x:xM, z:zc, y:ESP+STOA.cleryTop,
      sx:xL, sz:STOA.nave+2.4, ridgeH:STOA.ridge-STOA.cleryTop, ridge:'x',
      overhang:1.1, overhangEnd:0, uv:0.3, gableMat:'ashlarFine'});

    /* THE END WALLS, full depth, both faces flush with xE and xW. BOTH SOLID:
       the eastern one used to be built in two bands with the exedra's chord left
       open between them, which put a sixteen-meter hole through the Stoa's east
       face—you looked in from over the Kidron and saw the inside of the nave.
       It went unnoticed because Solomon's Porch's gable-backed head wall stood
       just in front of it and covered the top of it; lowering the colonnade
       roofs to a pitch that can be walked uncovered it. The exedra is a niche
       in the INNER face of this wall (below), not a slot through it. */
    for(const xEnd of [xE,xW]){
      /* THE WESTERN END IS PIERCED FOR ROBINSON'S GATE. The stair on the arch
         climbs to a gate at the level of the esplanade 19.5 m north of the
         southwest corner, which is within a meter of the nave's center line, and
         the gate there "opened into the Royal Stoa"—but this end wall stood
         across it, so the way in ran into blind masonry. The Stoa's frame maps
         local z straight onto distance north of the south wall, so the gate's
         station along this wall is the same, less where the wall itself begins.

         A SHADE LARGER THAN THE OPENING IN THE CROWN, because the two walls now
         stand a hand's breadth apart and the reveal the colonnade builds for the
         gate runs through both of them. At the same size this wall's jambs
         and soffit landed in the same planes as that reveal's; 0.2 m of daylight
         round it leaves the reveal to be the thing you see, which it already is.
         There is no lintel or threshold of this wall's own for the same reason—
         the colonnade dresses this doorway, and a second lintel at the same
         height as the colonnade's flickered against it across the whole head. */
      const ops = xEnd===xW
        ? [{ at:GATES.robinson.at - (inset-1.6), w:GATES.robinson.w+0.2, h:GATES.robinson.h+0.2 }]
        : [];
      wallOpen(B,'ashlarFine','base',{from:[xEnd,inset-1.6], to:[xEnd,inset+D+1.6],
        y0:ESP, y1:ESP+STOA.aisleRoof, thick:2.0, uv:1/9.6, ao:0.95, grad:0.12,
        openings:ops});
      /* and up the gable, behind the clerestory—WINDOWED LIKE THE SIDES. The
         nave is lit from its two long walls for 275 m and then went blind at
         both ends, which is the one part of the clerestory you see square on:
         from over the Kidron in the east and from the crown in the west it was
         a solid panel of ashlar closing a run of forty-one windows. Two more,
         on the same sill and of the same height and width, set a single bay
         apart about the nave's center line—so the piers between and beside
         them come out at the 3.8 m of the piers along the sides, and the
         rhythm turns the corner instead of stopping at it. */
      const nave2 = STOA.nave/2 + 1.0;                // half this wall's run
      wallOpen(B,'ashlarFine','roofs',{
        from:[xEnd, rowZ[1]-1.0], to:[xEnd, rowZ[2]+1.0],
        y0:ESP+STOA.aisleRoof-0.3, y1:ESP+STOA.cleryTop, thick:2.0, uv:1/9.6,
        ao:0.95, openings:[-1,1].map(s=>
          ({at:nave2 + s*gap/2, w:gap*0.42, h:4.2, sill:1.8}))});
    }

    /* The eastern exedra, where the Sanhedrin is often placed. Josephus does
       not describe it; it is restored from comparable Roman basilicas. It is
       RECESSED west into the hall—an apse thrown outward from an end wall
       this close to the corner would hang off the edge of the platform.

       ITS MOUTH FACES THE NAVE. The curve ran the other way, bulging west with
       its chord at the end face, which made the recess open eastward out of the
       building instead of westward into it. Deepest point against the end wall,
       chord a full radius into the hall, and two short returns closing the
       space left behind the curve so it does not open into the aisles. */
    const apse = a => [ xE + R - R*Math.cos(a), zc + R*Math.sin(a) ];
    for(let i=0;i<12;i++){
      const a0=-Math.PI/2 + i*Math.PI/12, a1=-Math.PI/2+(i+1)*Math.PI/12;
      B.wall('ashlarFine','base',{from:apse(a0), to:apse(a1), y0:ESP,
        y1:ESP+STOA.aisleRoof, thick:1.8, uv:1/9.6, caps:false, ao:0.95});
    }
    for(const sd of [-1,1])
      B.wall('ashlarFine','base',{from:[xE+R, zc+sd*R], to:[xE+0.5, zc+sd*R],
        y0:ESP, y1:ESP+STOA.aisleRoof, thick:1.8, uv:1/9.6, ao:0.95});
    /* Its ceiling sits a shade BELOW the aisle roofs rather than flush with
       them: level, the two overlapped across a two-meter strip with the same
       top and bottom faces and the gray flickered along the whole east end. */
    /* AND IT MUST NOT REACH THE END WALL'S OUTER FACE. At R+2 wide its eastern
       edge landed in exactly the plane of that face—gray roof against stone
       wall, over a strip the width of the nave—and the foot of the clerestory
       above showed gray from some angles and stone from others. Half a meter
       narrower puts that edge inside the wall's thickness, where it belongs. */
    B.box('roof','roofs',{x:xE+R/2+0.5, z:zc, y:ESP+STOA.aisleRoof-1.05,
      sx:R+1.0, sy:1.05, sz:2*R+2, uv:0.22, ao:1, aoBot:0.6});
    /* two columns marking its mouth—160 in the rows, plus these, is 162 */
    for(const z of [zc-R*0.72, zc+R*0.72])
      B.column({mat:'marble', x:xE+R+1.6, z, y:ESP, d:STOA.colD, h:STOA.colH,
                order:'corinthian', seg:16, flutes:20, uvU:0.3});

    /* THE JOINT WITH THE WESTERN COLONNADE carries nothing of its own. It used to
       take a block thrown across it and capped in roofing, which read from above
       as a rectangle standing north of this building with no counterpart at the
       southeast corner, where Solomon's Porch simply runs into it. Both of the
       gaps it was covering are closed at their source now—the colonnade ends at
       40 and laps this building's north edge, and the end faces are symmetric, so
       the west end wall stands a hand's breadth behind the crown the whole way to
       the quoin. Two walls that meet need no third thing over the join. */

    /* the pavement of the Stoa, a shade finer than the open court */
    B.poly('marbleFloor','base',[[xE,inset],[xW,inset],
                                 [xW,inset+D],[xE,inset+D]], ESP+0.06, 1/7, 1);
    popFrame(B);
  });
}

/* =====================================================================
 *  THE ANTONIA—Josephus, War 5.238–247
 *
 *  Built entirely in the NORTHERN COLONNADE'S frame: local x is the station
 *  along the north wall from the platform's northwest corner, local z the
 *  depth inward. The fortress is set out on the wall's own line, so its south
 *  front runs parallel to the colonnade it backs. Built to the world axes
 *  instead it swung ten meters out of true across its 122 m, which is most of
 *  the depth of a portico.
 * ===================================================================== */
function buildAntonia(B){
  const A=ANTONIA, R=A.rock, W=A.wall, S=ANT_STAIR;
  const mid = N_FRAME.toW((W.s0+W.s1)/2, (W.dN+W.dS)/2);
  B.part('antonia',{name:INFO.antonia.n, key:'antonia',
                    at:[mid[0], A.floor+A.bigTowerH, mid[1]]},()=>{
    frameAlong(B, PLAT.NW, PLAT.NE);
    const y0 = A.floor, top = y0 + A.wallH;

    /* THE SCARPED ROCK. Faced with smooth stone "both for ornament, and that
       anyone who would either try to get up or to go down it might not be able
       to hold his feet upon it" (War 5.239). Closed at the top: the walk round
       the rim is in view from outside, and left open it was a hole straight
       into the hollow of the box. */
    B.box('rock','base',{x:(R.s0+R.s1)/2, z:(R.dS+R.dN)/2, y:-26,
                         sx:R.s1-R.s0, sy:y0+26, sz:R.dS-R.dN,
                         uv:1/16, ao:1, grad:0.3});
    /* AND FACED WHERE IT FRONTS THE COURT. "This rock was covered from its
       foundation with smooth pieces of stone, both for ornament, and that anyone
       who would either try to get up or to go down it might not be able to hold
       his feet upon it" (War 5.239)—and Ritmeyer's section of the surviving
       scarp is labeled rock with HERODIAN STONES above it. Left bare it was the
       one stretch of the court's edge with no masonry on it: a hundred and thirty
       meters of smooth rock face where every other side has drafted ashlar. Only
       the south face needs it; the other three stand over open ground outside
       the platform, where the scarp is the scarp. */
    B.wall('ashlar','base',{from:[R.s0, R.dS-0.6], to:[R.s1, R.dS-0.6],
      y0:ESP, y1:y0, thick:1.8, uv:1/7.2, caps:false, ao:1, grad:0.28});

    /* THE SOUTH FRONT—the scarp continued in Herodian ashlar, and the back
       wall of the northern colonnade. It has to reach the colonnade's eaves,
       because that is where the roof beams are socketed into it; it carries on
       to the head of the forty-cubit curtain above them.

       TWO POSTERNS at eave level, which is where the fortress meets the Temple:
       one behind the head of the great stair, opening onto the northern
       colonnade's roof, and one at the angle, opening onto the western
       colonnade's. These are the "passages down to them both"—down onto the
       two cloisters, from which the guard "went several ways among" them, and
       over which War 2.12 has the festival cohort standing. They are upper-floor
       doors: the fortress's own paving is twenty cubits up and its roof-level
       story twelve meters above that, which is how Josephus's palace of a
       fortress is stacked inside a forty-cubit curtain. */
    const pw = 4.4, ph = 6.0, sill = S.top - y0;
    const posternS = ANT_POSTERN;
    const G = ANT_GALLERY;
    wallOpen(B,'ashlar','base',{from:[W.s0-A.thick/2, W.dS], to:[W.s1+A.thick/2, W.dS],
      y0:y0, y1:top, thick:A.thick, uv:1/9.6, ao:1, grad:0.2,
      openings: posternS.map(s=>({at:s-(W.s0-A.thick/2), w:pw, h:ph, sill}))});
    for(const s of posternS){
      /* a lintel, a threshold, and the dark of the fortress behind */
      B.box('ashlar','base',{x:s, z:W.dS, y:y0+sill+ph-0.08, sx:pw+2.6, sy:1.5,
                             sz:A.thick+1.2, uv:1/9.6, ao:1});
      B.box('paving','base',{x:s, z:W.dS, y:y0+sill-0.35, sx:pw+0.8, sy:0.4,
                             sz:A.thick+1.4, uv:0.5, ao:0.92});
      /* NO DARK PANEL BEHIND THESE. Hung against the reveal it was something you
         walked into off the head of the stair with a six-meter drop behind it;
         set back beyond the gallery it was a black wall floating over the
         courtyard. There is a real floor behind them now—the rampart walk—
         and what you see through the door is that, and the fortress beyond. */
    }
    /* THE RAMPART BEHIND THE SOUTH FRONT, carrying the walk the two posterns
       open onto. Solid from the fortress's own paving up, which is what backs a
       curtain forty cubits high, and parapeted along its inner edge. */
    B.box('ashlar','base',{x:(W.s0+W.s1)/2, z:(G.d0+G.d1)/2, y:y0,
      sx:W.s1-W.s0, sy:G.y-y0, sz:G.d1-G.d0, uv:1/9.6, ao:1, grad:0.16, skip:'B'});
    B.box('paving','base',{x:(W.s0+W.s1)/2, z:(G.d0+G.d1)/2, y:G.y-0.35,
      sx:W.s1-W.s0-0.6, sy:0.4, sz:G.d1-G.d0-0.4, uv:0.5, ao:0.9});
    B.wall('ashlarFine','base',{from:[W.s0,G.d0], to:[W.s1,G.d0],
      y0:G.y, y1:G.y+A.rim, thick:0.8, uv:0.45, ao:0.96, grad:0.1});
    /* THE SOCKETS FOR THE COLONNADE'S ROOF BEAMS, cut into the scarp—the one
       piece of this junction still standing at the northwest corner of the
       Mount. Beam ends on the colonnade's own bay spacing, over its run only. */
    for(let s=Math.ceil(ANT_STAIR.sEnd/PORTICO.spacing)*PORTICO.spacing;
            s < W.s1; s += PORTICO.spacing)
      B.box('cedar','base',{x:s, z:A.face+0.35, y:S.eave-1.15, sx:0.44, sy:0.5,
                            sz:1.5, uv:0.6, ao:0.7, skip:'B'});

    /* the other three curtains, forty cubits above the rock */
    for(const [f,t] of [[[W.s0,W.dN],[W.s1,W.dN]],            // north
                        [[W.s1,W.dN],[W.s1,W.dS]],            // east
                        [[W.s0,W.dS],[W.s0,W.dN]]])           // west
      B.wall('ashlar','base',{from:f, to:t, y0:y0, y1:top, thick:A.thick,
                              uv:1/9.6, caps:false, ao:1, grad:0.2});

    /* THE THREE-CUBIT WALL AT THE RIM (War 5.239), on the three sides that
       have a walk outside the curtain. The south has none: the colonnade's
       roof arrives there. */
    {
      const r0 = R.s0+0.6, r1 = R.s1-0.6, dn = R.dN+0.6, ds = W.dS-A.thick/2;
      for(const [f,t] of [[[r0,dn],[r1,dn]], [[r1,dn],[r1,ds]], [[r0,ds],[r0,dn]]])
        B.wall('ashlarFine','base',{from:f, to:t, y0:y0, y1:y0+A.rim, thick:0.9,
                                    uv:0.45, ao:0.98, grad:0.1});
    }

    /* the courts, baths and barracks inside—"the largeness and form
       of a palace"—shown as ranges round two courts */
    B.poly('paving','base',[[W.s0+4,W.dN+4],[W.s1-4,W.dN+4],[W.s1-4,W.dS-4],[W.s0+4,W.dS-4]],
           y0+0.25, 1/8, 0.95);
    for(const [bs,bd,bw,bdp,bh] of [
      [W.s0+24,W.dN+14,36,17,13],[W.s1-26,W.dN+13,30,15,11],
      [W.s0+22,W.dS-15,34,16,12],[W.s1-28,W.dS-16,26,15,14]])
      B.box('ashlarFine','base',{x:bs,z:bd,y:y0+0.25,sx:bw,sy:bh,sz:bdp,
                                 uv:0.2,ao:1,grad:0.15,skip:'B'});

    /* FOUR TOWERS, three of fifty cubits and the southeastern of seventy.
       Inset from the corners of the wall centerlines by enough that no tower
       oversails the edge of the rock—at 15 m square on the corners they hung
       a meter out over the scarp—and only a third of a meter proud of the
       curtain, so nothing is left coplanar with it. */
    const tw = A.tower, ins = tw/2 - A.thick/2 - 0.35;
    const towers=[[W.s0+ins,W.dN+ins,A.towerH],[W.s1-ins,W.dN+ins,A.towerH],
                  [W.s0+ins,W.dS-ins,A.towerH],[W.s1-ins,W.dS-ins,A.bigTowerH]];
    const mh = tw/2 - 1.2, mstep = 2*mh/3;
    for(const [ts,td,th] of towers){
      B.box('ashlar','base',{x:ts,z:td,y:y0,sx:tw,sy:th,sz:tw,
                             uv:1/9.6,ao:1,grad:0.22,skip:'B'});
      B.box('ashlarFine','roofs',{as:'capping', x:ts,z:td,y:y0+th,sx:tw+1.6,sy:1.3,sz:tw+1.6,
                                  uv:0.24,ao:1,aoBot:0.6});
      for(let i=0;i<4;i++) for(let j=0;j<4;j++){
        if(i>0&&i<3&&j>0&&j<3) continue;
        B.box('ashlarFine','roofs',{x:ts-mh+i*mstep,z:td-mh+j*mstep,y:y0+th+1.3,
                                    sx:2.2,sy:1.9,sz:2.2,uv:0.4,ao:1,skip:'B'});
      }
    }

    /* THE GREAT STAIR UP TO THE COLONNADE ROOFS, and the landing at its head.
       It climbs eastward in the open, hard against the scarp, from the angle
       where the two colonnades meet to the level of their eaves. `stairs` grows
       in the `dir` it is given from the point it is given, so an ascending
       flight is placed at its BOTTOM step. */
    const dMid = (S.d0 + S.d1)/2;
    B.stairs('ashlarFine','base',{x:S.s0, z:dMid, y:ESP, n:S.n, rise:S.rise,
      tread:S.tread, w:S.w, dir:'E', uv:0.4});
    /* the landing—solid to the pavement, the head of the stair */
    B.box('ashlarFine','base',{x:(S.s1+S.sEnd)/2, z:dMid, y:ESP,
      sx:S.landing, sy:S.top, sz:S.w, uv:0.4, ao:1, grad:0.12, skip:'B'});
    /* a parapet down each side and along the front of the landing, so the way
       up reads as a way and not a ramp, and so the head of it is a place to
       stand rather than a shelf */
    for(const sd of [-1,1])
      for(let i=0;i<S.n;i++)
        B.box('ashlarFine','base',{
          x:S.s0 + (i+0.5)*S.tread, z:dMid + sd*(S.w/2 + S.rail/2),
          y:ESP + (i+1)*S.rise - 0.55,
          sx:S.tread+0.1, sy:1.5, sz:S.rail, uv:0.45, ao:0.95, skip:'B'});
    /* ONE RAIL, on the open side. The landing's north edge is the curtain with
       the postern in it and its east edge is the colonnade's roof, which is
       where the guard is going; railing those two fenced a man into a pen and
       shut the roof off from the stair that exists to reach it. */
    B.box('ashlarFine','base',{x:(S.s1+S.sEnd)/2, z:dMid+S.w/2+S.rail/2,
      y:S.top-0.55, sx:S.landing, sy:1.5, sz:S.rail,
      uv:0.45, ao:0.95, skip:'B'});
    popFrame(B);
  });
}

/* =====================================================================
 *  THE TWO GREAT RESERVOIRS at the northern corners
 * ===================================================================== */
function buildPools(B){
  /* --- the Struthion: a moat off the Antonia's northwest corner --- */
  const S = POOLS.struthion;
  /* Keyed off the north edge of the scarped rock, in the fortress's own frame:
     keyed off the curtain in world axes it followed the fortress about and
     ended up sitting in the Court of the Gentiles. */
  const [sx, sz] = N_FRAME.toW(ANTONIA.rock.s0 + 16,
                               ANTONIA.rock.dN - (S.d/2 + 9));
  /* The rim has to clear the HIGHEST ground the coping touches. Taken from the
     center alone it sat below the slope at the northern end, and the terrain
     sheet cut straight across the basin and swallowed it. */
  let sHi=-1e9, sLo=1e9;
  for(let i=-1;i<=1;i++) for(let j=-3;j<=3;j++){
    const gl = groundLevel(sx + i*(S.w/2+6), sz + j*(S.d/6));
    sHi=Math.max(sHi,gl); sLo=Math.min(sLo,gl);
  }
  const srim = sHi + 0.7;
  B.part('struthion',{name:INFO.struthion.n, key:'struthion',
                      at:[sx, srim+3, sz]},()=>{
    /* cut into the rock: a coping walk round the rim, no raised mass */
    B.frame('rock','city',{x:sx, z:sz, sx:S.w+15, sz:S.d+15,
                           ix:S.w, iz:S.d, y:srim, uv:1/12, ao:0.95});
    /* and a rock skirt under that walk, so it meets the ground on the sides
       where the slope falls away instead of floating over it */
    const W2=S.w/2+6.7, D2=S.d/2+6.7;
    for(const [ex,ez,bw,bd] of [[0,-D2,2*W2,1.6],[0,D2,2*W2,1.6],
                                [-W2,0,1.6,2*D2],[W2,0,1.6,2*D2]]){
      const gl = Math.min(groundLevel(sx+ex,sz+ez), sLo) - 1.0;
      if(gl >= srim-0.25) continue;
      B.box('rock','city',{x:sx+ex, z:sz+ez, y:gl, sx:bw, sy:srim-gl, sz:bd,
                           uv:1/14, ao:1, grad:0.3, skip:'T'});
    }
    waterBasin(B,{x:sx, z:sz, w:S.w, d:S.d, rim:srim, depth:S.depth,
                  lining:'ashlarFine', layer:'city', freeboard:S.freeboard,
                  uv:0.24, curb:0.9, curbH:0.5});
  });

  /* --- the Pool of Israel, against the northern wall.  Set out parallel
     to that wall, which is how it lies on the ground. --- */
  const P = POOLS.israel;
  const u = [ (PLAT.NE[0]-PLAT.NW[0])/WALL_LEN.N, (PLAT.NE[1]-PLAT.NW[1])/WALL_LEN.N ];
  const outward = [ u[1], -u[0] ];                    // away from the platform
  const along = WALL_LEN.N - P.w/2 - 6;               // east end near the corner
  const off   = P.d/2 + 7;                            // clear of the wall, room for the dam
  const px = PLAT.NW[0] + u[0]*along + outward[0]*off;
  const pz = PLAT.NW[1] + u[1]*along + outward[1]*off;
  /* The rim has to clear the HIGHEST ground its coping touches—the rule the
     Struthion already needed, and this pool had the same fault. Taken from the
     center alone the walk hung in the air along the north and west, where the
     valley falls away, and the reservoir read as a tank standing on the
     hillside rather than a basin dug into it and dammed. */
  const HW = P.w/2 + 6.5, HD = P.d/2 + 6.5;
  const atLocal = (sx,sz) => [px + u[0]*sx + outward[0]*sz,
                              pz + u[1]*sx + outward[1]*sz];
  let hi = -1e9, lo = 1e9;
  for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++){
    const q = atLocal(i*HW, j*HD);
    hi = Math.max(hi, groundLevel(q[0],q[1]));
    lo = Math.min(lo, groundLevel(q[0],q[1]));
  }
  const prim = Math.min(hi + 0.5, ESP - 5);
  B.part('poolIsrael',{name:INFO.poolIsrael.n, key:'poolIsrael',
                       at:[px, prim+4, pz]},()=>{
    B.pushT(px, 0, pz);
    B.pushRotY(Math.atan2(-u[1], u[0]));              // align to the wall
    /* out over the heads of the walls that carry it, which stand a meter and a
       half past the line they are built on */
    B.frame('paving','city',{x:0, z:0, sx:P.w+16.1, sz:P.d+16.1,
                             ix:P.w, iz:P.d, y:prim, uv:1/8, ao:0.95});
    waterBasin(B,{x:0, z:0, w:P.w, d:P.d, rim:prim, depth:P.depth,
                  lining:'ashlar', layer:'city', freeboard:P.freeboard,
                  uv:1/9.6, curb:1.4, curbH:0.6, wallT:1.2});
    /* the great dam that closes the eastern end, 13.7 m thick */
    B.box('ashlar','city',{x:P.w/2+7.0, z:0, y:prim-P.depth, sx:13.7,
                           sy:P.depth+1.1, sz:P.d+13, uv:1/9.6, ao:1, grad:0.2});
    B.pop(); B.pop();
    /* and the masonry that carries the coping walk down to the ground on every
       side where the valley is below the rim. Built in world coordinates, in
       segments, each reaching the ground actually beneath it—the pool is set
       out at the wall's angle, so a box would sit four degrees out. */
    if(hi - lo > 0.3 || prim - lo > 0.3){
      const seg = 14;
      for(let i=0;i<seg;i++){
        const t0=i/seg, t1=(i+1)/seg;
        for(const [a,b] of [
              [atLocal(lerp(-HW,HW,t0),-HD), atLocal(lerp(-HW,HW,t1),-HD)],
              [atLocal(lerp(-HW,HW,t0), HD), atLocal(lerp(-HW,HW,t1), HD)],
              [atLocal(-HW,lerp(-HD,HD,t0)), atLocal(-HW,lerp(-HD,HD,t1))],
              [atLocal( HW,lerp(-HD,HD,t0)), atLocal( HW,lerp(-HD,HD,t1))]]){
          const g = Math.min(groundLevel(a[0],a[1]), groundLevel(b[0],b[1])) - 1.6;
          if(prim - g < 0.2) continue;
          B.wall('ashlar','city',{from:a, to:b, y0:g, y1:prim, thick:3.0,
                                  uv:1/9.6, caps:false, ao:0.9, grad:0.26,
                                  top:false});
        }
      }
    }
  });
}

/* =====================================================================
 *  WAYS IN
 *
 *  One builder per approach. They share nothing but the Builder, and each
 *  opens exactly the parts named in its comment, so a gate can be read,
 *  moved or silenced without reading the rest.
 * ===================================================================== */
function buildGates(B){
  buildSouthernApproach(B);
  buildHuldahGates(B);
  buildRobinsonsArch(B);
  buildWilsonGate(B);
  buildWesternGates(B);
  buildShushanGate(B);
  buildEasternStair(B);
  buildTadiGate(B);
}

/* ---- the whole southern approach: the great staircase, the plaza and
       its scarp, the ramp east to the Triple Gate, the street at the foot
       of the wall, the two buildings before the gates, and the miqva'ot
       cut under all of it ---------------------------------------------- */
function buildSouthernApproach(B){
  B.part('southSteps',{name:INFO.southSteps.n, key:'southSteps',
                       at:[GATES.double.at, SOUTH.plaza+9, SOUTH.foot-9]},()=>{
    const {inner, sill, plaza, head, foot, W, E, west, east, south, land, out, ramp, end,
           houses, houseD, shops, lane} = SOUTH, S = SOUTH_STAIR;
    const over = (x0,x1,z0,z1) => ({x:(x0+x1)/2, z:(z0+z1)/2, sx:x1-x0, sz:z1-z0});
    const low = (x0,x1,z0,z1)=>{
      let g = plaza - 1.5;
      for(const x of [x0,(x0+x1)/2,x1]) for(const z of [z0,(z0+z1)/2,z1])
        g = Math.min(g, groundLevel(x,z));
      return g - 2;
    };
    /* A FLOOR ON FILL, in lengths that each reach the ground beneath them. One
       box from a single depth stands clear of the hillside at the corners, and
       the ground here falls thirty meters from one end to the other. */
    const terrace = (x0,x1,z0,z1)=>{
      B.box('paving','base',{...over(x0,x1,z0,z1), y:plaza-1.5, sy:1.5, uv:0.16, ao:0.95});
      const n = Math.max(1, Math.round((x1-x0)/8));
      for(let i=0;i<n;i++){
        const a = lerp(x0,x1,i/n), b = lerp(x0,x1,(i+1)/n), g = low(a,b,z0,z1);
        B.box('ashlar','base',{...over(a,b,z0,z1), y:g, sy:plaza-1.5-g, uv:1/7.2,
                               ao:0.9, grad:0.3, skip:'T'});
      }
    };
    terrace(west, east, foot, south);            // the plaza
    terrace(west, W-1, shops, foot);             //   its wing beside the stair
    terrace(E, end, inner, foot);                // and the street to the southeast angle
    /* parapets where that street stands high */
    B.box('ashlarFine','base',{...over(east, end, foot-0.6, foot), y:plaza-0.2, sy:1.25, uv:0.4, ao:0.95});
    B.box('ashlarFine','base',{...over(end-0.6, end, inner, foot-0.6), y:plaza-0.2, sy:1.25, uv:0.4, ao:0.95});

    /* ---- THE GREAT STAIR. Each tread is its own block, as deep as its going,
       between two low cheeks; the last riser is the edge of the paved way, so
       thirty risers have twenty-nine treads. ---- */
    let z = foot;
    SOUTH.treads.forEach((t,i)=>{
      const top = plaza + S.rise*(i+1), k = lerp(0.8,1,i/S.n);
      B.box('paving','base',{...over(W-0.2, E+0.2, z-t, z), y:top-S.rise-0.4, sy:S.rise+0.4,
                             uv:0.32, ao:k*0.9, aoTop:k, skip:'B'});
      z -= t;
    });
    for(const [x,g] of [[W-0.5, low(W-1,W,head,foot)], [E+0.5, plaza-1]])
      B.wall('ashlar','base',{from:[x,foot+0.7], to:[x,head], y0:g,
        y1:plaza+S.rise+0.35, y1b:sill+0.5, thick:1, uv:1/4.8, ao:1});

    /* ---- THE WAY ALONG THE WALL, one surface level with both sills. In front
       of the stair there is nothing to rail; at its end, and where a gap opens
       beside a building, there is. ---- */
    const railed = (x0,x1,z0,z1) => B.box('ashlarFine','base',{...over(x0,x1,z0,z1), y:sill-0.4,
      sy:1.4, uv:0.4, ao:0.97});
    B.box('paving','base',{...over(W-1, land[1], inner, head), y:sill-0.7, sy:0.7, uv:0.34, ao:0.97});
    const g = low(W-1, W, inner, head);
    B.box('ashlar','base',{...over(W-0.9, land[1], inner, head-0.1), y:g, sy:sill-0.7-g,
                           uv:1/7.2, ao:0.9, grad:0.24, skip:'T'});
    railed(W-0.9, W-0.4, shops, head);
    railed(houses[0][1]+0.35, houses[1][0]-0.35, head-0.5, head);
    railed(houses[1][1]+0.35, land[0], head-0.5, head);

    /* THE TRIPLE GATE'S LANDING, a platform wide enough to turn on, and east of
       it the ramp. Baruch and Reich restore a flight of steps here instead, the
       width of the gate, on the vaulted rooms cut in the rock 7.2-7.5 m south of
       it; none of its steps was found in place. A ramp is what a gate taking the
       wood and the stores of the Temple would want. */
    B.box('paving','base',{...over(land[0], land[1], head, out), y:sill-0.7, sy:0.7, uv:0.34, ao:0.95});
    B.box('ashlar','base',{...over(land[0], land[1], head-0.1, out-0.05), y:plaza-1, sy:sill-0.7-plaza+1,
                           uv:1/7.2, ao:0.9, grad:0.24, skip:'T'});
    railed(land[0], land[0]+0.5, head, out);
    railed(land[0]+0.5, land[1], out-0.5, out);
    {
      const zm = (inner+out)/2, w = out-inner, run = {from:[land[1],zm], to:[ramp,zm]};
      B.wall('paving','base',{...run, y0:sill-0.6, y0b:plaza-0.6, y1:sill, y1b:plaza,
                              thick:w, uv:0.34, ao:0.95});
      B.wall('ashlar','base',{...run, y0:plaza-1, y1:sill-0.6, y1b:plaza-0.6, thick:w-0.1,
                              uv:1/7.2, ao:0.9, top:false});
      B.wall('ashlarFine','base',{from:[land[1],out-0.25], to:[ramp,out-0.25], y0:sill-0.4,
        y0b:plaza-0.4, y1:sill+1, y1b:plaza+1, thick:0.5, uv:0.4, ao:0.95});
    }

    /* ---- THE TWO BUILDINGS BETWEEN THE GATES, their roofs carrying the way out
       over them. The Ritmeyers restore a bathhouse on the west, for the many
       pools cut in the rock there, and a council house on the east (BAR 15:6,
       1989). FOUR WALLS AND A ROOF, not a solid block: in a solid one the dark of
       the doorway stood inside the stone, and what showed was stone. ---- */
    houses.forEach(([x0,x1],i)=>{
      const z0 = head-0.4, z1 = head+houseD, wt = 1.2, hw = wt/2, bw = x1-x0, bx = (x0+x1)/2,
            wall = {y0:plaza, y1:sill-0.35, thick:wt, uv:0.34, ao:1, grad:0.12};
      /* the front and back run the whole width and the sides stand between them */
      B.wall('ashlarFine','base',{...wall, from:[x0,z0+hw], to:[x1,z0+hw]});
      for(const x of [x0+hw, x1-hw])
        B.wall('ashlarFine','base',{...wall, from:[x,z0+wt], to:[x,z1-wt]});
      wallOpen(B,'ashlarFine','base',{...wall, from:[x1,z1-hw], to:[x0,z1-hw],
        openings:[{at:bw/2, w:2.8, h:3.6}]});
      /* the dark of the inside, just behind the opening, and its surround */
      B.box('shadow','base',{x:bx, z:z1-wt-0.9, y:plaza, sx:3, sy:3.8, sz:1.6, uv:0.4, ao:0.07});
      for(const sd of [-1,1])
        B.box('ashlarFine','base',{x:bx+sd*1.9, z:z1-0.25, y:plaza, sx:1.1, sy:3.6, sz:0.7, uv:0.4, ao:0.95});
      B.box('ashlar','base',{x:bx, z:z1-0.25, y:plaza+3.54, sx:5.2, sy:0.9, sz:0.9, uv:1/4.8, ao:1});
      B.box('paving','roofs',{...over(x0-0.35, x1+0.35, head, z1+0.35), y:sill-0.45, sy:0.45,
                              uv:0.34, ao:0.97, aoBot:0.62});
      if(i) return;
      /* the pool, sunk in the floor of the bathhouse */
      const cx = bx-2, cz = (z0+z1)/2+1, pw = 8, pd = 5, rim = plaza+0.4, nS = 7, st = pd*0.45/nS;
      waterBasin(B,{x:cx, z:cz, w:pw, d:pd, rim, depth:3.0, lining:'plaster', curb:0.7,
                    curbH:0.5, freeboard:0.4, uv:0.5});
      for(let k=0;k<nS;k++)
        B.box('plaster','base',{x:cx, z:cz-pd/2+0.45+st*(k+0.5), y:rim-0.4-2.6/nS*(k+1),
          sx:pw-1.2, sy:2.6/nS+0.06, sz:st+0.06, uv:0.6, ao:lerp(0.94,0.7,k/(nS-1)), skip:'B'});
    });

    /* ---- WEST OF THE STAIR, the way to it from the street under the western
       wall. A paved slope climbs from the corner to the plaza; beside it, over a
       row of shops, the narrow street that ran along the foot of the wall goes
       up to the gates in long steps. ---- */
    {
      const x0 = STREET.wall, rail = 0.35, proud = 0.08, zc = (inner+shops)/2;
      pavedWay(B,'base',{from:[x0,(shops+lane)/2], to:[west,(shops+lane)/2],
                         y0:southSlopeAt(x0), y1:plaza, w:lane-shops});
      flight(B,'base',{from:[x0,zc+(proud-rail)/2], to:[W-1,zc+(proud-rail)/2], y0:southStepsAt(x0),
        y1:sill, w:shops-inner-rail+proud, rail, sides:[1], uv:0.3, foot:0.95});
      shopRow(B,'base',[W-1,shops],[x0,shops],{ deep:shops-inner,
        floor:s=>southSlopeAt(W-1-s), roof:s=>southStepsAt(W-1-s) });
    }

    /* RITUAL BATHS, cut down into the rock rather than standing on it: dozens
       were found here, for pilgrims to immerse before going up. The plaza is one
       slab, and a basin sunk into it is simply covered by the paving, so these
       have a raised coping, as many did, with the water a hand's breadth above
       the pavement. The steps down are below the water and are not built. */
    for(const [x,z] of SOUTH.baths)
      waterBasin(B,{x, z, w:3.4, d:3.4, rim:plaza+0.52, depth:2.2, lining:'plaster',
                    curb:0.55, curbH:0.52, freeboard:0.36, uv:0.5});
  });
}

/* ---- the two Huldah gates in the southern wall ------------------ */
function buildHuldahGates(B){
  B.part('huldah',{name:INFO.huldah.n, key:'huldah',
                   at:[GATES.double.at, -3, PLAT.SW[1]+3]},()=>{
    for(const g of [GATES.double, GATES.triple]){
      const n = g.bays, cx = g.at, sill = HULDAH_SILL;
      const { w, clear, ring, spring, crown, top } = huldahBay(g);
      const bay = i => cx - g.w/2 + w*(i+0.5);
      const { front:z0, inner:z1, hall:z2, foot, rise:step, tread, end:z3 } = huldahPassage(g);
      const zf = z0+0.2;
      /* Each bay owns exactly half the pier it shares with the next, and its
         arch, its spandrels and its jambs stop there. Wider jambs with a pier
         of their own between them duplicated their front faces, and the pair
         of doors had a black stripe down the middle. */
      const passage = (za, zb, fill) => { for(let i=0;i<n;i++){
        const x = bay(i), z = (za+zb)/2, depth = za-zb;
        for(const sd of [-1,1])
          B.box('ashlarFine','base',{x:x+sd*(clear+ring)/2, z, y:sill,
            sx:ring, sy:spring-sill, sz:depth, uv:0.4, ao:0.9, grad:0.12});
        B.arch('ashlarFine','base',{x, z, y:spring, span:clear, thick:ring, depth,
                                    axis:'x', seg:10, uv:0.4});
        /* filled to the top of the RING, not to the underside of its crown:
           stopped there, the back of the ring stood clear of the fill */
        archSpandrel(B,'ashlarFine','base',{x, z:za-fill/2, y:spring, span:clear,
          thick:ring, depth:fill, axis:'x', seg:10, deckY:top, uv:0.4, ao:0.98});
      } };
      passage(z0, z1, z0-z1);
      passage(z2, z3, 1.2);

      /* THE VESTIBULE, two bays deep, under shallow domes that meet over a
         column. Two of the Double Gate's four survive, and the column with
         them. A dome goes through the four corners of its bay and comes down
         along each side of it in an arc half as high as itself: `dip` is that
         height, and it has to clear the arch below it. */
      const rise = w*0.31, dip = rise/2, yC = top+0.2-dip;
      for(let i=0;i<n;i++) for(const k of [0.5,1.5])
        B.box('ashlarFine','base',{as:'sail', x:bay(i), z:z1-w*k, y:yC, sx:w, sy:rise, sz:w,
                                   uv:0.4, ao:0.8});
      for(let i=1;i<n;i++){
        const x = cx-g.w/2+w*i, z = z1-w;
        B.column({mat:'marble', x, z, y:sill, d:w*0.2, h:yC-0.5-sill});
        B.box('ashlarFine','base',{x, z, y:yC-0.5, sx:w*0.26, sy:0.55, sz:w*0.26, uv:0.4, ao:0.9});
      }
      for(const sd of [-1,1]){
        B.box('ashlarFine','base',{x:cx+sd*(g.w/2+0.5), z:(z1+z2)/2, y:sill, sx:1, sz:z1-z2,
          sy:yC+dip+0.3-sill, uv:0.3, ao:0.85, grad:0.12, skip:sd<0?'WNSTB':'ENSTB'});
        B.box('ashlarFine','base',{x:cx+sd*(g.w/2-0.1), z:z1-w, y:sill, sx:0.5, sz:w*0.2,
          sy:yC+0.05-sill, uv:0.3, ao:0.9, skip:'TB'});                 // what answers the column on the wall
      }
      for(const z of [z1+0.2, z2-0.2])                                  // the walls over the arches, up to the domes
        B.box('ashlarFine','base',{x:cx, z, y:top, sx:g.w, sy:yC+dip+0.3-top, sz:0.4,
          uv:0.3, ao:0.85, skip:'EWTB'});

      /* one floor from the sill to the foot of the stairs, and an aisle to
         each door climbing north under the Royal Stoa into the dark */
      const end = foot-0.1;
      B.box('paving','base',{x:cx, z:(SOUTH.inner+end)/2, y:sill-0.5, sx:g.w, sy:0.5,
                             sz:SOUTH.inner-end, uv:0.4, ao:0.8});
      for(let i=0;i<n;i++)
        B.stairs('paving','base',{x:bay(i), z:foot, y:sill, n:Math.floor((foot-z3)/tread), rise:step,
                                  tread, w:clear, dir:'N', uv:0.4});
      B.box('shadow','base',{x:cx, z:z3-0.3, y:sill, sx:g.w+0.4, sy:top-sill+0.4, sz:0.6,
                             uv:0.4, ao:0.10});

      /* a molded frame round the whole opening */
      const head = crown+1.5;
      B.box('ashlarFine','base',{x:cx, z:zf-0.1, y:crown,
                                 sx:g.w+3.4, sy:head-crown, sz:1.1, uv:0.35, ao:1});
      for(const s of [-1,1])
        B.box('ashlarFine','base',{x:cx+s*(g.w/2+1.4), z:zf-0.1, y:sill, sx:1.6,
                                   sy:crown-sill, sz:1.1, uv:0.35, ao:1});
    }
  });
}

/* ---- Robinson's Arch ------------------------------------------- */
function buildRobinsonsArch(B){
  const R = ROBINSON;
  B.part('robinson',{name:INFO.robinson.n, key:'robinson',
                     at:[R.archX, R.landing+4, R.z]},()=>{
    const yAt = z => lerp(R.landing, R.street, (z-R.zTop)/R.run);
    const under = z => Math.min(yAt(z), R.landing) - 0.1;
    const footing = z => Math.min(streetLevelAt(z), groundLevel(R.x,z),
                                  groundLevel(R.x-R.bodyW/2,z)) - 1.5;

    /* THE GREAT ARCH. It springs from the wall and crosses WEST over the
       Herodian street, landing on the pier—which is why the street runs on
       beneath it rather than stopping. Its haunches are filled level to the
       landing, and the flight goes up over that. */
    B.arch('ashlar','base',{x:R.archX, z:R.z, y:R.spring, span:R.span,
                            thick:R.thick, depth:R.depth, axis:'x', seg:20, uv:0.2});
    archSpandrel(B,'ashlar','base',{x:R.archX, z:R.z, y:R.spring, span:R.span,
      thick:R.thick, depth:R.depth, axis:'x', seg:20, uv:0.2, ao:0.95,
      deckAt: x => lerp(R.landing, ESP,
                        clamp((x-R.pierE)/(R.head-R.pierE),0,1)) - 0.1});
    /* the offset course it springs from, a foot and a quarter proud */
    B.box('ashlar','base',{x:R.face-0.09, z:R.z, y:R.spring-1.05, sx:0.58, sy:1.05,
                           sz:R.depth, uv:1/9.6, ao:1, aoBot:0.6});

    /* THE PIER AND THE BUILDING BEHIND IT, from the ground up to the landing
       it carries. Along the street its foot is five small piers with a shop
       between each and the next. The block is longer than the arch is wide, as
       the pier was found, so that the two never present the same face. */
    const y0 = streetLevelAt(R.z), sill = y0+0.15, lint = sill+R.shopH;
    const top = R.landing-0.3, base = Math.min(footing(R.z), footing(R.z-R.pierL/2));
    const small = (R.pierL - 4*R.shopW)/5;
    B.box('ashlar','base',{x:R.x, z:R.z, y:base, sx:R.bodyW, sy:sill-base,
                           sz:R.pierL, uv:1/9.6, ao:0.95});
    B.box('ashlar','base',{x:R.x-R.shopD/2, z:R.z, y:sill, sx:R.bodyW-R.shopD,
                           sy:R.shopH, sz:R.pierL, uv:1/9.6, ao:0.8, skip:'TB'});
    for(let i=0;i<5;i++)
      B.box('ashlar','base',{x:R.pierE-R.shopD/2, y:sill, sx:R.shopD, sy:R.shopH,
        z:R.z-R.pierL/2+small/2+i*(small+R.shopW), sz:small, uv:1/9.6, ao:0.95,
        skip:'TB'});
    B.box('ashlar','base',{x:R.x, z:R.z, y:lint, sx:R.bodyW, sy:top-lint,
                           sz:R.pierL, uv:1/9.6, ao:1, aoBot:0.4, grad:0.12});
    /* over each lintel a relieving arch, flush but for a finger's breadth */
    for(let i=0;i<4;i++)
      B.arch('ashlarFine','base',{x:R.pierE-0.12, y:lint+0.55, span:R.shopW,
        z:R.z-R.pierL/2+small+R.shopW/2+i*(small+R.shopW), thick:0.42, depth:0.34,
        axis:'z', seg:10, uv:0.5});

    /* THE LANDING. Without one the two flights simply abutted in mid-air. A
       rail belongs on the open sides only: the north and the west. */
    B.box('paving','base',{x:R.x, z:R.z, y:R.landing-0.6, sx:R.bodyW-0.4, sy:0.6,
                           sz:R.pierL-0.4, uv:0.4, ao:1});
    const rW = R.x-R.bodyW/2+0.1+R.rail/2, rN = R.z-R.pierL/2+0.1+R.rail/2;
    B.wall('ashlarFine','base',{from:[rW,R.zTop], to:[rW,rN-R.rail/2],
      y0:top-0.05, y1:R.landing+1.2, thick:R.rail, uv:0.4, ao:1});
    B.wall('ashlarFine','base',{from:[rW+R.rail/2,rN], to:[R.pierE+0.1,rN],
      y0:top-0.05, y1:R.landing+1.2, thick:R.rail, uv:0.4, ao:1});

    /* up over the arch to the gate */
    flight(B,'base',{from:[R.pierE,R.z], to:[R.head,R.z], y0:R.landing, y1:ESP,
                     w:R.depth-1.4, rail:R.rail, ends:[0,0.2]});

    /* AND DOWN TO THE STREET, over seven vaults. Each springs from the line of
       the steps it carries, minus the ring's rise and what the slope takes from
       it; interpolated separately the two had different gradients, and the
       flight passed through its own arches. The piers stand a finger proud of
       the rings that land on them. Past the last vault the flight is so near
       the pavement that it is solid, which is what a viaduct does as it meets
       the ground. */
    const slope = (R.landing-R.street)/R.run;
    const ring = 0.7, aSpan = R.bayW - 2*ring, r = aSpan/2 + ring;
    for(let i=0;i<R.bays;i++){
      const zc = R.zTop + (i+0.5)*R.bayW;
      const o = {x:R.x, z:zc, y:under(zc) - r*Math.hypot(1,slope) - 0.05,
                 span:aSpan, thick:ring, depth:R.bodyW-0.12, axis:'z', seg:12, uv:0.24};
      B.arch('ashlar','base',o);
      archSpandrel(B,'ashlar','base',{...o, ao:0.95, deckAt:under});
      const zp = R.zTop + (i+1)*R.bayW;
      if(i < R.bays-1)
        B.wall('ashlar','base',{from:[R.x,zp-ring], to:[R.x,zp+ring],
          y0:footing(zp), y1:under(zp-ring), y1b:under(zp+ring), thick:R.bodyW,
          uv:1/9.6, uStart:zp-ring, ao:1, grad:0.2});
    }
    const zs = R.zTop + R.bays*R.bayW - ring;
    B.wall('ashlar','base',{from:[R.x,zs], to:[R.x,R.zFoot], y0:footing(R.zFoot),
      y1:under(zs), y1b:under(R.zFoot), thick:R.bodyW, uv:1/9.6, uStart:zs,
      ao:1, grad:0.2});
    flight(B,'base',{from:[R.x,R.zFoot], to:[R.x,R.zTop], y0:R.street, y1:R.landing,
                     w:R.bodyW-1.4, rail:R.rail, ends:[0,0]});

    /* the parapet block inscribed "to the place of trumpeting" */
    B.box('ashlarFine','base',{x:PLAT.SW[0]-2.9, z:PLAT.SW[1]-1.5, y:ESP+0.1,
                               sx:1.5, sy:1.15, sz:2.6, uv:0.6, ao:1});
  });
}

/* ---- the gate at the head of Wilson's causeway ------------------
     A gatehouse straddling the wall, the western counterpart of the Shushan
     Gate: the road from the Upper City arrives level with the esplanade and
     goes straight through it into the outer court. Lintelled, not vaulted,
     because the one western gate whose head survives—Barclay's fifty-ton
     monolith—is lintelled; and with a relieving arch worked into the wall
     above the lintel, without which sixteen cubits of clear span is asking a
     single stone to carry the whole wall in bending. */
function buildWilsonGate(B){
  const g = GATES.wilson;
  const z = PLAT.SW[1] - g.at;
  B.part('wilsonGate',{name:'The gate at Wilson’s Arch', key:'wilson',
                       at:[6, ESP+g.h*0.6, z]},()=>{
    const oF = -WALLS.thick/2 - 2.2, iF = WALLS.head/2 + 1.4;
    const dep = iF - oF, xm = (oF + iF)/2;
    const head = ESP + PORTICO.colH + 3.4;      // the head of the wall alongside
    const jamb = 3.4, lint = 2.3;               // piers, and the lintel's depth
    const sill = ESP - 0.45;
    /* the threshold the road runs over */
    B.box('paving','base',{x:xm, z, y:sill, sx:dep, sy:0.5, sz:g.w+1.2,
                           uv:0.5, ao:0.92});
    /* the two piers flanking the passage, carried to the head of the wall */
    for(const sd of [-1,1])
      B.box('ashlarFine','base',{x:xm, z:z+sd*(g.w/2+jamb/2), y:ESP, sx:dep,
        sy:head-ESP, sz:jamb, uv:0.28, ao:1, grad:0.12});
    /* THE LINTEL. One stone across the opening and into both piers, of the
       proportions of Barclay's—twice as deep as it is thick. */
    B.box('ashlar','base',{x:xm, z, y:ESP+g.h, sx:dep, sy:lint,
                           sz:g.w+2*jamb*0.55, uv:1/9.6, ao:1});
    /* the relieving arch over it, and the masonry it carries up to the head */
    const R = g.w/2 + 0.5, spring = ESP + g.h + lint;
    B.arch('ashlarFine','base',{x:xm, z, y:spring, span:2*R, thick:1.15,
                                depth:dep, axis:'z', seg:18, uv:0.3});
    /* spandrels, sliced round the ring so no daylight shows under the crown */
    const NS = 14;
    for(let i=0;i<NS;i++){
      const t0=(Math.PI/2)*(i/NS), t1=(Math.PI/2)*((i+1)/NS);
      const h0 = R*Math.cos(t0);
      const y0 = spring + R*Math.sin(t0), y1 = spring + R*Math.sin(t1);
      if(R-h0 < 0.04) continue;
      for(const sd of [-1,1])
        B.box('ashlarFine','base',{x:xm, z:z+sd*(h0+R)/2, y:y0, sx:dep,
          sy:y1-y0, sz:R-h0, uv:0.3, ao:1, skip:'TB'});
    }
    B.box('ashlarFine','base',{x:xm, z, y:spring+R, sx:dep, sy:head-(spring+R),
      sz:g.w+2*jamb, uv:0.28, ao:1, grad:0.1, skip:'B'});
    /* the tympanum under the relieving arch, set back behind its ring */
    B.box('ashlarFine','base',{x:xm, z, y:spring, sx:dep-1.0, sy:R-0.3,
      sz:2*R-0.6, uv:0.3, ao:0.96, skip:'TB'});
    /* a cornice at the head, and a moulded architrave over the lintel outside */
    B.box('ashlarFine','roofs',{as:'capping', x:xm-0.5, z, y:head, sx:dep+1.0, sy:1.2,
      sz:g.w+2*jamb+1.6, uv:0.3, ao:1, aoBot:0.6});
    B.box('ashlarFine','base',{x:oF+0.5, z, y:ESP+g.h-0.1, sx:1.3, sy:lint+0.5,
      sz:g.w+2*jamb*0.75, uv:0.3, ao:1});
    /* responds down each side of the opening on the outer face */
    for(const sd of [-1,1])
      B.box('ashlarFine','base',{x:oF+0.5, z:z+sd*(g.w/2+0.85), y:ESP, sx:1.3,
        sy:g.h-0.1, sz:1.7, uv:0.3, ao:1});
    /* the two leaves, thrown back flat against the inner reveal */
    const lw = g.w*0.46;
    for(const sd of [-1,1])
      B.box('bronze','base',{x:iF-0.6-lw/2, z:z+sd*(g.w/2-0.35), y:ESP+0.05,
        sx:lw, sy:g.h-0.7, sz:0.4, uv:0.7, ao:1});
  });
}

/* ---- Barclay's and Warren's gates in the western wall ----------
     Each is an opening through the retaining wall (`WALL_OPENINGS`) and the
     head of a passage that climbed inside it to the court, so what stands here
     is the lining: a floor, two jambs, the lintel across them, and the dark a
     few meters in. The landing outside belongs to the street (`STRIP`). */
function buildWesternGates(B){
  for(const key of ['barclay','warren']){
    const g = GATES[key], z = PLAT.SW[1] - g.at, sill = g.sill, head = g.sill+g.h;
    B.part(key,{name:key==='barclay'?"Barclay's Gate":"Warren's Gate", key:'street',
                at:[-4, head+1, z]},()=>{
      /* the wall leans, and the jambs come out to its face and lean with it;
         what lines the passage is coursed as the wall is */
      const foot = wallFoot(PLAT.SW[0], z), face = y => PLAT.SW[0]-WALLS.thick/2+wallLean(y,foot);
      const x0 = face(head), x1 = 4.4, xm = (x0+x1)/2, dx = x1-x0, [long, deep] = g.lintel;
      B.box('paving','base',{x:xm-0.1, z, y:sill-0.5, sx:dx+0.2, sy:0.5, sz:g.w+0.8,
                             uv:0.35, ao:0.8});
      for(const s of [-1,1])
        B.box('ashlar','base',{as:'jamb', x:xm, z:z+s*(g.w/2+0.34), y:sill, sx:dx, sy:g.h,
                               sz:0.7, faces:-s, lean:[face(sill),x0], uv:1/7.2, ao:0.85, aoBot:0.7});
      /* the lintel is one stone. Barclay's is 7.5 m long and 2.1 m high, and
         still in place */
      const front = face(head+deep/2)-0.01;
      B.box('ashlar','base',{as:'monolith', x:(front+2.5)/2, z, y:head, sx:2.5-front, sy:deep, sz:long,
                             front:'W', uv:1/(4*deep), ao:1, aoBot:0.5});
      B.box('ashlarFine','base',{x:3.4, z, y:head, sx:2.0, sy:1, sz:g.w+0.8, uv:0.3, ao:0.5});
      B.box('shadow','base',{x:x1+0.2, z, y:sill-0.1, sx:0.6, sy:g.h+0.4, sz:g.w+0.4,
                             uv:0.4, ao:0.10});
    });
  }
}

/* ---- the Shushan Gate in the eastern wall, on the axis ---------
     A projecting gatehouse: an arched passage barrel-vaulted through it, its
     spandrels filled, and the masonry above the vault carried up to the head of
     the wall so the arch has something to carry.

     What was here before was an arch with a block balanced on its crown and a
     cornice floating above that—the symptom of a gate given forty cubits of
     clear height, which is more than the wall stands above the pavement, so
     nothing above it could reach the wall to sit on. The opening is arched
     instead: twenty cubits wide, springing at ten and crowning at twenty-two.
     Fleming's 1969 sighting of voussoirs directly beneath the Golden Gate is
     the only physical evidence for the form, and it is an arch. */
function buildShushanGate(B){
  B.part('shushan',{name:INFO.shushan.n, key:'shushan',
                    at:[...(()=>{const p=precinctToWorld(500,SHUSHAN_Z);
                                 return [p[0]+4,cu(14),p[1]];})()]},()=>{
    const g=GATES.shushan;
    const p = precinctToWorld(500, SHUSHAN_Z);
    B.pushT(p[0],0,p[1]); B.pushRotY(PRECINCT_ROT);
    /* Local +X is outward, east. */
    const oF = WALLS.thick/2 + 0.4, iF = -WALLS.thick/2 - 0.6;
    const dep = oF - iF, xm = (oF + iF)/2;
    const R = g.w/2, spring = ESP + g.h - R;     // it springs at h - w/2
    const head = ESP + PORTICO.colH + 3.4;       // the head of the wall alongside
    const jamb = 3.6;                            // the flanking piers
    B.box('paving','base',{x:xm, z:0, y:ESP-0.5, sx:dep, sy:0.55, sz:g.w+1.2,
                           uv:0.5, ao:0.92});                      // threshold
    /* the two piers flanking the passage, full height. They, the vault and the
       lintel are broken where the doors stand: a stone that ran past them would
       carry the sun outside into the shade within. */
    const halves = [xm-dep/4, xm+dep/4];
    for(const sd of [-1,1]) for(const x of halves)
      B.box('ashlarFine','base',{x, z:sd*(g.w/2+jamb/2), y:ESP, sx:dep/2,
        sy:head-ESP, sz:jamb, uv:0.28, ao:1, grad:0.12});
    /* the barrel vault over the passage */
    for(const x of halves) B.arch('ashlarFine','base',{x, z:0, y:spring, span:g.w, thick:1.1,
                                depth:dep/2, axis:'z', seg:20, uv:0.3});
    /* The spandrels, filled from the vault out to the piers in slices taken
       round the ring rather than up in equal heights: sliced by height the
       step left under the crown is wider than the ring is thick, and daylight
       shows through it. Each slice starts at its own foot, where the intrados
       is widest, so no fill ever intrudes into the passage. */
    const NS = 16;
    for(let i=0;i<NS;i++){
      const t0=(Math.PI/2)*(i/NS), t1=(Math.PI/2)*((i+1)/NS);
      const h0 = R*Math.cos(t0);
      const y0 = spring + R*Math.sin(t0), y1 = spring + R*Math.sin(t1);
      if(R-h0 < 0.04) continue;
      for(const sd of [-1,1])
        B.box('ashlarFine','base',{x:xm, z:sd*(h0+R)/2, y:y0, sx:dep,
          sy:y1-y0, sz:R-h0, uv:0.3, ao:1, skip:'TB'});
    }
    B.box('ashlarFine','base',{x:xm, z:0, y:spring+R, sx:dep, sy:head-(spring+R),
      sz:g.w+2*jamb, uv:0.28, ao:1, grad:0.1, skip:'B'});
    /* the archivolt on the outer face, on responds carried down to the sill */
    B.arch('ashlarFine','base',{x:oF+0.55, z:0, y:spring, span:g.w, thick:1.5,
                                depth:1.5, axis:'z', seg:20, uv:0.3});
    for(const sd of [-1,1])
      B.box('ashlarFine','base',{x:oF+0.55, z:sd*(g.w/2+0.9), y:ESP, sx:1.5,
        sy:spring-ESP, sz:1.8, uv:0.3, ao:1});
    /* a cornice at the head, and no free-standing block anywhere */
    B.box('ashlarFine','roofs',{as:'capping', x:xm+0.5, z:0, y:head, sx:dep+1.0, sy:1.2,
      sz:g.w+2*jamb+1.6, uv:0.3, ao:1, aoBot:0.6});
    /* THE LEAVES ARE SHUT. Middot 1:3 has the gates on the south and the west
       used for going in and out, and of this one names only the going out of the
       red heifer. They close under a lintel at the springing, and the head of
       the arch over that is walled up, in slices that run a little into the vault. */
    const lint = 1.1, top = spring-lint;
    const tall = top-ESP-0.02;                  // cedar, banded: sheeted with metal they mirrored the court into the porch
    for(const sd of [-1,1]){
      B.box('cedar','base',{x:xm, z:sd*(R/2+0.05), y:ESP+0.05, sx:0.32, sy:tall, sz:R+0.06, uv:0.7, ao:1});
      for(const t of [0.12,0.5,0.86])
        B.box('bronze','base',{x:xm, z:sd*(R/2+0.12), y:ESP+tall*t, sx:0.38, sy:0.24, sz:R-0.3, uv:0.7, ao:1});
    }
    B.box('cedar','base',{x:xm, z:0, y:ESP+0.07, sx:0.5, sy:tall-0.05, sz:0.3, uv:0.7, ao:1});
    for(const sd of [-1,1]) B.box('ashlarFine','base',{x:xm+sd*0.375, z:0, y:top, sx:0.75, sy:lint, sz:g.w+0.8, uv:0.3, ao:1});
    for(let i=0;i<5;i++){
      const h = R/5;
      B.box('ashlarFine','base',{x:xm, z:0, y:spring+i*h, sx:0.9, sy:h,
        sz:2*Math.sqrt(R*R-sq2(i*h))+0.3, uv:0.3, ao:1, skip:'TB'});
    }
    B.pop(); B.pop();
  });
}

/* ---- THE STAIR AT THE EASTERN GATE ----------------------------
     Built as the stair at the other end of the platform was, over Robinson's
     Arch: one row of seven vaults, rising to the gate. They are
     wider here, nine meters from pier to pier, since the stair is higher. The
     second is before the southern half of the gate, where an arch was seen. No
     bridge goes on from here over the Kidron: nothing of one is known. */
function buildEasternStair(B){
  const S = EAST_STAIR, L = S.line, cx = (S.x0+S.x1)/2, W = S.x1-S.x0, ring = S.ring;
  B.part('eastStair',{name:INFO.eastStair.n, key:'eastStair',
                      at:[S.p[0]+6, -5, S.p[1]+28]},()=>{
    B.pushT(S.p[0],0,S.p[1]); B.pushRotY(PRECINCT_ROT);
    const ground = u => [3, cx, S.x1].map(x =>
      groundLevel(S.p[0]+U_EAST[0]*x+V_SOUTH[0]*u, S.p[1]+U_EAST[1]*x+V_SOUTH[1]*u));
    const lo = (...us) => Math.min(...us.flatMap(ground)), hi = (...us) => Math.max(...us.flatMap(ground));
    const flat = u => { for(let i=0;i+1<L.length;i+=2) if(u >= L[i][0]-1e-6 && u <= L[i+1][0]+1e-6) return true;
                        return false; };
    /* the top of the masonry: the floors of the landings lie on it, and the treads */
    const under = u => eastStairAt(u) - (flat(u) ? 0.45 : 0.14);
    const solid = (a, b, y0) => {                             // a length of it up to the steps, broken where the slope changes
      const q = [a, ...L.map(l=>l[0]).filter(v=>v>a+0.3 && v<b-0.3), b], e = 1e-3;
      for(let i=1;i<q.length;i++)
        B.wall('ashlar','base',{from:[cx,q[i-1]], to:[cx,q[i]], y0, y1:under(q[i-1]+e), y1b:under(q[i]-e),
          thick:W, uv:1/9.6, uStart:q[i-1], ao:1, grad:0.2});
    };
    /* ONE ROW OF VAULTS, each hung from the line of the steps as high as they
       allow, on piers that go down to the ground, for as long as there is room
       for one. Below the last the stair is solid. */
    const r = S.bay/2, span = S.bay-2*ring, start = -S.half+1.2;
    solid(-S.half, start+ring, lo(-S.half, start)-1.5);
    let u = start;
    for(; u+S.bay < S.end; u+=S.bay){
      const m = u+r;
      let y = Infinity;
      for(let t=-r;t<=r;t+=0.1) y = Math.min(y, under(m+t) - Math.sqrt(Math.max(0, r*r-t*t)));
      y -= 0.12;
      if(y < hi(m)+0.4) break;
      if(u > start) solid(u-ring, u+ring, lo(u)-1.5);
      const o = {x:cx, z:m, y, span, thick:ring, depth:W-0.14, axis:'z', seg:18, uv:0.24};
      B.arch('ashlar','base',o);
      archSpandrel(B,'ashlar','base',{...o, ao:0.95, deckAt:under});
    }
    solid(u-ring, S.end, lo(u, S.end)-1.5);

    /* the floors, the flights, and a parapet on the open side */
    const xr = S.x1-0.1-S.rail/2, xi = S.x0+0.4, w = xr-S.rail/2-xi;
    for(let i=0;i+1<L.length;i+=2){
      const [a,y] = L[i], b = L[i+1][0], [f,yf] = L[i+2];
      B.box('paving','base',{x:(xi+xr)/2-0.1, z:(a+b)/2, y:y-0.5, sx:xr-xi+0.2, sy:0.5, sz:b-a, uv:0.4, ao:1});
      B.wall('ashlarFine','base',{from:[xr,a+(i?0:S.rail+0.1)], to:[xr,b], y0:y-0.7, y1:y+1.1, thick:S.rail, uv:0.4, ao:1});
      flight(B,'base',{from:[xi+w/2,f], to:[xi+w/2,b], y0:yf, y1:y, n:S.risers, w, rail:S.rail, sides:[1], foot:0.7});
    }
    const zs = -(S.half-0.1-S.rail/2);
    B.wall('ashlarFine','base',{from:[xi,zs], to:[xr+S.rail/2,zs], y0:ESP-0.7, y1:ESP+1.1, thick:S.rail, uv:0.4, ao:1});
    /* and a paved place at the foot, from which the road goes down to the Kidron */
    const e = S.end+S.apron, zm = (S.end+e)/2;
    B.box('paving','base',{x:cx, z:zm, y:S.foot-0.5, sx:W, sy:0.5, sz:S.apron, uv:0.3, ao:1});
    B.box('ashlar','base',{x:cx, z:zm, y:lo(S.end,e)-1.5, sx:W-0.1, sy:S.foot-0.5-lo(S.end,e)+1.5, sz:S.apron-0.1, uv:1/9.6, ao:0.9, skip:'T'});
    B.pop(); B.pop();
  });
}

/* ---- the Tadi Gate on the north, which Middot says went unused -- */
function buildTadiGate(B){
  B.part('tadi',{name:'The Tadi Gate', key:'platform',
                 at:[GATES.tadi.at, cu(22), 16]},()=>{
    const g=GATES.tadi;
    const t=g.at/WALL_LEN.N;
    const x=lerp(PLAT.NW[0],PLAT.NE[0],t), z=lerp(PLAT.NW[1],PLAT.NE[1],t);
    B.box('shadow','base',{x,z:z+1.4,y:ESP,sx:g.w,sy:g.h,sz:3.0,uv:0.4,ao:0.15});
    B.box('ashlarFine','base',{x,z:z+1.4,y:ESP+g.h,sx:g.w+5,sy:2.0,sz:3.4,uv:0.3,ao:1});
    /* Middot 1:5 says its lintel was two stones leaning on each other */
    B.pushT(x,ESP+g.h+2.0,z+1.4);
    for(const s of [-1,1]){ B.pushRotZ(s*0.5);
      B.box('ashlarFine','base',{x:s*1.6,z:0,y:0,sx:4.2,sy:1.0,sz:3.2,uv:0.4,ao:1});
      B.pop(); }
    B.pop();
  });
}
