// Fast no-render checks for test seeds, zigzag VCOP routes and escape paths.
import { register } from 'node:module';
register('./three-loader.mjs', import.meta.url);
const { makeTestContract, testScenarioForSeed } = await import('../src/contracts.js?v=sv101');
const { planVcopPath, vcopFloorAt, vcopLocalToWorld } = await import('../src/vcop-nav.js?v=sv101');
const { generateVcopLayout } = await import('../src/vcop-gen.js?v=sv101');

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
    const dirs = w.arcadeLayout.dirs || [];
    const validDirs = ['forward', 'left', 'right'];
    ok(dirs.length === 3 && dirs.every((d) => validDirs.includes(d)) && dirs[0] !== dirs[1] && dirs[1] !== dirs[2], `TVCOP uses a three-block turning chain (${dirs.join(' -> ')})`);
    const cornered = w.arcadeLayout.transitions.every((t) => {
      if (!t.exit || !t.entry || !t.corner || !(t.armA > 2) || !(t.armB > 2) || !t.dirOut || !t.dirIn) return false;
      const dot = t.dirOut.x * t.dirIn.x + t.dirOut.z * t.dirIn.z;
      return Math.abs(dot) < 0.01;
    });
    ok(cornered && w.arcadeLayout.transitions.length === 2, 'TVCOP connectors are real right-angle door-to-door turns');
    const rooms = w.arcadeLayout.rooms || [];
    const aabbHit = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.z0 < b.z1 && a.z1 > b.z0;
    ok(rooms.length === 3 && !aabbHit(rooms[0], rooms[1]) && !aabbHit(rooms[1], rooms[2]) && !aabbHit(rooms[0], rooms[2]), 'TVCOP rooms do not overlap');
    const legDist = [0, 1].map((i) => Math.hypot(xs[i + 1] - xs[i], zs[i + 1] - zs[i]));
    ok(legDist.every((d) => d > 12), `TVCOP rooms are real world-space legs (${legDist.map((d) => d.toFixed(1)).join(' -> ')})`);
    const routes = w.arcadeLayout.transitions.map((t) => t.route).filter((r) => Array.isArray(r) && r.length);
    ok(routes.length === 2 && routes.every((r) => Math.hypot(r[r.length - 1].x - r[0].x, r[r.length - 1].z - r[0].z) > 4), 'TVCOP rail routes cross the real doorway corridors');
    const dirVec = (d) => d === 'left' ? { x: -1, z: 0 } : d === 'right' ? { x: 1, z: 0 } : { x: 0, z: -1 };
    const roomFacing = w.arcadeLayout.scenes.map((sc, i) => {
      const dv = dirVec(dirs[i]);
      const lx = sc.look.x - sc.cam.x, lz = sc.look.z - sc.cam.z;
      const l = Math.hypot(lx, lz) || 1;
      return (lx / l) * dv.x + (lz / l) * dv.z;
    });
    ok(roomFacing.every((dot) => dot > 0.96), `TVCOP rooms face their travel direction (${roomFacing.map((v) => v.toFixed(2)).join(', ')})`);
    ok(w.arcadeLayout.transitions.some((t) => Math.abs((t.y1 || 0) - (t.y0 || 0)) > 0.2), 'TVCOP has a stair/height transition');
    const cs = w.arcadeLayout.civSpots.filter((s) => s.scene === 0);
    const sp = cs[0] || w.arcadeLayout.civSpots[0];
    const lastRm = w.arcadeLayout.rooms[w.arcadeLayout.rooms.length - 1];
    const exit = { x: lastRm.exitInside.x, y: w.arcadeLayout.floors[2] || 0, z: lastRm.exitInside.z };
    const path = planVcopPath(w.arcadeLayout, { x: sp.x, y: sp.y || 0, z: sp.z }, exit, []);
    ok(!!path && path.length >= 2 && Math.hypot(path[path.length - 1].x - exit.x, path[path.length - 1].z - exit.z) < 0.3, `indoor civilian has a door/stairs escape path (${path ? path.length : 0} pts)`);
  }
  if (code === 'TVBOSS') {
    const regs = w.chars.filter((ch) => ch.isTarget && ['enemy','sniper'].includes(ch.role));
    ok(w.bossBattle && w.targets.length === 10 && regs.length === 9, 'TVBOSS = boss + 3 raiders x 3 rooms');
    ok(Array.isArray(w.bossCoverSets) && w.bossCoverSets.every((s) => s.length === 3), 'TVBOSS reserves 3 boss covers per room');
  }
  if (code === 'TSBOSS') {
    const regs = w.chars.filter((ch) => ch.isTarget && ['enemy','sniper'].includes(ch.role));
    ok(w.bossBattle && w.mode === 'sniper' && regs.length === 4 && w.targets.length === 5, 'TSBOSS = sniper boss + 4 guards');
  }
  if (code === 'TCONTR') {
    ok(w.mode === 'sniper' && w.chars.some((ch) => ch.role === 'contract' && ch.isTarget), 'TCONTR has a sniper contract target');
    ok(w.chars.filter((ch) => ch.isTarget && ['enemy','sniper'].includes(ch.role)).length >= 4, 'TCONTR has guards');
    ok(w.chars.every((ch) => (ch.y || 0) >= 0), 'TCONTR actors have non-negative spawn heights');
  }
}

// Both families: every generated VCOP layout is a coherent chain whose rooms/
// street chunks are rotated together and connected by straight or cornered
// arms, with camera-anchored routes and mix across generated layouts.
let seenStraight = 0, seenCorner = 0;
const planVariety = new Set();
for (const style of ['rooms', 'street']) {
  for (const seed of [11, 23, 37, 41, 59, 67, 83, 97]) {
    const lay = generateVcopLayout({ seed, stageIndex: seed % 5, waveIndex: seed % 4, style });
    const dirs = lay.dirs || [], trs = lay.transitions || [];
    let dirsOk = lay.chain === true && dirs.length === 3 && dirs.every((d) => ['forward', 'left', 'right'].includes(d))
      && Array.isArray(lay.shapes) && lay.shapes.length === 2; // straight-only routes are now valid too
    if (dirsOk) {
      for (let i = 0; i < 2; i++) {
        if (lay.shapes[i] === 'straight') dirsOk = dirsOk && dirs[i] === dirs[i + 1];
        else dirsOk = dirsOk && dirs[i] !== dirs[i + 1]
          && !((dirs[i] === 'left' && dirs[i + 1] === 'right') || (dirs[i] === 'right' && dirs[i + 1] === 'left'));
      }
    }
    const okTurns = trs.length === 2 && trs.every((t, i) => {
      if (!t.exit || !t.entry || !t.corner || !t.dirOut || !t.dirIn || !(t.armA > 0) || !(t.armB > 0)) return false;
      const r = t.route || [], sc0 = lay.scenes[i], sc1 = lay.scenes[i + 1];
      if (r.length < 4) return false;
      // route starts along the current camera facing and arrives behind the
      // next camera along its facing, so the rail never drifts in sideways
      const f0 = Math.hypot(sc0.look.x - sc0.cam.x, sc0.look.z - sc0.cam.z) || 1;
      const a0 = Math.hypot(r[0].x - sc0.cam.x, r[0].z - sc0.cam.z) || 1;
      const startDot = ((sc0.look.x - sc0.cam.x) * (r[0].x - sc0.cam.x) + (sc0.look.z - sc0.cam.z) * (r[0].z - sc0.cam.z)) / (f0 * a0);
      const last = r[r.length - 1];
      const f1 = Math.hypot(sc1.look.x - sc1.cam.x, sc1.look.z - sc1.cam.z) || 1;
      const a1 = Math.hypot(sc1.cam.x - last.x, sc1.cam.z - last.z) || 1;
      const endDot = ((sc1.look.x - sc1.cam.x) * (sc1.cam.x - last.x) + (sc1.look.z - sc1.cam.z) * (sc1.cam.z - last.z)) / (f1 * a1);
      if (!(startDot > 0.9 && endDot > 0.9)) return false;
      if (t.shape === 'straight' || t.straight) {
        return t.shape === 'straight' && t.straight === true
          && t.dirOut.x === t.dirIn.x && t.dirOut.z === t.dirIn.z;
      }
      const dot = t.dirOut.x * t.dirIn.x + t.dirOut.z * t.dirIn.z;
      if (Math.abs(dot) > 0.01 || r.length < 8) return false;
      const farOut = r.some((p) => (p.x - t.exit.x) * t.dirOut.x + (p.z - t.exit.z) * t.dirOut.z > t.armA * 0.75);
      const farIn = r.some((p) => (p.x - t.corner.x) * t.dirIn.x + (p.z - t.corner.z) * t.dirIn.z > t.armB * 0.75);
      return farOut && farIn;
    });
    const faceOk = lay.scenes.every((sc, i) => {
      const dv = dirs[i] === 'left' ? { x: -1, z: 0 } : dirs[i] === 'right' ? { x: 1, z: 0 } : { x: 0, z: -1 };
      const lx = sc.look.x - sc.cam.x, lz = sc.look.z - sc.cam.z, l = Math.hypot(lx, lz) || 1;
      return (lx / l) * dv.x + (lz / l) * dv.z > 0.96;
    });
    const rs = lay.rooms || [];
    const hit = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.z0 < b.z1 && a.z1 > b.z0;
    const noOverlap = rs.length === 3 && !hit(rs[0], rs[1]) && !hit(rs[1], rs[2]) && !hit(rs[0], rs[2]);
    const p0 = { x: rs[0].center.x, y: lay.floors[0] || 0, z: rs[0].center.z };
    const p2 = { x: rs[2].exitInside.x, y: lay.floors[2] || 0, z: rs[2].exitInside.z };
    const path = planVcopPath(lay, p0, p2, []);
    const navOk = !!path && path.length > 3 && Math.hypot(path[path.length - 1].x - p2.x, path[path.length - 1].z - p2.z) < 0.4;
    if (trs.some((t) => t.straight)) seenStraight++;
    if (trs.some((t) => !t.straight)) seenCorner++;
    planVariety.add(`${dirs.join('>')}:${(lay.shapes || []).join('/')}`);
    ok(dirsOk && okTurns && faceOk && noOverlap && navOk,
      `${style}/${seed} chain (${dirs.join('>')}/${(lay.shapes || []).join('+')}) dirs=${dirsOk} turns=${okTurns} face=${faceOk} clear=${noOverlap} nav=${navOk}`);
  }
}
ok(seenStraight > 0 && seenCorner > 0 && planVariety.size >= 4,
  `VCOP transition shapes vary (straight=${seenStraight}, corner=${seenCorner}, plans=${planVariety.size})`);

console.log(fails ? `FAILURES: ${fails}` : 'ALL SCENARIO TESTS PASSED');
process.exit(fails ? 1 : 0);
