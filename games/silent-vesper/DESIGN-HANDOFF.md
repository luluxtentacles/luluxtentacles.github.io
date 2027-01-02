# Silent Vesper design rules

These rules apply to every new area and every revision, including test scenes and transitions. They take precedence over the historical notes below. Pull the latest remote changes before editing. Preserve concurrent work and publish tested changes to GitHub for playtesting.

## Singapore side missions

Use the Singapore map menu for standalone routes. Clarke Quay, Chinatown, Esplanade, Haji Lane and Purvis Street follow connected SGWorld streets with three holds per leg and two changes of direction. Use local forward and sideways axes for every entry, cover and pedestrian escape. Preserve the centre path and the original façade outside surveyed openings. Use recessed shops and upper floors where the mesh permits. River Watch and Chinatown Heights pan from a fixed eye between windows and roof edges, with a 200 m maximum 3D distance and one final commander. Use architectural sills, parapets and plant screens on roofs. Verify floor support, occlusion and scope visibility in the streamed world.

### Window buildings and scoped visibility

Build the whole upper window grid independently of enemy slots. Measure the native shell quads, UV phase, floor spacing and shader opening bounds. Cut the original mesh, retain its UVs and materials on the remaining walls and recess glass, furniture and floors into the bays. Use the same finish and furnishing rules for empty and occupied windows. Leave podiums, roofs and adjacent shells intact. These are shallow game interiors for scoped views.

In sv202 the SGWorld sources are block 7_8 features 699163966 and 47298692 and block 7_9 feature 326926547. The camera stays on the same roof during each sweep. River Watch uses the right lean to clear the near roof edge. When changing any placement, serve the game root and run `node tests/scope-scan.cjs` with Playwright and BASE_URL set to the server root including its trailing slash. Check every candidate, aim centre and permitted lean at rest, halfway and fully shifted. Sample exposed chest and head against streamed solid geometry, room contents and wall collision and enforce the 200 m limit. Inspect gameplay separately for framing, moving actors and cover animations.

### Outdoor cover survey and support checks

In sv203 the River Watch terrace is anchored to the 6_9 tower 699163979 at elevation 85. Keep the camera and its slab on the same facade during turns. Test support directly beneath all window and roof actors, including the deeper hostage holder. Keep reserve objectives hidden until the camera arrives. In sv204 the opening office sector has one contract among six bystanders in distinct mapped windows. Use the fitted wardrobe as the clue. Keep the terrace for guards and use its native edge without isolated cover props. The final sector has a linked hostage with a randomized holder and crouch. Sniper civilians react only to a nearby impact within three metres in 3D.

Scan every street hold and push, including the separate Bayfront and Helix renderer. Use the native shell and detail triangles with world transforms intact. Survey candidate posts from vertical faces at waist and shoulder height, then confirm protection from behind the column and exposed head and chest clearance on the inward lean. Candidate counts include repeat observations. Check both sides where both are playable. Keep a clear camera path between stops. Rooftop positions require a downward support ray and a clear view above the edge. Keep roof sentries and rope arrivals in separate holds. Sample shoulder width as well as centreline on roofs. Fit upper rooms to the UV cell centre and floor height of each native face. Use striped temporary roadblocks alongside bags, HESCO and cases. Only release a rope reinforcement when both its vertical path and landing view are clear. Keep other entrances available when blocked.

### Peek visibility release check

Before publishing a new street or editing any hold, register it in the street scan and run `node tests/peek-scan.cjs` from the game root with Playwright installed and a local game server at `BASE_URL`. The scanner must load SGWorld, sample every enabled peek direction at every stop and push, and project head and upper torso through the gameplay lens in landscape, portrait and desktop. Include instanced cover, native shell, counters, rails and room returns. Correct the pose, prop or encounter if every stance is occluded. Keep solid objects solid. Verify the spawned crew and the settled animated head in the game as a second check. A planned upper post does not prove that a guard was assigned. Check new indoor levels with the same camera and exposed pose criteria.

The sv201 survey used the supplied screenshots and streamed indexed shell triangles. Haji Lane and Arab Street columns are in block 11_5. Purvis upper bays use 10_6 features 467465707, 173000443, 159679953, 173000483 and 173000430 and 9_6 feature 3413596. River Watch uses 7_8 and 7_9. Chinatown Heights uses 7_9 features 1228381264 and 125836966. Use the edge endpoints in districts.js for trim orientation. Keep the packed façade attributes outside each cut. The fitted rooms and balcony fittings are fictional additions using Vesper fixture materials at metre scale. Use upper windows on sloped Chinatown shophouses where the eaves hide the roof.

The sv201 browser scan covered 45 holds plus 15 pushes across the five district routes. Gameplay spot checks covered Haji Lane and Purvis openings and the two three-sector sniper sweeps. Repeat moving, foliage and device checks separately. The automated rays sample static shell geometry and solid encounter props. They do not reproduce every animation frame or shader displacement.

## ION exits and vehicle encounters
- Fly toward Orchard 333 before starting the airborne fight. Keep the roof stair turn level with the office floor and route the commander through the same landing. Use ten armour per commander appearance, then ten armour and twenty HP in the final room.
- Keep the camera on ION and pan directly from the hotel to the six-person Southeast tower team. Keep both terraces out of the encounter. Centre the pickup ring, markings, shadow and landing on the same deck depth.
- Pick one commander per helicopter convoy, equally likely to have a machine gun or rockets. Keep the same truck and commander through two retreats. Allow destruction in phase three. Player SMG cadence is 9 rounds per second (540 RPM).
- At pillars and full-height cover keep the lower body sheltered. Ease the torso around the edge and back, with hit volumes following the bones.
- Seal stair and landing wall returns up to the ceiling. Align insertion hiding positions behind the physical barricade or column from the corresponding camera and keep the doorway open.
- Hide future roof teams through the entire turn. Place textured temporary barricades on the surveyed roofs and alternate low crouch-and-rise positions with double stacks for standing torso leans. Return to the same cover after firing. Keep opaque cabin floors in all fleet variants, including reinforcement cars. In Gallery, clear the three-car backup before panning to Lucky Plaza, Tong Building and Tang Plaza in sequence.
- Randomise rear pursuit or forward chase once per B3 departure. Reserve a clear adjacent lane for each merge, stagger civilian traffic and keep the driver clear of slower vehicles.
- Keep the Meridian camera on ION Sky for the entire rooftop encounter. Use the 97.04 m SGWorld roof in the same coordinate frame. Preserve negative local heights. Lucky Plaza, Tong Building and Tang Plaza belong to the Gallery camera only.
- During helicopter approach, move the door with the aircraft. Keep the original SGWorld fleet paint shader when fading traffic.
- The player uses the SGWorld sedan and its original texture atlas. Hinge its own rear panel for boarding, roll down the side windows and fit seats inside the shell. Preserve the same model during the chase.
- End the vehicle death timer independently of skeletal animation. Check the actual clear-screen input gate on both chase routes. Bring escort vehicles in from outside the camera and recycle traffic only off screen.
- Only equip valid weapon template IDs. Finish the boss retreat path before resetting the next area, with no simultaneous cover slide.
- The roof route continues through rooftop sniping, helicopter convoy pursuit and insertion. The B3 pursuit leads to Orchard Crosswalk, helicopter pickup and insertion. Switch distant locations under a black fade.
- Check rotated vehicle footprints on every chase frame, including the player and convoy. Keep boarding doors closed during pursuit.
- Boss cab and tyre hits drain the same phase and hull pool as body shots. Regular vehicles retain separate components.
- In moving MRT cars, stage backup behind the next gangway bulkhead, never outside the doors. A surviving defender hit before the advance must return fire without waiting for the push.
- VCOP soldiers lose one base HP (minimum one) and receive two silver armour points. Headshots double base damage, consume armour first and carry the remainder into HP. Keep one recurring commander throughout the ION climb. Breaking ten armour triggers a scoring-only retreat until the final lift fight with ten armour and twenty HP.

- After ION Art on L4, offer the roof and B3 car park before starting the lift. Preserve the campaign score and health. B3 leads down the steps, through the open passenger door and into the convoy pursuit.
- Send multiple incoming VCOP reserves along the next playable connector when feasible. Follow each landing and inclined segment in reverse, then use a clear approach to free cover. Keep the existing shop entries and simultaneous enemy limits.
- Each motorised sniper wave uses three SGWorld vehicles. Seat the actual combatants while moving, allow shots through glass and never redeploy a dead passenger. Use nearby free barriers as well as the vehicles.
- A sniper headshot penetrates one remaining armour point. At full two-point protection the first headshot strips the plate.
- Keep scope movement relative across zoom changes, including crossing the default zoom. Stationary input cannot change aim. Keep arcade cursor placement independent.
- Use the road curve for chase traffic. In pursuit the convoy shunts slower cars aside. In escape the driver changes lanes with the camera and cabin together.

## Sniper encounters and transitions

- Only display a sniper boss health bar and armour count after a confirmed hit on that boss. Reset on each encounter. Never reveal ordinary enemies through this HUD.
- Scale relative mouse, keyboard and finger drag movement by default magnification divided by current zoom. Preserve initial touch placement and fixed arcade controls.
- Vary contact starts and routines. After first gunfire, surviving contacts take cover, peek and relocate until they start escaping at 30 seconds. Use actual collision geometry and clear walking routes.
- Stagger civilian actions, align seated staff with desks and keyboards, and keep a low foreground parapet visible while sheltered in Gallery. Check mobile framing after applying camera pitch.
- Keep both sides of the ION lift transfer visually identical. Use textured panels, recessed doors, lit controls and a readable floor indicator.

## World construction and visual quality

- Use the actual streamed SGWorld for every exterior, including streets, bridges, rooftops, car chases, helicopter flights and views through windows. Record the block, feature ID, elevation and orientation. Keep the original footprint, roads, geometry, UVs, texture maps, window grid, material assignments and detail levels. Edit only the affected part of the source mesh. Never hide a building under a second shell or use a camera-relative city, rooftop or backdrop.
- For a building encounter, first select a mapped building with suitable windows. Inspect its façade, floor heights and sightlines. Cut openings in that mesh, fit real rooms behind them and furnish each room for its purpose. Keep frames and slabs solid. Glass must break independently and pass shots. Check that streaming and detail changes never restore the sealed façade.
- Match SGWorld detail indoors and outdoors, including props, cover, vehicles and transition spaces. Study location references first. Reuse the original materials or author comparably detailed textures with physical UV scale, appropriate reflections, surface relief, contact shading and edge details. Model depth, joints, frames, handles, fixtures and supports where visible. Flat colour blocks, blurry enlarged textures and overlapping replacement surfaces fail review. Check texture filtering in motion and under magnification. Instance repeated parts and stream upcoming areas gradually.
- Design public space around pedestrian movement. Face waiting seats toward platforms, leave queue markings, tactile paths, fare gates, doors and landings clear. Group dining chairs at tables away from storefronts and combat routes. Reserve mall rest areas for perimeter recesses. Never flank the camera with seating as improvised cover.

## Route, camera and combat

- Start the campaign at Newton. Descend to the platform, board the train, leave at Orchard, climb through ION including Food Opera to L4, then use a lift to the roof. Keep Newton and Orchard visually distinct. Direct tests must open in the selected scene, including insertion, convoy and air battle.
- Design three areas per level with meaningful turns and short advances. Face into the new space after turning. Avoid consecutive escalator rides without play. Connect real doors, landings, lifts and stairs at matching heights. Stream the destination before arrival. No wall fades, teleports, unexplained height changes, sliding scenery or walking through enemies. Test both peek positions on desktop and mobile.
- Prefer existing pillars and architecture. Added combat cover must be a random mix of textured sandbags, HESCO gabions and ammunition cases. Let the player capture enemy cover during advances. Avoid player-only blocks. Keep active enemies far enough ahead to remain visible during movement. Clear the near group before moving and hold rear reinforcements until the push.
- Reinforce through real forward or side entrances, shops and upper balconies. Never enter from behind or run away from the player to reach cover. Validate the full path, prefer nearby same-side cover and put snipers toward the rear with clear sightlines. After touchdown use the roof entrance. Keep enemies hittable during the initial hold.
- Stage MRT defenders behind cover at the start. Hold the rear team there until the advance. Never materialise enemies at carriage doors or in sight on the platform. Keep side doors shut, passenger benches decorative and all three cars free of civilians. Use temporary cover for both sides. Brake fully and stop tunnel lights before opening the exit. Keep the platform stationary.
- Populate public areas with a mix of idle, talking and walking characters on the same ground surface. Use SGWorld pedestrian paths and crossings. Fade through-walkers at scene boundaries. Civilians must flee through valid exits after gunfire. At Orchard the contact meets someone, talks and walks away. Check visibility past signs.
- Preserve Vesper character rigs, fitted bodies, animations and scope controls. Match clothing names, hair and garment colour swatches to the rendered character. Preserve hairstyle geometry when recolouring. Verify arm swing, feet, grip and clipping during movement.
- On Normal allow at most two simultaneous sniper aims. Preserve half-strength sniper peek movement and mobile framing. Show hit location only after firing. For regular armoured sniper targets, only visible helmets protect the head. Vary helmets within squads. Sniper bosses die from one headshot or three body hits. The insertion rocket commander starts with four points and launches one interceptable rocket on death. Use adjacent rooftops and windows for building reinforcements. Transition between believable vantage points. Street reinforcements arrive after shots, facing forward and pulling to the kerb. Keep traffic lanes open.
- Use continuous SGWorld roads, SGWorld vehicle styling, armoured SUVs and the gunner boss. Land and pick up on the mapped roof, with a clear entrance and no intersecting geometry. Keep flight, chase and on-foot handoffs in one world frame.

## Enemy firing and floor transitions

- Advancing shield guards have first claim on aim slots. Keep the three-second warning and straight approach while firing a pistol. Protect the torso until ten shield impacts, counting one per trigger pull. Leave the weapon hand and feet exposed.
- Count each fired warning, damaging or blocked round once. Pellets and cancelled aims do not add extra rounds. Take cover at 10 rounds for pistols, 30 for rifles and five for marksmen.
- Require combat between successive escalators. Ride one flight from L2, turn into the L3 Design gallery and clear the landing and rear group before L4. Line both sides from tread to ceiling for the full length of every flight. Prevent penetration shots from clearing future floors. Show depth beyond the sides of mall promenades with actual fitted shops, lit side passages and balconies. Avoid new pillars directly in front of the camera.
- Keep static art in the scoped browser cache. Change the asset revision in asset-cache.js or version the asset URL when replacing art. Never pin HTML, game logic or mutable manifests there.
- Include an armoured sniper commander in each sniper combat level. Keep the insertion rocket commander separate. At the crosswalk, send two waves of two vehicles. Each team dismounts, takes cover behind its own vehicles and peeks around the rear corners. Wait for the first team to fall before the second arrives. The last wave includes the sniper commander.
- Maintain the gallery camera height through all rooftop turns. Verify the Tang Plaza sightline clears the near railing and foliage with the scope raised and lowered.

## Before publishing

1. Record references, edited mesh IDs, material sources and scale, and any intentional approximations.
2. Inspect close, distant, scoped, moving and shifted views. Look for missing textures, flicker, disconnected shadows, clipping, incorrect scale, shader errors and detail swaps.
3. Play each entry, push and exit. Check cover, sightlines, reinforcement origins, civilian escape, seating clearance and door timing. Repeat with a warm cache and mobile framing. Check that loading shows one continuous progress sequence.
4. Record tested routes and untested cases. Confirm deployed files match the commit. Leave historical notes below for context.

---

# Silent Vesper • sv163 transition handoff

Continue from sv162 (baaf158). That revision focused on the platform and arriving train. The December 19 handoff predates this scene streaming system. Use the current source and the test seeds below.

## Build each connection

1. Mark the last combat camera, exit threshold, destination threshold, first cover and first aim target. Record floor height and outward direction at both doors. Walk the route in order before dressing it.
2. Build the destination in its own coordinates. Use its actual meshes in the preview. Align the destination once with alignEntrance. Keep the camera and scenery in the same frame until the eye crosses the threshold. Transform the eye and look vector back into destination coordinates together.
3. Keep the walk clear of furniture, jambs and enemy entrances. Use the same points for geometry and camera movement. Open the doors before the camera reaches them. Keep opponents in cover until arrival and test hits during their opening hold.
4. Run each seed in the game seed field. Capture the last source frame, both thresholds and the first playable frame. Repeat with cached scenes. Log fallback warnings, the route, the first offending frame and the object name.

| Seed | Construction and visual acceptance |
| --- | --- |
| TUPSTAIRS, TROOFESCAPE | Use fire-stairs.js for full-storey links. Each 3.06 m storey has two 1.7 m wide parallel flights, nine 17 cm rises per flight and 30 cm treads. Enter the left flight, cross the flat landing, reverse direction on the return flight, then take the side corridor. Stack storeys in the same footprint. Verify ceiling clearance, especially when descending. |
| TLINE, TLINEOUT | Keep the platform empty until the actual carriage arrives. Brake, open the near side door at local Z 9.25, cross behind row one to X ±1.35 and Z 8.9 and look down the aisle toward negative Z. Check the selected seat blocks the crouched view. Peek toward the aisle. Keep the gangways clear through cars two and three and exit through the front vestibule. |
| TBOARD, TCITY | Put the open passenger door against the pavement. The cabin stays fixed relative to the eye. Start the road 7.15 m off centre and ease the lateral offset to zero over 2.4 s while forward speed increases. Verify lane stripes, posts and buildings move together. Check both chase orientations and the first enemy vehicle. |
| TDISEMBARK, TDECKRUN | Bring the lobby into view during braking. Lock its door to the shoulder using the road clock. At the stop keep the cabin parked, walk out on the passenger side, pass under the canopy and enter the open lobby. Check the doorway stays fixed relative to the kerb through the change to walking. |
| TEXITSTREET, TSTREETENTRY | Carry paving and trim through the doorway. Match texture scale. Start blending light 3 m before the gate. Connector lamps must contribute zero at both ends. Watch one wall and one floor tile through the handoff to distinguish a lighting change from a material replacement. |
| TUPSTAIRS, TAIRSNIPER | Use roof-district.js for the rooftop skyline. Check the spire, roofline and windows from the last landing to the firing position. Keep near buildings below sightlines. The skyline generator is shared, but separate local origins can still shift landmarks. Compare screenshots before signing off. |
| TELEVATOR, THELICAR, TCARHELI | Keep the lift floor under the eye, open the doors onto the actual deck, and place the aircraft or vehicle before the approach. Check rotor clearance, pad contact and cabin alignment. Linked aerial landings and fallback paths need separate checks. |

## Verification status

Run node transition-checks.mjs from the game directory. It samples floor contact and head clearance on 14 signed climbs and checks both train seat choices. Run TTRANS for the combined route, then test individual seeds above. Geometry tests do not verify rendered frames, frame pacing, weapon aim or fallback transitions. Short internal room stairs and legacy fallback routes still use separate builders. Record any failures before merging.

### SGWorld mission checks · sv205

Use the game root as the SGWorld test selector. Keep the shared simulation, cast and rig modules available to Orchard. New street stops must pass tests/peek-scan.cjs for both available lean directions, all three aspect ratios and every captured cover. Prefer the nearest inside corner with a clear view. Keep aim down the lane on diagonal moves, turn only into the new street, and avoid wall-side shop counters that leave only a sliver of a defender exposed.

Run tests/scope-scan.cjs after facade changes. Keep the original aperture grid and connect adjacent bays behind it. Vary furnishings independently of the cast. Match the hotel clothing and hair swatches to the fitted rig. A sector change must never count as a player shot. Wait for the active SGWorld district, dependent resources and rendered warm-up frames before releasing the loading screen.

### Operation Nightfall · sv206

The campaign uses the ION lift, the post-insertion investigation choice and the post-district sniper assignment. The district and finale start from local checkpoints. Carry score, health, reserves, difficulty and statistics. Standalone tests must not load or overwrite campaign progress. Protect civilians in the street district for 15 extra seconds on the final assignment. Prepare shared sniper modules during the district. Changing SGWorld districts currently requires a new mission document and its loading screen.

Stagger ordinary VCOP aim grants when a hold opens. Preserve active warnings, shield guard priority, boss priority and difficulty caps. Delay new pressure briefly after damage. Release reinforcements when a hold is empty even during recovery.

No grenadiers or forced cover changes. For the shield guard, keep the feet visibly exposed and hittable, let repeated damage break the shield, and test both options from each valid player peek.

### Chinatown crossing and VCOP equipment · sv211

Keep Haji Lane on its original street loop. Start Chinatown on Mosque Street. Turn onto New Bridge Road, keep the camera on the ground and cross to Exit A. Reserve the two SGWorld overpass spans for elevated enemies. Preserve the original stairs, deck, rails, vegetation and materials. The level-clear card leads to a three-stop adaptation of the station kit for Chinatown. Descend inside the station.

On all outdoor rails, prefer walking paths, skip redundant centreline waypoints on straight links, keep the camera looking ahead on lateral changes and ease into corners. Bow a short push toward its destination, never automatically alternate the arc by stop number. Run tests/peek-scan.cjs on every district and check both the camera path and the visible enemy poses during play.

Shields have 10 durability. Charge pistol 1, SMG 2, DMR 4 and shotgun 0.5 per pellet landed. Shatter the plate once on depletion or guard death and clean up the fragments.

Pistol magazines hold 15 rounds. In VCOP, 20% of successful drops award two DMR rounds. Keep semi-automatic fire, 250 ms cooldown, 4 body damage, 8 head damage, fixed 2× lens and rifle report. Standalone mission tests and story practice grant unlimited health and special ammunition. Standard magazines still require reloading. Warm the 2× lens in its own WebGL context before VCOP starts. Standard campaign runs retain normal limits.

### Mosque Street and Exit A · sv212

Each of the three Mosque Street holds has six roster positions. Keep a second engagement behind the captured barrier and wait for it before changing streets. Use a 6.8 m/s connection and give side approaches a diagonal push. On New Bridge Road reserve two independent occupied positions per bridge encounter. In SGWorld block 6_9 use the original bridge_span models, material and surveyed segment lengths to restore only missing instances. Turn bridge_stairs at (-957.39, 1009.04) away from the MRT entrance. The player crosses on foot. At the native MRT portal (-944.93, 1008.37) follow the stairs down into the adapted ticket concourse. The transition cuts below the street surface. Never select the generic lift for this connection.

Shield guards have four HP, zero body armour and a separate ten-point breakable shield. Prefer a walkable inner lane, check the actual exposed camera and account for overlapping street zones. Keep a low-cover fallback and release the slot if a disconnected guard is unreachable. Warm the DMR lens context with the full view and then the 2× view before releasing the loading screen.

### Next encounter pass requested after sv212

Prioritise additional ION balcony enemies. Check the authored upper-shop entrances on each eligible floor, add separate firing positions with tested views from both holds, and stagger reinforcements without increasing simultaneous aiming limits. Review the other districts, station, insertion and multi-level fights for sparse waves. Use additional squads after pushes where possible. Verify from the gameplay camera that every upper defender appears and can be hit when exposed.

### Boss withdrawals and rooftop visibility

Whenever a VCOP boss retreats, send two covering enemies through the next area's connector at the same time. Keep them separate from ordinary reserves and out of play before the retreat. The player must clear them before advancing. Preserve the aim cap. No retreat wave on the final defeat.

For every rooftop, derive vent, screen and parapet orientation from the host roof edges. Never turn architecture toward the camera. Position the hidden actor behind the actual cover and check that the exposed pose clears its side or top. Keep the actor and full cover footprint supported near the roof boundary. At the Southeast tower the measured edge in Vesper coordinates runs from (200, 90) to (195.6, 108) at height -54.96. Use tests/ionprobe.cjs to test the skyline and both peeks against the native shell, foreground roof and trim.

### sv213 • ION, convoy and loadouts

Standard VCOP and chase areas share pistol, SMG, shotgun and DMR selection, drops and scope warm-up. Keep sniper and mounted-weapon encounters locked. Test convoy with a DMR selected, carry the run into insertion and restore the sniper loadout. If the convoy cinematic fails, attempt direct insertion once.

ION Sky turns from the hotel to two separate roofs with a street-level plaza encounter between them. Use temporary textured cover. Run tests/ionprobe.cjs for each barrier variant. For ION VCOP use the upper retail units on L1 and L2 and the exhibition mezzanine on L4. Check both holds and both peek sides with tests/mezzanine.cjs. Outdoor upper encounters can use real windows, balconies or low rooflines according to the scene geometry.
