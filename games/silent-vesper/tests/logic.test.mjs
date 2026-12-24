// Pure logic tests for Silent Vesper - no browser, no WebGL, no rendering.
// Run from this folder:  node logic.test.mjs
import { register } from 'node:module';

register('./three-loader.mjs', import.meta.url);

const { makeStageContract } = await import('../src/contracts.js?v=sv105');
const { hitTestPerson, effectiveCoverTop } = await import('../src/ballistics.js?v=sv105');
const { hashSeed, BOSS_POST_PEEK_AIM, BOSS_VCOP_POST_PEEK_AIM } = await import('../src/config.js?v=sv105');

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
    const areas = c.waves.filter(w=>!w.roofExtraction&&!w.airExitRappel).length;
    ok(areas >= 4 && c.waves.every((w) => !!w.stageAreaLabel), `${tag} has expected areas (${areas})`);
    ok(new Set(c.modes).size >= 3 && c.modes.includes('vcop') && c.modes.includes('sniper') && c.modes.includes('chase'),
      `${tag} includes vcop, sniper and chase (${c.modes.join(',')})`);
    const bossWave = c.waves[c.waves.length - 1];
    ok(bossWave.bossBattle === true, `${tag} final area is a boss battle`);
    const boss = bossWave.chars.find((ch) => ch.role === 'boss' && ch.bossBattle);
    ok(!!boss, `${tag} has a boss actor`);
    const regulars = bossWave.chars.filter((ch) => ch.isTarget && ['enemy','sniper'].includes(ch.role));
    if (bossWave.mode === 'vcop') {
      const bossSpots = bossWave.arcadeLayout.enemySpots;
      const wantByRoom = [0, 1, 2].map((room) =>
        Math.min(9, Math.max(0, bossSpots.filter((sp) => sp.scene === room).length - 3)));
      const wantRegulars = wantByRoom.reduce((a, n) => a + n, 0);
      ok(regulars.length === wantRegulars, `${tag} VCOP boss fields every spare cover spot as a raider (${regulars.length}/${wantRegulars})`);
      const byRoom = [0, 1, 2].map((room) => regulars.filter((ch) => ch.arcadeScene === room).length);
      ok(byRoom.every((n, i) => n === wantByRoom[i]), `${tag} VCOP boss raiders match room spare spots (${byRoom.join('/')} vs ${wantByRoom.join('/')})`);
      ok(Array.isArray(bossWave.bossCoverSets) && bossWave.bossCoverSets.length === 3
        && bossWave.bossCoverSets.every((set) => set.length === 3),
        `${tag} VCOP boss reserves 3 covers in each of 3 rooms`);
      const clash = regulars.some((ch) => bossWave.bossCoverSets.some((set) =>
        set.some((cv) => Math.hypot(cv.x - ch.x, cv.z - ch.z) < 0.5)));
      ok(!clash, `${tag} VCOP boss covers do not overlap regular raider spots`);
      ok(bossWave.targets.length === regulars.length + 1, `${tag} VCOP boss wave has ${regulars.length + 1} targets (${bossWave.targets.length})`);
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

// Perspective cover line: a barrier in front projects lower on the target's
// plane from an elevated camera, so exposed torso below the prop's world top
// must still be hittable (the sniper-roof case).
const sniperHidden = { ...base, x: 0, z: 0, y: 0, coverTop: 0.9, coverFront: 0.95, coverK: 1 };
const roofCam = { x: 0, y: 20, z: 30 };
const roofShield = effectiveCoverTop(sniperHidden, roofCam);
ok(roofShield < 0.35, `roof camera projects cover lip low (${roofShield.toFixed(2)}m)`);
const loweredTorso = { x: 0.2, y: 0.40, z: 0 };
ok(hitTestPerson(sniperHidden, loweredTorso, roofShield) === 'body', 'visible crouched torso below physical cover top is hittable');
ok(hitTestPerson(sniperHidden, loweredTorso) === null, 'without camera projection the physical cover lip still shields');
ok(BOSS_POST_PEEK_AIM === 2.0, 'sniper boss post-peek aim tell is a full 2 seconds');
ok(BOSS_VCOP_POST_PEEK_AIM === 2.5, 'VCOP boss post-peek aim tell is a full 2.5 seconds');

console.log(failures ? `FAILURES: ${failures}` : 'ALL LOGIC TESTS PASSED');
process.exit(failures ? 1 : 0);
