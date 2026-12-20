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

## Rules to keep

- Bump the `?v=svNN` cache-buster on every JS change.
- Run `node test/run-tests.mjs` from this folder (covers both `tests/` and
  `test/`). The Three.js stub keeps it logic-only — still do a browser pass.
- Enemy HP bars are `#ffd166`; keep indoor prop bars off that hue.

-- Nana
