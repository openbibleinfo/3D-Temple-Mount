/* =====================================================================
 *  40—the historical record, as constants
 *
 *  Every number below is traceable. `src` fields name the source.
 *  Where the sources disagree—and on the altar, the gate heights and
 *  the width of the Sanctuary they flatly do—the model follows the
 *  stated primary and records the variant in `note`.
 *
 *  SOURCING POLICY
 *    Inner sacred precinct .... Mishnah, Middot (the only systematic
 *                               dimensional source; the basis of the
 *                               Ritmeyer and Temple Institute plans)
 *    Outer platform, colonnades,
 *    Royal Stoa, Antonia ...... Josephus, Jewish War 5.184–247 and
 *                               Antiquities 15.380–425 (eyewitness, but
 *                               rhetorical about size)
 *    Walls, gates, streets,
 *    staircases ............... the Temple Mount excavations
 *                               (Warren 1867–70; B. Mazar 1968–78;
 *                               Ben-Dov; Reich & Billig)
 * ===================================================================== */
'use strict';

/* The royal ("long") cubit of 52.5 cm, six handbreadths of 8.75 cm.
   Ritmeyer's identification of the 500-cubit square on the Mount
   measures out at this value, and it is the cubit that makes the
   Mishnah's numbers fit the surviving bedrock and masonry. */
const CUBIT = 0.525;
const cu = n => n * CUBIT;
const HB  = CUBIT / 6;

/* ------------------------------------------------------------------ *
 *  1. THE PLATFORM
 *  An irregular quadrilateral, not a rectangle: the north wall runs
 *  further east than the south wall, and no two walls are parallel.
 *  Surveyed lengths: W 485 m, E 460 m, N 315 m, S 280 m.
 * ------------------------------------------------------------------ */
const PLAT = {
  NW:[   0.0,   0.0],
  NE:[ 313.9,  26.0],
  SE:[ 280.0, 485.0],
  SW:[   0.0, 485.0],
};
const PLAT_RING = [PLAT.NW, PLAT.NE, PLAT.SE, PLAT.SW];

/* esplanade datum. Real elevation ≈ 740 m above sea level. */
const ESP = 0;

/* unit vectors of the eastern wall—the whole sacred precinct is set
   out parallel to it, which is why Ritmeyer's pre-Herodian blocks at the
   northwest "step" lie parallel to the east wall and not to anything
   Herodian. */
const _ew = [PLAT.SE[0]-PLAT.NE[0], PLAT.SE[1]-PLAT.NE[1]];
const _ewLen = Math.hypot(_ew[0], _ew[1]);                 // 460.25 m
const V_SOUTH = [_ew[0]/_ewLen, _ew[1]/_ewLen];
const U_EAST  = [ V_SOUTH[1], -V_SOUTH[0] ];
/* rotation to apply to get local (u,v) = (x,z): 4.223° */
const PRECINCT_ROT = -Math.asin(-V_SOUTH[0]);

const WALL_LEN = {
  N: Math.hypot(PLAT.NE[0]-PLAT.NW[0], PLAT.NE[1]-PLAT.NW[1]),
  E: _ewLen,
  S: Math.hypot(PLAT.SE[0]-PLAT.SW[0], PLAT.SE[1]-PLAT.SW[1]),
  W: Math.hypot(PLAT.SW[0]-PLAT.NW[0], PLAT.SW[1]-PLAT.NW[1]),
};

/* ------------------------------------------------------------------ *
 *  2. THE PRE-HERODIAN 500-CUBIT SQUARE
 *  Middot 2:1—"The Temple Mount was five hundred cubits by five
 *  hundred cubits." Ritmeyer located it on the ground: its eastern side
 *  is the existing eastern wall, its northern side a line of
 *  pre-Herodian blocks continuing east along a rock scarp, and its
 *  southern side the bend in the eastern wall, 500 royal cubits south.
 *  Herod's platform is this square plus extensions north, west and south.
 * ------------------------------------------------------------------ */
const SQ_SIDE   = cu(500);              // 262.5 m
const SQ_N_OFF  = 130.5;                // meters south along the east wall
const SQ_NE = [ PLAT.NE[0] + V_SOUTH[0]*SQ_N_OFF, PLAT.NE[1] + V_SOUTH[1]*SQ_N_OFF ];
const SQ_NW = [ SQ_NE[0] - U_EAST[0]*SQ_SIDE,     SQ_NE[1] - U_EAST[1]*SQ_SIDE     ];
const SQ_SW = [ SQ_NW[0] + V_SOUTH[0]*SQ_SIDE,    SQ_NW[1] + V_SOUTH[1]*SQ_SIDE    ];
const SQ_SE = [ SQ_NE[0] + V_SOUTH[0]*SQ_SIDE,    SQ_NE[1] + V_SOUTH[1]*SQ_SIDE    ];

/* precinct-local cubits → world [x,z] */
function precinctToWorld(xc,zc){
  const X=cu(xc), Z=cu(zc);
  return [ SQ_NW[0] + U_EAST[0]*X + V_SOUTH[0]*Z,
           SQ_NW[1] + U_EAST[1]*X + V_SOUTH[1]*Z ];
}

/* ------------------------------------------------------------------ *
 *  3. WHERE THE COURTS SIT INSIDE THAT SQUARE
 *  Middot 2:1 gives no coordinates, only a rank order of the open
 *  margins: "the largest space was to the south, the second largest to
 *  the east, the third to the north, and the smallest to the west."
 *  The figures are Ritmeyer's (The Quest, p. 242, as quoted by Messner,
 *  Hakirah 10, n. 27): 250 cubits south, 213 east, 115 north, 100 west, each
 *  from the Azarah's wall to the square's. So the Court of the Women stands
 *  IN the eastern margin, and 78 cubits of it are left beyond that court.
 *  They put the center of the Holy of Holies about 1 m from the center of the Dome
 *  of the Rock, with this model's walls laid over the surveyed ones.
 *  All values are cubits in the precinct's local frame.
 * ------------------------------------------------------------------ */
const MARGIN_W = 100;                          // smallest
const MARGIN_N = 115;                          // third
const MARGIN_E = 500 - MARGIN_W - 187;         // 213—second largest
const MARGIN_S = 500 - MARGIN_N - 135;         // 250—largest

/* the Azarah (courtyard), 187 x 135 cubits—Middot 5:1 */
const AZ = { x0:MARGIN_W, x1:MARGIN_W+187, z0:MARGIN_N, z1:MARGIN_N+135 };
/* the Court of the Women, 135 x 135—Middot 2:5 */
const CW = { x0:AZ.x1, x1:AZ.x1+135, z0:AZ.z0, z1:AZ.z1 };
const AXIS_Z = (AZ.z0+AZ.z1)/2;          // 182.5c—the Temple's east-west axis
const SHUSHAN_Z = AXIS_Z - 88/CUBIT;      // the eastern gate, at the Golden Gate

/* Middot 5:1, reading east to west across the 187 cubits */
const EW = {
  israelE : AZ.x1,          israelW : AZ.x1-11,
  priestE : AZ.x1-11,       priestW : AZ.x1-22,
  altarE  : AZ.x1-22,       altarW  : AZ.x1-54,      // 32 cubits of altar
  gapE    : AZ.x1-54,       gapW    : AZ.x1-76,      // 22 cubits, porch to altar
  templeE : AZ.x1-76,       templeW : AZ.x1-176,     // 100 cubits of Sanctuary
  rearE   : AZ.x1-176,      rearW   : AZ.x0,         // 11 cubits behind the kapporet
};

/* Middot 4:7, reading east to west through the Sanctuary's 100 cubits */
const HOUSE = (()=> {
  let x = EW.templeE;
  const seg = n => { const a=x; x-=n; return {e:a,w:x,n:n}; };
  return {
    porchWall : seg(5),
    porch     : seg(11),
    hekhalE   : seg(6),
    hekhal    : seg(40),
    traksin   : seg(1),
    debir     : seg(20),     // the Holy of Holies
    hekhalW   : seg(6),
    cellW     : seg(6),
    outerW    : seg(5),
  };
})();
const HOH_X = (HOUSE.debir.e + HOUSE.debir.w)/2;      // 138c—over es-Sakhra

/* Middot 4:7 north to south: a 70-cubit body, with the porch throwing
   out 15-cubit "shoulders" each side to make a 100-cubit facade—
   "narrow behind and broad in front, resembling a lion" (4:7).
   Josephus (War 5.207) instead gives a 60-cubit body and 20-cubit
   shoulders for the same 100-cubit front. */
const HOUSE_BODY_W  = 70;
const HOUSE_FRONT_W = 100;

/* Middot 4:6—the hundred cubits of height, course by course */
const HEIGHT = {
  foundation : 6,   hekhalInner : 40,  ornament1 : 1,  gutter1 : 2,
  ceiling1   : 1,   plaster1    : 1,   upper     : 40, ornament2 : 1,
  gutter2    : 2,   ceiling2    : 1,   plaster2  : 1,  parapet   : 3,
  scarecrow  : 1,                       // the golden spikes against birds
};
const HOUSE_H = Object.values(HEIGHT).reduce((a,b)=>a+b,0);   // 100 ✓

/* ------------------------------------------------------------------ *
 *  4. LEVELS. Each rise is textual; they stack to put the Sanctuary
 *  floor 22 cubits above the outer court and its roof 64 m up.
 * ------------------------------------------------------------------ */
const LEV = {};
LEV.esplanade = ESP;                        // Court of the Gentiles
LEV.chel      = ESP;                        // the ten-cubit terrace, Middot 2:3
LEV.women     = ESP + cu(6);                // 12 steps of ½ cubit—Middot 2:3
LEV.israel    = LEV.women + cu(7.5);        // 15 semicircular steps—Middot 2:5
LEV.priests   = LEV.israel + cu(2.5);       // Middot 2:6
LEV.house     = LEV.priests + cu(6);        // 12 steps / the 6-cubit foundation
/* Middot 4:6 counts the six-cubit foundation as the first of the hundred
   cubits, so the hundred is measured from the Court of the Priests and not
   from the Sanctuary floor: 8.4 + 52.5 = 60.9 m above the esplanade. */
LEV.houseTop  = LEV.priests + cu(HOUSE_H);
/* Cut open, the house loses its south half down to here: over the floors, and
   over the rock that comes through one of them. */
const CUT_FLOOR = LEV.house + 0.13;

/* ------------------------------------------------------------------ *
 *  5. THE ALTAR—Middot 3:1. Josephus (War 5.225) says 50 x 50 x 15
 *  cubits, roughly two and a half times the volume; the Mishnah's
 *  stepped profile is followed here because it is internally
 *  consistent with the courtyard's 187 x 135.
 * ------------------------------------------------------------------ */
const ALTAR = {
  x0:EW.altarW, x1:EW.altarE,
  z0:AXIS_Z-16, z1:AXIS_Z+16,
  tiers:[                                  // [side, rise] in cubits
    {side:32, rise:1},                     // the base (yesod)
    {side:30, rise:5},                     // to the surrounding ledge
    {side:28, rise:3},                     // the sovev
    {side:26, rise:1},                     // the horns course
  ],
  hornSide:24,                             // 24 x 24 for the wood pile
  ramp:{ len:32, wide:16 },                // Middot 3:3, on the south
};

/* Middot 5:2, the slaughtering floor north of the altar. `rings` is the count
   the Mishnah gives; the rest are this reconstruction's setbacks in cubits,
   stepping north—the altar's northern face to the rings, the rings' northern
   row to the tables, the tables to the flaying pillars, and the pillars to the
   Azarah's northern wall. `ringsToTables` used to be reached by stepping back
   cu(`rings`), which is a COUNT used as a distance and put the whole group
   fifteen cubits further north than the four rows of rings actually reach. */
const SHAMBLES = { rings:24, toRings:8, ringsToTables:15, toPillars:4, toWall:8 };

/* ------------------------------------------------------------------ *
 *  6. OUTER COLONNADES—Josephus, War 5.190–192
 *  "double cloisters... thirty cubits broad", columns "twenty five
 *  cubits in height, and consisted of one entire stone each of them,
 *  and that stone was white marble", roofed with cedar.
 * ------------------------------------------------------------------ */
const PORTICO = { depth:cu(30), colH:cu(25), colD:1.6, spacing:4.4, roofT:1.9 };

/* ------------------------------------------------------------------ *
 *  7. THE ROYAL STOA—Josephus, Antiquities 15.411–416
 *  A basilica down the whole southern side: "a hundred and sixty two
 *  pillars in four rows", the fourth engaged in the southern wall; two
 *  side aisles of 30 ft and a nave of 45 ft; the nave roughly twice the
 *  aisles' height, lit by a clerestory; a coffered cedar ceiling
 *  "adorned with deep sculptures in wood".
 *  Josephus gives no spacing. Distributing 40 bays over the length of
 *  the 280 m wall yields about 6.6 m centers, which is what this model uses.
 * ------------------------------------------------------------------ */
const STOA = {
  inset:3.0,                           // from the face of the southern wall
  aisleS:9.9, nave:14.8, aisleN:9.9,   // 34.6 m overall, ≈ Josephus' 105 ft
  colH:15.24, colD:1.5,                // 50 ft; "three men might fathom it round"
  perRow:40, rows:4, total:162,
  /* the architrave over the columns already reaches 17.9 m, so the aisle
     ceiling must sit above that and the roof above the ceiling */
  aisleRoof:19.8, cleryTop:28.4, ridge:34.2,
};

/* ------------------------------------------------------------------ *
 *  8. GATES. Positions measured along each wall from the corner named,
 *  after the excavation reports. Marked ≈ where the published figure is
 *  approximate.
 * ------------------------------------------------------------------ */
const GATES = {
  /* The stump of the arch BEGINS 39 feet from the southwest corner and is 50
     feet wide (Warren and Conder, The Survey of Western Palestine: Jerusalem,
     1884, p. 175), so its center stands 19.5 m from it, and the gate at the
     head of the stair opens on the nave of the Royal Stoa. The gate's width is
     worked out from the fragments of it found lying on the street below. */
  robinson : { wall:'W', from:'SW', at:19.5, span:12.9, w:5.0, h:8.4,
               note:'stair on an arch' },
  /* Lintelled, with a passage behind it. The underside of the lintel is at
     2,398'5" and the sill, too broken to be certain of, 32 feet below it
     (Warren and Conder 1884, pp. 188-189), which is `STREET.upper` above the
     pavement. The passage inside is 18'8" wide. */
  barclay  : { wall:'W', from:'SW', at: 80,  w:5.7, h:9.8, sill:-16.4, lintel:[7.5,2.08],
               note:'lintelled, into a tunnel' },
  /* THE PRINCIPAL WESTERN ENTRANCE, and the counterpart of the Shushan Gate in
     the east: the road from the Upper City crossed the Tyropoeon on the viaduct
     and arrived LEVEL with the esplanade, so it opened straight into the outer
     court as the Shushan Gate does, and gets a gatehouse to match rather than
     the bare hole in the head wall it had. But not an arch. The one western
     gate whose head survives is Barclay's, and it is a monolithic lintel—6.4 m
     long, 2 m deep, some fifty tons—with the opening under it estimated at
     7.8–9.3 m. So: lintelled, sixteen cubits each way, with a relieving arch
     over the lintel, which is what a span that wide needs and what keeps a
     two-hundred-ton stone from being asked to work in bending. */
  /* Warren measured the arch at 600 feet from the southwest angle, 182.9 m
     (Underground Jerusalem, p. 369); the Gate of the Chain above it is at 182. */
  wilson   : { wall:'W', from:'SW', at:182,  span:12.8, w:cu(16), h:cu(16),
               note:'the causeway from the Upper City' },
  /* 26 feet south of the Ablution Gate (Warren, PEFQS 1880, p. 30), and some
     fifty meters beyond Wilson's Arch in the tunnel excavations. */
  /* The pavement in front of it is at 726.7 m, three meters above the street
     that was found 8-13 m to the west. */
  warren   : { wall:'W', from:'SW', at:234,  w:5.0, h:7.0, sill:-10.9, lintel:[6.8,1.65], note:'tunnel gate' },
  /* THE HULDAH GATES. The survey gives two distances along a wall 922 feet long:
     the Double Gate "is 330 feet from the south-west angle", and "the older
     portion" of the Triple Gate "300 feet from the south-east angle" (Warren and
     Conder 1884, p. 158). Both are to the NEAR SIDE. The tower that hides most of
     the Double Gate ends 114.2 m from the southwest corner in the air
     photographs, "about 6 feet" of the gate show beyond it (p. 166), and it is
     42 feet wide, which centers it at 109; and the Triple Gate that Baruch and
     Reich planned ('Atiqot 85, 2016, Plan 3) is centered 93.4 m from the
     southeast corner. Read as centers the two figures would leave 75 m between
     the openings, where there are 63. */
  double   : { wall:'S', from:'SW', at:109,   w:12.8, h:8.6, bays:2, note:'the western Huldah passage' },
  triple   : { wall:'S', from:'SW', at:186.5, w:15.5, h:8.6, bays:3, note:'the eastern Huldah passage' },
  /* The eastern gate is arched: `h` is the height to the crown, so it springs
     at h - w/2. James Fleming found the voussoirs of an earlier arched gate
     directly beneath the present Golden Gate in 1969, which is the only
     physical evidence for its form. Forty cubits of clear height, which stood
     here before, is more than the wall carries above the pavement. */
  /* It stands where the Golden Gate is, 88 m north of the Sanctuary's axis: that is
     where the arch was found, and the two old gateposts (Ritmeyer). */
  shushan  : { wall:'E', from:'NE', at:SQ_N_OFF+cu(SHUSHAN_Z), w:cu(20), h:cu(22), arch:true,
               note:'at the Golden Gate' },
  tadi     : { wall:'N', from:'NW', at:200,  w:cu(10), h:cu(20), note:'Middot 1:3, unused' },
};

/* ------------------------------------------------------------------ *
 *  8a. THE STREET UNDER THE WESTERN WALL. It is not level: it climbs nine
 *  meters from the southwest corner to Warren's Gate, and these are the places
 *  where its height is known, in meters north of the corner and meters below an
 *  esplanade that lies at 2,420 feet or 737.6 m.
 *
 *    under Robinson's Arch   2,345 feet, and 8 feet higher at Barclay's Gate
 *                            (Warren and Conder 1884, p. 178)
 *    at Wilson's Arch        "presumed", c. 722 m (Onn, Weksler-Bdolah and
 *                            Bar-Nathan, Hadashot Arkheologiyot 123, 2011)
 *    west of Warren's Gate   723.5-724 m (Onn and others, Hadashot
 *                            Arkheologiyot 129, 2017)
 *
 *  South of the corner and north of Warren's Gate the slope is only carried on.
 *  Nowhere does it reach one in twenty, and the stretch that has been cleared
 *  is a plain sloping pavement; the steps are at the gates.
 *
 *  It stopped ten feet short of the wall. In between stood a row of small shops,
 *  2.0 by 2.4 m inside, and over their roofs a narrow upper street ran to
 *  Barclay's Gate, whose sill is about 13 feet above the pavement (Ritmeyer and
 *  Ritmeyer, BAR 15:6, 1989; Hagbi and Uziel, Hadashot Arkheologiyot 127, 2015).
 * ------------------------------------------------------------------ */
const STREET = {
  levels:[[-75,-25.8],[0,-23.1],[19.5,-22.86],[80,-20.42],[182,-15.6],[234,-13.85],[478,-5.2]],
  wall:-2.15,                 // the face of the retaining wall down here
  east:-5.2, west:-14.8,      // the curbs, on the world's x
  upper:4.0,                  // 13 feet, from the pavement to the upper street
  shop:{ deep:2.0, wide:2.4, wall:0.8, door:1.3, h:2.2 },
};

/* ------------------------------------------------------------------ *
 *  THE TWO GREAT RESERVOIRS at the northern corners.
 *
 *  The Struthion is on firm ground: 52 x 14 m, cut as a moat off the
 *  Antonia's northwest corner, and Josephus names it in the siege of AD 70
 *  ("over against the middle of that pool which was called Struthius",
 *  War 5.467). Herodian, and it still exists under the Sisters of Zion.
 *
 *  The Pool of Israel is not. It is a real and enormous thing—109.7 x
 *  38.4 m, 26 m deep, against the northern wall by the northeast corner,
 *  filled in only in 1934—but its date is genuinely disputed: Herodian on
 *  one view, Hadrianic around AD 130 on Warren's, Umayyad on Gibson's.
 *  Warren's objection is the strong one: Josephus, who lists the city's
 *  water, never mentions it. It is drawn here because it is asked about
 *  more than almost anything else on this side of the Mount, and it is
 *  labeled as disputed in its panel.
 * ------------------------------------------------------------------ */
const POOLS = {
  struthion: { w:14,   d:52,   depth:5.5, freeboard:0.9 },
  israel:    { w:109.7,d:38.4, depth:26,  freeboard:1.8 },
};

/* The monumental staircase before the Double Gate: 30 steps, 65.5 m wide,
   deep and shallow treads by turns, which forced a slow ascent (B. Mazar's
   excavation, 1968-78). It is centered on the gate, and it is not the whole
   approach: Baruch and Reich restore a second, narrower one before the Triple
   Gate, on the vaulted rooms cut in the rock there. `SOUTH` in 50-build-mount
   sets the rest out from this one. */
const SOUTH_STAIR = { w:65.5, n:30, rise:0.22, treadA:0.90, treadB:0.35 };

/* How far inside the southern wall both passages came out on the esplanade: the
   masonry of each changes at 190-192 feet (Warren and Conder 1884, pp. 164, 167). */
const HULDAH_RUN = 58;

/* ------------------------------------------------------------------ *
 *  9. RETAINING WALLS. Courses of about 1.0–1.2 m; the largest stone
 *  known in the western wall is 13.6 m long. Heights above the
 *  contemporary street: 23 m at Robinson's Arch, the greatest drop at
 *  the southeast corner where Josephus (Ant. 15.412) says a man could
 *  not bear to look down.
 * ------------------------------------------------------------------ */
/* `head` is the thickness of the masonry standing ABOVE the esplanade—the
   back wall of the colonnades—which is what the crowning pilaster order is
   applied to, and is much thinner than the retaining wall below it. */
const WALLS = { crown:cu(5), thick:4.6, head:2.2, course:1.15, pilasterTop:true };

/* ------------------------------------------------------------------ *
 *  10. THE ANTONIA—Josephus, War 5.238–247. On a rock 50 cubits high
 *  "at the corner of two cloisters of the court of the temple, of that
 *  on the west and that on the north"; the fortress 40 cubits above
 *  that; four corner towers, three of 50 cubits and the southeastern
 *  of 70, "that from thence the whole temple might be viewed". A Roman
 *  cohort was quartered in it.
 *
 *  THE JOIN IS AT ROOF LEVEL, NOT AT THE PAVEMENT. Three things settle it.
 *
 *  (1) The sockets for the roof beams of the northern colonnade are still
 *  there, cut into the Antonia's rockscarp at the northwest corner of the
 *  Mount (Ritmeyer). So the northern colonnade ran along the FRONT of the
 *  scarp, and its roof died into the fortress. That is a physical constraint,
 *  and it forbids the fortress standing out in the corner of the court.
 *
 *  (2) War 2.12: at the feast "a Roman cohort stood OVER the cloisters of the
 *  temple, for they always were armed, and kept guard at the festivals, to
 *  prevent any innovation which the multitude thus gathered together might
 *  make." The guard's festival station was the colonnade roofs—which is the
 *  same event as War 5.243-244, where "on the corner where it joined to the two
 *  cloisters of the temple it had passages down to them both, through which the
 *  guard went several ways among the cloisters with their arms on the Jewish
 *  festivals". The passages lead onto the roofs; the roofs are the highway.
 *
 *  (3) Acts 21:40. Paul stood on the steps and beckoned to a crowd that filled
 *  the court, and was heard. From the roof—or from the great stair up to it—
 *  he is sixteen meters up in the open with nothing between him and them. Put
 *  the flights down inside the colonnades instead and he is behind a screen of
 *  columns in shadow, visible only to whoever is already in the porch. That
 *  is what stood here before, and it did not work.
 *
 *  So: the fortress sits north of the north wall, set out on the wall's OWN
 *  line (Herod's masons would not have built it askew to his own precinct, and
 *  an axis-aligned block would swing ten meters out of true across its length).
 *  Its south front is the scarp, faced with Herodian stones, and it is the back
 *  wall of the northern colonnade. One great stair climbs from the court at the
 *  angle where the two colonnades meet to the level of their eaves, and two
 *  posterns open off that level into the fortress.
 * ------------------------------------------------------------------ */
/* The fortress is laid out in the NORTHERN COLONNADE'S frame—`s` along the
   north wall from the platform's northwest corner, `d` inward (south)—which
   is the same frame `buildPortico` works in, so a station here and a station
   there mean the same thing. */
const N_FRAME = (()=>{
  const a = PLAT.NW, b = PLAT.NE;
  const dx = b[0]-a[0], dz = b[1]-a[1], l = Math.hypot(dx,dz);
  const u = [dx/l, dz/l], n = [-u[1], u[0]];
  return { o:a, u, n, len:l,
           toW:(s,d) => [a[0]+u[0]*s+n[0]*d, a[1]+u[1]*s+n[1]*d],
           toL:(x,z) => { const px=x-a[0], pz=z-a[1];
                          return [px*u[0]+pz*u[1], px*n[0]+pz*n[1]]; } };
})();

const ANTONIA = {
  /* 122 m along the wall is the surveyed rock plateau under the Omariya
     school, which is the one plan dimension there is evidence for; Josephus
     gives none. The depth is what the four corner towers and a legion's
     quarters need, and is bounded on the north by the fosse. */
  s0:-26, s1:96, depth:46,
  /* `face` is the SOUTH face of the scarp: the inner face of the head wall the
     colonnade would otherwise have had, because here the scarp is that wall. */
  face: WALLS.head/2,
  thick: 4.2,
  /* Josephus's fifty cubits is the height of the scarped rock above the ground
     at its foot, not above the esplanade: the platform's northwest corner
     stands on the same bedrock ridge—the scarp still stands 9.75 m in the
     west wall north of Bab al-Ghawanima—so the rock's top is only a little
     above the pavement. `floor` is that, twenty cubits. Above it the south
     front continues in Herodian ashlar, which is what carries the colonnade's
     roof beams at 16.5 m and what the surviving sockets are cut into.
     The four towers are measured from the fortress floor, so a fifty-cubit
     tower stands ten cubits above the forty-cubit curtain rather than fifty
     above it: stacked the other way the southeastern tower reached 90 cubits
     and overtopped the Sanctuary, which Josephus nowhere says and which would
     make nonsense of a tower built so the Temple "might be viewed" from it. */
  rockH:cu(50), floor:cu(20), wallH:cu(40), towerH:cu(50), bigTowerH:cu(70),
  /* War 5.239: the rock was faced with smooth stone so that nobody could keep
     his footing on it, and "before the tower edifice itself there was a wall
     three cubits high, but within that wall all the space of the tower of
     Antonia itself was built upon, to the height of forty cubits"—a narrow
     walk at the rim with a low wall, and the building filling the rest. Four
     cubits of walk, on the three sides that face outward; on the south there
     is none, because the colonnade's roof has to reach the fortress wall. */
  apron:cu(4), rim:cu(3), tower:cu(24),
};
/* the curtain's wall centerlines, and the scarped rock in plan */
ANTONIA.wall = { s0:ANTONIA.s0, s1:ANTONIA.s1,
                 dS:ANTONIA.face - ANTONIA.thick/2 };
ANTONIA.wall.dN = ANTONIA.wall.dS - ANTONIA.depth;
ANTONIA.rock = {
  s0:ANTONIA.wall.s0 - ANTONIA.thick/2 - ANTONIA.apron,
  s1:ANTONIA.wall.s1 + ANTONIA.thick/2 + ANTONIA.apron,
  dS:ANTONIA.face,
  dN:ANTONIA.wall.dN - ANTONIA.thick/2 - ANTONIA.apron,
};

/* ------------------------------------------------------------------ *
 *  THE GREAT STAIR—Acts 21:35, 40
 *
 *  "At the place where the northern and western porticoes met, there was a
 *  staircase leading up to the roof of the porticoes" (Ritmeyer). Sixty-three
 *  steps of half a cubit, a cubit deep: 16.5 m, which is the height of the
 *  colonnades' eaves, where the roof beams socket into the scarp. It climbs
 *  eastward in the open, hard against the scarp and clear of both colonnades,
 *  and ends on a landing at eave level with a postern into the fortress behind
 *  it. That landing is the place from which Paul spoke.
 * ------------------------------------------------------------------ */
const ANT_STAIR = (()=>{
  const rise = cu(0.5), tread = cu(1), n = 63;
  const eave = PORTICO.colH + 3.4;
  return { n, rise, tread, run:n*tread, top:n*rise, eave,
           w:cu(16), rail:0.9,
           /* hard against the scarp, overlapping it half a meter so the two
              are never coplanar */
           d0:ANTONIA.face - 0.5,
           s0:18,                       // clear of the western colonnade's depth
           landing:4.6 };
})();
ANT_STAIR.d1  = ANT_STAIR.d0 + ANT_STAIR.w;
ANT_STAIR.s1  = ANT_STAIR.s0 + ANT_STAIR.run;      // head of the flight
ANT_STAIR.sEnd = ANT_STAIR.s1 + ANT_STAIR.landing;  // east edge of the landing

/* The two posterns' stations, and the gallery they open onto INSIDE the south
   front. They are upper-floor doors—the fortress's own paving is twenty cubits
   up and this level is six meters above that—so without a floor behind them
   the walk camera stepped off the head of the great stair, through the dark, and
   fell to the courtyard. A rampart backing the curtain, carrying a walk at the
   level of the doors, is what a fortress wall of this height has anyway. */
const ANT_POSTERN = [ (ANT_STAIR.s1 + ANT_STAIR.sEnd)/2, 2.0 ];
const ANT_GALLERY = { d1: ANTONIA.wall.dS - ANTONIA.thick/2,      // the inner face
                      d0: ANTONIA.wall.dS - ANTONIA.thick/2 - 5.2,
                      y:  ANT_STAIR.top };

/* where the northern colonnade's own head wall resumes: east of the scarp.
   West of it the scarp IS the back wall, which is why the crowning pilaster
   order stops there and why the roof beams are socketed into rock. */
const ANT_JOIN = { N: ANTONIA.rock.s1, W: WALL_LEN.W - 0.5 };

/* =====================================================================
 *  CONTENT—what each part of the model says when you click it.
 *  `k` is the kind line, `d` the description, `t` an optional table of
 *  dimensions, `s` the citation.
 * ===================================================================== */
const INFO = {

  platform:{
    n:'The Temple Mount platform', k:'Retaining walls and fill · 19 <span class="sc">BC</span> onward',
    d:`Herod expanded the Mount with four retaining walls around the hill and fill laid
       behind them, including vaulted substructures in some areas. The walls enclose
       about <b>140,000 m²</b>, or 35 acres. The platform is an irregular quadrilateral:
       no two walls are parallel, and the northern wall extends about 35 m farther east
       than the southern wall.
       <p>The surviving masonry consists of dry-laid blocks with flat bosses and finely
       tooled recessed margins. Courses average about 1.1 m high. The largest identified
       stone in the western wall is 13.6 m long and has been estimated at approximately
       570 metric tons.</p>`,
    t:[['West wall','485 m'],['East wall','460 m'],['North wall','315 m'],
       ['South wall','280 m'],['Platform level','≈ 740 m a.s.l.']],
    s:'Josephus, War 5.184–189; Ant. 15.391–402. Warren 1867–70; B. Mazar 1968–78.'
  },

  square:{
    n:'The 500-cubit square', k:'The pre-Herodian Temple Mount',
    d:`Middot describes the Temple Mount as a square of <b>500 cubits</b>, or 262.5 m,
       on each side. This description is generally understood to preserve the dimensions
       of a pre-Herodian enclosure incorporated into Herod's larger platform.
       <p>Leen Ritmeyer proposes that the square can be traced from pre-Herodian masonry
       at the northwestern corner of the present raised platform, a rock scarp to its
       east, and the bend in the eastern wall associated with Herod's southern extension.
       In this proposal the northern and southern limits are 500 royal cubits apart.</p>
       <p>In this proposal, the sacred precinct is aligned with the eastern wall and
       rotated 4.2° from the main Herodian platform.</p>`,
    t:[['Side','500 cubits = 262.5 m'],['Cubit used','52.5 cm (royal)'],
       ['Skew from Herodian walls','4.2°']],
    s:'Mishnah Middot 2:1; Ritmeyer, <i>The Quest</i> (2006).'
  },

  royalStoa:{
    n:'The Royal Stoa', k:'Basilica · the southern range',
    d:`Josephus describes a basilica extending along the southern side of the platform,
       with <b>162 columns in four rows</b>, the fourth
       engaged in the southern wall. Two side aisles flanked a nave half again as
       wide and about twice as high, lit by clerestory windows above the inner
       colonnades, with a carved cedar ceiling. Josephus says the woodwork was
       "adorned with deep sculptures, representing many sorts of figures."
       <p>The columns are Corinthian, about 15 m tall, and so thick that Josephus says
       three men with arms outstretched could just span one. The Royal Stoa is often
       proposed as a commercial and judicial area. It is a possible setting for the
       animal sellers and money changers described in the Gospels, although those texts
       identify only the Temple courts.</p>`,
    t:[['Columns','162, in 4 rows'],['Column height','≈ 15.2 m (50 ft)'],
       ['Overall width','≈ 34.6 m'],['Nave ridge','≈ 33 m above the pavement']],
    s:'Josephus, Ant. 15.411–416; War 5.190. Matthew 21:12; Mark 11:15.'
  },

  solomons:{
    n:"Solomon's Porch", k:'The eastern colonnade',
    d:`The colonnade along the eastern wall, thirty cubits deep, in double rows of
       monolithic white marble columns twenty-five cubits high, roofed in cedar.
       Josephus reports that some people associated it with Solomon because of the age
       attributed to its masonry.
       <p>It is a named place in the Gospels. John sets Jesus walking here in winter, at
       the feast of Dedication; Acts has the earliest Jerusalem congregation gathering
       in this same colonnade.</p>`,
    t:[['Depth','30 cubits ≈ 15.75 m'],['Column height','25 cubits ≈ 13.1 m'],
       ['Length','≈ 460 m']],
    s:'Josephus, War 5.184–185; Ant. 20.220–221. John 10:23; Acts 3:11, 5:12.'
  },

  gentiles:{
    n:'The Court of the Gentiles', k:'The great outer esplanade',
    d:`The paved outer court was open to Jews and Gentiles.
       Bordered by porticoes and the Royal Stoa, it was the principal public space of
       the complex and accommodated trade, teaching, and festival crowds. Josephus gives
       the circuit of the porticoes as six stadia, about 1,100 m; the surveyed perimeter
       of the Herodian platform is approximately 1,540 m.
       <p>The paving was of large stone slabs; sections of Herodian pavement survive in
       the fills excavated at the southwestern corner, deposited when the Romans
       leveled the porticoes in <span class="sc">AD</span> 70.</p>`,
    s:'Josephus, War 5.192–193; Mishnah Middot 2:1–2.'
  },

  soreg:{
    n:'The Soreg', k:'The boundary of holiness',
    d:`A latticed stone screen, ten handbreadths high, marking the line no Gentile could
       cross. Josephus makes it three cubits and reports that inscriptions stood along it
       in Greek and Latin forbidding foreigners to enter.
       <p>Two of those inscriptions have been found—one complete, in Greek, now in
       Istanbul: <em>"No foreigner is to enter within the balustrade and enclosure around
       the sanctuary. Whoever is caught will himself bear the blame for the death which
       will follow."</em> The wording matches Josephus's description of the boundary
       inscriptions.</p>
       <p>Acts reports that Paul was attacked after a rumor that he had brought a Greek
       beyond this line. Ephesians refers to a "dividing wall of hostility."</p>`,
    t:[['Height (Middot)','10 handbreadths ≈ 0.9 m'],['Height (Josephus)','3 cubits ≈ 1.6 m'],
       ['Breaches','13, Middot 2:3']],
    s:'Mishnah Middot 2:3; Josephus, War 5.193–194; Acts 21:28–29; Ephesians 2:14.'
  },

  chel:{
    n:'The Chel', k:'Terrace, ten cubits broad',
    d:`The strip between the soreg and the wall of the inner courts, ten cubits broad,
       with twelve steps at its inner edge rising six cubits to the gates.
       <p>Josephus counts the ascent differently: fourteen steps up to the terrace and
       five more to the gates.</p>
       <p>Each gate stands in a tower with a room above it. The Mishnah puts an upper
       room over one of the northern gates, the Gate of the Spark, where priests kept
       watch above and Levites below. Josephus gives every gate rooms built like towers,
       more than forty cubits high.</p>
       <p>Neither says how anyone climbed to them. In the model a walk runs along the top
       of the courts' walls behind a parapet and passes through each room by a door at
       either end, and four stone stairs lead up to it from inside the courts.</p>`,
    t:[['Breadth','10 cubits = 5.25 m'],['Steps','12, each ½ cubit rise and tread'],
       ['Side gates','10 × 20 cubits'],
       ['Gate towers, as modeled','41–53 cubits above the esplanade']],
    s:'Mishnah Middot 1:5, 2:3; Tamid 1:1. Josephus, War 5.195–203.'
  },

  women:{
    n:'The Court of the Women', k:'135 × 135 cubits',
    d:`The first of the inner courts, entered from the east, and as far as women could
       go. Men passed through it to the courtyard beyond. A gallery was built round it
       so that women could look down on the ceremonies of the Feast of Tabernacles.
       <p>Four chambers of forty cubits stood in its corners: the Chamber of
       the Nazirites (southeast), where Nazirites boiled their peace-offerings and cut
       their hair, throwing it under the pot; the Wood Chamber (northeast), where
       priests with blemishes sorted the worm-eaten logs out of the altar's timber; the
       Chamber of the Lepers (northwest), where those cleansed of leprosy immersed;
       and the southwestern chamber, whose function Rabbi Eliezer ben Jacob did not
       remember. Abba Shaul says wine and oil
       were kept there, and calls it the Chamber of the House of Oils.</p>
       <p>Middot explicitly describes the four corner enclosures as unroofed and cites
       Ezekiel 46:21–22 in support of that description.</p>
       <p>The Mishnah does not give the gallery's height or say how the women reached it.
       The model carries it on columns along the north and south walls, in four lengths,
       each with a wooden stair. The stone stairs in the two eastern chambers are
       also a restoration: they climb to the walk along the wall, which leads to the rooms
       over the gates.</p>
       <p>Thirteen chests shaped like trumpets stood here for offerings—the setting of
       the widow's two mites.</p>`,
    t:[['Court','135 × 135 cubits = 70.9 m square'],['Each corner chamber','40 cubits square'],
       ['Roofs','none—Middot 2:5, expressly'],
       ['Gallery, as modeled','14 cubits up, 5 deep'],
       ['Floor level','+6 cubits above the esplanade']],
    s:'Mishnah Middot 2:5, citing Ezekiel 46:21–22; Shekalim 6:5; Sukkah 5:2. '+
      'Mark 12:41–44; Luke 2:36–38.'
  },

  nicanor:{
    n:'The Nicanor Gate', k:'The gate of Corinthian brass',
    d:`The gate between the Court of the Women and the courtyard, reached by
       <b>fifteen semicircular steps</b>—"shaped like the half of a round threshing
       floor"—on which the Levites sang the fifteen Psalms of Ascents.
       <p>Josephus describes the eastern gate of the inner courts as exceptional: nine
       gates were plated with silver and gold, but this one was of Corinthian bronze and
       "far exceeded them in value." Mishnah sources associate this gate with the
       purification rites after childbirth and after recovery from leprosy. The Nicanor Gate is one proposed
       identification for Acts' "gate called Beautiful"; an outer eastern gate is
       another.</p>
       <p>The doors in the model are lower than the forty cubits Josephus gives, because a
       room stands over the gateway. The Mishnah makes the doorways of the Temple twenty
       cubits high, the porch's excepted.</p>`,
    t:[['Steps','15, semicircular'],['Rise','7½ cubits ≈ 3.94 m'],
       ['Height (Josephus)','50 cubits, doors of 40'],
       ['Height, as modeled','47 cubits above the Court of the Women, doors of 23']],
    s:'Mishnah Middot 2:3, 2:5–6; Josephus, War 5.201–204; Acts 3:2; Luke 2:22.'
  },

  israel:{
    n:'The Court of Israel', k:'A strip 135 × 11 cubits',
    d:`A narrow terrace inside the courtyard gate where Israelite men stood to watch the
       service and to lay hands on their offerings. It is separated from the priests'
       area by a low platform of three steps, on which the Levites stood with their
       instruments and from which the priests pronounced the blessing.
       <p>The stone stairs at its two ends are a restoration. They climb to the walk along
       the wall, which leads to the rooms over the gates.</p>`,
    t:[['Size','135 × 11 cubits'],['Below the priests by','2½ cubits']],
    s:'Mishnah Middot 2:6; Sotah 7:6.'
  },

  altar:{
    n:'The Altar of Burnt Offering', k:'32 cubits square, 10 high',
    d:`The principal sacrificial altar was a stepped mass of unhewn stone constructed
       without iron tools. Its base was
       thirty-two cubits square, and it stepped inward twice to leave a twenty-four cubit
       hearth, with a horn at each corner. A ramp thirty-two cubits long climbed it from
       the south, because Exodus forbids steps to an altar.
       <p>A perpetual fire burned here; the ash was carried out and the blood ran through
       channels down into the Kidron. North of the altar was the slaughtering floor:
       twenty-four rings set in the pavement to hold the animals, eight marble tables for
       rinsing and laying out the pieces, and low pillars with cedar beams and iron hooks
       for flaying.</p>
       <p>Josephus gives the altar as fifty cubits square and fifteen high. The dimensions
       given by Middot are thirty-two cubits square and ten cubits high.</p>`,
    t:[['Base','32 × 32 cubits = 16.8 m'],['Height','10 cubits = 5.25 m'],
       ['Hearth','24 × 24 cubits'],['Ramp','32 × 16 cubits, from the south'],
       ['Josephus\u2019 figure','50 × 50 × 15 cubits']],
    s:'Mishnah Middot 3:1–4, 5:2; Exodus 20:25–26; Josephus, War 5.225.'
  },

  sanctuary:{
    n:'The Sanctuary', k:'A hundred cubits every way',
    d:`"A hundred cubits by a hundred, with a height of a hundred"—52.5 m in each
       direction. Its floor stood 22 cubits above the outer court, and its eastern facade
       was covered with gold.
       Josephus says that to a traveler approaching, it looked like a mountain covered
       with snow, for where it was not gilded it was of the whitest stone.
       <p>Middot describes its plan as "narrow behind and broad in
       front, resembling a lion." The body is seventy cubits wide, but the porch throws
       out shoulders fifteen cubits each side to make a front a hundred cubits across.
       Around the body, thirty-eight cells in three stories—fifteen north, fifteen
       south, eight west—widened as they rose, five cubits, then six, then seven,
       because the wall they were built against stepped inward.</p>`,
    t:[['Front','100 × 100 cubits'],['Body width','70 cubits (Josephus: 60)'],
       ['Shoulders','15 cubits each (Josephus: 20)'],['Total height','100 cubits = 52.5 m'],
       ['Apex above the esplanade','60.9 m'],['Cells','38, in 3 stories']],
    s:'Mishnah Middot 4:1–7; Josephus, War 5.207–226.'
  },

  porch:{
    n:'The Porch and the Golden Vine', k:'The Ulam',
    d:`The porch opening was forty cubits high and twenty broad, and it <b>stood
       open</b>, without doors or a curtain across it. Josephus explains:
       "this gate had no doors, for it represented the universal visibility of heaven,
       and that it cannot be excluded from any place." Five oak beams were set in the
       wall above it, one over another, each longer than the one below.
       <p>Across the eleven-cubit depth of the porch stood the gold-plated doors of the
       Holy Place, in a wall that was itself covered with gold. Josephus places the <em>Babylonian veil</em> before those doors rather
       than across the outer porch opening.</p>
       <p>Over the doorway hung a <b>vine of gold</b>, trained on poles, to which
       worshipers added a leaf, a berry or a whole cluster, until the mass of it had to
       be supported. Josephus says its clusters were as tall as a man, and that the vine
       was trained around the <b>pillars</b> beside the gate.</p>
       <p>Josephus mentions pillars on either side of the gate but does not give their
       number. Bar Kokhba tetradrachms struck in the <span class="sc">AD</span> 130s and several synagogue
       reliefs depict a tetrastyle Temple front with four columns. Because these images
       postdate the building's destruction, the number and exact form of the columns
       remain uncertain.</p>`,
    t:[['Opening (Middot)','40 × 20 cubits'],['Opening (Josephus)','70 × 25 cubits'],
       ['Doors','none'],['Porch interior','11 cubits deep'],
       ['Columns','4, full height, from the coins']],
    s:'Mishnah Middot 3:7–8; Josephus, War 5.207–212, 5.210; Ant. 15.395.'
  },

  hekhal:{
    n:'The Holy Place', k:'40 × 20 × 40 cubits',
    d:`A doorway twenty cubits high and ten broad, with four doors plated with gold,
       two outer and two inner. On the porch side hung the
       <b>Babylonian veil</b>: "a veil of equal largeness with the doors... embroidered
       with blue, and fine linen, and scarlet, and purple, and of a contexture that was
       truly wonderful", figured, Josephus says, with a panorama of the heavens. The
       four colors were read as the four elements.
       <p>Behind it lay the Hekhal: forty cubits long, twenty wide, forty high, its
       walls boarded with cedar and overlaid with gold. In it stood the seven-branched
       <b>menorah</b> on the south, the <b>table of the bread of the Presence</b> on the
       north, and the <b>golden altar of incense</b> between them before the inner veil.
       Only priests on duty entered, to trim the lamps and to burn incense morning and
       evening, the duty that fell by lot to Zechariah.</p>
       <p>The menorah and table are both depicted among the spoils carved on the Arch of
       Titus in Rome.</p>`,
    t:[['Interior','40 × 20 cubits'],['Height','40 cubits = 21 m'],
       ['Doorway','20 × 10 cubits, four doors'],['Doorway (Josephus)','55 × 16 cubits'],
       ['Outer veil','matching the doors'],['Walls','cedar, overlaid with gold']],
    s:'Mishnah Middot 4:1, 4:7; Tamid 3:9; 1 Kings 6:21–22; Luke 1:8–11; '+
      'Josephus, War 5.207–217.'
  },

  debir:{
    n:'The Holy of Holies', k:'Twenty cubits, and empty',
    d:`A cube of twenty cubits, divided from the Holy Place by the veil, and entered once
       a year, on the Day of Atonement, by the high priest alone. In the first Temple the
       Ark stood here. In Herod's it was empty: Josephus, a priest, writes that it
       contained "nothing at all. It was inaccessible, and inviolable, and not to be seen
       by any."
       <p>The Mishnah has a stone in this room, the <em>even shetiyyah</em> or foundation
       stone, "three fingers above the ground." Under Ritmeyer's proposed location of the
       Sanctuary it corresponds to es-Sakhra, the rock beneath the Dome of the Rock, and
       the top of a rock is shown coming through the floor.</p>
       <p>The levels do not agree. The crest of es-Sakhra was surveyed at 2,440 feet, which
       is 5.7 m above the pavement of the outer court here. The Mishnah's steps bring this
       floor to 11.6 m, about six meters higher. The model follows the Mishnah.</p>
       <p>The tearing of this veil "from the top to the bottom" is what all three synoptic
       Gospels report at the moment of the crucifixion.</p>`,
    t:[['Interior','20 × 20 cubits'],['Entered','once a year, by one man'],
       ['Contents','none but the stone']],
    s:'Josephus, War 5.219; Mishnah Middot 4:7; Yoma 5:1–2; Mark 15:38; Warren and Conder, '+
      'Survey of Western Palestine: Jerusalem (1884).'
  },

  antonia:{
    n:'The Antonia', k:'Fortress and Roman garrison',
    d:`Josephus places Herod's fortress, named for Mark Antony, on a scarped rock fifty
       cubits high at the junction of the northern and western porticoes. He gives the
       structure on the rock a height of forty cubits.
       <p>On the north, he says, the fortress was parted from the hill of Bezetha by a deep
       ditch, dug on purpose. The line, breadth, and depth of the ditch shown are inferred,
       and the fifty cubits are measured from the valley on the west.</p>
       <p>Ritmeyer interprets beam sockets in the rockscarp at the northwestern corner of
       the Mount as remains of the northern portico. On that interpretation, the
       fortress's southern front also served as the rear wall of part of the portico.</p>
       <p>Josephus describes a palace-like interior with courts, baths, barracks, and four
       corner towers: three of fifty cubits, and the southeastern of seventy, "that
       from thence the whole temple might be viewed."</p>
       <p>A Roman cohort was quartered here, and at the festivals it "stood over the
       cloisters of the temple&mdash;for they always were armed, and kept guard at the
       festivals, to prevent any innovation which the multitude thus gathered together
       might make." Josephus also records passages from the fortress to both porticoes.
       Their exact form and level are not preserved. A roof-level connection is
       consistent with his account and with the beam sockets.</p>
       <p>Acts reports that soldiers carried Paul up steps into the barracks and that he
       addressed the crowd from them. The precise location and form of those steps are
       uncertain.</p>`,
    t:[['Rock','50 cubits ≈ 26 m, above the ground at its foot'],
       ['Structure on the rock','40 cubits ≈ 21 m'],
       ['Three towers','50 cubits ≈ 26 m'],
       ['Southeast tower','70 cubits ≈ 37 m']],
    s:'Josephus, War 5.149, 5.238–247, 2.224; Acts 21:31–40. The roof-beam sockets in the rockscarp: Ritmeyer.'
  },

  robinson:{
    n:"Robinson's Arch", k:'A monumental stair on an arch',
    d:`Excavation identifies this as the springing of a great arch carrying a staircase
       rather than a bridge across the valley. The staircase rose from the paved street
       in the Tyropoeon valley on a row of vaults, each higher than the last, turned east
       over a massive pier, and climbed the back of the arch to a gate high in the western
       wall that opened into the nave of the Royal Stoa.
       <p>The stump of the arch still projects from the wall. It begins 12 m north of the
       southwest corner and is 15 m wide. Across the street stands the pier that took its
       other side, with four small shops in its base; behind the pier was a large
       building, and south of that the footings of six more piers over a distance of 35 m.
       The width of the southern flight is an assumption. Eilat Mazar, publishing the same
       vaults in 2020, reads them as a staircase with flights in four directions.</p>
       <p>Heaped on the paving beneath were the stones the Romans threw down in
       <span class="sc">AD</span> 70, among them steps and rounded handrails from the stair
       and the corner block inscribed "to the place of trumpeting", from
       the parapet where a priest sounded the shofar to mark the Sabbath.</p>`,
    t:[['Width','15.2 m (50 ft)'],['Span','12.7 m at the street'],
       ['From the corner','12 m to its edge, 19.5 m to its center'],
       ['Springing','12.8 m above the street'],
       ['Pier','15.7 × 3.7 m, with four shops'],
       ['Gate at its head','≈ 5 m wide']],
    s:'Warren and Conder, The Survey of Western Palestine: Jerusalem (1884) 175–176; B. Mazar 1968–78; E. Mazar, Over the Crossroads of Time (2020); Josephus, War 4.582 (the trumpeting place); Ant. 15.410.'
  },

  wilson:{
    n:"Wilson's Arch and the Causeway", k:'The bridge from the Upper City',
    d:`The last arch of a viaduct that carried a road—and an aqueduct—straight across
       the Tyropoeon valley from the Upper City to a gate level with the esplanade. The
       route connected the western hill, where priestly aristocratic residences have
       been identified, with the Temple Mount.
       <p>The arch itself, about 13 m across and 15 m wide, still stands, buried under later
       building and now enclosed within the Western Wall tunnels.</p>`,
    t:[['Span','12.8 m'],['Width','14.8 m'],['Carried','a street and an aqueduct']],
    s:'Warren 1867–70; Josephus, War 2.344, 6.325 (the bridge).'
  },

  southSteps:{
    n:'The Southern Steps', k:'The southern public approach',
    d:`The broad southern approach is generally identified as a principal public route
       to the Temple Mount. Thirty steps climbed from a paved plaza to the Double Gate.
       Mazar excavated them to a width of <b>65.5 m</b>, centered on that gate, and
       found deep and shallow treads by turns. The plaza ran about 30 m south from
       the foot of the steps.
       <p>Along the foot of the wall went a narrower paved way. It joined the two southern
       gates, and west of the steps it came down over a row of small rooms, probably
       shops, to the street under the western wall.</p>
       <p>Below the steps, ritual baths were cut in the rock in numbers, where pilgrims
       immersed before going up. Through the Double Gate a domed passage ran north
       beneath the Royal Stoa and rose to the esplanade.</p>`,
    t:[['Width','65.5 m (215 ft)'],['Steps','30, alternating treads'],
       ['Rise per step','0.18–0.25 m'],['Tread','0.30–0.89 m'],
       ['Plaza','18.8 m below the esplanade']],
    s:'B. Mazar, excavations 1968–78; K. and L. Ritmeyer, BAR 15:6 (1989); Mishnah Middot 1:3 (the Huldah gates).'
  },

  huldah:{
    n:'The Double Gate', k:'One of the Huldah passages',
    d:`A twin gate in the southern wall opening on a vaulted passage that ran
       north under the Royal Stoa and up into the esplanade. Two of its four domed bays
       survive behind later blocking, carved with vine and rosette ornament of the
       Herodian period. They are among the surviving examples of Herodian architectural ornament
       anywhere on the Mount.
       <p>The Mishnah calls the southern gates the gates of Huldah. The eastern opening,
       now called the <b>Triple Gate</b>, may have served priests and Temple stores; only
       the foot of its western jamb is Herodian. The two had their sills at one level.</p>
       <p>The survey of 1884 puts the Double Gate 330 feet from the southwest corner and the
       Triple Gate 300 feet from the southeast. Both distances are to the near side of the
       gate. Measured on air photographs and on the plan published in 2016, the openings
       are 63 m apart, and that is how they stand here.</p>
       <p>Inside each gate is a vestibule two bays deep, its shallow domes meeting on
       columns, and beyond it an aisle climbs north from each door. That follows what is
       left of the Double Gate, at sizes that are partly inferred. Nothing of the kind
       survives in the Triple Gate, which is given the same plan by analogy.</p>
       <p>No step of the approach to the Triple Gate was found in place. Baruch and Reich
       restore a staircase as wide as the gate, on three vaulted rooms cut in the rock 7 m
       south of it; a ramp, as here, is another possibility if the entrance accommodated
       carts or animals. The great immersion pool found directly in front of the gate is
       older than the gate and lay under its pavement. The bathhouse between the two gates
       stands for the many pools cut in the rock around it.</p>`,
    t:[['Double Gate','12.8 m wide, centered 109 m from the southwest corner'],
       ['Triple Gate','≈ 15.5 m wide, centered 93.5 m from the southeast corner'],
       ['Sills','12.2 m below the esplanade'],
       ['Passages','vaulted, coming up about 58 m inside the wall']],
    s:'Warren and Conder, The Survey of Western Palestine: Jerusalem (1884) 158, 164–167; B. Mazar 1968–78; K. and L. Ritmeyer, BAR 15:6 (1989). The Triple Gate: Y. Baruch and R. Reich, “Excavations at the Triple Gate of the Temple Mount, Jerusalem”, ‘Atiqot 85 (2016) 37–95.'
  },

  shushan:{
    n:'The Shushan Gate', k:'The eastern gate of the platform',
    d:`Middot places the Shushan Gate in the eastern wall, and says that the priest who
       burned the red heifer went out by it to the Mount of Olives. It stands here where the
       blocked Golden Gate is now, as Leen Ritmeyer places it. Two very old gateposts
       survive inside that gate, and in 1969 James Fleming saw part of an arch in a tomb
       directly in front of it.
       <p>The doors are shown shut. The Mishnah says that the gates on the south and the west
       were used for going in and out, but for this one it names only the procession of the
       red heifer. That it was kept closed on other days is an inference. The gate it calls
       <em>"not used at all"</em> is the northern one.</p>
       <p>The date of the arch is disputed. Others put the gate about 88 m farther south, on
       the axis of the Sanctuary, because Middot 2:4 has the priest on the Mount of Olives
       look over the eastern wall to the door of the Sanctuary.</p>`,
    t:[['Location','at the Golden Gate'],
       ['Alternative','on the Sanctuary axis, ≈ 88 m south'],
       ['Reached by','a stair along the wall']],
    s:'Mishnah Middot 1:3, 2:4; Parah 3:6; Fleming 1969 (the arch beneath the Golden Gate); Ritmeyer, “The Eastern Gate of the Temple Mount” (2013).'
  },

  street:{
    n:'The Herodian Street', k:'The Tyropoeon valley pavement',
    d:`A paved street about 10 m wide, with raised curbs and a drain beneath it, ran the
       length of the western wall. It stopped 3 m short of the wall itself. Between the two
       stood a row of small shops, and over their roofs a narrow upper street led from the
       southwest corner to Barclay's Gate, whose sill lay about 4 m above the pavement.
       Four more shops faced them from the pier of Robinson's Arch. It was a major
       commercial frontage.
       <p>The street climbed as it went north. Its height was measured in front of
       Robinson's Arch, Barclay's Gate and Warren's Gate; at Wilson's Arch, and beyond
       these points, it is presumed. The pavement at the door of Warren's Gate is 3 m higher
       than the street beside it, so steps led up to it, but they have not been found and
       their arrangement here is an assumption, as are the steps from Barclay's Gate
       down to the street on the north.</p>
       <p>Excavated sections preserve the destruction debris of
       <span class="sc">AD</span> 70.</p>`,
    t:[['Width','≈ 10 m'],
       ["At Robinson's Arch",'22.9 m below the esplanade'],
       ["At Barclay's Gate",'20.4 m below'],
       ["At Wilson's Arch",'≈ 15.6 m below, presumed'],
       ["At Warren's Gate",'≈ 13.8 m below']],
    s:'Warren and Conder, The Survey of Western Palestine: Jerusalem (1884) 178, 188–190; B. Mazar 1968–78; Reich & Billig; K. and L. Ritmeyer, BAR 15:6 (1989); Hadashot Arkheologiyot 123 (2011), 127 (2015), 129 (2017).'
  },

  struthion:{
    n:'The Struthion Pool', k:'Reservoir and moat · Herodian',
    d:`A rock-cut reservoir 52 m by 14 m off the northwest corner of the
       Antonia. It collected water for use through the dry season and may also have
       served as a defensive moat on the fortress's northern side.
       <p>Josephus names it. When Titus attacked the Antonia in <span class="sc">AD</span> 70 the Fifth
       Legion raised its siege bank "over against the middle of that pool which
       was called Struthius"—the sparrow pool. It is still there, vaulted over,
       beneath the convent of the Sisters of Zion.</p>`,
    t:[['Size','52 × 14 m'],['Depth','4.5 m north to 6 m south'],
       ['Date','Herodian, with the Antonia']],
    s:'Josephus, War 5.467; excavations beneath the Sisters of Zion.'
  },

  poolIsrael:{
    n:'The Pool of Israel', k:'Reservoir · date disputed',
    d:`A reservoir against the northern wall at its eastern end,
       109.7 m long, 38.4 m broad and 26 m deep, its sides lined with masonry
       and a dam 13.7 m thick closing the eastern end. It was filled in in 1934.
       <p><b>Its date is disputed.</b> Proposed dates include the Herodian period,
       approximately <span class="sc">AD</span> 130 under Hadrian, and the Umayyad period. Warren compared
       its masonry with later Roman work in Syria and noted that Josephus does not
       mention it. Shimon Gibson has argued for an Umayyad date. The first explicit
       written reference is from the tenth century.</p>`,
    t:[['Size','109.7 × 38.4 m'],['Depth','up to 26 m'],
       ['Date','disputed: Herodian, c. <span class="sc">AD</span> 130, or Umayyad'],
       ['Filled in','1934']],
    s:'Warren, Survey of Western Palestine; Gibson; al-Muqaddasi (10th c.). '+
      'Not mentioned by Josephus.'
  },

  eastStair:{
    n:'The stair at the eastern gate', k:'A stair on seven vaults',
    d:`A stair climbs along the outside of the eastern wall to the Shushan Gate, on a row
       of vaults. Leen Ritmeyer proposed such a stair, because of the arch seen in front of the
       Golden Gate in 1969. The design here is this model's own. It comes up from the south,
       because the arch was reported under the left-hand portal, the southern one as one faces
       the gate. It is modeled on the stair over Robinson's Arch: one row of vaults, rising
       toward the gate. Its steps are low and deep, for leading an animal. None of that is
       known.
       <p>Mishnah Parah says that a <em>kevesh</em>, a ramp, was made for the red heifer from
       the Temple Mount to the Mount of Olives, <em>"arches above arches, each arch directly
       above a pier, as a protection against a grave in the depths."</em> It has often been
       pictured as a bridge over the Kidron, which would have stood some 60 m high. No
       remains of one are known, and Josephus, describing the fighting across this valley in
       <span class="sc">AD</span> 70, mentions none. So none is shown.</p>
       <p>The Jerusalem Talmud says that each high priest built the ramp anew. Rabbi Eliezer
       held that there was no ramp, only columns with cedar beams laid over them. From the
       foot of the stair a road, whose line is conjectural, goes down to the Kidron.</p>`,
    t:[['Form','three flights on seven vaults'],
       ['Height','19 m'],
       ['Basis',"inferred from one arch and the stair at Robinson's Arch"]],
    s:'Ritmeyer, “The Golden Gate of the Temple Mount in Jerusalem” (2019); J. Fleming, Biblical Archaeology Review 9:1 (1983); Mishnah Parah 3:6; Tosefta Parah 3; Jerusalem Talmud, Shekalim 4:2; Josephus, War 5.67–97.'
  },

  kidron:{
    n:'The Kidron Valley', k:'The eastern ravine',
    d:`The valley between the Temple Mount and the Mount of Olives creates the steep
       eastern approach. Josephus says of the southeastern angle
       that its height was such that anyone looking down from the roof above it would
       grow dizzy before his sight reached the bottom.
       <p>Blood and ash from the altar were sluiced down into this valley. The road to
       Bethany and Gethsemane crosses it.</p>
       <p>Under the Mount of Olives stand three tombs of the late Second Temple period, cut
       from the rock of the slope. They are called after Absalom, the priestly family of
       Hezir, and Zechariah; only the family of Hezir is named by an inscription.</p>`,
    s:'Josephus, Ant. 15.412; War 5.185. 2 Samuel 15:23; John 18:1.'
  },

  /* ---- the city and the country round it ---- */

  city:{
    n:'The city', k:'Houses and lanes · conjectural',
    d:`Josephus describes Jerusalem on two hills facing each other across a valley, with
       the houses coming down to it on both sides. The hills, the city walls, and the
       places with entries of their own have independent evidence.
       <p>The houses do not. The flat roofs, courtyards, and rooftop rooms follow houses of
       the period excavated in the Upper City and on the slopes below the Temple, but
       every house and lane shown here is invented, laid out to follow the slope of the
       ground.</p>
       <p>Outside the walls to the north are the beginnings of the suburb of Bezetha, which
       Josephus says had grown up there before Agrippa I set out to enclose it.</p>`,
    s:'Josephus, War 5.136–141, 5.148–151; N. Avigad, Discovering Jerusalem (1983).'
  },

  walls:{
    n:'The city walls', k:'The First and Second Walls',
    d:`Josephus describes three walls. Agrippa I, who became king of Judea in
       <span class="sc">AD</span> 41, began the third, so two are shown.
       <p>The First Wall ran from the tower Hippicus east to the Temple, and the other way
       around the southwestern hill and above Siloam to the Temple's eastern side. Parts of it
       have been excavated on the north, the west, and the south.</p>
       <p>The Second Wall began at the Gennath Gate in the First, enclosed the northern quarter,
       and went up to the Antonia. Remains near the Damascus Gate have been assigned to it.
       Most of its line is unknown, and the line shown is conjectural.</p>`,
    t:[['Towers, First Wall','60, by Josephus'],['Towers, Second Wall','14, by Josephus']],
    s:'Josephus, War 5.142–158; F. J. Bliss and A. C. Dickie, Excavations at Jerusalem (1898); Avigad, Discovering Jerusalem (1983).'
  },

  palace:{
    n:"Herod's Palace", k:'On the western hill, behind three towers',
    d:`Josephus describes two great buildings, each with banquet halls, facing each other
       across courts with colonnades, trees, and long walks beside water. A wall thirty
       cubits high enclosed them.
       <p>On the north stood three towers named for Herod's friend Hippicus, his brother
       Phasael, and his wife Mariamme. The base of one of them, usually taken for Phasael or
       Hippicus, still stands in the Citadel by the Jaffa Gate. South of it excavation has
       found parts of the platform the palace stood on. Nothing of the buildings survives,
       and their arrangement here is conjectural.</p>
       <p>Roman governors lodged here when they came up to Jerusalem. Many scholars therefore
       place Pilate's praetorium in this palace rather than in the Antonia.</p>`,
    t:[['Hippicus','25 cubits square, 80 high'],['Phasael','40 cubits square, 90 high'],
       ['Mariamme','20 cubits square, 50 high']],
    s:'Josephus, War 1.402, 2.301, 5.161–181; John 18:28.'
  },

  xystus:{
    n:'The Xystus', k:'Where the bridge met the Upper City · conjectural',
    d:`Josephus gives the name to a place at the western end of the bridge from the Temple.
       In <span class="sc">AD</span> 66 Agrippa II called the people together there to speak
       against war with Rome, while his sister Berenice stood in view at the palace of the
       Hasmoneans above.
       <p>A xystus was the covered running track of a Greek gymnasium; the Romans also used
       the word for the open walk beside one. The terrace and its one colonnade are drawn
       from that. The position follows Josephus, who says nothing of its size or shape. Its
       exact site is not known.</p>`,
    s:'Josephus, War 2.344, 4.581, 5.144, 6.191, 6.325, 6.377; Vitruvius 5.11.4.'
  },

  cloth:{
    n:'The cloth market', k:'Inside the northern wall · conjectural',
    d:`In <span class="sc">AD</span> 70 the Romans came in through the Second Wall, Josephus says, at the
       place of the wool merchants, the braziers, and the cloth market, where narrow
       streets led at a slant to the wall. They had brought their ram against the middle
       tower on the north side, so the market was near there.
       <p>Its exact place, its size, and everything that stands in it are a guess.</p>`,
    s:'Josephus, War 5.317, 5.331.'
  },

  siloamStreet:{
    n:'The street to Siloam', k:'The stepped street down the Tyropoeon',
    d:`A paved street, climbing in low steps, joined the Pool of Siloam to the street under
       Robinson's Arch. Long stretches of it have been excavated in tunnels beneath the
       modern houses.
       <p>The latest of the coins found sealed under its paving were struck about
       <span class="sc">AD</span> 30, and its excavators conclude that it was built under
       Pontius Pilate. Others think a later date possible.</p>
       <p>Its two ends are set by the street under the western wall and by the pool. The
       slope between them is inferred. Shops have been found alongside it. How many are
       shown, and what they sell, is a guess.</p>`,
    t:[['Width','about 8 m'],['Length','about 600 m'],['Climb','about 73 m']],
    s:'N. Szanton, M. Hagbi, J. Uziel and D. T. Ariel, Tel Aviv 46 (2019) 147–166.'
  },

  siloam:{
    n:'The Pool of Siloam', k:'At the foot of the city',
    d:`Water from the Gihon spring came through the rock by Hezekiah's Tunnel to this pool,
       where the Tyropoeon valley leaves the city. Broad steps led down into it.
       <p>One side was uncovered in 2004: three flights of five steps, with landings between
       them, over a length of 225 feet. Coins date its first plaster to the
       first century <span class="sc">BC</span>, and it was in use until
       <span class="sc">AD</span> 70. The other sides are drawn to match. How
       deep it went below the third flight is not known; here that is the floor.</p>
       <p>In John's Gospel the man born blind is sent here to wash.</p>`,
    t:[['Length','69 m (225 ft), the side excavated'],['Breadth','conjectural'],
       ['Water','from the Gihon spring']],
    s:'John 9:7; Josephus, War 5.140, 5.145; excavations of R. Reich and E. Shukron, from 2004.'
  },

  olivet:{
    n:'The Mount of Olives', k:'The ridge east of the city',
    d:`The ridge faces the Temple across the Kidron. Where the ascension is commemorated it is
       67 m higher than the esplanade, so that the whole precinct lies open to anyone
       sitting on its slope, "opposite the temple," as Mark has it.
       <p>It was named for its trees. Josephus describes the approaches to the city as full of
       gardens and groves with walls and hedges around them, and records that the Roman army
       cut them down in <span class="sc">AD</span> 70. How they were planted is not known: the
       olive groves, plots, and field walls shown here are conjectural.</p>
       <p>The shape of the hills comes from maps surveyed under the British Mandate, before most of
       the modern building.</p>`,
    t:[['Above the esplanade','67 m at the summit shown'],
       ['From the city','five or six stadia, by Josephus: 0.9 to 1.1 km']],
    s:'Zechariah 14:4; Mark 13:3; Luke 19:37; Acts 1:12; Josephus, War 5.57, 5.70, 5.107, 6.6; Ant. 20.169. Survey of Palestine, 1925 and 1945.'
  },

  gethsemane:{
    n:'Gethsemane', k:'The garden across the Kidron · traditional site',
    d:`John describes a garden across the Kidron where Jesus often met his disciples. Matthew
       and Mark give the name of the place, which means "oil press." None of them says exactly
       where it was.
       <p>It is shown where Christian tradition has kept it since the fourth century, at the foot
       of the Mount of Olives. A cave there held an oil press. A ritual bath of the Second
       Temple period was found close by in 2020.</p>
       <p>The planting, the field-stone wall, its gate, and the press as drawn are conjectural.
       The old olive trees
       on the site today are not survivors: the three that could be dated began to grow in the
       twelfth century.</p>`,
    s:'Matthew 26:36; Mark 14:32; John 18:1–2. J. E. Taylor, BAR 21:4 (1995); M. Bernabei, Journal of Archaeological Science 53 (2015) 43–48.'
  },

  golgotha:{
    n:'Golgotha', k:'A garden in an old quarry · traditional site',
    d:`John sets the crucifixion near the city, where many could read the notice on the cross, at a
       place with a garden and a new tomb in it. It is shown at the traditional site, beneath the
       Church of the Holy Sepulchre.
       <p><b>The quarry.</b> Excavation has found that the church stands in a limestone quarry of the
       Iron Age, with tombs cut in its face. The shelf where the tombs are, the drop below it, the
       deep floor, and the caves on the side of the city follow the plan that S. Gibson and
       J. E. Taylor made of every place where the rock has been seen. The quarry has been met
       again to the south, under the Church of the Redeemer and beyond it, but its outline
       there, and how near it came to the city wall, are conjectural.</p>
       <p><b>The garden.</b> By the first century soil had gathered on the quarry's floor. South of the
       church Kathleen Kenyon found two and a half meters of it with nothing later than Iron Age
       pottery, and over that eight meters of fill, which she took for the work of Hadrian's builders
       a century after this: until then the quarry would have been an open hollow. Elsewhere the depth
       of the soil is a guess. Since 2022 a team from Sapienza University of Rome has
       found low stone walls under the church holding garden soil, with the remains of olives and
       vines. The garden is earlier than the church, but its exact date has not been settled. The walls
       here do the same work, two of them behind beds of vines and one along the drop before the tombs,
       but where they run is a guess. So are the two ways in from the south: a path along the upper
       ledge to the tomb, and a ramp to the lower floor, such as the quarrymen would have needed.</p>
       <p><b>The rock.</b> The quarrymen left one block of cracked stone standing, and it is still
       in the church. Its place, height and outline follow the plan and section that
       V. Corbo drew when it was uncovered: a smooth crown and, on the side of the city, a brow of
       rock with a small cave under it. The broken face below, and the sides that builders
       later cut back, are filled in. A shoulder of rock joins its foot to the shelf with the tombs.</p>
       <p><b>The name</b> means "place of a skull," and nobody is sure why. From the city's side
       the rock can look like one, but no ancient writer gives that as the reason, and
       Epiphanius, in the fourth century, says that nothing there resembled a skull. By then the church
       had been built around it. Others have thought of executions, of the humps and hollows of the
       quarry, or of a legend that Adam's skull lay there.</p>
       <p><b>The crosses</b> are not shown, because where they stood is not known. The Gospels do not
       call the place a hill, and the top of the rock has no room for three. J. E. Taylor and
       J. L. Kelley, who accept the site, put them at the southern end of the quarry, by the road
       from the Gennath Gate. There is one round hole in the
       top, 11.5 cm across. Pilgrims were shown it as the socket of the cross, and it was uncovered
       again in 1986. Its date is not known, and it may be a good deal later than AD 30.</p>
       <p><b>The tombs.</b> One is where the tomb of Jesus has been venerated since the fourth
       century. The other, beside it, survives in part. Their fronts are conjectural, and so
       is the round stone: nearly all the tombs of the time were shut with a square one. That the
       place lay outside the city depends on the line of the Second Wall, which is itself not certain.</p>`,
    t:[['The rock','7.0 m north to south, 6.9 m east to west'],['Its height','4.9 m above the ledge on its west; 12.7 m above the quarry\u2019s floor on its east, of which soil hides about 3'],['The quarry','about 250 m long and 100 m wide, as drawn'],['Its top today','3.7 × 1.7 m'],['To the tomb','about 40 m'],['To the road','about 55 m, on the line shown'],['To the Second Wall','about 90 m, on the line shown']],
    s:'John 19:17–42; Mark 15:22–46; Hebrews 13:12; Epiphanius, Panarion 46.5. V. C. Corbo, Il Santo Sepolcro di Gerusalemme (1981–82) pls. 40, 41, 67; C. Katsimbinis, Liber Annuus 27 (1977); S. Gibson and J. E. Taylor, Beneath the Church of the Holy Sepulchre (1994); J. E. Taylor, New Testament Studies 44 (1998); J. L. Kelley, The Church of the Holy Sepulchre in Text and Archaeology (2019); F. R. Stasolla and others, excavations from 2022, preliminary reports.'
  },

  roads:{
    n:'The roads to the gates', k:'Beaten earth · lines inferred',
    d:`Dirt roads leave the gates for Shechem on the north, Joppa and Bethlehem on the west, and
       Jericho and Bethany on the east. A branch of the Jericho road follows the Kidron past the
       great tombs to the gate by the Pool of Siloam, and pilgrims went up to the Temple from
       there. Lesser tracks run over the Mount of Olives by Bethphage and round outside the
       northern wall. Two roads leave the Gennath Gate, one west along the foot of the First Wall
       and one north past Golgotha.
       <p>That there were roads to these places is not in doubt. The tombs of the period
       stand along them, among them the tomb of Queen Helena of Adiabene by the road north. Their
       exact lines are inferred: between the points it is known to have passed, each road takes the
       easiest way over the ground.</p>
       <p>Paved roads with milestones came with the Roman army, after
       <span class="sc">AD</span> 70.</p>`,
    s:'Josephus, War 5.145–147; Ant. 20.95; J. Wilkinson, Biblical Archaeologist 38 (1975) 10–24; B. Zissu and O. Abadi, Cercetări Arheologice 31 (2024) 347–378.'
  },
};

/* =====================================================================
 *  THE PASSAGE GUIDE
 *
 *  Where the New Testament's Temple scenes happened, so far as the text
 *  and the architecture between them allow. This replaces the pilgrim's
 *  tour: the tour was a route someone might have walked, which is a
 *  reasonable thing to show and not an evidenced one. These are places
 *  named or narrowed by a source.
 *
 *  `conf` is the whole point of the list and is never omitted:
 *    explicit—the text names the place
 *    probable—the architecture or a stated detail narrows it hard
 *    court—the text names only "the temple" or "the courts"
 *    disputed—serious alternatives exist, and the note says what they are
 *
 *  Josephus and Middot supply the architecture that turns a named place
 *  into a point in this model; where they cannot, the entry says so
 *  rather than inventing a spot.
 *
 *  A LINK NAMES A PASSAGE BY ITS NUMBER IN THIS LIST, so nothing goes in the
 *  middle of it: new ones are added at the end. `h` starts a new heading.
 * ===================================================================== */
const PASSAGES = [
  { h:'In the Temple', ref:'Luke 1:8–23', t:'Gabriel appears to Zechariah', place:'hekhal',
    conf:'explicit',
    d:'Zechariah is inside the Sanctuary at the incense altar, chosen by lot to burn incense; the people are praying outside and wonder at his delay.' },
  { ref:'Luke 2:22–38', t:'The presentation; Simeon and Anna', place:'women',
    conf:'probable',
    d:'Luke names only the Temple. Middot places rites associated with childbirth near the Nicanor Gate, beside the Court of the Women; the exact location is not stated.' },
  { ref:'Luke 2:41–50', t:'The boy Jesus among the teachers', place:'solomons',
    conf:'court',
    d:'Luke places the teachers in the Temple but does not identify a particular court or portico. A covered portico is a possible setting.' },
  { ref:'Matthew 4:5\u20137; Luke 4:9\u201313', t:'The pinnacle of the Temple',
    place:'royalStoa', conf:'disputed',
    /* FROM THE ROOF OF THE ROYAL STOA, looking west-southwest ALONG the
       southern side. Straight down the angle the valley floor read as flat
       ground with nothing to measure it against; looking up from the Kidron put
       the height in frame but not the vertigo. Along the roof it is both: the
       ridge running away under you, the platform and the plaza far below on one
       hand, and the hill falling away on the other. */
    cam:{ section:false, mode:'orbit', target:{W:[100,0,500]}, dist:177,
          azimuth:87, pitch:0.228, fov:62 },
    d:'The Gospels identify only \u201cthe pinnacle of the temple.\u201d The Greek term can mean a small wing or projecting point. The southeastern corner has been proposed because Josephus describes the depth below the Royal Stoa there; the roof of the Sanctuary is another proposed location.' },
  { ref:'Mark 11:11', t:'He looked round at everything', place:'gentiles',
    /* the one passage here that wants the whole circuit rather than a place in
       it: he looked round at everything, then went out */
    cam:{ section:false, mode:'orbit', target:{W:[170,6,250]}, dist:330,
          azimuth:128, pitch:0.42, fov:58 },
    conf:'court',
    d:'Jesus enters, looks round the whole precinct, and leaves for Bethany because the hour is late. The great outer court is all the text gives.' },
  { ref:'Matthew 21:12–17; Mark 11:15–19; Luke 19:45–48; John 2:13–22',
    t:'Jesus clears the Temple', place:'royalStoa', conf:'court',
    d:'The accounts place sellers and money changers in the Temple courts. The Royal Stoa is one proposed location, but no account identifies a specific court or portico.' },
  { ref:'Matthew 21:14–16', t:'The blind and the lame; the children shout',
    place:'gentiles', conf:'court',
    d:'Matthew places the scene in the Temple. The outer court was the area open to the broadest range of visitors.' },
  { ref:'Matthew 21:23–23:39; Mark 11:27–12:40; Luke 20:1–47',
    t:'The debates with the priests and scribes', place:'solomons', conf:'court',
    d:'The accounts place these public exchanges in the Temple courts without identifying a particular location. A covered portico is a possible setting.' },
  { ref:'Mark 12:41–44; Luke 21:1–4', t:'The widow\u2019s two coins', place:'women',
    /* he sat opposite the treasury and watched: the thirteen chests, not the
       court in general */
    cam:{ section:false, mode:'stand', pos:{L:[CW.x0+67,CW.z0+83,0]},
          lookAt:{L:[CW.x0+67,CW.z0+105,4.4]}, fov:58 },
    conf:'probable',
    d:'Jesus sits opposite the treasury and watches the crowd putting money in. Middot 2:5 locates thirteen trumpet-shaped offering chests in the Court of the Women.' },
  { ref:'John 7:14–52', t:'Teaching at the Feast of Tabernacles', place:'gentiles',
    conf:'court',
    d:'He goes up in the middle of the festival and teaches in the courts. The water-drawing and the lamps of that feast were in the Court of the Women, but the teaching is not placed.' },
  { ref:'John 8:2–11', t:'The woman caught in adultery', place:'gentiles',
    conf:'court',
    d:'At dawn, in the temple courts, with all the people gathered round him. The passage is itself textually disputed and is absent from the earliest manuscripts.' },
  { ref:'John 8:12–20', t:'\u201cI am the light of the world\u201d', place:'women',
    conf:'explicit',
    d:'John locates these words in the treasury. The Court of the Women contained the offering chests and the large lamps used during the Feast of Tabernacles.' },
  { ref:'John 10:22–39', t:'At the Feast of Dedication', place:'solomons',
    conf:'explicit',
    d:'John states that it was winter and that Jesus was walking in Solomon\u2019s Porch.' },
  { ref:'Matthew 27:51; Mark 15:38; Luke 23:45', t:'The curtain is torn in two',
    place:'debir', conf:'disputed',
    d:'The accounts do not identify which curtain was torn. Josephus describes a veil before the Hekhal doors, while rabbinic sources describe curtains before the Holy of Holies. Interpretations differ.' },
  { ref:'Luke 24:52–53', t:'The disciples in the Temple, blessing God',
    place:'gentiles', conf:'court',
    d:'They were continually in the Temple. Nothing narrows it further.' },
  { ref:'Acts 2:1–41', t:'Pentecost', place:'southSteps', conf:'disputed',
    d:'An upper room is a traditional possibility. The southern steps have also been proposed because they provided a large public space near ritual baths, but Acts does not locate the event on the Temple Mount.' },
  { ref:'Acts 2:46', t:'Breaking bread daily in the Temple', place:'solomons',
    conf:'court',
    d:'Acts says they met daily in the Temple courts. It names Solomon\u2019s Porch as a gathering place elsewhere, but this verse does not specify a portico.' },
  { ref:'Acts 3:1–10', t:'Peter heals the man unable to walk', place:'nicanor',
    conf:'disputed',
    d:'Acts names the Beautiful Gate but does not identify it further. Proposed locations include the Nicanor Gate and outer entrances such as the Double Gate.' },
  { ref:'Acts 3:11–4:3', t:'Peter speaks after the healing', place:'solomons',
    conf:'explicit',
    d:'The people run together to them \u201cin the porch that is called Solomon\u2019s\u201d, and the priests and the captain of the temple come upon them there.' },
  { ref:'Acts 5:12–16', t:'The apostles\u2019 signs; all together in the porch',
    place:'solomons', conf:'explicit',
    d:'Acts places the group in Solomon\u2019s Porch and describes the sick being brought into the surrounding streets.' },
  { ref:'Acts 5:19–25, 42', t:'Teaching again after the prison door opened',
    place:'gentiles', conf:'court',
    d:'Told to go and stand in the Temple and speak; found at daybreak teaching in the courts.' },
  { ref:'Acts 22:17–21', t:'Paul\u2019s vision while praying', place:'gentiles',
    conf:'court',
    d:'Paul, recounting his own story, says it happened while he prayed in the Temple and fell into a trance. He does not say where in it.' },
  { ref:'Acts 21:26–36', t:'Paul\u2019s purification and arrest', place:'soreg',
    conf:'probable',
    d:'Paul is accused of bringing a Greek into the restricted area. The account says he was seized in the Temple, dragged out, and the gates were shut behind him; the exact points within the precinct are not identified.' },
  { ref:'Acts 21:37–22:22', t:'Paul speaks from the Antonia stairs',
    place:'antonia', conf:'explicit',
    d:'Acts places Paul on steps leading to the barracks at the Antonia. Josephus records passages from the fortress to the northern and western porticoes, but the precise staircase is not preserved.' },

  { h:'Around the city', ref:'John 9:1–12', t:'The man born blind washes at Siloam',
    place:'siloam', conf:'explicit',
    d:'Jesus sends the man to wash in the Pool of Siloam. He goes, washes, and comes back seeing.' },
  { ref:'Luke 19:28–44', t:'Down the Mount of Olives; Jesus weeps over the city',
    place:'olivet', conf:'explicit',
    /* on the road, where the city has come into sight */
    cam:{ section:false, mode:'stand', pos:{W:[803,0,305]}, lookAt:{L:[HOH_X+40,AXIS_Z,2]}, fov:50 },
    d:'Luke puts the acclamation on the way down the Mount of Olives, and the lament where the city comes into view. The road is known to have come over the ridge by Bethphage; the point on it is not known.' },
  { ref:'Matthew 24:1–2; Mark 13:1–2; Luke 21:5–6', t:'\u201cWhat wonderful stones\u201d',
    place:'platform', conf:'court',
    cam:{ section:false, mode:'stand', pos:{W:[-12.5,0,509]}, lookAt:{W:[4,-9,481]}, fov:70 },
    d:'As Jesus leaves the Temple a disciple points out the stones and the buildings. The largest stones known are low in the western wall; which way they were leaving is not said.' },
  { ref:'Matthew 24:3\u201325:46; Mark 13:3–37', t:'On the Mount of Olives, opposite the Temple',
    place:'olivet', conf:'explicit',
    d:'Mark has Jesus sitting on the Mount of Olives opposite the Temple when four of the disciples ask him when its stones will be thrown down.' },
  { ref:'Matthew 26:36–56; Mark 14:32–52; John 18:1–12', t:'The prayer and the arrest at Gethsemane',
    place:'gethsemane', conf:'explicit',
    d:'Matthew and Mark name Gethsemane; John describes a garden across the Kidron. The site shown is the traditional one, at the foot of the Mount of Olives.' },
  { ref:'Matthew 27:11–31; Mark 15:1–20; John 18:28\u201319:16', t:'Before Pilate',
    place:'palace', conf:'disputed',
    d:'The Gospels place the hearing at the governor\u2019s headquarters, the praetorium. Governors are recorded as lodging in Herod\u2019s palace, which many scholars now prefer; an older tradition places the scene at the Antonia.' },
  { ref:'Matthew 27:32–61; Mark 15:21–47; John 19:17–42', t:'The crucifixion and the burial',
    place:'golgotha', conf:'explicit',
    /* from the road, where those who passed by could read the notice */
    cam:{ section:false, mode:'stand', pos:{W:[-332,0,115]}, lookAt:{W:[-392,14.5,111]}, fov:44 },
    d:'All four Gospels name the place of the skull. John adds that it was near the city, that many read the notice on the cross, and that there was a garden there with a new tomb. The site shown is the traditional one, outside the line taken here for the Second Wall. This is how the rock looks from the road.' },
  { ref:'Luke 24:50–53; Acts 1:6–12', t:'The ascension', place:'olivet',
    conf:'explicit',
    cam:{ section:false, mode:'orbit', target:{G:[1010,264,4]}, dist:74, azimuth:96, pitch:0.24, fov:56 },
    d:'Acts has the disciples return from the mount called Olivet, a sabbath day\u2019s journey from Jerusalem. Luke says that he led them out as far as Bethany, on its farther side.' },
];


/* =====================================================================
 *  VIEWPOINTS
 *  Anchors are given either in world meters—{W:[x,y,z]}—or, better,
 *  in the precinct's own cubits—{L:[eastCubits, southCubits, yMeters]}.
 *  Local anchors are resolved through the same transform the geometry
 *  uses, so a camera aimed at "cubit 173 on the axis" is aimed at the
 *  porch doorway however the layout constants are afterwards adjusted.
 *  `azimuth` is the compass bearing from the subject out to the camera:
 *  90 stands due east of it, 180 due south.
 * ===================================================================== */

/* ---- named viewpoints on the dock ---- */
const VIEWS = {
  aerial:{ section:false, mode:'orbit', target:{W:[150,10,245]}, dist:740, azimuth:130, pitch:0.62, fov:50 },
  south :{ section:false, mode:'orbit', target:{W:[GATES.double.at+8,-13,506]}, dist:96, azimuth:174,
           pitch:0.38, fov:60 },
  royal :{ section:false, mode:'stand',  pos:{W:[132,0,464]}, lookAt:{W:[272,9,469]}, fov:72 },
  court :{ section:false, mode:'stand',  pos:{L:[AZ.x0+362,AZ.z0+193,0]},
           lookAt:{L:[AZ.x0+134,AZ.z0+87,38]}, fov:66 },
  altar :{ section:false, mode:'orbit', target:{L:[EW.altarE-16,AXIS_Z,10]}, dist:62, azimuth:58, pitch:0.50, fov:56 },
  holy  :{ section:true, mode:'orbit', target:{L:[HOUSE.hekhal.w+4,AXIS_Z,17]}, dist:80, azimuth:174,
           pitch:0.40, fov:54 },
};

/* ------------------------------------------------------------------ *
 *  WHERE THE PASSAGE GUIDE PUTS YOU
 *
 *  Left to itself the guide orbited the clicked part's bounding box at
 *  1.75 times its longest side. For a compact thing—the altar, the Nicanor
 *  Gate—that is about right. For a long thin one it is useless: Solomon's
 *  Porch is 463 m end to end, so six of these passages flew you 800 m into the
 *  air to look at a hairline down the eastern side, and the Court of the
 *  Gentiles is worse. A porch is a place you stand IN.
 *
 *  So each place gets a viewpoint of its own, and a passage may override it
 *  where the text wants somewhere more particular. `mode:'stand'` takes its eye
 *  height from the floor under `pos`, so only x and z matter there.
 *
 *  `plan` marks the ones the index uses as well; its others are in PLAN_VIEWS.
 * ------------------------------------------------------------------ */
const PLACE_VIEWS = {
  /* INSIDE Solomon's Porch, looking south along it, set a little toward the
     outer row so the court and the Sanctuary show between the columns. */
  solomons: { section:false, mode:'stand', pos:{W:[290.1,0,212.6]},
              lookAt:{W:[286.6,7.5,329.4]}, fov:70 },
  /* standing in the outer court, the Sanctuary across it */
  gentiles: { section:false, mode:'stand', pos:{L:[AZ.x0+238,AZ.z0+235,0]},
              lookAt:{L:[HOH_X+30,AXIS_Z,26]}, fov:70 },
  /* down the nave of the Royal Stoa, where the tables stood */
  royalStoa: VIEWS.royal,
  /* in the Court of the Women, the Nicanor Gate ahead */
  women:    { section:false, mode:'stand', pos:{L:[CW.x0+103,AXIS_Z,0]},
              lookAt:{L:[CW.x0,AXIS_Z,13]}, fov:66 },
  /* close under the Nicanor Gate, from the step below it */
  nicanor:  { section:false, mode:'stand', pos:{L:[CW.x0+72,AXIS_Z,0]},
              lookAt:{L:[CW.x0,AXIS_Z,11]}, fov:62 },
  /* at the soreg on the east, the screen running away and the courts beyond */
  soreg:    { section:false, mode:'stand', pos:{L:[CW.x1+41,CW.z0+33,0]},
              lookAt:{L:[CW.x1+21,CW.z0+107,3.0]}, fov:66 },
  /* on the plaza at the foot of the southern staircase, looking up it */
  southSteps:{ section:false, mode:'stand', pos:{W:[GATES.double.at,0,538]},
               lookAt:{W:[GATES.double.at,8,489]}, fov:66 },
  /* On the street under the western wall, south of Robinson's Arch and looking
     up it: the shops down both sides, the road from the Upper City crossing on
     its own arches a furlong off. The stair over the arch is seen from the
     southwest, across the vaults that carry it. */
  street:   { plan:true, section:false, mode:'stand', pos:{W:[-10.6,0,508]},
              lookAt:{W:[-8.6,-14.5,455]}, fov:66 },
  robinson: { plan:true, section:false, mode:'orbit', target:{W:[-10,-11,470]}, dist:78,
              azimuth:226, pitch:0.22, fov:50 },
  wilson:   { section:false, mode:'stand', pos:{W:[-8.6,0,341]}, lookAt:{W:[-9.4,-9.5,303]}, fov:66 },
  /* PAUL'S OWN VIEW, from the head of the great stair—sixteen and a half
     meters up on the landing, the whole outer court in front of him and the
     Sanctuary off to the right. What he beckoned to. The crowd's view of the
     same stair is the passage note's business; this is the one worth standing
     in. `mode:'stand'` takes the eye height off the landing itself. */
  antonia:  { section:false, mode:'stand', pos:{W:[51.2,0,12.95]},
              lookAt:{L:[AZ.x0+88,AZ.z0+10,15]}, fov:58 },
  /* Into the Holy Place, at the altar of incense. The pitch has to clear the
     courts' walls: only the `sanct` layer is cut by the section plane, so a low
     angle from the south is blocked by the Azarah's masonry and its chambers,
     and you end up looking at the inside of a wall. */
  hekhal:   { section:true, mode:'orbit', target:{L:[HOUSE.hekhal.w+4,AXIS_Z,16]}, dist:62,
              azimuth:174, pitch:0.38, fov:54 },
  /* on the veil, with the house opened up */
  debir:    { section:true, mode:'orbit', target:{L:[HOH_X+4,AXIS_Z,16]}, dist:56,
              azimuth:174, pitch:0.36, fov:52 },

  /* The city and the country. {G:[x,z,h]} is h meters over the ground at x, z:
     the hills are the survey's, and their heights are not written down here. */
  olivet:   { plan:true, section:false, mode:'stand', pos:{W:[850,0,256]},
              lookAt:{L:[HOH_X+40,AXIS_Z,2]}, fov:50 },
  gethsemane:{ plan:true, section:false, mode:'stand', pos:{W:[582,0,128]},
              lookAt:{L:[HOH_X+80,AXIS_Z,0]}, fov:62 },
  kidron:   { plan:true, section:false, mode:'stand', pos:{W:[448,0,330]},
              lookAt:{W:[400,-10,250]}, fov:66 },
  golgotha: { plan:true, section:false, mode:'orbit', target:{G:[-398,107,1]}, dist:50,
              azimuth:85, pitch:0.20, fov:56 },
  roads:    { plan:true, section:false, mode:'stand', pos:{W:[-281,0,-335]},
              lookAt:{W:[-252,25,-232]}, fov:62 },
  walls:    { plan:true, section:false, mode:'orbit', target:{G:[-296,-20,8]}, dist:230,
              azimuth:318, pitch:0.30, fov:54 },
  palace:   { plan:true, section:false, mode:'orbit', target:{G:[-606,505,6]}, dist:330,
              azimuth:238, pitch:0.46, fov:52 },
  xystus:   { plan:true, section:false, mode:'orbit', target:{G:[-140,340,3]}, dist:105,
              azimuth:118, pitch:0.40, fov:54 },
  siloam:   { plan:true, section:false, mode:'orbit', target:{G:[-60,1062,4]}, dist:120,
              azimuth:172, pitch:0.36, fov:56 },
  cloth:    { plan:true, section:false, mode:'orbit', target:{G:[-189,-164,2]}, dist:62,
              azimuth:196, pitch:0.52, fov:54 },
  siloamStreet:{ plan:true, section:false, mode:'orbit', target:{G:[-34,760,4]}, dist:150,
              azimuth:176, pitch:0.42, fov:54 },
  city:     { plan:true, section:false, mode:'orbit', target:{G:[-230,520,6]}, dist:430,
              azimuth:222, pitch:0.52, fov:54 },
};

/* What the index flies to. A passage wants the place where it happened; the index
   wants the thing itself, whole and with something beside it to be measured by,
   so most entries have a view of their own here. `eye` is a point in the air,
   `lookAt` what is in the middle of the picture. */
const PLAN_VIEWS = {
  platform: { section:false, eye:{G:[392,592,14]}, lookAt:{W:[258,-8,452]}, fov:58 },
  square:   { section:false, mode:'orbit', target:{L:[250,250,0]}, dist:330, azimuth:165, pitch:0.98, fov:52 },
  gentiles: { section:false, eye:{W:[258,15,428]}, lookAt:{W:[118,8,250]}, fov:62 },
  solomons: PLACE_VIEWS.solomons,
  royalStoa:VIEWS.royal,
  antonia:  { section:false, eye:{W:[112,13,104]}, lookAt:{W:[38,13,2]}, fov:58 },
  southSteps:VIEWS.south,
  huldah:   { section:false, mode:'stand', pos:{W:[121,0,505]}, lookAt:{W:[108,-5.5,487]}, fov:62 },
  wilson:   PLACE_VIEWS.wilson,
  shushan:  { section:false, eye:{W:[350,9,146]}, lookAt:{W:[305,3,163]}, fov:56 },
  soreg:    { section:false, mode:'stand', pos:{L:[CW.x1-52,CW.z1+29,0]}, lookAt:{L:[CW.x1-84,CW.z1+20,1.9]}, fov:60 },
  chel:     { section:false, eye:{L:[CW.x1+2,CW.z1+26,5.2]}, lookAt:{L:[CW.x0+20,CW.z1+7,3]}, fov:58 },
  women:    { section:false, eye:{L:[CW.x1+22,CW.z1+14,30]}, lookAt:{L:[CW.x0+26,AXIS_Z+6,4]}, fov:58 },
  nicanor:  PLACE_VIEWS.nicanor,
  israel:   { section:false, mode:'stand', pos:{L:[EW.israelE-4,AXIS_Z-44,0]}, lookAt:{L:[EW.templeE+10,AXIS_Z-4,19]}, fov:70 },
  altar:    { section:false, eye:{L:[AZ.x1-9,AZ.z0+20,19]}, lookAt:{L:[EW.altarE-20,AXIS_Z+4,10.5]}, fov:58 },
  sanctuary:{ section:false, eye:{L:[AZ.x1+52,AZ.z1+30,36]}, lookAt:{L:[EW.templeE-14,AXIS_Z,33]}, fov:52 },
  porch:    { section:false, eye:{L:[EW.altarE+12,AXIS_Z-13,24]}, lookAt:{L:[EW.templeE,AXIS_Z-1,29]}, fov:54 },
  hekhal:   { section:true, eye:{L:[HOUSE.hekhal.w+25,AXIS_Z+17,15.4]}, lookAt:{L:[HOUSE.hekhal.w+10,AXIS_Z-2,12.6]}, fov:56 },
  debir:    { section:true, eye:{L:[HOH_X+15,AXIS_Z+22,18.5]}, lookAt:{L:[HOH_X,AXIS_Z-1,12.6]}, fov:58 },
  struthion:{ section:false, eye:{G:[40,-136,17]}, lookAt:{W:[-8,-5,-84]}, fov:58 },
  poolIsrael:{ section:false, eye:{G:[352,-62,30]}, lookAt:{W:[250,-8,10]}, fov:58 },
  eastStair:{ section:false, eye:{W:[368,-3,252]}, lookAt:{W:[309,-9,200]}, fov:58 },
  kidron:   { section:false, eye:{G:[438,610,12]}, lookAt:{W:[400,-34,330]}, fov:58 },
};

/* ---- the structure index in the side panel ---- */
const PLAN_GROUPS = [
  { h:'The platform', items:[
    ['platform','The retaining walls'],['square','The 500-cubit square'],
    ['gentiles','Court of the Gentiles'],['solomons',"Solomon's Porch"],
    ['royalStoa','The Royal Stoa'],['antonia','The Antonia'] ]},
  { h:'Ways in', items:[
    ['southSteps','The southern steps'],['huldah','The Double Gate'],
    ['robinson',"Robinson's Arch"],['wilson',"Wilson's Arch"],
    ['shushan','The Shushan Gate'],['street','The Herodian street'] ]},
  { h:'The sacred precinct', items:[
    ['soreg','The Soreg'],['chel','The Chel'],['women','Court of the Women'],
    ['nicanor','The Nicanor Gate'],['israel','Court of Israel'],
    ['altar','The Altar'] ]},
  { h:'The Sanctuary', items:[
    ['sanctuary','The Sanctuary'],['porch','The Porch & golden vine'],
    ['hekhal','The Holy Place'],['debir','The Holy of Holies'] ]},
  { h:'Water', items:[
    ['struthion','The Struthion Pool'],['poolIsrael','The Pool of Israel'] ]},
  { h:'The city', items:[
    ['city','Houses and lanes'],['walls','The city walls'],['palace',"Herod's Palace"],
    ['xystus','The Xystus'],['cloth','The cloth market'],
    ['siloamStreet','The street to Siloam'],['siloam','The Pool of Siloam'] ]},
  { h:'Outside the walls', items:[
    ['eastStair','The stair at the eastern gate'],['kidron','The Kidron Valley'],
    ['olivet','The Mount of Olives'],['gethsemane','Gethsemane'],
    ['golgotha','Golgotha'],['roads','The roads to the gates'] ]},
];

/* What has a panel and no building of its own: the city, and the country round
   it. `at` is where its label stands, x, z and meters over the ground there.
   Their outlines come with the land (util/photo/jerusalem.py, places), and a
   click that reaches the ground is answered by the one it falls in. */
const PLACES = {
  city:[-300,560,16], walls:[-296,-20,16], palace:[-609,470,20], xystus:[-139,340,9], cloth:[-189,-164,8],
  siloamStreet:[-34,760,12],
  siloam:[-63,1070,8], olivet:[1034,266,10], gethsemane:[556,112,10], golgotha:[-388.6,114.2,10],
  roads:[-262,-330,4],
};

/* ---- the Sources tab ---- */
const SOURCES_HTML = `
<h2 class="sec">What this is built from</h2>
<p>The reconstruction draws primarily on three bodies of evidence. Each component card
names its sources, and the principal choices and uncertainties are summarized below.</p>
<p class="about-links"><a href="https://www.openbible.info/blog/2026/07/clauding-an-interactive-3d-model-of-herods-temple/" target="_blank">Blog post</a> · <a href="https://github.com/openbibleinfo/3D-Temple-Mount/" target="_blank">GitHub</a></p>

<div class="rule"></div>
<h2 class="sec">1 · Mishnah, tractate Middot</h2>
<p>A room-by-room description of the Temple, redacted about <span class="sc">AD</span> 200 and containing
traditions attributed to figures including Rabbi Eliezer ben Jacob and Abba Shaul. It
provides the principal systematic set of dimensions for the courts, levels, altar, and
Sanctuary.</p>
<p>Its limitations include its date, its partly idealized presentation, and its
description of the Mount as a 500-cubit square within the larger Herodian platform.</p>
<span class="cite">Middot 1:1–5:4. Text: Sefaria; trans. after Danby.</span>

<div class="rule"></div>
<h2 class="sec">2 · Josephus</h2>
<p>Josephus was a first-century eyewitness and priest. <i>Jewish War</i> 5.184–247
describes the complex; <i>Antiquities</i> 15.380–425 describes Herod's rebuilding. He is
the principal literary source for the outer porticoes, the Royal Stoa, and the Antonia.</p>
<p>His descriptions also serve rhetorical purposes, and some of his dimensions for the
Sanctuary and altar are larger than those in Middot. Both sets appear in the relevant
component cards.</p>
<span class="cite">War 5.184–247; Antiquities 15.380–425; 20.219–221.</span>

<div class="rule"></div>
<h2 class="sec">3 · The excavations</h2>
<p>Charles Warren's shafts and tunnels of 1867–70 mapped buried walls and the arches
named after him and Wilson. Benjamin Mazar's ten seasons
south and west of the Mount (1968–78) uncovered the Herodian street, the shops, the
collapse of <span class="sc">AD</span> 70, Robinson's Arch, the southern staircase and the Huldah gates. Later
work by Ben-Dov, and Reich and Billig, continued it.</p>
<p>Leen Ritmeyer, who worked as an architectural draftsman on Mazar's excavation,
published a reconstruction based on surviving masonry. This reconstruction follows his
proposal for the position and 4.2° alignment of a pre-Herodian 500-cubit square.</p>
<span class="cite">B. Mazar, <i>The Mountain of the Lord</i> (1975); Ritmeyer,
<i>The Quest</i> (2006).</span>

<div class="rule"></div>
<h2 class="sec">4 · The ground</h2>
<p>The hills are those of the Survey of Palestine's maps of Jerusalem, sheets of 1925 and
1945, taken back to about <span class="sc">AD</span> 30 near the walls, where rock levels
and excavated pavements are known. Where those sheets end, and for the far skyline, they
come from public elevation data.</p>
<p>The dirt roads, field walls, groves, and gardens outside the city are drawn from what
Josephus and the Gospels say was there. Their lines and planting are conjectural. Farther
out each road takes the easiest way to the town it led to.</p>
<span class="cite">Josephus, War 5.57, 5.107. Farther hills: Terrain Tiles on AWS; SRTM and GMTED2010
terrain data courtesy of the U.S. Geological Survey; ETOPO1, NOAA.</span>

<div class="rule"></div>
<h2 class="sec">Reconstruction choices</h2>
<table class="dims">
  <tr><th>Question</th><th>Taken as</th></tr>
  <tr><td>Cubit</td><td>52.5 cm</td></tr>
  <tr><td>Altar</td><td>Middot, 32 c²</td></tr>
  <tr><td>Sanctuary body</td><td>Middot, 70 c</td></tr>
  <tr><td>Porch opening</td><td>Middot, 40 × 20 c</td></tr>
  <tr><td>Outer veil hangs</td><td>at the Hekhal doors</td></tr>
  <tr><td>Ascent to the courts</td><td>Middot, 12 steps</td></tr>
  <tr><td>Soreg height</td><td>Middot, 10 handbreadths</td></tr>
  <tr><td>Nicanor Gate's doors</td><td>23 c, between Middot's 20 and Josephus's 40</td></tr>
  <tr><td>Royal Stoa bay</td><td>estimated from Josephus's column count, 6.6 m</td></tr>
</table>

<div class="rule"></div>
<h2 class="sec">Uncertainties</h2>
<p><b>Location of the Sanctuary.</b> This reconstruction follows Ritmeyer's proposal that
the Holy of Holies stood over es-Sakhra, the rock beneath the Dome of the Rock. Other
proposals include:</p>
<ul>
  <li><b>Kaufman's northern siting</b>—about 100 m north of the Dome, near the small
      Dome of the Spirits.</li>
  <li><b>Sagiv's southern siting</b>—south of the Dome, toward al-Aqsa, argued from
      subsurface survey.</li>
</ul>
<p><b>Column spacing in the Royal Stoa.</b> Josephus gives 162 columns in four rows but
no interval. The spacing is estimated by distributing them along the reconstructed
length of the hall; shorter reconstructions produce narrower bays.</p>
<p><b>The Pool of Israel.</b> Proposed dates include the Herodian, Hadrianic, and Umayyad
periods. Josephus does not mention it. He does name the Struthion Pool.</p>
<p><b>The four columns on the Sanctuary front.</b> Josephus says pillars flanked the
gate but not how many. Four are supported by post-destruction depictions on Bar Kokhba
coins and synagogue reliefs.</p>
<p><b>The way up to the rooms over the inner gates.</b> The Mishnah and Josephus describe
the rooms but not how they were reached. The walk along the walls of the courts, its four
stairs, and the stairs to the women's gallery are conjectural.</p>
<p><b>The ramp to the Triple Gate</b> and the corner bays where two colonnades meet are
conjectural because their exact forms are not preserved.</p>
<p><b>Decorative details.</b> Capitals, moldings, coffering, paving patterns, and the form
of the golden vine draw on comparable Herodian material at Masada, Herodium, the Cave
of Machpelah, and fragments recovered by the Temple Mount Sifting Project. They are not
preserved <i>in situ</i> on the Mount.</p>
<p><b>The surrounding city.</b> The walls, the towers beside Herod's palace, the Pool of
Siloam, and the street that climbs from it follow Josephus and the excavations. The palace
buildings, the Xystus, and every house and lane are conjectural: they stand for a city that
was there and whose plan is not known. A switch on the View tab takes the city away.</p>
<p><b>Traditional sites.</b> Gethsemane and Golgotha are shown where tradition has kept them.
The Gospels do not say exactly where either was. The rock of Golgotha and the northern half of
its quarry follow what has been measured under the church; the southern half is conjectural.</p>

<div class="rule"></div>
<h2 class="sec">Date</h2>
<p>The model is set about <b><span class="sc">AD</span> 30</b>, on a morning in the middle of
April, about the time of Passover, some three hours after sunrise. The barley is ripe and the grass on
the hills is drying. Building had been under way since 19 <span class="sc">BC</span> and was
not finished until <span class="sc">AD</span> 63—"forty and six years" of it already done when John's Gospel
records the remark. Seven years after completion the Romans burned it, on the ninth of
Ab, <span class="sc">AD</span> 70. The Temple buildings and porticoes were destroyed; substantial
retaining walls and buried structures survived.</p>
<span class="cite">John 2:20; Josephus, Ant. 20.219; War 6.249–266.</span>
`;
