import assert from 'node:assert/strict';
import {register} from 'node:module';
register('./real-three-loader.mjs', import.meta.url);
// Canvas rasterisation is a browser responsibility; the real Three.js geometry
// is what these sight-line checks need.
globalThis.document = {createElement: () => {
  const cv = {width: 1, height: 1};
  const pixels = (w, h) => ({data: new Uint8ClampedArray(w * h * 4), width: w, height: h});
  const g = new Proxy({canvas: cv, createLinearGradient: () => ({addColorStop() {}}), createRadialGradient: () => ({addColorStop() {}}), measureText: s => ({width: String(s).length * 8}), getImageData: (x, y, w, h) => pixels(w, h), createImageData: pixels}, {get: (o, k) => k in o ? o[k] : () => {}});
  cv.getContext = () => g; return cv;
}};
const THREE = await import('three');
const {makeStageContract, makeTestContract} = await import('../src/contracts.js');
const {buildVcopStage} = await import('../src/vcop-stage.js');
const {buildUpperPosts} = await import('../src/upper-posts.js');
const {sightGeometry, sightClear} = await import('../src/vcop-visibility.js');

// Mirror game.js: barricade peek shift 1.35 m at full lean, rise 0.32 m.
const PEEK_LATERAL = 1.35 * (1 - 0.32);
const PEEK_RISE = 0.32 * (1 - 0.2);
// Tall covers: the enemy leans out sideways by 0.88 m (wide 1.06 m).
// Low covers: pop over the top or lean out 0.43 / 0.68 m.
const TALL = new Set(['pillar', 'foundation']);

function perpendicular(x, z, cx, cz) {
  const dx = cx - x, dz = cz - z, l = Math.hypot(dx, dz) || 1;
  return {x: -dz / l, z: dx / l};
}

function checkLayout(lay) {
  const scene = new THREE.Scene();
  buildVcopStage(scene, 'test', lay);
  buildUpperPosts(scene, lay);
  const entries = sightGeometry(scene);
  const issues = [];
  let enemies = 0, tallEnemies = 0;
  for (let s = 0; s < lay.scenes.length; s++) {
    const sc = lay.scenes[s];
    const cam = new THREE.Vector3(sc.cam.x, sc.cam.y, sc.cam.z);
    const fx = sc.look.x - sc.cam.x, fz = sc.look.z - sc.cam.z, fl = Math.hypot(fx, fz) || 1;
    const rx = -fz / fl, rz = fx / fl;
    const eyes = [-1, 1].map((side) => ({
      name: side < 0 ? 'peekL' : 'peekR',
      p: new THREE.Vector3(cam.x + rx * side * PEEK_LATERAL, cam.y + PEEK_RISE, cam.z + rz * side * PEEK_LATERAL),
    }));
    const covers = lay.covers.filter((c) => c.scene === s);
    for (const e of lay.enemySpots.filter((e) => e.scene === s)) {
      let c = null, cd = 9;
      for (const cv of covers) {
        const d = Math.hypot(cv.x - e.x, cv.z - e.z);
        if (d < cd) { cd = d; c = cv; }
      }
      if (!c) continue;
      enemies++;
      const tall = TALL.has(c.kind);
      if (tall) tallEnemies++;
      const fy = e.y || 0;
      const lat = perpendicular(sc.cam.x, sc.cam.z, c.x, c.z);
      const pts = [];
      if (tall) {
        for (const side of [-1, 1]) for (const off of [0.88, 1.06]) {
          pts.push(new THREE.Vector3(c.x + lat.x * side * off, fy + 1.48, c.z + lat.z * side * off));
        }
        if (Number.isFinite(e.peekX)) pts.push(new THREE.Vector3(e.peekX, fy + 1.48, e.peekZ));
      } else {
        pts.push(new THREE.Vector3(c.x, fy + 1.42, c.z));
        for (const side of [-1, 1]) for (const off of [0.43, 0.68]) {
          pts.push(new THREE.Vector3(c.x + lat.x * side * off, fy + 1.42, c.z + lat.z * side * off));
        }
      }
      // For every full-lean eye, the enemy must have at least one exposed pose
      // visible: no pillar, foundation panel or wall wing may swallow the lane.
      for (const ey of eyes) {
        const ok = pts.some((p) => sightClear(entries, ey.p, p));
        if (!ok) issues.push({scene: s, enemy: e.group, cover: c.kind, eye: ey.name});
      }
      // The designated exposure point (used for boss covers and initial poses)
      // must also stay visible from the resting camera for tall covers.
      if (tall && Number.isFinite(e.peekX)) {
        const genOk = sightClear(entries, cam, new THREE.Vector3(e.peekX, fy + 1.48, e.peekZ));
        if (!genOk) issues.push({scene: s, enemy: e.group, cover: c.kind, eye: 'base(genPeek)'});
      }
    }
  }
  return {issues, enemies, tallEnemies};
}

const layouts = [], seen = new Set();
const addContract = (c) => c.waves.forEach((w) => {
  const lay = w.arcadeLayout || w.missionLayout;
  if (!lay || lay.kind !== 'rooms' || lay.rooftop || lay.train) return;
  if (seen.has(lay.id)) return;
  seen.add(lay.id);
  layouts.push(lay);
});
for (const code of ['TEXITSTREET', 'TSTREETENTRY', 'TCITY', 'TROOFESCAPE', 'TROOFSNIPER', 'TELEVATOR']) {
  try { addContract(makeTestContract(code, 'a')); } catch (e) { /* not every seed exposes every mode */ }
}
for (let seed = 1; seed <= 5; seed++) {
  for (const route of ['a', 'b']) {
    try { addContract(makeStageContract(seed, 0, route, 'normal')); } catch (e) {}
  }
}
assert(layouts.length >= 6, `expected at least 6 indoor layouts, got ${layouts.length}`);

let totalEnemies = 0, totalTall = 0;
const failed = [];
for (const lay of layouts) {
  const r = checkLayout(lay);
  totalEnemies += r.enemies;
  totalTall += r.tallEnemies;
  if (r.issues.length) failed.push({layout: lay.id, issues: r.issues});
}
assert(totalTall >= 15, `expected tall-cover enemies in sample, got ${totalTall}`);
for (const f of failed) {
  console.error('occluded peek lane', f.layout, JSON.stringify(f.issues.slice(0, 6)));
}
assert.equal(failed.length, 0, `indoor peek exposure lanes occluded in ${failed.length}/${layouts.length} layouts`);
console.log(`Indoor peek sightlines clear: ${totalEnemies} enemy exposures (${totalTall} behind tall covers) across ${layouts.length} layouts.`);
