# Herod's Temple Mount

[Live demo](https://www.openbible.info/labs/3d-temple-mount/) · [Blog post](https://www.openbible.info/blog/2026/07/clauding-an-interactive-3d-model-of-herods-temple/)

This README is mostly AI-generated, as is all the code. It's designed mostly for bot consumption rather than human consumption.

This project is an interactive, textured 3D model of the Temple Mount in Jerusalem circa AD 30, the setting of many New Testament events involving Jesus and Paul before its destruction in AD 70. It runs in a browser with no libraries, server, or network connection, and draws the Temple and the city around it stone by stone.

![Aerial overview of the Temple Mount reconstruction](img/temple-overview.jpg)

*HTML/WebGL renderer.*

![Matching overview rendered in Blender](img/temple-overview-blender.jpg)

*Blender Cycles renderer, using the same camera and sun position.*

Open `index.html` to run the model. It needs the `data/` folder beside it, and the two can be opened from disk or placed on any static host. It needs a browser with WebGL 2, which every current one has, and loads 24 MB of data (18 where the host compresses it), of which the first picture waits for three quarters. To publish it, copy `index.html` and `data/` and nothing else.

The model's dimensions draw on the Mishnah tractate *Middot*, Josephus, excavation reports, and stated reconstruction choices. Where the sources disagree, as they do on the altar, gate heights, and width of the Sanctuary, the relevant panel identifies the selected source and notes the variant. `node util/verify.js` checks about fifty geometric relationships and exits with a nonzero status if any check fails.

This is a reconstruction, not a survey, and there have been no excavations under the Haram esh-Sharif. Large parts of the model therefore represent an interpretation of texts that were not written as construction documents. The About tab identifies those areas and explains the choices made.

## What it's built from

| Part of the complex | Source followed |
|---|---|
| Inner sacred precinct—courts, levels, altar, Sanctuary | Mishnah, *Middot* 1:1–5:4 |
| Outer colonnades, Royal Stoa, Antonia | Josephus, *War* 5.184–247; *Ant.* 15.380–425 |
| Retaining walls, gates, streets, staircases, ritual baths | Temple Mount excavations: Warren 1867–70, B. Mazar 1968–78, Ben-Dov, Reich & Billig |
| Position and 4.2° skew of the sacred precinct | Ritmeyer's identification of the pre-Herodian 500-cubit square, and his margins within it |
| Position of the Shushan Gate | The Golden Gate, as Ritmeyer places it; the traditional reading of *Middot* 2:4 puts it on the Sanctuary's axis, about 88 m farther south |
| Pilaster order on the retaining walls | Herod's surviving enclosure over the Cave of the Patriarchs, Hebron |
| Rooms over the inner gates | Mishnah, *Middot* 1:5 and *Tamid* 1:1; Josephus, *War* 5.203 |
| Stair at the eastern gate | This model's own design, from the arch seen before the Golden Gate in 1969, Ritmeyer's proposal of a stair there, and the vaults of the stair at Robinson's Arch |
| Four columns on the Sanctuary front | Josephus, plus the Bar Kokhba coins and synagogue reliefs |
| The hills | The Survey of Palestine's sheets of 1925 and 1945, taken back to AD 30 near the walls where rock levels and pavements are known |
| The city's walls, palaces, streets and pools | Josephus, *War* 5.136–183, and what has been dug of each |
| Gardens, field walls and roads outside the walls | Josephus, *War* 5.57 and 5.107, the Gospels, and the tombs that lined the roads; their lines and planting are conjectural |

The cubit used throughout is the royal cubit of 52.5 cm.

## What's modeled

The platform is four retaining walls in Herodian ashlar with drafted margins and flat bosses, crowned by a pilaster order, enclosing a paved esplanade of about 34.7 acres. Double colonnades of monolithic marble columns twenty-five cubits high line the northern, eastern and western sides; Solomon's Porch occupies the eastern colonnade.

The Royal Stoa occupies the southern side. It is a basilica the length of the wall, with 162 Corinthian columns in four rows, the fourth engaged in the wall itself; two aisles flanking a nave half again as wide; a clerestory pierced in every bay; and a terracotta ridge roof.

There are eight entrances, each based on distinct evidence. The southern staircase is thirty steps with alternating deep and shallow treads, matching the 65.5 m stretch excavated by Mazar, with the ritual baths cut below it. The Double Gate opens from its upper landing. The Triple Gate has a dedicated ramp that descends to the street running east along the wall to the southeast angle. West of the stairs a narrow street climbs along the foot of the wall over a row of shops, from the pavement under the western wall to the level of both gates. Robinson's Arch comprises the great arch crossing the street to its pier, a stepped street descending from that pier over seven additional arches to the pavement, and a final flight climbing to a gate into the Royal Stoa. The other entrances are Wilson's causeway from the Upper City; Barclay's and Warren's gates in the western wall; the Shushan Gate, an arched and barrel-vaulted gatehouse reached by a stair along the outside of the wall on seven vaults; and the Tadi Gate on the north, which Middot says went unused.

The sacred precinct has the soreg and its warning inscriptions; the chel and its twelve steps, which wrap the courts as concentric rings and arrive level with every threshold; the ten gate towers, each with a room over its gateway, and the way up to them, which no source describes, by four stairs inside the courts and a walk along the top of the walls; the Court of the Women with four corner chambers, a gallery along its north and south sides and thirteen trumpet-shaped chests; the Nicanor Gate and the fifteen semicircular steps; the Court of Israel and the duchan; the Court of the Priests and its chambers; the altar of burnt offering with its ramp; the slaughtering floor with its rings, tables and pillars; and the laver.

The Sanctuary is a hundred cubits in each dimension. A gilded front carries four columns and the golden vine; the porch stands open, with no doors; the Hekhal has gold-plated doors with the Babylonian veil hanging before them. Inside are the menorah, the table of the Presence and the altar of incense, and behind two veils the empty Holy of Holies. Thirty-eight cells in three stories are visible when the building is sectioned.

![Aerial view of the sacred precinct, its courts, altar and Sanctuary](img/temple-center.jpg)

*HTML/WebGL renderer.*

![Matching view of the sacred precinct rendered in Blender](img/temple-center-blender.jpg)

*Blender Cycles renderer, using the same camera and sun position.*

The surrounding model includes the Antonia on its scarped rock at the northwest, aligned with the Temple's north wall. Josephus places the fortress at the junction of the northern and western porticoes and records passages to both. Ritmeyer interprets surviving beam sockets in the rockscarp as evidence for the northern portico. The reconstruction uses a roof-level connection consistent with those sources; the precise form of the access is not preserved. On its open sides the rock stands over a ditch.

Around the Mount are the Struthion Pool and the Pool of Israel, the Herodian street and its shops, and the hills at their surveyed heights: the Kidron and Tyropoeon valleys, the western hill, and the Mount of Olives. The city stands on what is known of its plan, with its two walls, Herod's palace and towers, the Hasmonean palace, the stepped street and the Pool of Siloam. The 5,000 or so houses between them are inferred from the few that have been excavated. Each has a door that can be walked to from the country, by a gate and along the streets, and some on the busier streets are shops. Dirt roads leave the gates for Shechem, Joppa, Bethlehem, Jericho and Bethany. Olives, vines, barley and vegetable plots cover the slopes, with a walled grove and an oil press at Gethsemane, and at Golgotha an old quarry with a garden and a rock-cut tomb. Pressing `C` hides all of it.

![Eastern view of the Temple Mount, Shushan Gate and causeway](img/temple-reflection.jpg)

## Results derived from the geometry

These are particularly useful checks because they emerge from the combined geometry rather than from being set directly:

- With Ritmeyer's margins, and the model's walls laid over the surveyed ones, the center of the Holy of Holies falls about a meter from the center of the Dome of the Rock.
- Middot 4:6's thirteen courses of height, Middot 4:7's two runs of a hundred cubits, and Middot 5:1's 187 cubits all close exactly.
- Middot 2:1's rank order of the four open margins—largest south, then east, then north, smallest west—is satisfied by where the Azarah sits: 250, 213, 115 and 100 cubits. The Court of the Women stands within the eastern one.

`node util/verify.js` runs these and about fifty other checks headlessly, in a `vm` context with `document.createElement` stubbed to throw, so the geometry builder remains independent of the browser.

## Using it

The interface is hidden by default. Press `H` or select the control in the corner to show it; press `H` again to hide it. `?ui=1` starts with the interface visible.

Every movement is about what is under the cursor. Drag to turn the model round the point you took hold of, right-drag (or `Shift`-drag) to slide the view, and use the wheel to zoom toward the cursor. Double-click a place to go to it. Zooming continues through walls. The arrow keys turn too: `←` `→` swing round what is in the middle of the screen, `↑` `↓` raise and lower the eye, `Ctrl` with `↑` `↓` moves in and out, `Ctrl` with `←` `→` slides sideways, and `Shift` does all of it faster.

Half the guide's viewpoints place the camera on the pavement at a visitor's eye height rather than above the model. There, dragging looks around.

When the interface is visible, `←` and `→` navigate the passage guide instead of rotating the camera.

With the interface visible, select any part of the model to display its dimensions and citations. The four tabs are Passages, which places the New Testament's scenes in and around the Temple and labels each by the precision of its textual location (named, narrowed by the architecture, court-level only, or disputed); Plan, which indexes every structure; View, which contains the cutaway and the layer toggles; and About, which describes the evidence and its limits.

On touch devices, drag turns, pinch zooms to what is between the fingers, two fingers slide the view, and tapping a model element selects it. Interactive controls use touch-sized targets.

The camera passes through walls, allowing structures to be inspected from within, but not into the ground. The Double and Triple Gates can be entered, and the passages behind them climbed to the court.

The hour is fixed, at half past eight on a morning in the middle of April.

| Key | |
|---|---|
| `R` | roofs and ceilings |
| `X` | section the Sanctuary |
| `P` | figures for scale |
| `C` | city and countryside |
| `F` | fire and smoke |
| `L` | labels |
| `Q` | the 500-cubit square |
| `G` | cubit grid |
| `H` | show the interface, and hide it again |
| `V` | copy the address of the current view |
| `←` `→` `↑` `↓` | move; passage steps when the interface is up |
| `Ctrl` `↑` `↓` | move in and out |
| `Ctrl` `←` `→` | slide sideways |

## Deep links

The address bar encodes the current view so it can be copied and restored. It is written once a drag or a flight has come to rest, in place of the last, so the browser's history is left alone.

`index.html?go=hekhal&section=1`

| Parameter | Values |
|---|---|
| `view` | `aerial` `south` `royal` `court` `altar` `holy` |
| `passage` | `0`–`31`, an entry in the passage guide |
| `go` | any key from the Plan index, e.g. `go=struthion` |
| `tab` | `passages` `plan` `view` `src`—`src` is the About tab |
| `cam` | `ex,ey,ez,tx,ty,tz`—eye and target in world meters |
| `fov` | field of view in degrees |
| `t` | pins the animation clock, in seconds, for reproducible screenshots |
| `section` | `1` to cut the Sanctuary open along its axis |
| `square` | `1` to show the pre-Herodian 500-cubit square |
| `grid` | `1` for a cubit grid on the esplanade |
| `roofs` | `0` to lift the roofs off |
| `plain` | `1` to drop the city, the countryside and the figures |
| `ui` | `1` to start with the interface up; `none` to hide the way back to it too |

## How it's drawn

The renderer is WebGL 2 and uses no libraries. Every visible stone is one flat tile, and a shader draws its joint, its drafted margin and its boss from the distance to the tile's edges, so they stay sharp however near one comes. Farther off the stones of a wall are run together into large faces that carry the same joints, and the town has faces of its own.

The light from the sky, and from one stone to the next, is worked out beforehand for every corner of every tile and shipped with it. That is what makes the shade inside a colonnade look like shade, and why the hour does not change. The sun and its shadows are added as the picture is drawn. A picture that has come to rest is refined over sixteen passes and then left alone, so an open page costs next to nothing; one that is moving is drawn at as many pixels as the machine has time for.

Stone, gold, cedar, lead and living rock are all procedural; no photograph or scan is used. The gold is lit as a metal and hung in sheets a cubit square, each leaning its own way. The colors were set against photographs of the site.

[util/WEB.md](util/WEB.md) has the details.

## Layout

```
index.html             the page; generated
data/                  the stones, the hills and their light; generated

src/01-shell.html      markup and stylesheet
src/10-math.js         mat4 / vec3
src/40-data.js         the historical record as constants, plus all panel text
src/50-build-mount.js  the builder: walls, esplanade, colonnades, Royal Stoa,
                       Antonia, gates, pools, arches, causeways
src/55-build-temple.js the sacred precinct, the Sanctuary, fires, crowds
src/61- to 66-*.js     the renderer: unpacking, surfaces, country, stones,
                       figures and fire, and the stage that runs them
src/70-app.js          camera, input, picking, interface
src/20-, 30-*.js       what the builder is written in

img/                   images used by this README

build.sh               concatenate src/ into index.html
util/WEB.md            how the renderer works
util/verify*.js        headless checks of geometry, dimensions and crowd
util/probe.js          report geometry intersecting a world-space box
AGENTS.md              technical notes for modifying the model
```

## Building

`./build.sh` concatenates the page's part of `src/` into `index.html` and runs `node --check` over it, so a syntax error fails the build instead of shipping. That is enough for a change to the interface, the renderer or the text of a panel, and requires only Bash and Node.

The stones, the hills and their light come ready made in `data/`. They were worked out from the dimensions in `src/40-data.js` and the builder in `src/50-` and `55-`, by scripts and from survey sheets that are not part of this repository, so a change to the geometry there does not reach the page.
