import assert from 'node:assert/strict';
import {register} from 'node:module';
import {readFileSync} from 'node:fs';
register('./real-three-loader.mjs', import.meta.url);
globalThis.document = {createElement: () => {
  const cv = {width: 1, height: 1};
  const pixels = (w, h) => ({data: new Uint8ClampedArray(w * h * 4), width: w, height: h});
  const g = new Proxy({canvas: cv, createLinearGradient: () => ({addColorStop() {}}), createRadialGradient: () => ({addColorStop() {}}), measureText: s => ({width: String(s).length * 8}), getImageData: (x, y, w, h) => pixels(w, h), createImageData: pixels}, {get: (o, k) => k in o ? o[k] : () => {}});
  cv.getContext = () => g; return cv;
}};
const THREE = await import('three');
const base = '../src/';
const {makeTestContract} = await import(base + 'contracts.js');
const {transferKind} = await import(base + 'mission-transit.js');
const {buildLocation} = await import(base + 'world-builders.js');
const {buildVcopStage} = await import(base + 'vcop-stage.js');
const {buildChaseStage} = await import(base + 'chase-stage.js');
const {buildDeparture} = await import(base + 'destination-arrival.js');
const {createAreaTransition, destinationEntrance, destinationLocalPath} = await import(base + 'area-streaming.js');
const {firstRailObstruction} = await import(base + 'rail-clearance.js');

// --- 1. No nonzero rail.fade path may exist in game.js -----------------------
{
  const src = readFileSync(new URL('../src/game.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /r\.fade\s*=(?![ \t]*0\b)/, 'a rail frame sets a nonzero fade');
  assert.doesNotMatch(src, /S\.rail\s*=\s*\{[^}]*?fade:(?![ \t]*0\b)/s, 'a rail starts with a nonzero fade');
  assert.doesNotMatch(src, /fade:\s*set\.shared/, 'conditional rail fade path present');
  assert.match(src, /\/\/ One continuous shot: no fade to black at either end of the leg\.\s*\n\s*r\.fade=0;/);
}

// --- 2. Every gallery join is hosted; no fallback is logged ------------------
const V = p => new THREE.Vector3(p.x ?? p[0], p.y ?? p[1], p.z ?? p[2]);
function sceneFor(w) {
  const s = new THREE.Scene();
  const lay = w.missionLayout || (w.mode === 'vcop' && w.arcadeLayout);
  if (w.mode === 'chase') buildChaseStage(s, {forward: !!w.forwardChase});
  else if (lay) buildVcopStage(s, w.location, lay);
  else buildLocation(s, w.location);
  s.updateMatrixWorld(true);
  return s;
}
function camFor(w) {
  const lay = w.missionLayout || w.arcadeLayout;
  const sc = (w.mode === 'vcop' || w.missionLayout) && lay?.scenes?.length ? lay.scenes.at(-1) : null;
  return {cam: V(sc?.cam || w.vantage.cam), look: V(sc?.look || w.vantage.look)};
}
{
  const gallery = makeTestContract('TTRANS', 'a');
  const logged = [];
  const origWarn = console.warn, origInfo = console.info;
  console.warn = (...a) => logged.push(a.join(' '));
  console.info = (...a) => logged.push(a.join(' '));
  let joins = 0, linked = 0, toggled = 0;
  try {
    for (let i = 0; i + 1 < gallery.waves.length; i++) {
      const from = gallery.waves[i], to = gallery.waves[i + 1], kind = transferKind(from, to);
      const isLinked = !!(from.airborne && to.roofLanding && from.linkedRoof && from.linkedRoof === to.linkedRoof);
      if (isLinked) { linked++; continue; }
      const fromScene = sceneFor(from), toScene = sceneFor(to);
      const {cam, look} = camFor(from);
      const dep = buildDeparture(fromScene, from, to, cam, look, []);
      const enterA = destinationEntrance(to);
      const localPts = destinationLocalPath(to, enterA, toScene);
      const stage = createAreaTransition({fromScene, toScene, fromWave: from, toWave: to, depSet: dep, kind, enterA, localPts});
      assert.ok(stage, `${kind}: join must be hosted`);
      // Camera path must not cross solid architecture in the host scene.
      const hit = firstRailObstruction(stage.host, stage.hostPts, []);
      assert.equal(hit, null, `${kind}: camera rail crosses solid geometry (${hit && hit.point.toArray().map(n => n.toFixed(2))})`);
      // Sampling the rail must not flip any mesh visibility (frustum pop guard).
      stage.resume?.();
      const vis = [];
      stage.host.traverse(o => { if (o.isMesh) { vis.push([o, o.visible]); } });
      for (let k = 0; k <= 1.0001; k += 0.05) { stage.sample(Math.min(1, k)); }
      for (const [o, before] of vis) if (o.visible !== before) toggled++;
      assert.equal(toggled, 0, `${kind}: mesh visibility toggled during the rail`);
      stage.release();
      joins++;
    }
  } finally {
    console.warn = origWarn; console.info = origInfo;
  }
  const fallbacks = logged.filter(l => /fallback|Shared transition/i.test(l));
  assert.deepEqual(fallbacks, [], 'no silent fallback may be logged');
  assert.equal(joins, 14, `all 14 gallery joins hosted (${joins})`);
  assert.equal(linked, 1, 'one linked roof landing (shared arrival, no host)');
}
console.log('Transition handoff: no rail fade, no fallback, clear camera rails, no in-rail mesh toggles passed.');
