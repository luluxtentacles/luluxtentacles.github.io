# Silent Vesper test bench

Browser: open `/games/silent-vesper/test/` on GitHub Pages. Choose a scenario or enter its seed. Desktop and touch controls are the same as the main game.

| Seed | Check |
| --- | --- |
| TVBOSS / TVBOSSO | Boss takedown, pathing around props, frame pacing, retreat to next room |
| TCONTR / TCONTRR / TMEET / TDUAL | Crowd moves during arrival; first shot makes contracts seek cover; after 30 seconds they run for exits |
| TCHASEF | Start seated; convoy has three phases with fresh escorts; windows take vehicle damage; boss tyres cannot be broken |
| TCHASER | Start seated, vehicles approach from behind |
| TBOARD / TDISEMBARK | Boarding / stopping and leaving a vehicle between areas |
| TELEVATOR / TESCALATOR | Elevator descent / physical escalator paths |
| TCLINIC / TFOOD / TTHEATRE | New indoor themes and service exits |
| TVCOPO / TOFFICE / TROOF | Alley entrances, service doors, rooftop paths |

From the game directory using Node 22+, run `node test/run-tests.mjs`. The new `test/regressions.test.mjs` verifies damage per projectile, chase phase scheduling, vehicle cabin hit volumes, escape portals and transit seeds. The runner also executes the existing suites in `tests/`. The test loader maps Three.js to a small geometry-math stub for deterministic logic tests. These do not replace an actual browser playthrough or GPU profiler; test all high-load scenes on real desktop/mobile hardware.
