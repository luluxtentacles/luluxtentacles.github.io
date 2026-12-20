// ---------- world generation lab: seven distinct clean-room Three.js worlds ----------
import * as THREE from 'three';
import { WORLD_INFO, BUILDERS } from './worldgens.js?v=sv101';

const BY_ID = Object.fromEntries(WORLD_INFO.map((w) => [w.id, w]));

function statsOf(scene) {
  let meshes = 0, lights = 0, tris = 0;
  scene.traverse((o) => {
    if (o.isMesh || o.isInstancedMesh) {
      const count = o.isInstancedMesh ? o.count : 1;
      meshes += count;
      const g = o.geometry;
      if (g) {
        const n = g.index ? g.index.count : (g.attributes.position ? g.attributes.position.count : 0);
        tris += Math.floor(n / 3) * count;
      }
    }
    if (o.isLight) lights++;
  });
  return { meshes, lights, tris };
}

// Fixed preview camera only: drop geometry outside the active view's frustum
// (widened for aspect and pan margin).
function pruneToViews(scene, views) {
  const list = Object.values(views || {}).filter((v) => v && v.cam && v.look);
  const frustums = list.map((v) => {
    const cam = new THREE.PerspectiveCamera((v.fov || 42) * 1.12, (16 / 9) * 1.3, 0.2, 1800);
    cam.position.set(v.cam[0], v.cam[1], v.cam[2]);
    cam.up.set(0, 1, 0);
    cam.lookAt(v.look[0], v.look[1], v.look[2]);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
    return new THREE.Frustum().setFromProjectionMatrix(
      new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
    );
  });
  if (!frustums.length) return 0;
  const box = new THREE.Box3();
  const victims = [];
  for (const child of scene.children) {
    if (!child || child.isLight || child.isCamera) continue;
    box.setFromObject(child).expandByScalar(12);
    if (box.isEmpty()) continue;
    if (!frustums.some((f) => f.intersectsBox(box))) victims.push(child);
  }
  for (const c of victims) {
    scene.remove(c);
    c.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
  }
  return victims.length;
}

function disposeScene(scene) {
  scene.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) { m.dispose && m.dispose(); }
    }
  });
  if (scene.fog) scene.fog = null;
}

function createViewer(info, large, seed0) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-label', `${info.title} world generation preview`);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const state = { seed: seed0, view: 'hero', scene: null, views: null, stats: null, mode: 'hero', pruned: 0 };
  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.4, 1600);

  function build(seed) {
    if (state.scene) disposeScene(state.scene);
    state.seed = seed >>> 0;
    const built = BUILDERS[info.id](state.seed);
    state.views = built.views;
    state.pruned = pruneToViews(built.scene, [built.views[state.view] || built.views.hero]);
    state.scene = built.scene;
    state.stats = statsOf(built.scene);
    renderer.render(state.scene, camera); // warm up materials
  }
  function applyView() {
    const v = state.views[state.view] || state.views.hero;
    camera.fov = v.fov || 42;
    camera.aspect = 16 / 9;
    camera.position.set(v.cam[0], v.cam[1], v.cam[2]);
    camera.up.set(0, 1, 0);
    camera.lookAt(v.look[0], v.look[1], v.look[2]);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
  }
  function resize() {
    const w = large ? Math.max(320, Math.min(1180, canvas.clientWidth || 1040)) : 640;
    renderer.setSize(w, Math.round(w * 9 / 16), false);
  }
  function render() {
    applyView();
    renderer.render(state.scene, camera);
  }
  build(seed0);
  resize();
  render();
  return {
    info, canvas, camera, state,
    setView(v) {
      if (v === state.view) { render(); return; }
      state.view = v;
      build(state.seed);
      render();
    },
    setSeed(s) { build(s); render(); },
    resize() { resize(); render(); },
    dispose() { if (state.scene) disposeScene(state.scene); renderer.dispose(); },
  };
}

function makeCard(viewer, single) {
  const info = viewer.info;
  const card = document.createElement('article');
  card.className = 'card';

  const head = document.createElement('div');
  head.className = 'card-head';
  const h2 = document.createElement('h2');
  h2.textContent = info.title;
  const fn = document.createElement('span');
  fn.className = 'fn';
  fn.textContent = info.fn;
  head.append(h2, fn);
  if (!single) {
    const alone = document.createElement('a');
    alone.className = 'alone';
    alone.href = `?world=${info.id}`;
    alone.textContent = 'open alone ↗';
    head.append(alone);
  }

  const wrap = document.createElement('div');
  wrap.className = 'canvas-wrap';
  const tag = document.createElement('span');
  tag.className = 'tag';
  tag.textContent = viewer.state.views.hero.label || 'hero view';
  wrap.append(viewer.canvas, tag);

  const blurb = document.createElement('p');
  blurb.className = 'blurb';
  blurb.textContent = info.blurb;

  const source = document.createElement('p');
  source.className = 'source';
  source.innerHTML = `implementation: clean-room Three.js study inspired by <a href="${info.source}" target="_blank" rel="noopener">${info.sourceName}</a>`;

  const stats = document.createElement('p');
  stats.className = 'stats';
  function refreshStats() {
    const s = viewer.state.stats;
    stats.innerHTML = `<b>${s.meshes}</b> meshes · <b>${Math.round(s.tris / 1000)}k</b> tris · <b>${s.lights}</b> lights · <b>${viewer.state.pruned}</b> off-camera pruned · seed <b>${viewer.state.seed}</b>`;
  }
  refreshStats();

  const controls = document.createElement('div');
  controls.className = 'controls';
  const btnHero = document.createElement('button');
  btnHero.className = 'btn on'; btnHero.textContent = 'hero view';
  const btnOver = document.createElement('button');
  btnOver.className = 'btn'; btnOver.textContent = 'overview';
  const btnSeed = document.createElement('button');
  btnSeed.className = 'btn'; btnSeed.textContent = 'reroll seed';
  const note = document.createElement('span');
  note.className = 'tag';
  note.style.position = 'static';
  note.style.background = 'transparent';
  note.style.border = 'none';
  note.style.padding = '.45rem 0 0';

  function setView(v) {
    viewer.setView(v);
    btnHero.classList.toggle('on', v === 'hero');
    btnOver.classList.toggle('on', v === 'overview');
    const cur = viewer.state.views[v] || viewer.state.views.hero;
    tag.textContent = cur.label || v;
    note.textContent = `camera ${cur.cam.join(', ')} · fov ${cur.fov}°`;
  }
  btnHero.addEventListener('click', () => { setView('hero'); refreshStats(); });
  btnOver.addEventListener('click', () => { setView('overview'); refreshStats(); });
  btnSeed.addEventListener('click', () => {
    const next = (Math.imul(viewer.state.seed ^ 0x9e3779b1, 2654435761) ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;
    viewer.setSeed(next);
    refreshStats();
  });
  controls.append(btnHero, btnOver, btnSeed, note);
  setView('hero');

  card.append(head, wrap, blurb, source, stats, controls);
  return card;
}

function boot() {
  const grid = document.getElementById('grid');
  const single = document.getElementById('single');
  const foot = document.getElementById('footNote');
  const params = new URLSearchParams(location.search);
  const wanted = params.get('world');
  const seedParam = parseInt(params.get('seed') || '1337', 10);
  const baseSeed = Number.isNaN(seedParam) ? 1337 : seedParam >>> 0;
  const ids = wanted && BY_ID[wanted] ? [wanted] : WORLD_INFO.map((w) => w.id);

  grid.innerHTML = '';
  single.innerHTML = '';
  const viewers = [];

  if (ids.length === 1) {
    grid.hidden = true;
    single.hidden = false;
    const viewer = createViewer(BY_ID[ids[0]], true, baseSeed);
    viewers.push(viewer);
    const card = makeCard(viewer, true);
    const back = document.createElement('p');
    back.className = 'nav';
    back.innerHTML = '<a href="./worldtest.html">&larr; all world implementations</a> &nbsp; <a href="./">&larr; back to silent vesper</a>';
    single.append(back, card);
    foot.textContent = `Single world: ${BY_ID[ids[0]].title} — ${BY_ID[ids[0]].fn}, clean-room Three.js study inspired by ${BY_ID[ids[0]].sourceName}.`;
    if (window.ResizeObserver) new ResizeObserver(() => viewer.resize()).observe(viewer.canvas);
  } else {
    grid.hidden = false;
    single.hidden = true;
    ids.forEach((id, i) => {
      const viewer = createViewer(BY_ID[id], false, (baseSeed + i * 7919) >>> 0);
      viewers.push(viewer);
      grid.append(makeCard(viewer, false));
    });
    foot.textContent = `Seven clean-room Three.js world implementations compared: ${ids.map((id) => BY_ID[id].fn).join(', ')}. Each is built from seeded Three.js primitives and InstancedMesh; links point at the upstream projects that inspired the technique.`;
  }
  window.addEventListener('resize', () => { for (const v of viewers) v.resize(); });
}

boot();
