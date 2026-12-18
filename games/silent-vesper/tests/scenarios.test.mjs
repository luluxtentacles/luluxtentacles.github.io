// Fast no-render checks for test seeds, zigzag VCOP routes and escape paths.
import { register } from 'node:module';
register('./three-loader.mjs', import.meta.url);
const { makeTestContract, testScenarioForSeed } = await import('../src/contracts.js?v=sv68');
const { planVcopPath, vcopFloorAt, vcopLocalToWorld } = await import('../src/vcop-nav.js?v=sv68');

let fails = 0;
const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) fails++; };

for (const code of ['TVCOP', 'TVBOSS', 'TSBOSS', 'TCONTR']) {
  ok(testScenarioForSeed(code) === code, `${code} recognised as a test seed`);
  const c = makeTestContract(code, 'a');
  ok(c.testMode === true && c.waves.length === 1, `${code} has one stage / one area`);
  const w = c.waves[0];
  if (code === 'TVCOP') {
    ok(w.mode === 'vcop' && w.arcadeLayout.kind === 'rooms', 'TVCOP is an indoor VCOP room');
    ok(w.targets.length >= 1, `TVCOP has targets (${w.targets.length})`);
    const xs = w.arcadeLayout.scenes.map((s) => s.cam.x);
    const zs = w.arcadeLayout.scenes.map((s) => s.cam.z);
    const dxs = w.arcadeLayout.roomDx || [];
    const dirs = w.arcadeLayout.legDirs || [];
    const axes = w.arcadeLayout.transitions.map((t) => t.axis);
    ok(dirs.length === 2 && dirs[0] !== dirs[1] && dirs.every((d) => ['forward', 'left', 'right'].includes(d)), `TVCOP mixes two travel directions (${dirs.join(' + ')})`);
    ok(axes.includes('x') && axes.includes('z'), `TVCOP mixes forward and side room legs (${axes.join(', ')})`);
    const legDist = [0, 1].map((i) => Math.hypot(xs[i + 1] - xs[i], zs[i + 1] - zs[i]));
    ok(legDist.every((d) => d > 12), `TVCOP rooms are real world-space legs (${legDist.map((d) => d.toFixed(1)).join(' -> ')})`);
    const routes = w.arcadeLayout.transitions.map((t) => t.route).filter((r) => Array.isArray(r) && r.length);
    ok(routes.length === 2 && routes.every((r) => Math.hypot(r[r.length - 1].x - r[0].x, r[r.length - 1].z - r[0].z) > 4), 'TVCOP rail routes cross the real doorway corridors');
    const dirVec = (d) => d === 'left' ? { x: -1, z: 0 } : d === 'right' ? { x: 1, z: 0 } : { x: 0, z: -1 };
    const roomFacing = w.arcadeLayout.scenes.map((sc, i) => {
      const dv = dirVec(dirs[Math.min(i, 1)]);
      const lx = sc.look.x - sc.cam.x, lz = sc.look.z - sc.cam.z;
      const l = Math.hypot(lx, lz) || 1;
      return (lx / l) * dv.x + (lz / l) * dv.z;
    });
    ok(roomFacing.every((dot) => dot > 0.99), `TVCOP rooms face their travel direction (${roomFacing.map((v) => v.toFixed(2)).join(', ')})`);
    ok(w.arcadeLayout.transitions.some((t) => Math.abs((t.y1 || 0) - (t.y0 || 0)) > 0.2), 'TVCOP has a stair/height transition');
    const cs = w.arcadeLayout.civSpots.filter((s) => s.scene === 0);
    const sp = cs[0] || w.arcadeLayout.civSpots[0];
    const lastRm = w.arcadeLayout.rooms[w.arcadeLayout.rooms.length - 1];
    const exit = { x: w.arcadeLayout.roomDx[2], y: w.arcadeLayout.floors[2] || 0, z: Math.min(lastRm.z0, lastRm.z1) + 1.15 };
    const path = planVcopPath(w.arcadeLayout, { x: sp.x, y: sp.y || 0, z: sp.z }, exit, []);
    ok(!!path && path.length >= 2 && Math.abs(path[path.length - 1].z - exit.z) < 0.2, `indoor civilian has a door/stairs escape path (${path ? path.length : 0} pts)`);
  }
  if (code === 'TVBOSS') {
    const regs = w.chars.filter((ch) => ch.isTarget && ch.role === 'enemy');
    ok(w.bossBattle && w.targets.length === 10 && regs.length === 9, 'TVBOSS = boss + 3 raiders x 3 rooms');
    ok(Array.isArray(w.bossCoverSets) && w.bossCoverSets.every((s) => s.length === 3), 'TVBOSS reserves 3 boss covers per room');
  }
  if (code === 'TSBOSS') {
    const regs = w.chars.filter((ch) => ch.isTarget && ch.role === 'enemy');
    ok(w.bossBattle && w.mode === 'sniper' && regs.length === 4 && w.targets.length === 5, 'TSBOSS = sniper boss + 4 guards');
  }
  if (code === 'TCONTR') {
    ok(w.mode === 'sniper' && w.chars.some((ch) => ch.role === 'contract' && ch.isTarget), 'TCONTR has a sniper contract target');
    ok(w.chars.filter((ch) => ch.isTarget && ch.role === 'enemy').length >= 4, 'TCONTR has guards');
    ok(w.chars.every((ch) => (ch.y || 0) >= 0), 'TCONTR actors have non-negative spawn heights');
  }
}
console.log(fails ? `FAILURES: ${fails}` : 'ALL SCENARIO TESTS PASSED');
process.exit(fails ? 1 : 0);
