# The browser model

`index.html` draws the reconstruction with WebGL 2, no library, and nothing
fetched from another site. What it draws, the stones, the hills and their light, comes
ready made in `data/`.

Two things make it possible. The page is given **one flat tile to a stone** and four numbers,
and a shader draws the joint, the margin and the boss from how far a point is
from the tile's edges. And the light that is slow to follow, from the sky and
from one stone to the next, is **worked out beforehand** at the corners of every
tile. The sun and its shadows are added as the picture is drawn. That is why the
hour is fixed, at half past eight on a morning in the middle of April.

## Making it

`./build.sh` puts `src/` together into `index.html` in two seconds. `data/tag` is a digest
of the data and goes into the page, so that no browser pairs a new page with old stones.

`data/` is about 24 MB: `far` (the whole place as it looks from a
distance, which is enough for the first picture), `near` (every stone of the
platform, fetched while one is already looking), `land`, `sky` and `head`.

## How a picture is made

`src/66-stage.js` runs the show, `64-site.js` draws the stones, `63-country.js`
the ground and what grows, `65-life.js` the figures and the fire,
`62-surfaces.js` has every material, and `61-store.js` unpacks.

- **Three levels of stone.** 0 is every stone, near the eye; 1 the same stones
  run together into large faces, whose joints the shader puts back; 2 the town.
  Each cell of 96 m chooses for itself.
- **Three shadow maps.** The platform and the town are drawn once. The third
  follows the eye and holds the leaves and the figures as well.
- **A picture that moves is drawn once**, at as many pixels as there is time for
  (`PACE`). **One at rest is drawn sixteen times**, each a fraction of a pixel to
  one side, and averaged. After that nothing is drawn at all but the fire and its
  smoke, which are laid over the finished picture, so a page left open costs next
  to nothing.
- **The pace is learned.** `listen` finds the clock's beat, and `pace` gives up
  pixels, then distant plants and stones, until the beat is kept. If giving them up
  does not help they are given back, and the pace is borne as it is.
- **The eye adjusts.** A small copy of the picture is read back when it is ready
  (`meter`). Under a roof the eye opens by up to two and a half stops, and where
  the light there is blue, as it is in all open shade, it is balanced part of the
  way back (`judge`). The sky is drawn with no alpha so that the meter can leave
  it out.
- **The film** is a table of three dimensions. It makes
  greens stronger, so the plants' colors are kept grayish.
- **The gold** mirrors the court as it was seen once from its middle (`look`), and
  not the sky alone.
- **Water** is dark and mirrors the sky, so that a pool is navy, and along its foot
  it mirrors whatever stands round it (`still`): over the Pool of Israel, the
  platform's north wall. That is made bluer than it is, or the pool turns brown.
  The picture of the court is for what stands in the court: given to the water as
  well, it laid the front of the Temple on a pool that lies behind a wall from it.
- **Paving in the town** (`flag`) comes as whole floors, and the shader lays the
  slabs: rows along the longer edge, no two slabs of a length, and one row to a
  step. Without them
  the terrace at Siloam looked like sand.

## Before changing it

**A stone must be a parallelogram or a trapezoid.** That is what a tile can say:
a corner, two edges, and how long the far edge is against the near one. Anything
else is split into triangles, and the shader draws a joint down the split. So
domes are paraboloids, whose panels are parallelograms; stones cut on a slant are
parted with plumb joints; the parapet of a stair is laid of
raking blocks and not of level courses cut away.

**A face is drawn from one side.** The bake finds which side of each tile is out
and turns the rest. Living rock is a shell and cannot be judged that way: its
tiles carry a mark (the last of the four numbers at 1), go in groups of their own,
and are drawn into the shadow map from both sides.

**A shaft is narrow, but it is not small.** The town's small faces are left out from
a few hundred meters on. A colonnade without its shafts is a black hole.

**Sizes that are fixed:** 128 skins, 16,383 tiles in one draw (a phone may have
only 16-bit indices), 96 m to a cell.

**The ground is finer where rock is cut.** The land is a grid of 2 m, which cannot
hold a quarry face. Where the quarry, the press and the ditch are cut, the rock is laid as
tiles, and the grid is let down out of the way beneath them. The same goes for the
passages behind the southern gates.

**A shape that is not laid in tiles counts from its own corner.** The stones' lattice
begins at x -300, and the rock of Golgotha stands west of that: written on the lattice it
was missing from the page. `layRounds` in `64-site.js` gives each such mesh an origin, and
`roundMesh` in `61-store.js` counts from it.

**A bush stands where a sum on whole numbers puts it, and the map says how thick they
grow there.** The sum is done in three places that have to agree: for the bushes painted
on the ground, for their pictures (`bush` and `large` in `63-country.js`) and for the
leafy ones near the eye (`gather`). There are two to a cell of three meters, each anywhere
in it. One to a cell, kept off its edges, was a grid that one could see from the air.

**The ground is two sheets, and no line shows between them.** The survey's square is
3.2 km across with a height every 2 m. Round it lies a wider one, 12.8 km across with a
height every 16 m: the 1945 map's contours, and open elevation data where that
sheet ends. One shader draws both. The square used to stop at a noise with no bushes in
it, and from any height that was a ruled line across the hills. What keeps it out:

- The same rules say what grows on both (`hills.over` lends them the wider sheet), and
  along the edge each map starts from what the square has there.
- The heights of the square run over into the wider sheet's within its last 70 m.
- A road is carried 24 m past the edge, and the wider sheet takes it on in the same
  direction. There it is told as how far off it runs and on which side, or at 32 m to a
  point it would come out as a row of beads.
- Bushes, their pictures, the leafy ones, the trees and their shadows are worked out by one
  sum on both sides (`GLSL_PAST`; `thick` and `lone` in the class have it again). Trees
  within a kilometer of the square are real ones. Those farther out are painted.
- Past the wider sheet the ring has the same soil and scrub in it (`farF`), brought to the
  sheet's tone by looking straight down on the seam. If a color changes in `landF`, look
  there again.
- Where two sizes of patch meet, or the two sheets, their edges are never quite the same
  line, and a dash of sky showed through. Every patch has a hem now, which hangs down its
  four sides and is painted like the ground above it, and the wider sheet dips under the
  square (`landV`). To look for such holes, paint the sky magenta in `skyF` and count what
  is magenta below the skyline.

**The land is straw and stone, and only its bushes are green.** A yellow-olive film on
the soil, under blue haze, reads as a meadow from any distance. The colors in `landF` were
set beside the pictures of the bare hills at one scale: soil at
a hue of about 84 degrees in Lab, pale stones in backs a pace or two across, as many as
the map says, and dead thorn under the scrub.

**A tile of noise comes round, and from the air one sees it do so.** The ground's middle
sizes are read through `loose` in `63-country.js`, which lays the tile over itself
somewhere else wherever a slow wave says. Read straight, one of them repeated every 31 m,
and every barley field had the same blotches in it.

**Shaders are most of the wait.** A large fragment shader takes a second to build,
and the driver builds it again for each layout of corners (`FORMS`) and each kind
of target. So a program names the kinds of surface it meets (`HAS`) and leaves the
others out, all of them are asked for at once and warmed with real layouts, and
everything is drawn multisampled. Heavy JavaScript runs ten times slower while the
driver is building.

**Say what every number is when it goes out of range.** `sqrt` of less than
nothing, `pow` of a negative, `smoothstep` with its ends the wrong way round: each
driver has its own answer, and one of them is a black stone in Safari. `mix` past
a triangle's edge is out of range too, since a pixel's middle may lie outside it.

**The sky is drawn before the depth is cleared**, because the skyline is ninety
kilometers off and the ground is not.

**No backticks in a shader's comments.** The shaders are template literals.

## Checking it

`node util/verify.js`, `verify-wall-joints.js`, `verify-gate-joints.js` and
`verify-people.js` test the builder. What only a picture shows needs a picture:
after a change to the masonry go through all the entries of the Plan index and
look at each one. Most faults here were found that way and none of them by a
test: a slit beneath a lintel, a stair with a hole in its parapet, a gate with a
plate of darkness hung on it.

WebGL reports its errors in the browser's console and nowhere else.

It was tried in Edge on a desktop and at the size of a phone, in Firefox, and in
WebKit, Safari's engine, where every view was also read back and searched for
undefined numbers. It has not been tried on an iPhone or a Mac.
