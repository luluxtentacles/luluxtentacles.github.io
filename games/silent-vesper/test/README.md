# Silent Vesper test bench

Browser: open `/games/silent-vesper/test/` on GitHub Pages. Choose a scenario or enter its seed. Desktop and touch controls are the same as the main game.

| Seed | Check |
| TLINE / TLINEOUT | Board at the platform, clear three cars and take the station stairs to offices or the street |
| TTRAIN | Start inside the train and check both gangways |
| TDECK / TDECKRUN | Parking deck overlook and mall pursuit |
| --- | --- |
| TVBOSS / TVBOSSO | Boss takedown, pathing around props, frame pacing, retreat to next room |
| TCONTR / TCONTRR / TMEET / TDUAL | Crowd moves during arrival; first shot makes contracts seek cover; after 30 seconds they run for exits |
| TCHASEF | Start seated; convoy has three phases with fresh escorts; windows take vehicle damage; boss tyres cannot be broken |
| TCHASER | Start seated, vehicles approach from behind; rocket commander retreats twice with new escorts |
| TBOARD / TDISEMBARK | Boarding / stopping and leaving a vehicle between areas |
| TCARHELI / THELICAR | Car-to-helicopter and helicopter-to-car transfers |
| TAIRSNIPER / TROOFESCAPE | Helicopter landing at overwatch and rooftop extraction |
| TEXITSTREET / TSTREETENTRY / TUPSTAIRS | Service door, side street, stair access |
| TELEVATOR / TESCALATOR | Elevator descent / physical escalator paths |
| TCLINIC / TFOOD / TTHEATRE | New indoor themes and service exits |
| TVCOPO / TOFFICE / TROOF | Alley entrances, service doors, rooftop paths |

From the game directory using Node 22+, run `node test/run-tests.mjs`. The new `test/regressions.test.mjs` verifies damage per projectile, chase phase scheduling, vehicle cabin hit volumes, escape portals and transit seeds. The runner also executes the existing suites in `tests/`. The test loader maps Three.js to a small geometry-math stub for deterministic logic tests. These do not replace an actual browser playthrough or GPU profiler; test all high-load scenes on real desktop/mobile hardware.

Version sv101: `test/mission-routes.test.mjs` uses the vendored Three.js rather than the math stub to instantiate and step all 25 endpoint pairs, plus the linked rooftop landing. It also checks rocket timing, cover anchors, rear pursuit reserve groups and pedestrian navigation.

Version sv102: `test/world-armour.test.mjs` constructs all twelve new indoor/outdoor/sniper scenarios and eight legacy sniper backgrounds with the real vendored Three.js module. It checks the continuous city foundations (including the helicopter insertion), UV scrolling and physical road streamers in both directions, seeded HP/armour tiers, 3 HP rocket troopers, and ten fabric patterns. Canvas drawing is mocked; visual clipping and GPU performance still need an interactive browser pass.

New playable test seeds (also selectable in the test menu): TSKYPORTI/O/S, TGARDENI/O/S, TARCHIVEI/O/S, TESTATEI/O/S (I=indoor, O=outdoor, S=sniper).

## sv105: behavior, machinery and movement

Terminology for the game designer: **chapter** = campaign mission (legacy `contract` / `STAGES`); **level** = one biome or whole encounter (legacy `wave`); **stage** = an individual combat stop within that level (legacy `roadGroup` / `road.idx`). Reinforcements are waves within a stage, not additional levels.

| Seed | Verify in browser |
| --- | --- |
| THOSTGI | Indoor body-shield encounter; civilians flee when enemy aims; shoot around hostage |
| THOSTG / THOSTGR | Linked head-only rescue, head exposed above captive |
| TCONTR / TDUAL | First shot triggers genuine cover routing; after thirty seconds the target heads for an exit |
| TDISEMBARK / TCARHELI | Vehicle slows, moves toward curb, stops, then player exits; the next level's entry remains visible |
| TIFV | tracked carrier; cyan sensor double damage |
| THELIV | Moving helicopter boss using arcade controls |
| THELICHASE | Aerial pursuit with mounted door gun, moving city and escort helicopters |

`test/npc-mechanical.test.mjs` builds the three encounters with real Three.js and validates animated local-space hitboxes, visible sensors, rocket exclusivity, shelter routes, hostage links, continuous rail timing and the vehicle stop. Manual checks: verify visuals on desktop/mobile, audible SMG cadence and sound mix, difficulty/AI pacing, and coverage of individual authored transitions. The procedural meshes and textures are original, not imported proprietary game assets.

### sv105 regression and playtest focus

Run `node test/run-tests.mjs` from `games/silent-vesper`. The new
`test/rocket-rail-art.test.mjs` suite covers high-zoom cursor range, independent
two-HP in-flight rockets, detachable boss launchers, actual wall obstruction
checks, faster movement and smooth braking, and the roof reserve entrance.

Manual playtest seeds: `TIFV`, `THELIV`,
`THELICHASE`, `TCHASER`, `TCHASEF`, `TROOF`, `TVCOP`, `TVBOSSO`.
Use `?seed=TIFV&play=1` (replace the seed to exercise another encounter).

Use TDECK for the parking-deck sniper encounter and TDECKRUN for the chase,
mall and deck sequence. A stage is a stop within a level. A level is the
whole encounter environment. Green warnings indicate rocket fire. Only the
rear pursuit and rooftop insertion commanders launch interceptable rockets.

## sv106 city checks
- TIRON opens Ironwake from the sniper overlook. Check both footways and traffic on the avenue.
- TCITY connects the street, station entrance, three Night Line cars, offices and rear pursuit.
- TBOARD starts in offices before a forward chase. TCHASEF and TCHASER start at speed.
- Run node test/run-tests.mjs. The staging suite covers the floor labels, station descent, boarding timeline and reuse of highway rows.
