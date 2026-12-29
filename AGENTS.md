# AGENTS.md—technical notes for working on this model

`README.md` says what this is and what it is built from. This file is what you need in order to **change** it without breaking it.

---

## 1. The build

`src/` holds two programs that share `10-math.js` and `40-data.js`.

- **The page** is `01-shell.html`, `10`, `40`, `61` to `66` and `70`. `build.sh` **concatenates them into a single `<script>`** and a single `<style>`. There are no modules, no bundler, no imports.
- **The builder** is `10`, `20`, `30`, `40`, `50` and `55`. It does not run in the page. What is in `data/` was made from it, by scripts that are not in this repository. Here it serves the checks in `util/`.

[util/WEB.md](util/WEB.md) is the note on the renderer. Read it before changing that.

| changed | run |
|---|---|
| `01`, `61`–`66`, `70`, or the words of a panel | `./build.sh` |
| a dimension in `40`, `50` or `55` | nothing here: the stones in `data/` would not follow |

`20-textures.js` and the baking at the end of `30-geom.js` belong to the renderer the page had before, and the checks still load them. The options `uv`, `uStart`, `ao` and `grad` that the builder's calls carry were for that one too.

Consequences:

- **One shared global scope.** Every top-level `const`/`function` is visible to every later file, and names must not collide. `40-data.js` cannot use anything from `50-*`; `50-*` may use everything from `40-*`. The two programs never meet, but a name in `40` is in both.
- **A constant is worked out where it stands.** One in `40-data.js` that uses `LEV.house` has to come after the line that sets it, or it is NaN and nothing says so.
- **Never edit `index.html` or `data/`.** They are generated.
- No `import`/`export`, no top-level `await`.
- Keep the sources plain ASCII-safe text. A NUL byte makes the built file "binary" to `grep`, which then silently reports zero matches.

`build.sh` runs `node --check` on every JS file, so a syntax error fails the build rather than shipping.

## 2. Two coordinate frames

**World.** Meters. `+X` east, `+Y` up, `+Z` south. `y = 0` is the esplanade, taken as 738 m on the survey's datum. `+X` runs 9.71° north of the map's east, so neither axis is a compass direction. The platform is the irregular quadrilateral `PLAT.NW/NE/SE/SW`; `PLAT_RING` is wound so that "inside" is to the right of every edge, which `outsidePlatform()` relies on.

**Precinct-local.** The sacred enclosure is set out on the pre-Herodian 500-cubit square, which is parallel to the *eastern* wall and therefore skewed **4.223°** (`PRECINCT_ROT`) from everything Herodian. Origin `SQ_NW`, local `+X` east, `+Z` south, distances written `cu(<cubits>)` so every number can be checked against Middot.

```js
inPrecinct(B, () => { /* build in local meters, cu() from cubits */ });
precinctToWorld(xCubits, zCubits) -> [worldX, worldZ]
```

Anything inside the soreg must be built inside `inPrecinct` and expressed in cubits. Hardcoded world meters there will be 4° out.

**A cubit inside the courts is counted from the feature it belongs to, never from the square.** `cu(AZ.x0+88)`, `cu(EW.templeE+3)`, `AXIS_Z`—not `cu(150)`, `cu(176)`, `162.5`. The courts were moved 38 cubits east and 20 south, onto Ritmeyer's margins (250 south, 213 east, 115 north, 100 west, each from the Azarah), and thirty bare numbers and a dozen camera anchors would have stayed behind. To move them again, change `MARGIN_W` and `MARGIN_N` and nothing else. The proof is a diff of two builds: every piece inside the Soreg shifts by one vector, and nothing outside it moves but the Shushan Gate and its stair, which are set out from the Sanctuary's axis (`SHUSHAN_Z`, 88 m north of it) and would have to be put back at the Golden Gate.

**Where the western gates are is measured, and the figures are to the CENTER of each.** Meters north of the southwest corner: Robinson's Arch 19.5 (Warren: its stump *begins* at 39 ft and is 50 wide, so 12 m is its edge), Barclay's 80 (about 270 ft), Wilson's Arch 182 (600 ft), Warren's Gate 234 (26 ft south of the Ablution Gate). Before setting anything out from a survey figure, find out which part of the thing it was measured to: the survey's 330 and 300 feet for the two Huldah gates are to their near sides, and read as centers they would set the gates twelve meters too far apart. The Shushan Gate is at the Golden Gate, where Ritmeyer puts it and where the old gateposts and the arch of 1969 are; others put it on the Sanctuary's axis, 88 m farther south.

## 2a. The address bar

`viewQuery()` in `70-app.js` stringifies the whole view—camera, fov, the rail's open page, the passage or structure it is on, and every switch—and `stepURL()` writes it with `replaceState`. **It is debounced, not per-frame:** the string is built at most every 150 ms and written only once it has stopped changing for 400, so a drag or a flight writes exactly once, when it lands. The string is its own change detector, so nothing else has to remember to mark the URL dirty. Nothing is written until the boot flight settles, so arriving and touching nothing leaves the bar clean.

Inflating is an **order**, not a list, and `boot()` follows it: interface and tab, then the place (`passage` / `go` / `view`), then the switches over the top of it—because `goToKey` turns layers on for where it is going and a shared link has to be able to say otherwise—then the camera last. `?view=`, `?plain=1`, `?ui=none` and `?t=` are still accepted; they are never emitted. `?passage=` is a place in the list, so a new passage is added at the end and none is ever moved.

Gestures are **one** handler with a map of live pointers, and the count decides: one is a drag, two are pinch-plus-pan. Two handler pairs on the same canvas is what made a pinch throw the view most of a right angle—the second finger's `pointerdown` overwrote the drag's anchor, and the first finger's next move read as a drag of the whole distance between them.

## 3. Layers and the section plane

Every piece carries a layer, from the builder's call to the page. `Stage.set()` switches them.

| layer | shown when | cut by the section plane |
|---|---|---|
| `base` | always | no |
| `roofs` | roofs toggle | no |
| `city` | terrain toggle: the town, and with it the whole country | no |
| `sanct` | always | **yes** |
| `interior` | only when sectioned | no |
| `section` | only when sectioned: the cut faces |—|
| `people`, `overlay`, `grid` | their toggles; drawn by `65-life.js` | no |
| `nodraw` | never drawn |—|

The `sanct` / `interior` split is deliberate:

- **`sanct` is the fabric of the Sanctuary**—shell, floors, ceilings, paneling, veils, the facade columns. Enclosed by the shell, so invisible from outside anyway; the section plane cuts it, which is what opens the building up.
- **`interior` is the furniture**—menorah, table of the Presence, incense altar, their flames. Never cut, or the menorah (which stood on the *south*) would be sliced away with the wall it stands against. Hidden unless sectioned.

`nodraw` gives a part a pickable volume with no geometry—the Kidron Valley is a label and a panel over a hillside. The places outside the walls have no part at all: `PLACES` in `40-data.js` gives each a point on the ground, or a line.

The knife is vertical, through the Temple's axis, normal `V_SOUTH`, and stops at `CUT_FLOOR`, a hand over the floor of the house: what lies south of it and above that is not drawn. `setSection()` sets it.

## 4. Invariants

These are the rules the model depends on. Breaking one produces a specific, recognizable defect.

**Winding matters for what is drawn as the builder made it**: the figures, the lampstand, the table and the incense altar. The stones find out for themselves which side of them is out. `quad`/`tri` take an explicit shading normal, which keeps the lighting correct and therefore *hides* the mistake: the surface still shades plausibly, it is just the wrong side being drawn. In this right-handed frame with **+Z south**, intuition from +Z-north work is inverted, so derive it rather than guess:

```
cross(b - a, c - a) · (direction the face should point)  >  0
```

`poly()` reverses its ring for this reason (a `+X`-then-`+Z` ring yields a *downward* normal); `cyl()` reverses its side quads and both caps; `ringStairs()` emits treads tangential-then-radial.

**A primitive that takes an `axis` needs the winding flipped for one of them.** `arch()` and `archSpandrel()` both walk their angles in increasing order, and their sweep parameter runs along `+x` for `axis:'x'` but along `+z` for `axis:'z'`—which reverses the sense of the identical vertex ordering. `archSpandrel` derives it; `arch` did not, so for four years every arch on the x axis—the causeways, Robinson's great arch, the Huldah vaults—was built **inside out**. It drew its far face where the near face should be, showed the extrados when you looked up into the barrel and the intrados when you looked at it from outside, and lit the soffit like a surface facing the sky. **This is what a "paper arch" is**, and it hides almost perfectly head-on: an annulus is an annulus from either side and a barrel still reads as a barrel, so a shot taken square on to a bay looks mended. Judge an arch from an oblique camera or you are not judging it at all. Two arcades' worth of spandrels were built chasing the symptom.

**The near plane is a multiplier on every surface in the scene.** Depth resolution at distance `z` goes as `z²/(near · 2^24)`, so near must be as far out as the view allows. It is a fortieth of the orbit radius or a fifth of the eye's height over what is beneath it, whichever is less: a fortieth of the radius alone is 3.5 m for a viewpoint standing on the pavement with its pivot a hundred meters down a colonnade, and that cuts the floor away at your feet. **Judge a flicker against `near`, not against the geometry, before going looking for coincident faces.** Real coincidences still have to be fixed—see the Court of the Women, whose corner courts used to lay their paving 6 cm over the court's own floor instead of the court's floor being cut round them.

**Two surfaces that INTERSECT cannot be fixed by precision.** The hillside ran straight through the Pool of Israel a meter under the rim; where two nearly parallel planes cross, the seam is a band, not a line. The pools, the ditch and the passages are dug out of the ground they lie in, and `groundLevel` does the same for the analytic hills that the tests run on.

**Give a building one pair of end faces and clamp everything to them.** Several slightly different extents—`run+2`, `run+3`, `to+1`—will not all fall inside the end walls, and the surplus cantilevers into the air. The Royal Stoa computes `xE`/`xW` once; every element spans exactly between them.

**`gableRoof` has separate `overhang` (eaves) and `overhangEnd` (gable ends).** One value for both pushes the ends past the end walls. It also emits a soffit and eaves fascia—without an underside a roof is two single-sided planes and you see through it from below.

**Anything riding on an arcade derives its supports from its own line.** The vaults under Robinson's stair spring from the line of the steps minus the ring's rise; interpolating the two separately gives them different gradients and the steps pass through the arches. Past the last vault the flight is carried solid. `ROBINSON` sets the arch, the pier, the landing and both flights out once, because the masonry, `robinsonFloorAt()` and the street underneath all need them, and `flight()` lays any run of steps that lies on something sloping, with its parapets.

**And it has to clear the EXTRADOS, not the intrados.** The rise a deck must allow for is `span/2 + thick`, plus whatever its own soffit hangs below its walking line. Robinson's landing sat a meter under the intrados crown, which is two and a half meters under the extrados where the ring leaves the pier, so the flight began inside the arch that carries it; `ROBINSON.landing` is solved for by walking the flight and taking the highest start any station demands. The causeway rings still rise through their roadway slabs, which is why those slabs are the **full width of the arcade**—one `W`, used by ring, spandrel, piers, embankment and deck. A slab narrower than its arcade leaves a strip of ring standing outside it.

**Everything outside the courts is set out from the wall's FACE, not from `CT`.** `CT` is the center line, and the courts' wall is six cubits thick, so a flight measured from `CT` buries its top half in the masonry: the twelve steps of the Chel arrived at the face only half-way up, and every one of the eleven gates opened a cubit and a half above the last tread anyone could stand on. `CT_FACE` is the half-thickness; the steps, the Chel terrace, the Soreg and `groundHeightAt`'s model of all three are measured from it. **If you add anything outside the courts and it looks a step too low, this is why.**

**A stepped terrace round a rectangle is built as rings, not as four flights.** Four flights each made wide enough to reach the corners run *through* each other where they meet—two sets of treads at different heights crossing at right angles, which showed as a little staircase to nowhere at all four corners of the Chel. Concentric rings mitre. Each ring reaches back over the one below, as `stairs` does, or the risers show gaps.

**Anything built against the courts' wall stands behind its inner face.** The Chamber of the Hearth, set out from the center line, reached three cubits into the wall and filled the upper half of the middle northern gateway with blind masonry—which is why one door of the three had stonework over it that the others did not, and the doors behind it were only half visible. Middot 1:5 names that gate the Gate of the Chamber of the Hearth, so the chamber does belong there; it belongs *behind* it. It is a hall now, open to that gate and with a door of its own on the court, which are the two gates Middot 1:7 gives it. The six other chambers stand between the towers of the gates: one on each side used to stand across the steps of the westernmost gate.

**A colonnade steps round an opening; it does not stand in it.** The Court of the Women's gallery ran the length of the court with its gates in the middle of that length, and a column landed square in each doorway. It is four lengths now, each from a gate's tower to a corner court, set out from the wall's face. Any regularly spaced run—columns, posts, pilasters, trumpet chests—needs the same test against whatever it passes.

**A gate that is a way THROUGH gets a gatehouse, and the porch steps round it.** The road from the Upper City crossed on Wilson's Arch and arrived level with the esplanade, so it is the western counterpart of the Shushan Gate and now has a gatehouse rather than a hole in the head wall—but **lintelled, not vaulted**. The one western gate whose head survives is Barclay's, a fifty-ton monolith, so the west side is lintelled; the arch over it is a relieving arch, because sixteen cubits of clear span is more than one stone should carry in bending. `full` on a gate cuts the head wall through to its head and leaves the gatehouse to dress its own opening, and `buildPortico` now drops any column that lands in a `full` gateway—one stood square in the middle of the Wilson's Arch road.

**The passage guide needs a viewpoint per place, not a bounding box.** `goToKey` orbits the clicked part at 1.75× its longest side, which is right for the altar and useless for anything long: Solomon's Porch is 463 m end to end, so six passages flew you 800 m up to look at a hairline down the eastern side. Each place has an entry in `PLACE_VIEWS`, and a passage may carry its own `cam` where the text wants somewhere more particular—the widow at the trumpet chests, Mark 11:11 wide because looking round at everything is the point. `PLAN_VIEWS` does the same for the Plan index, for what the box shows badly: a room, a lattice, the front of the house. Two traps: a porch is a place you stand IN, so `mode:'stand'` and let the floor set the eye height; and a sectioned view of the Sanctuary needs enough PITCH to clear the courts' walls, because only the `sanct` layer is cut, so a low angle from the south puts you inside the Azarah's masonry looking at the back of it.

**A passage gets a camera, not a cage.** `gotoPassage` used to `select()` the place as well, which drew a wireframe box round it—round a 463 m porch, while you were standing inside it. The camera is the answer to where a passage happened. The plan index still boxes what you pick there, which is what a pick is for, but not while the eye is inside the box, and not while the interface is hidden.

**Conveying a height means looking UP it.** The temptation's pinnacle went through three cameras before it read. Down from the parapet, the near field is the Stoa's own roof and the valley floor 45 m below reads as flat ground with nothing to measure it against. From out over the Kidron looking up, the whole thing is in one frame: wall out of the valley, clerestory on top of it, the Sanctuary's gold beyond.

**A rail belongs on the open side only.** The landing at the head of the great stair was railed on three, which fenced a man into a pen and shut the colonnade roof off from the stair that exists to reach it. Its north edge is the curtain and its east edge is the roof.

**A flight of stairs needs a landing wherever it turns or arrives.** Robinson's two flights meet at right angles on the pier; the Triple Gate's ramp arrives on a platform at the threshold. Without them the flights abut in mid-air and the gate opens onto nothing.

**Wall runs are carried half a thickness past corners**, and `wallOpen` caps its segment ends. Built exactly corner-to-corner with open ends, you see through the corner into the fill. This applies to the retaining walls, the court walls, the Court of the Women's chambers, and the porticoes (`capEnds`).

**The retaining walls' pilaster order sits above the esplanade**, at the height of the interior colonnade, so that from outside the two read at one level. Below it the wall is the plain massive ashlar the excavations show. Two things it needs to get right, and both were wrong before: the projection is a shallow applied order (Hebron's is a hand's breadth or two), because anything deeper reads as a free rib with a shadow down each side; and it steps round the gates, from `HEAD_OPENINGS`, or a shaft lands in the middle of an opening and stands in the gateway. `WALLS.head` is the thickness it is applied to—the back wall of the colonnade, not the retaining wall.

**A gate whose head is taller than the wall above the pavement cannot have anything sitting on it.** The Shushan Gate was given forty cubits of clear height in a wall that stands sixteen meters over the esplanade, so its arch, its lintel band and its cornice all floated. It is an arched gatehouse now: `h` is the height to the crown, it springs at `h - w/2`, and the whole thing is built inside a `full` opening—one that `wallOpen` cuts clean through to the head, which the gatehouse then fills, vault and all. A `full` gate has no `h` in `buildPortico`, so every piece of reveal furniture there must be skipped for it or the dimensions taken from `g.h` are NaN.

**An arcade is a wall with holes in it, and the spandrel is the wall.** Bare rings are a row of thin ribs with daylight over every haunch: however solid the ring, the arches read as cut paper because nothing above them is closed. Wilson's arcade had this. `archSpandrel()` fills from the ring's outer edge up to whatever the arcade carries.

**A gate that leads straight through is not given the dark backdrop.** (The Shushan Gate's leaves are shut: Middot 1:3 names no use of it but the red heifer's.) Head-wall gates get a `shadow` panel behind the reveal so a gate into a tunnel does not show the colonnade through it. Wilson's causeway arrives level with the pavement, so `through:true` skips it and you see out of the opening from either side.

**Anything carried on fill is built in segments, each reaching the ground under it.** One box from a single sampled height hangs in the air wherever the ground falls away from where it was sampled. This applies to the Herodian street, the southern plaza's scarp, the street east of the Triple Gate and the Pool of Israel's coping—every one of them had the fault, and it is the single most repeated mistake in this model.

**One function says where the street is, and it is a line through measured levels.** `STREET.levels` in `40-data.js` holds the heights that are known, by meters north of the southwest corner, and `streetLevelAt(z)` joins them: 22.9 m below the esplanade at Robinson's Arch, 20.4 at Barclay's Gate, 15.6 at Wilson's Arch (presumed), 13.9 by Warren's. The ground beside it, Robinson's stair, the shops and the steps in front of the gates all ask that function; it stands above `rawGround` in the file because the ground is asked for while the file is still loading. The two gates do not take their level from it: each has a measured `sill` of its own, three and four meters over the pavement, and what is derived is the way up. `STRIP` is that way, one strip of floor between the street and the wall cut into runs, and `buildStreet` and `westStreetFloorAt()` both read it.

**A door hangs on its threshold.** The Azarah stands ten cubits over the Chel outside it, so its gateways cannot read as twenty cubits from both faces—they are twenty from the threshold you cross, and ten above the floor inside. Hanging the leaves at the Azarah level instead makes the arithmetic agree from within and costs more than it buys: the doors then stand five meters up at the head of the flight and stop looking like doors at all. They stay on the threshold; the flight is behind them, starting at the inner face so the gateway itself is level under the leaves.

**The ground function knows nothing it is not told.** `groundHeightAt()` models the terrain, the platform, the courts and the southern steps; a deck carried on arches fifteen meters over a valley is none of those, so walking out along it dropped you through onto the valley floor. `causewayDeckAt()` covers Wilson's, and wins only where it is actually above the ground—which is what ends it where the hill has risen to meet it. `eastStairFloorAt()` does the same for the stair at the eastern gate.

**`groundHeightAt()` is the model of the ground, and it is not the geometry.** Anything built that a visitor can stand on has to be told to it separately, and four things were not: the Sanctuary floor (six cubits over the Court of the Priests, so the house was a solid block you were held outside of), the twelve steps at the porch, the altar—which put you *inside* thirty-two cubits of stone rather than on it—and its ramp. The crowd placement reads the same function, which is why priests stood buried in the altar to the chest; where a figure must avoid a solid, the placement has to reject and retry, because the floor function will happily report the top of it. The page has the same answers as a grid of one meter, and tests its standing viewpoints against it.

**The pilaster order stops at the Antonia.** It is applied to the head wall—the back of the colonnade—and where the fortress stands there is no colonnade and no head wall. Run blind across the northwest corner, its lower ten meters were buried in the scarped rock and the shaft tops and capitals stood out of the ledge in a row, like broken columns growing out of the stone.

**The Antonia joins the Temple at ROOF level, not at the pavement.** Three things say so. The sockets cut for the northern colonnade's roof beams are still in the Antonia's rockscarp at the northwest corner of the Mount, so that colonnade ran along the FRONT of the scarp and its roof died into the fortress—which forbids the fortress standing out in the corner of the court. War 2.12 has the festival cohort "over the cloisters of the temple", so the roofs were the guard's station, and War 5.243-244's "passages down to them both" lead onto them. And Acts 21:40 needs Paul sixteen meters up in the open, not behind a screen of columns in shadow. Two flights down the middle aisles of the colonnades satisfied the preposition in Josephus and nothing else: from out in the court the stair was a dark diagonal behind the outer row, visible only to whoever was already inside the portico. What replaces them is one great stair climbing in the open at the angle where the two colonnades meet, and two posterns at eave level.

**The fortress is set out on the north wall's line, not on the world axes.** `ANTONIA` is expressed in the northern colonnade's own frame—`s` along the wall, `d` inward—and `buildAntonia` works inside `frameAlong(B, PLAT.NW, PLAT.NE)`. The north wall runs 4.7° off the x axis, which over the fortress's 122 m is ten meters of drift: an axis-aligned block either buried ten meters of the colonnade's depth at one end or left a ten-meter gap at the other. `N_FRAME` carries `toW`/`toL` for the places that still need world coordinates—the part's pick point, the Struthion, the walk floor.

**A colonnade roof that is stood on cannot be a 22° gable.** The porticoes rose 3.2 m from eave to ridge over a half-depth of 7.9 m, so a door at the eaves opened underneath the roof rather than onto it. 1.6 m now—a low pitch you can walk, which is also what War 2.12 and the Antonia's posterns need.

**A gable that backs onto a wall needs `back`.** It lets that half of the roof fall only a little, to a gutter along the wall, and the eastern porch has it. Falling to the level of the eaves there left a trench over a meter deep behind the wall for the length of the porch, a ruled black line from above, and buried the head of the Shushan gatehouse in the slope. The other two colonnades keep the full fall, because the Antonia's posterns open onto their roofs at the level of the eaves. All three end just inside the wall (`at`): made as long as the slope toward the court, this one came out through the wall's outer face and ran along the whole crown as a ledge.

**`headFrom` exists because the scarp is a back wall.** Along the Antonia the platform builds no head wall of its own: the fortress's south front is the northern colonnade's rear, which is what the beam sockets are cut into. The crowning pilaster order stops in the same place, for the same reason.

**The great stair carries a floor; the roof beyond it does not.** `groundHeightAt` knows nothing about how high the eye already is, so claiming the colonnade roof there would strand you on top of it instead of letting you walk inside the colonnade. The landing at the stair's head—4.6 by 8.4 m at 16.5 m, the place Paul spoke from—is walk floor; stepping east onto the roof proper is not.

**A door at a level the walk floor does not know is a hole in the ground.** The Antonia's two posterns are upper-floor doors, six meters above the fortress's own paving, and there was nothing behind them: you climbed the great stair, stepped through the dark and fell to the courtyard. `ANT_GALLERY` is the rampart backing the south curtain, carrying a walk at the level of the doors—which a curtain forty cubits high wants anyway—and `antoniaFloorAt` returns it, plus the thresholds through the curtain **at the two doors only**. Given to the whole 122 m of curtain, walking north into it anywhere lifted you sixteen meters.

**A walk floor over a stair has to be bounded at BOTH ends.** `antoniaFloorAt` tested each flight by its distance from the head alone, so the flight went on rising past its own top step and cut a trench along the aisle line clean across the rock terrace—through the postern the stair comes out of.

**Nothing coplanar, ever.** Robinson's pier was exactly as deep as the arch it carries, so the two presented the same faces down both sides of the west haunch and the whole thing flickered between them; it is longer than the arch is wide now, as the pier was found. The lintel over a head-wall gate sat exactly at the foot of the wall above it, with the same result. When two solids meet, make one of them overshoot.

**A roof that lands on a wall head must bury itself in it.** The Royal Stoa's aisle roofs were exactly as thick as the drop from the wall head, so the wall's top face and the roof's top face were the same plane over a strip 1.7 m wide and 274 m long, and the gray flickered against the ashlar down the whole outer edge. The same fault put the exedra's ceiling level with the aisle roofs, fighting them across two meters at the east end. Roofs are thicker than the drop now, and the exedra's ceiling sits a shade below.

**There is no bridge over the Kidron.** Parah 3:6 has a *kevesh*, a ramp, "arches above arches", for the red heifer, and it was built here once as a viaduct 384 m long and 65 m high. No remains of one are known, and Josephus mentions none. What stands at the gate is a stair on arches along the wall. The idea is Ritmeyer's, from the arch that was found; the design is our own and is meant to stay so, not a copy of the drawing on his site: up from the south, over the place where the arch was seen, three flights of low steps, on one row of seven vaults like the stair over Robinson's Arch, which is what is known of Herod's stairs here. Two staggered tiers, after the Mishnah's words about the heifer's ramp, were built once and given up. `EAST_STAIR` sets it out once, in the gate's own frame; the masonry, `eastStairFloorAt()`, the level place at its foot and the road from there follow it.

**A viaduct arrives somewhere, and each pier takes its footing from the ground under ITSELF.** Taken from the ground under the arch beside it, every pier on a slope was founded wrong.

**Every arch ring needs its spandrel.** The Huldah gates were still bare rings with daylight over each haunch between the ring and the molding above—the same paper-arch fault the arcades had, in the one place a pilgrim actually stood. `archSpandrel` up to the crown.

**Some of the immersion pools are inside the gates' architecture.** The Ritmeyers restore a bathhouse between the two southern gates, and it is built, with its pool sunk in the floor. The great miqweh Baruch and Reich describe directly before the Triple Gate is a different matter: it is older than the gate, and lay under the paving in AD 30.

**A roof's EDGE can be the coplanar face, not its top.** The exedra's ceiling was R+2 wide, which put its eastern edge exactly in the plane of the Stoa's end wall's outer face—gray roof against stone wall down a strip the width of the nave—so the foot of the clerestory read gray from some angles and stone from others. Look for vertical coincidences as well as horizontal ones.

**An arch ring is not a gate, and a dark panel is not a way in.** The southern gates are openings through the whole wall. `huldahBay()` gives a bay's measures and `huldahPassage()` the way behind it: a vestibule of two bays with a dome to each (`as:'sail'`), which is what survives in the Double Gate, then the aisles climbing north under the platform to the dark. Everything that has to make room reads those two: the bands of the retaining wall (`WALL_OPENINGS`), the hillside under them, the floor one can stand on, and `under()` in the page, which lets the eye below the pavement there and nowhere else.

**Modifier keys come off the EVENT, never off their own keyup.** Ctrl with an arrow can hand focus to the browser or the window manager, and then the keyup for Control never arrives—`'control'` stayed in `S.keys` for good, and left and right strafed for ever after with no way to turn. `syncMods` reads `e.ctrlKey`/ `e.shiftKey` on every keyboard event, so every event corrects the state.

**The loading screen is bright, because the model is.** A dark boot matched the panels and then handed you a sunlit hillside, which read as the lights coming on.

**Crown = springing + half the span.** The vaulted rooms sprang at 3.6 m with a 6.4 m span, so their crowns rose 0.9 m above the paving of the landing over them and came through the surface you walk on. Check the crown against whatever the vault is under, not the springing.

**The southern approach is set out once, in `SOUTH`, from the two gates and Mazar's 65.5 m stair.** One paved way runs along the foot of the wall at the level of both sills; the stair, the two buildings, the Triple Gate's landing and ramp, the plaza, the shops at the west end and the way round the corner to the western street are all given there, and the builder, `southFloorAt()`, `rawGround` and the crowd read the same numbers. Move a gate in `GATES` and all of it follows. The last riser of the stair is the edge of the way: a way that overhung the top treads left a step of two-thirds of a meter at the head of the flight.

**Reader-facing text says what the model IS, not how it got there.** No "an earlier version…", no accounts of what was removed and why. Those belong in the code comments and in this file, where a maintainer needs them. The panels and the About tab are for someone who wants to know about the Temple.

**A paving BOX's `y` is its underside, not the level you stand on.** The plaza is placed at `plaza-1.5` and is 1.5 m thick, so its surface is `plaza`. Taken from the box's `y`, a building was sunk a meter and a half into the paving and the pool in it disappeared.

**Corners need a quoin, at both levels.** The retaining wall runs overlap at the corners but the CROWN does not—each colonnade's head wall stops at its own end, so the outside corner was a square notch with daylight through the joint. Below, the runs overshot by half a thickness plus a margin and the corner read as an outdent. A quoin set out on the bearing of the wall running into the corner covers the joint at both levels and stands a little proud of both faces, which is what the surviving Herodian corners do.

**Two coplanar faces need not be two materials.** The gate jambs were built at exactly the courts' wall thickness and the Nicanor dividing wall exactly three cubits past it—both flush, both the same `ashlarFine`, and both flickered, because the two surfaces carry different `uv` phase and shading even when the material matches. Jambs stand proud, the dividing wall runs half a meter past.

**An accidental screen is not a wall.** The Stoa's east end wall was built in two bands with the exedra's chord left open between them, so there was a sixteen-meter hole through the building's east face—invisible only because Solomon's Porch's gable-backed head wall stood in front of it. Lowering the colonnade roofs to a walkable pitch uncovered it. **If a change to one building reveals a hole in another, the hole was already there**; find what was hiding it before assuming you made it.

**A recessed apse opens INTO the hall.** The exedra's curve ran the wrong way, bulging west with its chord against the end face, which made the recess open eastward out of the building. Deepest point against the end wall, chord a radius into the nave, and short returns closing what is left behind the curve.

**A dark panel behind a gate says the gate runs into a tunnel.** Barclay's and Warren's do; Robinson's does not—its stair climbs to a gate at the level of the esplanade, so it is a way through and you should see the porch from the stair and the valley from the porch. Panelled dark it was a black hole that flashed in and out of view as you moved past it. And a gate below the esplanade is an opening in the retaining wall itself: `WALL_OPENINGS` lists them, the wall's bands are built round them, and the gate lines the passage, so the dark is several meters in and not a panel hung on the face. Barclay's and Warren's are lined with leaning jambs (`as:'jamb'`, with `lean` for the wall's batter) under one stone each (`as:'monolith'`), and both come out to the leaning face; set back to the plumb line, they left a slit one could see through down either side.

**Two buildings cannot both have the same corner.** The western colonnade ran from six meters north of the southwest corner, and the Royal Stoa is 37.6 m deep along the whole south wall—so the colonnade's southern 32 m stood INSIDE the Stoa, two sets of columns interleaved, and one of them planted in the road at the head of Robinson's stair. The colonnade starts at 41 now. But the **crown** still runs across the corner (`headFrom`), because it is the platform's edge and Robinson's gate is in it, and the Stoa's west end wall is pierced to let that gate through: it stood four meters inside the crown and the way in ran into blind masonry.

**A column half buried in something is a column in the wrong place.** `noCols` ranges drop them. The landing at the head of the Antonia's great stair had one sliced down its middle by the landing's east face.

**Where the scarp fronts the court it is faced, not bare.** War 5.239 has the rock "covered from its foundation with smooth pieces of stone", and Ritmeyer's section of what survives is rock with Herodian stones above it. Left as the raw `rock` material, the Antonia's south front was the one stretch of the court's edge with no masonry on it—130 m of smooth rock where every other side has drafted ashlar. Only the south face: the other three stand over open ground outside the platform, where the scarp is the scarp.

**Every movement is about a thing that is seen.** `Stage.point()` reads the depth of the last picture under the cursor. The wheel and the pinch go toward that place (`zoomAt`), a drag turns round it (`turnAbout`), and a slide keeps it under the hand. All of it was once about the pivot, which hangs in the air where nobody can see it, and no point could be got to. `S.target` and `S.dist` only follow, for the scale, the labels, the near plane and the address. The last steps toward a wall do not shrink to nothing (`LEAST`), or it could not be passed, and that is also how one goes in at the Double Gate and up its steps: `under()` keeps the eye at the height of a head over the stairs, and where the passage ends in the dark `settle()` lifts the eye out, so that one arrives in the court standing. `basisOf()` gives the direction to the LEFT first; taken for the right, it once slid the view against the hand.

**A closed door is shut.** The inner gates' leaves were 0.45 of the opening each, leaving half a meter of daylight down the center of every one, and what showed through was whatever happened to stand behind—the court at one gate, a chamber wall at another, a different stone at a third.

**A hollow box that is seen from above needs its top.** The Antonia's rock stands proud of the curtain on three sides—War 5.239 puts a wall "three cubits high" at the rim of the rock with the building filling the rest—so that walk is in view; `skip:'T'` made it a hole straight into the box. On the SOUTH there is no walk at all: the colonnade's roof has to reach the fortress wall. The corner towers are inset far enough that none oversails the rock; at 15 m square on the corners they hung a meter out over the scarp, and are 24 cubits now.

**Spandrel fill is sliced round the ring, not up in equal heights.** Sliced by height, the step left under the crown is wider than the ring is thick, and daylight shows through it. Each slice starts at its own foot, where the intrados is widest, so no fill ever intrudes into the passage.

**Josephus's heights are measured from where he says, not from the top of the last thing.** The Antonia's rock is fifty cubits above the ground at its foot, not above the esplanade; the fortress floor is twenty cubits over the pavement; and the four towers are measured from that floor, so a fifty-cubit tower stands ten cubits over the forty-cubit curtain. Stacked tower-on-curtain the southeastern tower reached ninety cubits and thirty meters over the Sanctuary, which makes nonsense of a tower built so the Temple "might be viewed" from it.

**A way up has to arrive somewhere, and so does the street it arrives on.** The Triple Gate's ramp came down over open hillside: the paved apron stopped nine meters short of its foot. The street now runs east along the wall to the southeast angle, where the road from the City of David arrived. Because the ground falls about 28 m over that run, its retaining face is built **in segments each reaching down to the ground actually beneath it**—one box from a single sampled height hangs in the air at the far end, which is the same mistake moved along the wall.

**A pool's rim has to clear the HIGHEST ground its coping touches.** Taken from the center, the Struthion sat below the slope at one end and the terrain sheet cut across the basin and swallowed it. The rim is the maximum over the footprint, with a rock skirt beneath the coping walk on the sides where the ground falls away.

**The retaining wall's courses diminish as it rises**, because Herod's masons put the great stones at the bottom: about 2.4 m at the foot, 1.8 m in the middle, 1.2 m for the top 7 m. Each band is a separate `B.wall` run in the builder. Two things it needs: the cuts fall at -7.2 and -21.6 because those are whole courses in **both** bands meeting there, or a stone is left sliced through at the join; and `wall()` takes **`batter0` as well as `batter`**, or every band starts back at full thickness and the lean comes out as a flight of steps down the face.

**A gatehouse stands on the ground.** `gatehouse()` builds each one as a tower on both sides of its wall, solid up to the walk, with the room above that. A block sized from its own `top` alone floats above the wall wherever the wall is lower. Its doors are sized from the opening they hang in, not from a default.

**A room that can be seen needs a way in that can be seen.** The rooms over the ten inner gates had none. `WALK`, `GATEHOUSES`, `WALL_STAIRS` and `WALK_FLIGHT` in `55-build-temple.js` set the whole way up out once: a stair inside the court against the wall, the walk on the wall's head, a door at the level of the walk in each end of every room. The stairs stand in the only clear lengths there are—in the Azarah between the easternmost gate and the dividing wall, in the Court of the Women against the outer wall of the two eastern corner courts—so look at them again if a gate moves. The Mishnah has an upper room over one gate (Middot 1:5) and Josephus gives all of them rooms "built like towers" (*War* 5.203). Neither says how they were reached, and the panels say so.

**The courts' walls stop at the walk, and the walk owns every top.** The walls, the stairs and the towers' ground floors are built with `top:false`. `wallWalk()` lays the paving over the rectangles it is given and runs one parapet round the outline of them all. A tower goes in `over`, so that the parapet dies into it; the head of a stair goes in `gaps`, so that the parapet opens there. A wall given a top of its own is coplanar with the walk.

**Where two colonnades meet, the corner needs closing.** `buildCornerBay` closes the northeast. At the two southern corners the Royal Stoa's own end walls do it. At the northwest neither colonnade needs a cross-wall: the Antonia's rock closes both below, and the fortress's south front—which their roofs run into—closes them above. Everywhere else a colonnade gets one at each end (`capEnds`), or you can look along it from outside.

**A basin sunk into a solid slab is invisible.** The plaza is one box, so the ritual baths sit in a raised coping with the water a hand's breadth above the pavement. The two reservoirs are in open terrain and are sunk properly.

**Anything abutting the altar meets the face at the height it arrives at.** The altar steps inward as it rises (32 → 30 → 28 → 26 cubits), so the ramp's head lands on the ledge at the top of the 28-cubit course, center + 14 cubits.

**One ground query, `groundHeightAt(x,z)`,** in `55-build-temple.js`, used by the crowd placement and by the grid that the page stands its visitors on. It knows nothing of walls and columns: the crowd keeps out of `B.shafts`.

## 5. What was learned about the look

How each of these is done now is in `62-surfaces.js` and [util/WEB.md](util/WEB.md); why is here.

**A stone is never uniform, and the variation must not repeat.** Every tile has its own tone, hue and dirt. When a texture carried them the same arrangement of light and dark stones came round every 8 m over a 300 m court, and the eye reads the arrangement long before it reads the stone.

**Land is divided and plants come up; neither is tiled.** Cells round scattered points make a honeycomb, one bush to a square of a grid is a grid, and a noise with one size to it is camouflage. All three were here, round the city and on the bare hills, and each could be seen at once from the air.

**What stands near must also stand far.** Grass and barley are drawn in rings about the eye, each twice as wide as the last (`grassV`). With one ring of sixteen meters a field was smooth yellow paint, and looked like a drift of sand, until one stood in it. What is painted under them has patches of every size and no lines: evenly spaced ones read as the tracks of a tractor.

**Dirt is a claim about the past.** It collects where the sky does not reach and rain does not wash: the feet of walls, inside corners, under cornices. It belongs on what is old and workaday. The Sanctuary and its courts get next to none: the building was about fifty years old in AD 30, and Josephus says a stranger approaching had to look away from the light off it.

**Gold has to be lit as a conductor or it reads as yellow paint.** Its highlight takes the metal's color and not the light's. It scatters almost nothing; the color comes back out of the mirror. What it mirrors has a lower half, darker and warmer than the sky. And it must not sit at the value of the stone beside it: deep amber in shade, unbearable in the mirror direction.

**And a gilded wall is a few hundred sheets, not one mirror.** What says metal is that each plate catches the light differently, so each leans its own way, by a degree or so, near and far alike.

**The fire is laid over the picture.** `PUFFS` in `55-build-temple.js` says where; each puff faces the eye and lives by the clock alone. A flame carries some of its own cover, or it turns pink against a blue sky, and a puff fades out before its rim, or the smoke is a heap of discs.

## 6. Viewpoints

`VIEWS{}` are the named viewpoints on the dock; `PLACE_VIEWS{}` gives one to each structure. Anchors are `{W:[x,y,z]}` in world meters or—preferably—`{L:[eastCubits, southCubits, yMeters]}` in precinct cubits, resolved through the same transform the geometry uses—or `{G:[x,z,h]}`, `h` meters over the hillside there. A spec is an orbit (`target`, `dist`, `pitch`, `azimuth`), or `mode:'stand'`, or simply `eye` and `lookAt`. `azimuth` is the compass bearing **from the subject out to the camera** (90 = due east of it). All three are in `40-data.js`.

`PASSAGES` in `40-data.js` is the passage guide. Each entry names a `place`, a key from the structure index or from `PLACES`, and is framed by that place's viewpoint unless it carries a `cam` of its own. `conf` is the point of the list and is never omitted: `explicit`, `probable`, `court`, `disputed`.

`resolveView()` only carries `section` when the spec states the key.

The Azarah is 98 × 71 m inside a 21 m wall whose gatehouses reach 27.8 m, and 29.1 at the two with a stair head on the roof, so any camera far enough back to frame the altar or the Sanctuary is outside it and has to look over it. To see a point at height `y0` over an obstacle `H` high standing `d` meters from the subject, from horizontal distance `D`, the camera must be more than `(H - y0) * D / d - (targetY - y0)` above the target.

Two sightlines to know: from due **east** every line to the altar passes through the Nicanor gatehouse, so the altar view comes in over the **northeast**; and standing at the inner edge of Solomon's Porch puts you in 19 m of its shadow.

## 7. Verification

`node util/verify.js`—about fifty checks, non-zero exit on failure. **Run it after any change to `40-data.js`.** It re-derives the wall lengths, that the square's corners lie on the eastern wall, Middot 2:1's ordering of the margins, Middot 4:6/4:7/5:1 closing, the level stack, the Shushan Gate standing 88 m north of the Sanctuary's axis, plus buffer sanity (no non-finite floats, no out-of-range indices) and per-layer triangle counts. `verify-wall-joints.js`, `verify-gate-joints.js` and `verify-people.js` check for doubled faces at the corners and in the southern gates, and that the crowd is where it may be.

It runs the sources in a `vm` context with `document.createElement` stubbed to throw, so the geometry builder can never touch the DOM. One-off profiling scripts can follow the same pattern; see how `util/verify.js` exposes internals via `globalThis.__X`.

## 8. Captures and diagnosis

For anything localized, **`?cam=ex,ey,ez,tx,ty,tz`** puts the eye and target exactly, with no curated framing, and cropping in on the result settles questions that guesswork does not. `?t=<seconds>` pins the animation clock so a moving thing can be captured reproducibly. `?go=<key>` flies to any Plan entry, but its framing is generic and knows nothing about sightlines.

Sampling actual pixel values beats eyeballing a downscaled image.

`node util/probe.js x0 x1 y0 y1 z0 z1` answers the other half of the question: **what stands in this box, and which line built it.** It runs the builder in the same `vm` `util/verify.js` uses, wraps every `Builder` emitter to record the world bounding box of the vertices that call produced, and takes the callsite off a stack trace—the sources are concatenated into one script, so the vm's line number is mapped back to `file:line`. Only the outermost emitter in a nest is recorded, so a `box` is not buried under its own quads.

Use it on a **hole**. A gap in the model is geometry that is absent, which no screenshot can name and no amount of turning the camera will identify; asking what occupies the volume and getting three lines of terrain back says exactly how wide the hole is and which two things failed to meet. It found both arms of the slot over Robinson's gate—a 1.9 m alley between the Royal Stoa's west end wall and the colonnade's crown, and 3.4 m of missing crown between `headFrom` and the southwest quoin—in one call each, after screenshots had only established that something was wrong somewhere near the corner. Run it again afterwards on the same box: the fix is proved when the void has something in it.

## 9. Cost

About 1.4 million faces reach the page: some 750,000 stones of the platform, half as many large faces for the distance, and the town. A view draws 0.7 to 2 million triangles in two or three hundred groups, and `Stage.cost` has the figures of the last picture. `data/` is about 24 MB, of which 18 are needed before the first picture and the rest comes while one is already looking.

**Prefer build-time cost to frame cost.** Everything here is static, so an answer that can be computed once should be. The light is the model of this: it does more for the picture than anything else and costs nothing to draw.

**Prefer frame cost to starting cost, up to a point.** Building the shaders is most of the wait before the first picture ([util/WEB.md](util/WEB.md)).

## 10. Adding a structure

A new one needs its stones in `data/`, and those cannot be made from this repository.

## 11. Interface constraints

- **American English throughout**—panels, comments and docs alike: color, meter, center, curb, mold, story, gray, metric ton. `curb` is also a `waterBasin()` option name, so it stays consistent both ways.
- **One typeface, no serif, no all-caps.** Everything is the single sans stack; there is no monospace and no serif in the stylesheet. The display role is that same stack at weight 600 with slightly negative tracking (`--display`); hierarchy comes from weight, size and color, never `text-transform`. Numeric columns line up with `font-variant-numeric: tabular-nums`, not with a mono font.
- **The interface starts hidden and `H` brings it up** (`body.uiHidden`), leaving only the model and a faint `#uiShow` control; `?ui=1` starts with it up, `?ui=none` takes away the way back. Labels are suppressed with it, since `#pins` is chrome.
- **Picking is off while the interface is hidden.** `pick()` returns early on `!S.ui`, and `setUI(false)` clears the selection. The panel a click answers into is chrome and goes with the interface, so all a click could otherwise do is put a wireframe box round something and leave it there with no way to read it or dismiss it. A link that goes to a place with the interface hidden draws no box either.
- **The arrows are movement keys, not list keys.** They are read from `S.keys` by `stepOrbit` (swing round what is in the middle of the screen, raise and lower the eye, and with `Ctrl` held, go in and out as the wheel does, or slide sideways). They step the passage guide only where it is on screen to be stepped—the interface up—which is what `arrowsNavigate()` decides. The velocity eases over about a tenth of a second, and the stepper bails out during a flight; an arrow pressed while navigating cancels the flight, as a drag does.
- **The dock holds Reset and Hide, not viewpoints.** The six named viewpoints it used to carry duplicated the passage guide and the Plan index. `VIEWS` is still there and still reachable through `?view=`, `bReset` and the Plan.
- **The film is applied to the sky as well as the stones**, or the horizon becomes a seam.
- **Touch is the common case, and a phone has no hover and no keyboard.** The interface starts hidden and `H` brings it back—and there is no `H` on a phone, so `#uiShow` is the only way in and cannot be a faint chip at a third opacity. A `@media (pointer:coarse)` block makes it opaque and full size, drops the keyboard hints that mean nothing there, and gives every tappable thing 44 px, which is the smallest target a finger hits reliably. The toggles, tabs, dock, close buttons and label pins were all laid out for a mouse and none of them reached it.
- **Below 700 px the rail is not a panel, it is a sheet with three heights.** Docked at `44vh` with the info card taking another `38vh` above it, the two of them left a strip of model between them and the phone was mostly interface. The rail now sits on the bottom edge at one of three detents—`peek`, which is exactly the measured head and is where it rests; `d-half`; and `d-full` at `92vh`—dragged by `.grab` and snapped to the nearest on release, or stepped by tapping the handle. A tab raises a sheet that is down and the tab already open puts it back, which is why there is no longer a button to summon the panel: at peek the tabs are always on screen. The info card takes the same three heights and `body.sheetInfo` hides the rail while it is up, so there is one panel and never a split; it arrives at half because the card is answering a question about something you are looking at. `--peek` is measured at runtime and written back to the element—the resting height IS the head, and CSS cannot transition to `auto`. The dock gives up the bottom edge for this and goes to the top corner opposite the title, where it is icon-only already.
- **THERE IS ONE CAMERA AND IT ORBITS. Walking was cut.** It was feet on W A S D, gravity, and an eye locked to `floorAt`—good for debugging and a trap on a touch screen, where the feet are keys a phone has not got, all a finger could do standing on the pavement was turn on the spot, and the double tap it takes to try for more is the browser's own page zoom: it magnifies the whole canvas and no gesture inside it undoes that. Gone with it: `S.mode` and every branch on it, `stepWalk`, the dock's mode segment, the crosshair, `W` and `O`, and the `walk=1` parameter—never published, so nothing accommodates it; `?cam=` is the eye and the aim, which was all it ever added to.
- **The pinch goes where the wheel goes**, through `zoomAt`, toward what lies between the fingers when they come down, and on through walls.
- **`mode:'stand'` is a viewpoint, not a mode.** It means an eye ON THE PAVEMENT at a visitor's height (`STAND_EYE`, 1.62 m over `floorAt`), given as a place to stand and a thing to look at; `resolveView` returns the ordinary orbit camera with the pivot put down the line of sight. Half the guide's viewpoints are of this kind. With the eye within 3.2 m of a floor or the ground (`standing()`), a drag or an arrow turns the head and the feet stay, since turning round something a hundred meters off would sweep one through the walls. Higher up it goes round what was taken hold of.
- **`Ctrl` changes what the sideways arrows do:** with it they slide the view sideways instead of swinging round, and `Ctrl` with up and down goes in and out instead of pitching.
- Dual light/dark theme at token level, `:focus-visible` outlines, and `prefers-reduced-motion` honored for both CSS transitions and camera flights.
- The Royal Stoa's ridge roof is terracotta (`roofTile`) against the gray `roof` of the aisles and colonnades.
- The town is on what is known of its plan, and goes with the terrain toggle. `SHOW_CITY_BUILDINGS` in `50-build-mount.js` is an older set of blocks, and stays off.

## 12. Sourcing decisions already settled

**The Babylonian veil hangs before the Hekhal's golden doors, not across the porch opening.** Josephus, *War* 5.208 and 5.211–212: the outer gate "had no doors, for it represented the universal visibility of heaven"; the inner house "had golden doors… but **before these doors** there was a veil of equal largeness with the doors." The porch archway is open—no doors, no curtain—and the veil is eleven cubits further in. The two veils a cubit apart before the Holy of Holies are separate and separately attested (Yoma 5:1, Middot 4:7's *traksin*); keep both.

**The hundred cubits of height are measured from the Court of the Priests**, not the Sanctuary floor—Middot 4:6 counts the six-cubit foundation as the first of them. The apex is 60.9 m above the esplanade.

**The four columns on the facade are gilded and full height.** Josephus says the front was "covered all over with plates of gold," so a stone-colored order there would contradict him; legibility comes from relief and deep flutes instead.

**The altar follows Middot** (32 cubits square, 10 high), not Josephus's 50 × 50 × 15. Both figures appear in the panel.

**The Nicanor doors are 23 cubits high, which is neither source's figure.** Josephus has doors of forty in a gate of fifty (*War* 5.204) and Middot 2:3 makes the doorways twenty. The room over the gateway is entered from the walk, and 23 is what that leaves. All three figures are in the panel.

**Wall corners need one top surface.** Extending both perpendicular runs over
the same corner closes the masonry but duplicates its top. Cycles showed six
black patches at the courts' four outer corners and two dividing-wall joins.
The north/south runs own the outer corners; east/west walls butt against their
inner faces. The taller Nicanor wall owns the dividing joins. Chamber walls
follow the same rule. On the courts' own walls that one surface is the paving
of the walk. `node util/verify-wall-joints.js` checks 22 junctions for
exactly one surface. Fill beneath a paved roadway must similarly end inside
the slab, not at its walking surface (Wilson's causeway).

**Adjacent gate bays each own half their shared pier.** The Huldah jambs,
arch rings, and spandrels stop at their bay boundaries. Wider surrounds plus
a separate center pier duplicated their front surfaces, making a black line
between dark entrances. `node util/verify-gate-joints.js` checks 24 points on
the Double and Triple Gates for exactly one stone face.

## 13. Deliberately not done

- **No collision, but for the ground.** The camera passes through walls. Often useful for inspection, but it is an absence, not a feature. The eye is kept over the hillside and over the pavement of the platform (`under()` in `66-stage.js`), since beneath either there is nothing to see.
- **Labels have no depth test.** Mitigated by dropping any label further than about 2.1× the orbit distance; a distant one can still float over near geometry.
- **The hour does not change.** The light between the stones is worked out for one morning, and a slider would need as much data again for every hour.
- **The rival sitings of the Sanctuary** (Kaufman's northern, Sagiv's southern) are described in the Sources tab but not modeled; doing so needs their published coordinates.
- **The Pool of Israel is drawn but contested**—Herodian, Hadrianic c. AD 130, or Umayyad, and Josephus never mentions it. It is the least secure thing here and its panel says so.

## Character style decision (2026-09-08)

The user chose the early blank-faced, wooden-style procedural people after
rejecting the realistic face and scanned-character costume experiments.
Keep faces without eyeballs; retain the crowd's inner-court restrictions.
