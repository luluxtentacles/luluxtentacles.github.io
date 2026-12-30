Read [the current design rules and release checklist](./DESIGN-HANDOFF.md) before editing any scene. They supersede conflicting historical notes.

# Silent Vesper — designer notes

No note from the previous designer was found in this folder (only the commits
and `test/README.md`), so this file is the handoff from here on.

## sv93 changes — from Nana

- **Red danger cue = 1.5s.** `DANGER_MARKER_LEAD = 1.5` in `src/config.js`;
  `arcadeThreatVisual()` in `src/aim-budget.js` uses it for the red turn in
  every mode. The sniper laser is gated to the same final 1.5s. Aim fuses
  themselves are unchanged (`DANGER_LEAD` 6.0s sniper, `VCOP_SHOOT_TIME` 4.0s
  VCOP, chase 2x fuses).
- **Sniper sections:** regular armed gunmen have 2 HP; headshots drop them
  outright, body shots deal 1 (`loadWave` sniper branch + `resolveShot`).
  Contract, armoured sub-boss, boss battle and rocket commander keep their
  own rules.
- **VCOP health:** regular raiders roll 3–5 HP; shotgun rushers, bosses and
  sub-bosses stay at 5.
- **SMG:** 2 damage per shot (`src/player-weapons.js`).
- **Indoor VCOP props:** the amber/yellow accent colours and the yellow bars
  on dumpsters, barriers and foundations are replaced with the non-amber
  indoor palette so they cannot be mistaken for enemy HP bars (`#ffd166`).
  Outdoor props and floor markings are unchanged.
- **Mouse capture:** pointer lock on `#stage` while playing. Relative
  `movementX/Y` aiming, released on pause/menus/route, kept across the
  area-clear banner. A click on the stage re-locks after Esc.
- **Area clear:** `finishWaveIfClear()` now requires every target to be
  actually down/escaped, not just the counter, and releases staged VCOP
  backup if needed. Staged backup (VCOP reserves, chase reserves, roof
  reinforcements) cannot be killed off-screen by a barrel blast.

## sv94 — SMG damage audit — from Nana

No gameplay value changed from sv93: SMG is 2 body / 4 head through
`projectileDamage` in the shared `resolveShot` path. sv94 bumps the
cache-buster (GitHub Pages caches HTML for 10 minutes) and adds regression
assertions pinning the 2/4 rule across every damage branch: VCOP raiders and
chase gunners, chase vehicles, stage bosses, the rocket commander and the
shared armed-target branch. Sniper areas remain rifle-only, so the SMG is
never fired there.

## sv96 — from Nana

- **SMG audio:** the player's SMG now plays the enemy rifle report
  (`sfxEnemyShot('assault')`) instead of the pistol report.
- **Red danger cue = 1.0s:** `DANGER_MARKER_LEAD` is 1.0s for every mode and
  the sniper laser follows the same window.
- **Outdoor VCOP rappels restored:** chained street layouts started returning
  their alley portal before the outdoor rappel check in `vcopBackupEntry()`;
  every second reserve now rappels from the helicopter again.

## sv97 — from Nana

- **Tactical entrances:** VCOP backups now choose an entrance on the far side
  of their cover from the player and approach behind the prop; created
  portals are skipped when they sit on the player's side. Runners can now also
  arrive from the next area of the stage through the connector (`next-area`),
  mixed with the created doors and outdoor rappels.
- **Roof landing wave:** the VCOP ground wave after the helicopter sniper
  clear keeps the roof cover spots and stages the roof crew behind the
  roof-access stairwell door. On touchdown they pour out in sequence, take
  cover behind the roof props, and the rail only descends into the tower once
  the roof is cleared. Air-wave roof reinforcements now pick cover-backed
  roof spots instead of open standing areas.

## sv98 — from Nana

- **Sniper enemies back to 1 HP:** removed the two-hit sniper health rule and
  its damage branch; every sniper-section gunman drops in one hit again.
- **Rocket commander lock-on beeps:** when the rocket launcher boss is locking
  onto the player on the roof entrance, short radar beeps play and speed up
  (with rising pitch) as the launch approaches.

## sv99 — from Nana

- **Shotgun pump sound removed:** the pump beep after every shotgun shot is
  gone for the player and the shotgun rusher alike.
- **Rocket enemies everywhere:** every ground area now fields one regular
  rocket trooper (3-5 HP; headshots x2 outside VCOP) who fires the commander's
  rocket, beeps loudly while locking on from the first yellow-mark frame, and
  is trailed by a green lock-on laser. Killing one detonates like a barrel:
  3 damage to nearby targets, with chain reactions through other troopers.
  Helicopter airstrike waves keep the rocket commander as the only launcher.
- **Player SMG report:** now plays an MP5 recording from Freesound
  (smill.and.welson, CC-BY 4.0), credited in `assets/audio/CREDITS.md`.

## sv100 — from Nana

- **Rocket lock beep much louder:** the radar beep now runs at full alarm
  gain through the master bus, so it cuts through gunfire from the first
  yellow-mark frame through the final double-beep.

## sv144 — from Nana

- **Transition handoff:** route preloading now stops its queue immediately when
  the selected route commits. Previously `chooseRoute()` cleared
  `S.routeContracts` while the round-robin loader continued iterating, so the
  next iteration could throw in the render loop and interrupt the incoming
  transition.
- **End-of-chapter loading:** the results card reports route-preload progress
  while remaining clickable; the route picker reports readiness and the
  selected route's live progress. The final chapter and test contracts no
  longer queue a nonexistent next chapter.
- **Sniper scope:** the scope render layer and reticle are hidden outside
  stationary active sniper play, including transitions, route screens and
  chapter-clear reports.

## sv145 — transition and loading corrections

- Corrected the tunnel clip plane orientation for Three.js intersection clipping; the tunnel prism itself is now clipped from both area scenes rather than the surrounding world.
- Route preparation is lazy: only the selected destination is streamed, avoiding four competing procedural builds during the stage-clear/route screens.
- Final-stage clear prompt now explicitly says click/Enter to continue; Enter and Space also advance the resolved interstitial.

## sv146 — TEXITSTREET clear prompt and texture continuity

- Fixed the wave-clear card readiness predicate: a completed `railPrep` is ready whether it contains a shared-transition descriptor or selects the legacy fallback. The old predicate left successful descriptors stuck at 100% with no continue prompt.
- Added a continuous colour/photo-sky blend for shared transitions. The destination background is blended through the corridor and remains mounted until the rail finishes, avoiding the abrupt sky/material context change at the doorway.
- Reflection maps now switch only near the destination doorway, with their contribution faded to zero at the switch; one-sided fog fades in/out instead of cutting at the midpoint.
- Added regressions for the TEXITSTREET colour-to-photo transition and completed-descriptor readiness.

## sv147 — transition hang, source doorway and floor continuity

- Shared transition scenes warm their clipped shaders in both WebGL views before the continue prompt is enabled. If GPU warmup fails or times out, the click path uses a short fade into the already-streamed destination instead of synchronously rebuilding the rail.
- Continue readiness waits until rail preparation has actually started and finished; a click can no longer race the first preparation frame.
- Animate the source scene's actual exit leaves as well as temporary departure leaves, using the physical exit anchor when generated art has no gate marker. The room doorway now opens before the rail passes through it.
- The connector floor is matte/untextured, and all rooms in one indoor chain share one floor finish to avoid a tiled material/color pop mid-walk.
- Added TEXITSTREET regressions for door opening, floor continuity, shader warmup and safe fallback.

## sv148 — preserve destination preview during shader warmup

- Keep prepared civilian rigs in their destination preview while the joined scene is warmed. Enemy/cast materials have already been warmed by the destination stream, so transition compilation does not reparent shared rig roots.
- Corrected the direct game.js module cache-busters for the updated streaming and VCOP stage modules, plus the page and test entry points.

## sv149 — blocked exits, last-kill loading and post-load stutter

- Navigation is capped at 24k cells, uses two coarse-to-fine attempts, validates same-cell snaps and checks output segments. A failed source route becomes a blocked departure and fades to the prepared destination rather than inventing a corridor.
- Last-shot reserve triggers enqueue work; the post-render pump routes one reserve at a time. Roof reinforcements and rescued-hostage escape paths are queued out of the combat update too.
- GPU scene disposal, destination texture inventory and VCOP sight snapshots yield across frames. Corpse mixers stop after their death animation, and animated scene/chase work pauses during the clear card.
- Added regression checks for blocked exits, pathfinding bounds, deferred reserve work and streamed visibility snapshots.

## sv153 — whole-stage preload and separation

- Stage start now preloads every area of the chapter behind the existing
  loading screen: generated area scenes, cast rigs, textures, and shaders.
  The start card reports chapter, area, and percent; choosing a route now
  preloads the entire next stage behind the route screen.
- Preloaded areas stay in separate detached scenes; only the active scene is
  handed to the renderer, so two worlds are never mounted together.
- Added `stage-layout.js`: each area's content bounds (excluding sky domes and
  backdrop planes) produce a non-overlapping `+X` layout with a 24 m gap,
  recorded as `stageOffset`/`stageBounds` for a future joined-world mount.
- The end-of-level summary and click/Enter/Space continue gate are unchanged;
  once preloaded, next-area rail prep completes and the card is ready.
- Verified: `node --check src/game.js`, `node test/stage-preload.test.mjs`,
  `node test/stage-layout.test.mjs`; the full suite remains at the 11 known
  pre-existing/stale failures (no new failures).

## sv154 — TEXITSTREET doorway portal and transition gallery

- `exit-side-street` transitions now build a doorway portal from the preloaded
  destination: the departure rail stops 1.05 m before the real outer exit
  leaves, a doorway plane at the leaves shows the destination arrival view,
  and the handoff reuses that same arrival preview with no black fade.
- New test seed `TTRANS` loops 16 pre-cleared areas covering 12 transition
  kinds (doorway, exit-side-street, building-entry, stairs-up/down,
  garage-exit, arrival-building, roof-walk, roof-heli, linked-roof-landing,
  plus interim connectors). It auto-advances and restarts without input, and
  is exposed as `all transitions · loop` on the test bench.
- Verified: `node --check`; `door-portal`, `transition-gallery`,
  `stage-preload`, and `stage-layout` probes pass; the full suite stays on the
  11 known pre-existing failures. Not browser-rendered yet.

## sv155 — transition gallery timing and biome labels

- The `TTRANS` loop now waits for the whole area to play: VCOP areas ride
  every road stop to the final view and settle 0.9 s; non-road areas dwell
  3.2 s (4.5 s for a moving chase) before the handoff. The clear card then
  holds 1.0 s before the next transition.
- The gallery HUD now labels the current biome, area/venue, and next
  transition kind; during a rail it shows the active transition as
  `FROM BIOME → TO BIOME`. The clear card says `AUTO ADVANCE · AREA x / y`.
- `scenario-line` is unhidden only for the gallery and styled as a legible
  badge; normal runs keep it hidden.
- Verified: syntax check; `door-portal`, `transition-gallery`, `stage-preload`,
  and `stage-layout` probes pass; full suite remains at the same 11 known
  failures.

## sv156 — real joined transitions; doorway billboard retired

- Deleted `src/door-portal.js` and its test. `exit-side-street` no longer
  renders a flat destination image; the shared scene host is the default path
  for the gallery's walkable joins, including `roof-heli`.
- VCOP departures trim to the actual exit gate, exit leaves start closed and
  slide open on approach, the destination entrance aligns after the real
  connector, and both worlds are clipped at their doorway planes. Meshes that
  lie wholly on the clipped side are hidden so the host does not submit both
  full worlds.
- `roof-heli` joins through the shared host using its helipad/parked-helicopter
  departure; `linked-roof-landing` keeps its single-scene helicopter/rope
  shared arrival. Prepared stages suspend/resume cleanly behind the stats card,
  and backing out releases the prebuilt stage and destination preview.
- Clipped shader variants are compiled by a 48×27 offscreen warmup render
  during rail prep; the old `compileAsync` wait (which ignores clipping) is
  gone.
- Verified: `node --check` on changed modules;
  `node test/shared-transition-joins.test.mjs` (14 real geometry joins + 1
  linked-roof shared arrival, culling, suspend/resume, warmup);
  `transition-gallery`, `stage-preload`, `stage-layout`, `route-loading` pass;
  full suite failure set unchanged from sv155 (10 known pre-existing failures).
  Not browser-rendered: the in-app browser blocks loopback origins and no
  external-browser run was authorized.

## sv157 — black approach and dead-end seam fixes

- The dark approach came from the shared-host mixer: lights, sky, fog and
  environment were driven by `p / handoffFrac`, so source rigs faded across the
  entire room-to-exit walk instead of across the connector. Outdoor VCOP rooms
  only have global lights and went near-black before the doorway. The mix now
  spans only source exit gate → destination threshold.
- Skydomes: world scenes such as rooftop/avenue draw their sky with a
  `360-degree-background` dome over a dark fallback colour. The host hid that
  dome and blended the fallback to black. `sceneSky()` now captures the dome
  map into the transition background blend, both source and destination sky
  backdrops are hidden while the host owns the sky, and suspend/resume/activate
  restore them correctly.
- Dead-end feel: corridor/stairs/roof connectors were 3.44 m wide while VCOP
  doorways are 4.5 m, and far doors were still closed when entering a 3.4–7.2 m
  link. Connectors now match doorway width and flat links are shortened to
  1.6–2.4 m (7.2 m kept only for real stair flights), so the far door is open
  before stepping in. Stair `gatePos` now includes `profile.rise` so stair
  doors open fully.
- `prepareWaveEntry` no longer rejects airborne/roof-landing scenes; `roof-heli`
  now reaches the shared host instead of falling back. `cancelRailPrep` now
  cleans the nested shared descriptor (`rp.desc.desc`).
- Verified: syntax checks; `shared-transition-joins` (14 real geometry joins +
  linked-roof shared arrival, localized mix, sky-dome blend, suspend/resume);
  scenario geometry checks pass until the known floor-finish assertion; full
  suite failure set unchanged from sv156 (10 known pre-existing failures).
  Geometry/ray-coverage probes pass; not browser-rendered.

## sv158 — continuity audit: real stairs, side doors, platform boarding

- Connector rise is now measured from the actual source exit and destination
  entrance floor anchors. One 3.06 m flight is no longer used for 7–18 m
  climbs: long stairs grow into multiple flights with 0.95 m landings, and the
  camera route inserts the same landing points that built the geometry. The
  “ground floor → top of skyscraper in one flight” cuts are gone.
- Player car uses the authored procedural cabin again instead of the exterior
  taxi shell, so the rear bench/backrest, front-seat backs, door cards and
  dashboard actually render. A real rear side-door opening is cut into the
  body and a door panel swings outward on the passenger side. Chase arrival
  and departure anchors now enter/exit through that side door with a narrow
  link, not through the nose or tail. Train boarding follows the nearest side
  door on the platform and enters through the carriage side portal (not the
  end coupling).
- Fake exterior/flicker pass: transition-only destination walls no longer use
  `frontage()` photo facades as a painted outside; the host sky is a plain
  sky-tone blend rather than sampling the destination dome as a full-screen
  picture. Connector floors, walls, ceilings and landings now stop exactly on
  the two scene clip planes, and the last stair tread ends flush with its
  landing instead of overlapping it at the same height (coplanar z-fight).
- Added `test/transition-continuity.test.mjs`: exercises the production
  connector path across TTRANS, verifies elevation-matched multi-flight
  stair/landing camera paths, side-door car cabin, train platform-side
  boarding, non-overlapping seam slabs and the non-textured sky blend.
- Verified: `node --check` on changed modules; shared-transition joins,
  stair-link, continuity, staging, gallery/loading and the new continuity
  suite pass; full suite failure set is unchanged (same 11 pre-existing
  failures as the baseline). Not browser-rendered.

## sv164 — triage of the sv163 handoff failures

- Re-ran the suite on the reviewed sv163 (3b65eed): 13 suites red. Eight were
  stale assertions from earlier gameplay retunes (sniper aim-slot floor,
  vcop/boss difficulty population, roof reserve = min(5, covers), difficulty
  budget table, campaign opening flight pairings, contract leave time, warning
  RGB, roof-extraction order/pairing). Tests now follow the code; no gameplay
  changed.
- One real fix: area-streaming.js `setMix` no longer scales local practical
  lights; only scene rigs crossfade, so local lights stay on for the whole
  walk (handoff P1 light-crossfade entry). The local-light assertion now
  passes; that suite advances to its next failure (`TDISEMBARK 0->1
  arrival-building: starts at the live camera`).
- Stale sv163 source tests updated: `transition-continuity` reads firePlan's
  `parts/route` shape instead of the retired segments/platforms;
  `transition-continuity` now passes; `transition-loading` checks the current
  clipping-plane setup (no `buildTunnelClip` remains) and then advances to
  its next stale source assertion (the rail-descriptor continue gate).
- Still red, not papered over: `test/stair-link.test.mjs` — measured a real
  pitch pop at the stair swap (departure ends level, lookVec y 0.000;
  destination arrival starts at lookVec y 0.030–0.037, about 1.7°).
  `tests/logic.test.mjs` is the same pre-existing 88-failure VCOP-boss fixture
  as before sv163, untouched.
- Not done from the handoff: station/train rebuild (rails/sleepers 20 m into
  both tunnels, end barriers/gate/warning sign, tactile strip, platform-stair
  handrails, one station kit), destination arrival station, a one-storey
  open-well dog-leg stair to replace firePlan's multi-storey 1.7 m flights /
  30 cm treads, unifying stairwell.js and destination-arrival inline flights,
  lift closed doors + floor counter, P1 doors/connectors, backdrop/clip
  pop-in and all loading items. No browser capture this round; frame rate
  not assessed.

## sv165 — roof access by lift, parked train, station tracks

- Roof/tower access rides the enclosed lift: connectorProfile sends every climb
  taller than one storey (> 3.4 m) to a `lift` — including stairs-up/down and
  roof-to-street — with closed landing doors at both ends and a lit floor
  counter. TUPSTAIRS (15.4 m) and roof climbs build no stairs any more.
- firePlan is capped at one storey (throws above 3.4 m); the continuous
  stairwell climb (`isContinuousClimb`) is retired (always false), so the
  vcop->roof climb goes through the same shared lift transition. The old
  multi-flight stairwell path is gone; transition-checks.mjs now asserts
  one-storey firePlan routes and rejects taller climbs.
- Platform -> train: removed sv163's 90 m train slide, rebuilt tunnel frame,
  hidden/restored trainTunnel dressing and extra source clip. Boarding is a
  parked carriage 75 mm off the platform edge (`gap: 0.075`, `noConnector`):
  the train's own side doors are the only doors, no corridor/connector.
- Subway station geometry (vcop-stage.js): rails and sleepers run 20 m into
  BOTH tunnel mouths, both tunnels get a closing shell + far cap (no sky
  through the mouth), a tactile strip runs inside the platform edge, and each
  platform end has a barrier with a gate opening and WARNING / LIVE TRACKS
  signs.
- Tests: stair-link rewritten for lift access; transition-continuity TUPSTAIRS
  block expects lift (closed doors, floor counter, no stair parts);
  area-streaming handles the car-stop kerb start (brake plays in the live
  scene) and ignores the connector floor in the room-floor check;
  transition-loading stale gate/warmup/nav regexes follow current game.js.
- Verified by node transition-checks.mjs and node test/run-tests.mjs only.
  Remaining red: tests/logic.test.mjs (same pre-existing 88-failure VCOP boss
  fixture, untouched). Not browser-rendered; no frame-rate check. Still open:
  destination arrival station, one-storey open-well dog-leg stair (one-storey
  stair still uses firePlan shape), handrail on platform stairs, P1 doors and
  connectors, backdrop/clip/crossfade pop-in, loading work, visual capture.

## sv166 — transition render bench, warmup/light/floor fixes, station arrival

- New headless frame bench: `test/render-bench.html` + `test/render-frames.mjs`
  drives production scene builders + shared transition in headless Edge
  (SwiftShader WebGL) through CDP, no full game / no navigator boot; records
  warm vs rail texture/program counts, per-frame pixel MAD and a same-position
  host→destination doorway continuity delta, plus optional PNG frames.
- Warmup (`warmSharedStage`): renders through a 1x1 scissor on the live canvas
  instead of a 48x27 WebGLRenderTarget, so programs compile with the real tone
  mapping / sRGB output and per-material clip planes; textures are uploaded
  with `initTexture` for both scenes + connector; destination originals are
  warmed with their own light rig. Bench lazy texture uploads during the rail
  are now 0 on every checked pair.
- Doorway pops: Directional/Spot light targets with no parent are attached to
  their own scene for the host lifetime (detached on activate/release), all
  lights including local practicals crossfade over the mixed connector window
  only, and the host env map is a single constant (no mid-rail shader swap).
  Bench doorway MAD fell e.g. 7→8 office→street 46.5→4.3, 0→1 →16, 1→2 →16.
- Connector floor is tinted from the destination floor material at the
  entrance (color × mean map) so the floor under the eye no longer changes
  colour when the connector is removed. Remaining measured pop: garage-exit
  office→chase doorway MAD 46.5 (host still darker than chase scene).
- Outside scenery buildings now use one facade system: the arcade street
  storefronts and street sight screens use `kit.facade` (city-kit), the bespoke
  `facadeMaps` atlas and `frontage` silhouette facade are gone from street build.
- Destination arrival station: arriving at Central Station (metro) now lands on
  a real platform beside a track well with canopy/signage and a two-car train
  that brakes in beside the edge (animated in `arrivalPose` via `rollingStock`)
  then walks the stair down to the ticket hall. Title/sub updated.
- Tests: area-streaming local-light rule + doorway sky/children checks updated
  for per-side crossfade, disposable blend dome, and host-lifetime targets.
- Verified: node test/run-tests.mjs (logic.test.mjs 88 pre-existing failures
  remain; everything else passes) and headless render bench over TTRANS pairs.
  Not verified: live full-game browser play/frame-rate; one-storey open-well
  dog-leg stair, handrails, P1 doors still open from the handoff.

## sv167 — underground Central Station arrival, station-exit connector, stale test triage

- **Central Station arrival rebuilt** (`destination-arrival.js` metro branch):
  the old open platform flanks with two huge wall slabs and a train that slid
  in after load are gone. Arrival now lands on an enclosed underground
  platform: track well with rails/sleepers, platform edge + tactile strip,
  walls/ceiling, dark tunnel mouths at both ends, columns, ceiling lights,
  station signage and a two-car train already parked at the platform. The
  camera starts on the platform, walks to the stair and climbs 20 steps up to
  the street-level landing and the destination door (no sky holes; bench sky
  probe 0.0% on the platform, peak 0.4% at the door edge).
- **Leaving the train at a subway platform, up to ground level** (`area-streaming.js`):
  `connectorProfile` now returns a `station-exit` profile when the source is
  a train (`gap 13.4`, `rise 3.06`, `half 2.6`, `height 3.4`) built with
  `staircasePlan`: platform landing, stair flight up one storey, top landing.
  `buildConnector` dresses it with the platform safety strip, a station
  roundel and a lit way-out panel. Previously train exits were a flat 2.2 m
  vestibule straight into the next area.
- **Tests**: transition-continuity expects the station-exit climb for train
  exits. `tests/logic.test.mjs` fixture modernised to the current contract
  design: the VCOP boss raider count now asserts every spare cover spot per
  room (`min(9, max(0, roomSpots - 3))`, matching `contracts.js` since sv114)
  and target count = regulars + boss; area count asserts ≥4 seeded areas
  with labels instead of the fixed sv105 table. Suite is green again
  (`ALL LOGIC TESTS PASSED`).
- **Bench**: `render-frames.mjs`/`render-bench.html` gained `--scenes`
  (single-wave look-around), `--arrivals` (legacy arrival rail frames) and
  `--probe-sky` (hides the night dome, paints the clear colour magenta and
  reports the uncovered pixel share).
- Verified: `node test/run-tests.mjs` all suites passed; bench arrival probe
  (TCITY 0→1) and train-exit pair (TLINEOUT 1→2, profile station-exit) render
  clean. Not verified: live full-game browser play.

## sv168 — platform cut-wall leftovers, train brakes in again

- **Subway platform room** (`vcop-stage.js`): the generic side-wall dressing
  loop (long glow strip + two ticket-panel frames) still ran on the track side
  where the wall was cut away for the recess, leaving seven meshes floating
  over the track well. That side now skips the wall dressing.
- **Central Station arrival** (`destination-arrival.js`): the westbound train
  is animated again via `rollingStock` (z 35.8 → 14.8 over the arrival brake),
  emerging from a real tunnel tube behind the +z end wall. The end wall is
  opened over the track well (platform-piece only) so the train no longer
  clips through a solid wall; the far dark mouth plate is replaced by the
  tunnel interior. Bench: `rolling true`, trainZ 35.8→14.8, stops at 14.8.
- Verified: geometry dump (0 items left in the cut band), bench arrival TCITY
  0→1, `node test/run-tests.mjs` all suites passed.

## sv172 — Singapore outside world, instanced avenue, device quality tiers

- **Orchard Road (avenue) is the Singapore outside world** (`singapore-outside.js`):
  rebuilt the open-air avenue from the Bus 106 route — shophouse rows and glass
  malls, pastel HDB slabs, a white colonial Raffles Hotel frontage, an MRT
  entrance, an SBS 106 double-decker at the kerb, the Singapore Flyer,
  Supertrees, Marina Bay Sands and the Fountain of Wealth. Every gameplay
  anchor is unchanged: road, sidewalks, skybridge, stair coordinates
  (AVENUE_STAIR), spots/pairs/routes and the hotel/arcade entrances.
- **Draw calls**: every static part is an InstancedMesh batch. Avenue measured
  through `buildLocation`: 1784 meshes → 8, ~2027 draw calls → 62, 451
  materials → 53, 1794 geometries → 22, 9 lights (was 10). The avenue no
  longer pays the city-kit facade atlas build.
- **Device quality tiers** (`quality-tier.js`, `?quality=light|reduced|full`):
  boot GPU fill-rate benchmark + deviceMemory + screen size pick light / reduced
  / full; an explicit choice persists in localStorage `silent-vesper-quality`.
  Tier drives antialias, shadow map type/on-off, bloom (off on light), pixel
  ratio caps (on top of sv171's lower defaults) and rain density.
- **District filler** honours `ground.userData.exclude`, keeping generic parcels
  out of the Marina Bay landmark zone.
- Placement names: Neon Mile → Orchard Road (title/place/story + group labels).
- Verified: `node test/run-tests.mjs` — 26 suites pass including world-armour and
  route-loading; the 6 failing suites (mission-transfer, mission-routes,
  npc-mechanical, stage-preload, staging, transition-handoff) fail identically on
  clean origin/main (sv171) before this change — pre-existing upstream breakage,
  not from this build. Draw-call counts from the real Three.js build; tier logic
  spot-checked. Not verified: live browser framerate pass.

## sv173 — one Singapore corridor for every outdoor district; only section + obstacles change

- **All outdoor sniper districts now build on the shared Orchard corridor**
  (`singapore-outside.js` → `buildSingaporeOutside(scene, id)`): docks, bridge,
  bazaar and the nine field-op expansions (concourse, canal, foundry, datahub,
  terminal, skyport, glassgarden, archive, estate) join avenue. Same street
  geometry, lights, skyline and landmarks; `buildLocationSteps` routes these
  ids through `OUTSIDE_SECTIONS` and skips their old enrich/dress passes.
- **Where we are = a section record**: per-id `shift` (rotates building style
  and tint along the row), `seed`, signage set, gateway sign labels, MRT sign
  and fog/hemi/sun palette. Avenue keeps its sv172 values exactly.
- **What's in the way = the obstacle pack** (`addOutsideObstacles`): docks get
  container stacks + loading ledge; bridge gets the stalled van, two kerbside
  perch towers and raised walk strips; bazaar gets the three ledges + stall
  roof; expansions get the overhead gallery walkway at z -13.6 (top y 3.5).
  Pack props sit under the authored elevated spots so spots stay valid.
- Docks spots that sat outside the corridor moved onto the sidewalk:
  dock-front-r x 11.4→9.6, dock-lane-lm -13→-9.7 (z 2.6), dock-lane-rr
  13→9.7 (z 4.6), dock-ledge -11→-10.2.
- Measured via `buildLocation` (real Three.js): all 13 outdoor districts =
  8 meshes / 49–54 instanced batches / 58–63 draw calls / 9 lights / 22
  geometries, 0 non-finite matrices, ground + sky dome present; every
  authored spot has a support box within 0.35 m of its y. (Old bespoke
  docks/bridge/bazaar/expansion builders remain in the file, unused.)
- Verified: build check across all 13 ids, `node test/run-tests.mjs` —
  same 26 suites pass; the 6 pre-existing upstream failures (mission-transfer,
  mission-routes, npc-mechanical, stage-preload, staging, transition-handoff)
  are unchanged from sv171. Not verified: live browser visual pass.

## sv174 — test district: Royal Thai Embassy, Orchard Road (real OSM footprints)

- **Test-only sniper district `thaiembassy`** built from real OpenStreetMap
  building footprints around the Royal Thai Embassy bus stop 09179 (origin
  1.305835, 103.830463; -z runs along Orchard Rd toward Dhoby Ghaut; +x is
  the south-west side). Data: `src/thai-embassy-osm.js` — 36 oriented
  footprint boxes (x, z, w, d, ry, h, style), ODbL attribution in the header.
- **Same corridor, real blocks**: the shared road/pavement/lamps stay; the
  procedural building rows and the random far skyline are skipped for this
  section and the 36 OSM boxes stand in their place. OSM area is excluded
  from the parcel filler (`urban-ground` exclude rect, x ±285, z -275..125).
  `SECTIONS.thaiembassy.osm` turns this on.
- **Obstacle pack** (`thaiembassy`): forecourt slab (top y 0) from the
  pavement to the embassy steps, compound wall with gate gap z 34..46, two
  gate pillars (top y 3.1), guard house at (-18, 60) (roof y 2.8), Thai
  tricolour flagpoles, ROYAL THAI EMBASSY + 370 ORCHARD ROAD signs, the
  09179 bus-stop shelter at the origin, six forecourt trees.
- **LOCATIONS.thaiembassy**: 19 spots (16 forecourt y 0, 2 gate pillars
  y 3.1, 1 guard roof y 2.8), 3 pairs, 6 routes, 3 vantages looking across
  Orchard Rd at the forecourt (cams 16/16/62, 14/13/62, 18/12/60; look
  -50, 6.5, 33; effective look y 1.5 after the sniper drop).
  `testOnly: true` — `stageRoute` filters it out, so campaigns never draft it.
- **Seed `TTHAI`** = `{label:'Royal Thai Embassy sniper', mode:'sniper',
  locId:'thaiembassy', contract:true}`.
- Verified headless: `makeTestContract('TTHAI')` = 15 chars, 0 outside the
  16:9 frustum, 0 thaiembassy leaks over 400 seeds × 2 roads;
  `buildLocation('thaiembassy')` = 45 meshes / ~123.5k tris / 0 non-finite
  matrices, ray-cast support check passes for all 19 spots.
  `node test/run-tests.mjs`: same 26 suites pass, same 6 pre-existing
  upstream failures. Not verified: live browser visual pass.

## sv175 — TTHAI view fix: vantage across the road, looking AT the embassy

- **Why:** loading TTHAI put the sniper camera behind the avenue's facade
  trim line (dressDistrict 'avenue' at x=±11 with no building rows behind it
  in an OSM section) and 5 m behind that floating trim — it read as being
  inside a building. The vantage also never framed the embassy itself.
- **Avenue-only trim now skips OSM sections**: `dressDistrict(group,'avenue',
  AVENUE_SPOTS)` and the AVENUE_SPOTS window-alcove loop run only when
  `!sec.osm`. Drops 4 meshes / ~41k tris from thaiembassy (41 meshes, 82k).
- **Vantages moved across Orchard Road** (Far East side, x 21–22):
  the embassy overlook (22, 12.5, 52), the Far East terrace (21, 15, 40),
  the south balcony (22, 13, 36), each looking at the forecourt
  (−39.4, 6.5, 43.4 / −40.7, 6.5, 46.2 / −39.1, 6.5, 46.4). All 19 spots
  and the embassy front sit inside the 16:9 frame from all three.
- **Gate arch removed; signs on the wall**: the overhead arch + ROYAL THAI
  EMBASSY board blocked sightlines to spots behind the gate (mid-1/2, lawn-1
  at 37–39 m). Signs now sit low on the compound wall at z 20 / 28.4.
- Verified headless: 0/10 wall hits within 3 m of each cam; ray-cast LOS to
  all 19 spots clear at 1.4 m and 1.8 m from all three vantages; embassy
  centre ray first-hit = embassy wall (109.8–115.4 m); harness passes
  (15 chars, 0 outside frustum); `node test/run-tests.mjs` — same 26 suites
  pass, same 6 pre-existing failures. Not verified: live browser look.

## sv176 — ION L3 gallery restage, temporary barriers everywhere, crowd flees on arrival

- **ION L3 Design gallery (ascent)**: the L2 escalator lands at z=152.5 and the
  exhibition runs z 160–172. Scene 6 now stands on the landing (cam z 155.4)
  facing straight into the gallery (look z 170) and the whole encounter lives
  inside it: shared barrier (0, 161.6), three stalls at (-2.95,164.7) /
  (2.95,165.0) / (-2.4,169.1), pillars at (±4.3,167.2), advance straight ahead
  to z 159.25. No more right-turn cover behind a slatted counter across the
  escalator mouth.
- **One temporary barrier prop everywhere**: exported `buildTemporaryBarrier`
  from vcop-stage.js (concrete foot, pale cap, reflective band) now draws
  street VCOP barriers, all ION/MRT station covers in station.js (replacing
  the slatted shared counters, boutique cases and dark pedestals) and the NSL
  train covers / player cover (replacing the yellow equipment cases).
- **SMRT-style NSL carriage**: off-white shell, blue bench seats, red line
  accent and white strip lighting; NS21/NS22 signage kept.
- **Barrier placement**: L3 restored to the gallery; Food Opera side barriers
  nudged to ±9.45 so diner escape lanes clear them; every ION spawn and
  escape lane checked against barrier footprints.
- **Civilians flee on arrival**: VCOP sections call `startCombatPanic()` as
  soon as the player reaches the area (no more waiting for aim/shots), so
  bystanders and shop shoppers run out immediately. More pedestrians: +14
  across the ascent scenes, 4 design guests in L3, 6 passengers per train car;
  generic VCOP crowd 6–10 (train 8–12).
- Verified headless: layout dump and barrier-clearance checks pass for ION
  ascent and all three train cars; `node test/run-tests.mjs` — same 14
  pre-existing env failures as HEAD, no new failures. Not verified: live
  browser look.

## Rules to keep

- Bump the `?v=svNN` cache-buster on every JS change.
- Keep the visible `version svNN` line in `index.html` (bottom, just before
  `how to play`) in sync with the cache-buster.
- Run `node test/run-tests.mjs` from this folder (covers both `tests/` and
  `test/`). The Three.js stub keeps it logic-only — still do a browser pass.
- Enemy HP bars are `#ffd166`; keep indoor prop bars off that hue.

-- Nana
