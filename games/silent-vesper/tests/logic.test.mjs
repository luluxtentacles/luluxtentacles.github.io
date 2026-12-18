// Pure logic tests for Silent Vesper - no browser, no WebGL, no rendering.
// Run from this folder:  node logic.test.mjs
import { register } from 'node:module';

register('./three-loader.mjs', import.meta.url);

const { makeStageContract } = await import('../src/contracts.js?v=sv63');
const { hitTestPerson } = await import('../src/ballistics.js?v=sv63');
const { hashSeed } = await import('../src/config.js?v=sv63');

let failures = 0;
const ok = (cond, msg) => {
  if (cond) console.log('ok  ', msg);
  else { failures++; console.log('FAIL', msg); }
};

const SEEDS = ['ABC123', 'SEED1', 'SV62', 'VESPER', 'TEST1'];
const STAGES = 10;

for (const seed of SEEDS) {
  const seedNum = hashSeed(seed);
  for (let si = 0; si < STAGES; si++) {
    const c = makeStageContract(seedNum, si, 'a');
    const tag = `${seed}/stage${si + 1}`;
    ok(c.waves.length === 4, `${tag} has four areas`);
    ok(new Set(c.modes).size >= 3 && c.modes.includes('vcop') && c.modes.includes('sniper') && c.modes.includes('chase'),
      `${tag} includes vcop, sniper and chase (${c.modes.join(',')})`);
    const bossWave = c.waves[c.waves.length - 1];
    ok(bossWave.bossBattle === true, `${tag} final area is a boss battle`);
    const boss = bossWave.chars.find((ch) => ch.role === 'boss' && ch.bossBattle);
    ok(!!boss, `${tag} has a boss actor`);
    const regulars = bossWave.chars.filter((ch) => ch.isTarget && ch.role === 'enemy');
    if (bossWave.mode === 'vcop') {
      ok(regulars.length === 9, `${tag} VCOP boss has 9 regular raiders (${regulars.length})`);
      const byRoom = [0, 1, 2].map((room) => regulars.filter((ch) => ch.arcadeScene === room).length);
      ok(byRoom.every((n) => n === 3), `${tag} VCOP boss has 3 raiders per room (${byRoom.join('/')})`);
      ok(Array.isArray(bossWave.bossCoverSets) && bossWave.bossCoverSets.length === 3
        && bossWave.bossCoverSets.every((set) => set.length === 3),
        `${tag} VCOP boss reserves 3 covers in each of 3 rooms`);
      const clash = regulars.some((ch) => bossWave.bossCoverSets.some((set) =>
        set.some((cv) => Math.hypot(cv.x - ch.x, cv.z - ch.z) < 0.5)));
      ok(!clash, `${tag} VCOP boss covers do not overlap regular raider spots`);
      ok(bossWave.targets.length === 10, `${tag} VCOP boss wave has 10 targets (${bossWave.targets.length})`);
    } else if (bossWave.mode === 'sniper') {
      ok(regulars.length === 4, `${tag} sniper boss has 4 regular guards (${regulars.length})`);
      ok(bossWave.targets.length === 5, `${tag} sniper boss wave has 5 targets (${bossWave.targets.length})`);
      ok(Array.isArray(boss.bossCovers) && boss.bossCovers.length >= 2, `${tag} sniper boss has cover anchors`);
    }
  }
}

// Partial-cover hit tests: revealed body above the cover lip must be hittable.
const base = { hidden: true, role: 'enemy', height: 1.8, y: 0, x: 0, z: -10, coverTop: 0.8, coverHittable: true };
ok(hitTestPerson({ ...base, coverK: 0.25 }, { x: 0.22, y: 1.0, z: -10 }) === 'body', 'mid-duck torso above cover is a body hit');
ok(hitTestPerson({ ...base, coverK: 0.25 }, { x: 0.22, y: 0.7, z: -10 }) === null, 'body below cover lip stays shielded');
ok(hitTestPerson({ ...base, coverK: 1 }, { x: 0, y: 0.85, z: -10 }) === 'head', 'fully tucked crown above cover is a head hit');
ok(hitTestPerson({ ...base, coverK: 1 }, { x: 0, y: 0.4, z: -10 }) === null, 'fully tucked body below cover is shielded');
ok(hitTestPerson({ ...base, coverK: 0 }, { x: 0.22, y: 1.0, z: -10 }) === 'body', 'upright exposed body is hittable');

console.log(failures ? `FAILURES: ${failures}` : 'ALL LOGIC TESTS PASSED');
process.exit(failures ? 1 : 0);
