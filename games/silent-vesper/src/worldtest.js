// ---------- world generation lab: compares every district builder ----------
import * as THREE from 'three';
import { LOCATIONS, FOV_WIDE } from './config.js?v=sv14';
import { buildLocation } from './world-builders.js?v=sv14';

const ORDER = ['avenue', 'rooftop', 'tower', 'docks', 'bridge'];

const OLD_CAM = {
  avenue: { cam: { x: 0, y: 15.5, z: 27 }, look: { x: 0, y: 1.2, z: -9 } },
  rooftop: { cam: { x: 0, y: 12.5, z: 24 }, look: { x: 0, y: 1.2, z: -5 } },
  tower: { cam: { x: 0, y: 12.5, z: 26 }, look: { x: 0, y: 3.0, z: -7 } },
  docks: { cam: { x: 0, y: 14, z: 26 }, look: { x: 0, y: 1.5, z: -6 } },
  bridge: { cam: { x: 0, y: 12.5, z: 26 }, look: { x: 0, y: 1.5, z: -8 } },
};

const INFO = {
  avenue: {
    title: 'Neon Mile · avenue',
    fn: 'buildAvenue(scene)',
    blurb: 'Street-canyon generator: 26 building rows per side extended from z=150 to z≈-140, a 320m road and sidewalk slab, lane dashes, street lamps, signs, market stalls, skybridge, balconies and lit window alcoves with warm front lights.',
  },
  rooftop: {
    title: 'Hotel Vesper roof · rooftop',
    fn: 'buildRooftop(scene)',
    blurb: 'Rooftop set lifted onto a generated hotel tower: deck, pool, bar, cabanas and VIP terrace, plus a foreground vantage tower and seeded city blocks on a shared ground plane so the roof reads as a real high-rise at ~80–100m.',
  },
  tower: {
    title: 'Vesper Tower atrium · tower',
    fn: 'buildTower(scene)',
    blurb: 'Interior hall generator: the executive floor, mezzanine and gallery are extended back toward the camera with a 100m atrium hall, mullioned glass side walls, repeated columns, ceiling light strips and two neon fill lights.',
  },
  docks: {
    title: 'Vesper Docks · docks',
    fn: 'buildDocks(scene)',
    blurb: 'Harbour generator: quay, warehouse wall, container stacks, crane and loading dock over an extended water plane, with seeded city backdrop, a foreground freighter silhouette, barge and mooring posts for depth.',
  },
  bridge: {
    title: 'Vesper Bridge · bridge',
    fn: 'buildBridge(scene)',
    blurb: 'Linear corridor generator: deck and sidewalks stretched to 146m (z=-38…108), repeating neon truss portals every 10m, extended piers, lane dashes, edge lines and lamp posts running all the way back to the far bridge-house vantages.',
  },
};

function addMarkers(scene, loc) {
  const group = new THREE.Group();
  group.name = 'worldtest-markers';
  const matGround = new THREE.MeshBasicMaterial({ color: 0x4fe6ff });
  const matElev = new THREE.MeshBasicMaterial({ color: 0xffd166 });
  for (const s of loc.spots) {
    const mat = s.place === 'elevated' ? matElev : matGround;
    const y = s.y || 0;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.8, 6), mat);
    body.position.set(s.x, y + 0.9, s.z);
    group.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 8, 6), mat);
    head.position.set(s.x, y + 1.95, s.z);
    group.add(head);
  }
  const routeMat = new THREE.LineBasicMaterial({ color: 0xff4fd8, transparent: true, opacity: 0.85 });
  for (const r of loc.routes) {
    const a = r.axis === 'x'
      ? new THREE.Vector3(r.min, 0.12, r.z)
      : new THREE.Vector3(r.x, 0.12, r.min);
    const b = r.axis === 'x'
      ? new THREE.Vector3(r.max, 0.12, r.z)
      : new THREE.Vector3(r.x, 0.12, r.max);
    const geo = new THREE.BufferGeometry().setFromPoints([a, b]);
    group.add(new THREE.Line(geo, routeMat));
  }
  scene.add(group);
  return group;
}

function sceneStats(scene, loc, vp) {
  let meshes = 0, lights = 0, tris = 0;
  scene.traverse((o) => {
    if (o.isMesh) {
      meshes++;
      const g = o.geometry;
      if (g) {
        const n = g.index ? g.index.count : (g.attributes.position ? g.attributes.position.count : 0);
        tris += Math.floor(n / 3);
      }
    }
    if (o.isLight) lights++;
  });
  let minD = Infinity, maxD = 0;
  for (const s of loc.spots) {
    const d = Math.hypot(s.x - vp.cam.x, (s.y || 0) + 0.9 - vp.cam.y, s.z - vp.cam.z);
    if (d < minD) minD = d;
    if (d > maxD) maxD = d;
  }
  const fog = scene.fog ? `${Math.round(scene.fog.near)}–${Math.round(scene.fog.far)}m` : 'none';
  return { meshes, lights, tris, spots: loc.spots.length, routes: loc.routes.length, minD: Math.round(minD), maxD: Math.round(maxD), fog };
}

const scopeFovFor = (zoom) => THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(FOV_WIDE / 2)) * 0.72 / zoom));

function createViewer(id, large) {
  const loc = LOCATIONS[id];
  const vp = loc.vantages[0];
  const scene = new THREE.Scene();
  const ref = buildLocation(scene, id);
  const markers = addMarkers(scene, loc);
  const stats = sceneStats(scene, loc, vp);

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-label', `${id} world generation preview`);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const camera = new THREE.PerspectiveCamera(FOV_WIDE, 16 / 9, 0.35, 1400);
  let mode = 'wide';
  let frameW = large ? 1040 : 640, frameH = large ? 585 : 360;

  function applyCamera() {
    let c = vp.cam, l = vp.look;
    let fov = FOV_WIDE;
    if (mode === 'old') { c = OLD_CAM[id].cam; l = OLD_CAM[id].look; fov = FOV_WIDE; }
    if (mode === 'scope') { fov = scopeFovFor(3); }
    camera.fov = fov;
    camera.position.set(c.x, c.y, c.z);
    camera.lookAt(l.x, l.y, l.z);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
  }
  function resize() {
    frameW = large ? Math.max(320, Math.min(1180, canvas.clientWidth || 1040)) : 640;
    frameH = Math.round(frameW * 9 / 16);
    renderer.setSize(frameW, frameH, false);
  }
  function render() {
    applyCamera();
    renderer.render(scene, camera);
  }

  resize();
  render();
  return { id, loc, vp, scene, markers, stats, canvas, renderer, camera, mode, resize, render, setMode(m) { mode = m; render(); }, ref };
}

function makeCard(viewer, opts) {
  const info = INFO[viewer.id];
  const s = viewer.stats;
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
  if (!opts.single) {
    const alone = document.createElement('a');
    alone.className = 'alone';
    alone.href = `?world=${viewer.id}`;
    alone.textContent = 'open alone ↗';
    head.append(alone);
  }

  const wrap = document.createElement('div');
  wrap.className = 'canvas-wrap';
  const tag = document.createElement('span');
  tag.className = 'tag';
  tag.textContent = `wide ${FOV_WIDE}° · true-scale far vantage`;
  wrap.append(viewer.canvas, tag);

  const blurb = document.createElement('p');
  blurb.className = 'blurb';
  blurb.textContent = info.blurb;

  const stats = document.createElement('p');
  stats.className = 'stats';
  stats.innerHTML = `<b>${s.meshes}</b> meshes · <b>${Math.round(s.tris / 1000)}k</b> tris · <b>${s.lights}</b> lights · ` +
    `<b>${s.spots}</b> spots · <b>${s.routes}</b> lanes · target range <b>${s.minD}–${s.maxD}m</b> · fog ${s.fog}`;

  const controls = document.createElement('div');
  controls.className = 'controls';
  const btnWide = document.createElement('button');
  btnWide.className = 'btn on'; btnWide.textContent = 'wide 30°';
  const btnScope = document.createElement('button');
  btnScope.className = 'btn'; btnScope.textContent = 'scope 3×';
  const btnOld = document.createElement('button');
  btnOld.className = 'btn'; btnOld.textContent = 'old compact';
  const btnMarks = document.createElement('button');
  btnMarks.className = 'btn on'; btnMarks.textContent = 'spots + lanes';
  const note = document.createElement('span');
  note.className = 'tag';
  note.style.position = 'static';
  note.style.background = 'transparent';
  note.style.border = 'none';
  note.style.padding = '.45rem 0 0';
  note.textContent = 'vantage: ' + viewer.vp.name;

  function setMode(m) {
    viewer.setMode(m);
    for (const [b, key] of [[btnWide, 'wide'], [btnScope, 'scope'], [btnOld, 'old']]) b.classList.toggle('on', key === m);
    tag.textContent = m === 'wide' ? `wide ${FOV_WIDE}° · true-scale far vantage` : m === 'scope' ? 'scope 3× · zoomed' : 'old compact camera (pre-expansion)';
  }
  btnWide.addEventListener('click', () => setMode('wide'));
  btnScope.addEventListener('click', () => setMode('scope'));
  btnOld.addEventListener('click', () => setMode('old'));
  btnMarks.addEventListener('click', () => {
    viewer.markers.visible = !viewer.markers.visible;
    btnMarks.classList.toggle('on', viewer.markers.visible);
    viewer.render();
  });
  controls.append(btnWide, btnScope, btnOld, btnMarks, note);

  card.append(head, wrap, blurb, stats, controls);
  return card;
}

function boot() {
  const grid = document.getElementById('grid');
  const single = document.getElementById('single');
  const foot = document.getElementById('footNote');
  const wanted = new URLSearchParams(location.search).get('world');
  const ids = wanted && ORDER.includes(wanted) ? [wanted] : ORDER;

  grid.innerHTML = '';
  single.innerHTML = '';

  const viewers = [];
  if (ids.length === 1) {
    grid.hidden = true;
    single.hidden = false;
    const viewer = createViewer(ids[0], true);
    viewers.push(viewer);
    const card = makeCard(viewer, { single: true });
    const back = document.createElement('p');
    back.className = 'nav';
    back.innerHTML = '<a href="./worldtest.html">&larr; all five generators</a> &nbsp; <a href="./">&larr; back to silent vesper</a>';
    single.append(back, card);
    foot.textContent = 'Single view: ' + INFO[ids[0]].title + ' — ' + INFO[ids[0]].fn;
    const ro = new ResizeObserver(() => { viewer.resize(); viewer.render(); });
    ro.observe(viewer.canvas);
  } else {
    grid.hidden = false;
    single.hidden = true;
    for (const id of ids) {
      const viewer = createViewer(id, false);
      viewers.push(viewer);
      grid.append(makeCard(viewer, { single: false }));
    }
    foot.textContent = 'Five builders compared: ' + ids.map((id) => `build${id[0].toUpperCase() + id.slice(1)}()`).join(', ') + '. Click any generator to open it alone.';
  }
  window.addEventListener('resize', () => {
    for (const v of viewers) { v.resize(); v.render(); }
  });
}

boot();
