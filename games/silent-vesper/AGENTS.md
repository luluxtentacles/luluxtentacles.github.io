Read [the current design rules and release checklist](./DESIGN-HANDOFF.md) before editing any scene. They supersede conflicting historical notes.

# Silent Vesper outdoor environments

Pull the latest remote changes before editing and preserve concurrent work.
Use existing SGWorld architecture for every outdoor scene, including VCOP, sniper, chase, helicopter and transition views. Select a mapped building or street and modify its SGWorld geometry. Preserve the footprint, street alignment, elevation and surrounding roads. Never place a separate substitute building over the map or on a carriageway.

For accessible interiors, open the existing façade and fit floors, rooms, props and collision geometry inside it. Keep a single visible shell across detail levels. Record the SGWorld block and feature ID. Verify placement from street level, gameplay cameras and the scope.

Keep pedestrian routes and evacuation paths on walkable surfaces. Use crossings for intentional road crossings. Check normal and panic behaviour on desktop and mobile.

For building sniper missions, first find an existing SGWorld building with many suitable windows. Inspect its façade, window spacing, sightlines and footprint before editing. Modify the mapped mesh to open real rooms behind the windows, then furnish and populate them. Give panes independent break states and allow shots through glass. Test that frames, solid wall sections and floor slabs stop rounds and that exposed occupants are hittable.

Every environment edit must match SGWorld's visual quality. Preserve native meshes, UVs, façade atlases and detail layers. Use SGWorld scans or comparably detailed materials at real-world repeat scales for new surfaces, furniture and props. No flat-colour placeholder geometry, cached city backdrops or independent camera-relative layers. Check close-up, scoped and moving views for detail, depth, alignment, texture focus and shader errors before release.

Preserve original geometry and textures by default across all scenes and assets. Limit changes to the specific features the user requests. Retain original meshes, UVs, material assignments, texture maps, window grids and detail levels everywhere else. Never cover an original surface with a duplicate replacement. Check the edited area against the source from multiple camera positions.

## Reinforcement paths and train cover

Validate the entire entry path against the current player's viewing direction. Reinforcements must approach cover from level with it or farther back, without running away from the player. Prefer nearby cover on the same side. Give snipers priority for rear cover with a clear sightline. After helicopter touchdown, send the landing crew through the actual roof access doorway.

Use only temporary barriers for MRT carriage combat cover, for players and enemies alike. Keep longitudinal passenger seating decorative and preserve open doorways.

Apply the weapon cycles, shared sniper boss armour, mixed helmets and cache rules in DESIGN-HANDOFF.md. Randomise temporary barriers among ammunition cases, sandbags and HESCO gabions. Pre-position MRT rear teams in cover. Require an encounter at each escalator landing and check both player camera positions.
