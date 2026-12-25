import {EXPANSION_SPECS} from './expansion-layouts.js?v=sv107';
// Procedural Virtua Cop section generator. Pure and seeded: produces the same
// layout shape as the legacy VCOP_LAYOUT plus env metadata for vcop-stage.
// Two families: outdoor neon streets and indoor room-to-room runs. Every layout
// has three connected camera areas (often on different floors, linked by real
// stairs/escalators/corridors), 6 cover props per section (each with a gunman
// spot behind it), civilians off the firing lanes, and scene-0 pairs for
// hostage / charge / medkit placement.
import { VCOP_FOV, mulberry32 } from './config.js?v=sv174';
import { vcopFloorAt, vcopObstacleBoxes, vcopPointBlocked } from './vcop-nav.js?v=sv107';

export const VCOP_LABELS = {
  'vc-car': 'behind a car', 'vc-crates': 'behind crates', 'vc-barrier': 'behind a barrier',
  'vc-skip': 'behind a skip', 'vc-desk': 'behind a desk', 'vc-counter': 'behind a counter',
  'vc-sofa': 'behind a sofa', 'vc-shelf': 'behind a shelf', 'vc-pillar': 'behind a pillar',
  'vc-adstand': 'behind an ad stand', 'vc-planter': 'behind a planter',
  'vc-foundation': 'behind a foundation pillar',
  'vc-sidewalk': 'on the pavement', 'vc-floor': 'in the room', 'vc-open': 'in the open',
};
const GROUP_OF = {
  car: 'vc-car', crates: 'vc-crates', barrier: 'vc-barrier', dumpster: 'vc-skip',
  desk: 'vc-desk', counter: 'vc-counter', sofa: 'vc-sofa', shelf: 'vc-shelf', pillar: 'vc-pillar',
  adstand: 'vc-adstand', planter: 'vc-planter', foundation: 'vc-foundation',
};
// How far behind the cover centre the gunman stands, along the camera ray.
const BACK_OF = {
  car: 2.05, dumpster: 1.55, crates: 1.45, barrier: 1.45,
  desk: 1.35, counter: 1.45, sofa: 1.35, shelf: 1.5, pillar: 0.95,
  adstand: 1.35, planter: 1.35, foundation: 0.95,
};
const PILLAR_KINDS = new Set(['pillar', 'foundation']);
const isPillarKind = (kind) => PILLAR_KINDS.has(kind);
const STREET_KINDS = ['car', 'crates', 'barrier', 'dumpster', 'pillar', 'adstand', 'planter'];
const ROOM_KINDS = ['desk', 'counter', 'sofa', 'shelf', 'crates', 'barrier', 'pillar', 'foundation', 'adstand'];
const STREET_AREAS = [
  'neon arcade street', 'lantern market lane', 'rain-slick promenade',
  'harbour boardwalk', 'night bazaar', 'electric boulevard', 'skyline overpass',
  'old-town crossing', 'dockyard approach', 'midtown plaza', 'back-alley arcade',
  'tramway avenue', 'sodium strip', 'glasshouse walk',
];
const ROOM_AREAS = [
  'gilded suites', 'midnight offices', 'sealed arcade', 'velvet lounge',
  'transit galleries', 'hotel lobby', 'stock-exchange floor', 'museum annex',
  'penthouse corridor', 'basement vault', 'mall atrium', 'server hall',
  'theatre mezzanine', 'sky lobby', 'records vault', 'foundation hall',
];
const STREET_THEMES = ['street', 'market', 'docks', 'bazaar', 'overpass', 'metro'];
const ROOM_THEMES = ['suite', 'office', 'mall', 'arcade', 'club', 'hotel', 'museum', 'vault', 'clinic', 'foodhall', 'theatre'];
const PARKING_KINDS = ['car','pillar','foundation','barrier','crates','dumpster'];
const METRO_KINDS = ['pillar','barrier','adstand','counter','shelf','crates'];

const clampN = (v, a, b) => Math.max(a, Math.min(b, v));
const r2 = (v) => Math.round(v * 100) / 100;

function shuffleWith(arr, rand) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function hTan() { return Math.tan((VCOP_FOV * Math.PI / 180) / 2) * (16 / 9); }

// Approximate projection test (same framing as the probe): point must sit
// comfortably inside the 16:9 arcade frame from this section's camera.
function screenOk(cam, look, x, z, y = 1.3, margin = 0.86) {
  const fx = look.x - cam.x, fz = look.z - cam.z;
  const fl = Math.hypot(fx, fz) || 1;
  const ux = fx / fl, uz = fz / fl;
  const px = x - cam.x, pz = z - cam.z;
  const along = px * ux + pz * uz;
  if (along < 2.2) return false;
  const lateral = Math.abs(px * uz - pz * ux);
  if (lateral > along * hTan() * margin) return false;
  const vHalf = (VCOP_FOV * Math.PI / 180) / 2;
  const lookPitch = Math.atan2(look.y - cam.y, fl);
  const pointPitch = Math.atan2(y - cam.y, along);
  return Math.abs(pointPitch - lookPitch) <= vHalf * margin;
}

// A rough check that a cover prop does not sit on the line camera -> point.
function lineClear(cam, p, x, z, margin) {
  const vx = x - cam.x, vz = z - cam.z;
  const vl = Math.hypot(vx, vz) || 1;
  const ux = vx / vl, uz = vz / vl;
  for (const c of p) {
    const cx = c.x - cam.x, cz = c.z - cam.z;
    const along = cx * ux + cz * uz;
    if (along < 0.7 || along > vl - 0.6) continue;
    const lat = Math.abs(cx * uz - cz * ux);
    if (lat < margin) return false;
  }
  return true;
}

// The staged player cover leans the eye sideways while peeking (game.js:
// barricade shift 1.35 m * (1 - 0.32) at full lean). Enemy exposures are also
// validated from both leaned-out eyes so no pillar, foundation panel or
// parked car can slide in front of an enemy while the player peeks.
const PEEK_EYE_LATERAL = 1.35 * (1 - 0.32);
const PEEK_BLOCK_R = { pillar: 0.72, foundation: 0.74, car: 1.3 };
const PEEK_LEAN = 0.86;
const PEEK_WIDE_LEAN = 0.68;
function peekEyeSpots(sc) {
  const fx = sc.look.x - sc.cam.x, fz = sc.look.z - sc.cam.z;
  const fl = Math.hypot(fx, fz) || 1;
  const rx = -fz / fl, rz = fx / fl;
  return [-1, 1].map((side) => ({ x: sc.cam.x + rx * side * PEEK_EYE_LATERAL, z: sc.cam.z + rz * side * PEEK_EYE_LATERAL }));
}
// Only tall props can swallow a standing/leaning torso; low covers are cleared
// by popping over the top, so they stay out of the peek-eye test.
function peekSightClear(eye, covers, x, z) {
  const vx = x - eye.x, vz = z - eye.z;
  const vl = Math.hypot(vx, vz) || 1;
  const ux = vx / vl, uz = vz / vl;
  for (const c of covers) {
    const r = PEEK_BLOCK_R[c.kind];
    if (!r) continue;
    const cx = c.x - eye.x, cz = c.z - eye.z;
    const along = cx * ux + cz * uz;
    if (along < 0.7 || along > vl - 0.35) continue;
    if (Math.abs(cx * uz - cz * ux) < r) return false;
  }
  return true;
}
function peekEyesClear(eyes, covers, x, z) {
  return eyes.every((eye) => peekSightClear(eye, covers, x, z));
}
// Poses the runtime actually exposes for an enemy behind this cover.
function exposurePoints(sc, c, e) {
  const fx = c.x - sc.cam.x, fz = c.z - sc.cam.z;
  const fl = Math.hypot(fx, fz) || 1;
  const rx = -fz / fl, rz = fx / fl;
  const out = [];
  if (isPillarKind(c.kind)) {
    for (const side of [-1, 1]) out.push({ x: c.x + rx * side * PEEK_LEAN, z: c.z + rz * side * PEEK_LEAN });
    if (e && Number.isFinite(e.peekX)) out.push({ x: e.peekX, z: e.peekZ });
  } else {
    out.push({ x: c.x, z: c.z });
    for (const side of [-1, 1]) out.push({ x: c.x + rx * side * PEEK_WIDE_LEAN, z: c.z + rz * side * PEEK_WIDE_LEAN });
  }
  return out;
}
// One lean side must stay exposed from the resting camera and both peek eyes;
// the designated peek point (boss covers, initial exposure) must stay clear too.
function exposureSetClear(eyes, covers, sc, x, z, kind, peek) {
  const all = covers.concat([{ x, z, kind }]);
  const fx = x - sc.cam.x, fz = z - sc.cam.z, fl = Math.hypot(fx, fz) || 1;
  const rx = -fz / fl, rz = fx / fl;
  const clear = (px, pz) => peekEyesClear(eyes, all, px, pz);
  if (isPillarKind(kind)) {
    if (peek && Number.isFinite(peek.x) && !clear(peek.x, peek.z)) return false;
    return [-1, 1].some((side) => clear(x + rx * side * PEEK_LEAN, z + rz * side * PEEK_LEAN));
  }
  if (!clear(x, z)) return false;
  return [-1, 1].some((side) => clear(x + rx * side * PEEK_WIDE_LEAN, z + rz * side * PEEK_WIDE_LEAN));
}
function coverExposuresClear(eyes, covers, sc, x, z, kind, peek) {
  return exposureSetClear(eyes, covers, sc, x, z, kind, peek);
}
// Existing enemies must stay exposed from the resting camera and both peek eyes.
function enemiesStayVisible(eyes, sc, enemies, covers, extra) {
  const all = extra ? covers.concat([extra]) : covers;
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i], c = covers[i];
    if (!c) continue;
    const pts = exposurePoints(sc, c, e);
    if (isPillarKind(c.kind)) {
      const genOk = !Number.isFinite(e.peekX) || peekEyesClear(eyes, all, e.peekX, e.peekZ);
      const sideOk = pts.slice(0, 2).some((p) => peekEyesClear(eyes, all, p.x, p.z));
      if (!genOk || !sideOk) return false;
    } else {
      if (!peekEyesClear(eyes, all, pts[0].x, pts[0].z)) return false;
      if (!pts.slice(1).some((p) => peekEyesClear(eyes, all, p.x, p.z))) return false;
    }
  }
  return true;
}
// Slab test: does the sightline a->b cross the wall rectangle (x0..x1, z±pad)?
function sightHitsWall(ax, az, bx, bz, x0, x1, wz, pad = 0.24) {
  const xa = Math.min(x0, x1), xb = Math.max(x0, x1);
  const dx = bx - ax, dz = bz - az;
  let t0 = 0, t1 = 1;
  for (const [o, d, lo, hi] of [[ax, dx, xa, xb], [az, dz, wz - pad, wz + pad]]) {
    if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) return false; }
    else {
      let ta = (lo - o) / d, tb = (hi - o) / d;
      if (ta > tb) { const s = ta; ta = tb; tb = s; }
      t0 = Math.max(t0, ta); t1 = Math.min(t1, tb);
      if (t0 > t1) return false;
    }
  }
  return true;
}

// Rough exposed half-widths of each cover kind, used when a pair of flanking
// captors has to see past a prop.
const COVER_R = {
  car: 1.05, crates: 0.86, barrier: 1.16, dumpster: 1.0, desk: 1.05, counter: 1.2,
  sofa: 1.05, shelf: 0.9, pillar: 0.66, adstand: 0.84, planter: 0.95, foundation: 0.7,
};
// Conservative rotated footprint clearance, not centre distance alone.
function coverGap(c,kind,x,z){
  const dims={car:[1.02,2.35],crates:[1.22,.55],barrier:[1.18,.28],dumpster:[1.05,.58],pillar:[.7,.58],adstand:[.75,.32],planter:[.86,.45],foundation:[.75,.58],desk:[1.06,.5],counter:[1.24,.42],sofa:[1.06,.5],shelf:[.92,.3]};
  const [a,b]=dims[c.kind]||dims.crates,[u,v]=dims[kind]||dims.crates;
  return Math.abs(c.x-x)>=a+u+.14*(b+v)+1.0 || Math.abs(c.z-z)>=b+v+.14*(a+u)+1.0;
}
function coverClear(cam, covers, x, z, pad) {
  const vx = x - cam.x, vz = z - cam.z;
  const vl = Math.hypot(vx, vz) || 1;
  const ux = vx / vl, uz = vz / vl;
  for (const c of covers) {
    const cx = c.x - cam.x, cz = c.z - cam.z;
    const along = cx * ux + cz * uz;
    if (along < 0.7 || along > vl - 0.4) continue;
    const lat = Math.abs(cx * uz - cz * ux);
    if (lat < (COVER_R[c.kind] || 0.95) + pad) return false;
  }
  return true;
}

function civBehindEnemy(enemySpots, scene, cam, x, z) {
  for (const e of enemySpots) {
    if (e.scene !== scene) continue;
    const vx = e.x - cam.x, vz = e.z - cam.z;
    const el = Math.hypot(vx, vz) || 1;
    const ux = vx / el, uz = vz / el;
    const cx = x - cam.x, cz = z - cam.z;
    const along = cx * ux + cz * uz;
    if (along <= el + 0.8) continue;
    if (Math.abs(cx * uz - cz * ux) < 1.15) return true;
  }
  return false;
}

export function generateVcopLayout(opts = {}) {
  const seed = (opts.seed != null ? opts.seed : 1) >>> 0;
  const stageIndex = opts.stageIndex != null ? opts.stageIndex : 0;
  const waveIndex = opts.waveIndex != null ? opts.waveIndex : 0;
  const routeB = opts.route === 'b';
  const style = opts.style === 'rooms' ? 'rooms' : (opts.style === 'street' ? 'street' : null);
  const mix = Math.imul(seed ^ Math.imul(stageIndex + 1, 0x9e3779b1) ^ Math.imul(waveIndex + 7, 0x85ebca6b), 0x27d4eb2d);
  const rs = ((mix ^ (routeB ? 0x5bd1e995 : 0x1b873593)) >>> 0) || 1;
  const rand = mulberry32(rs);
  const rooftop=!!opts.rooftop, roofIndex=opts.roofExtraction?2:0;
  const indoor = rooftop || (style ? style === 'rooms' : (rand() < 0.5));
  const locId = opts.locId || 'avenue';
  let rooms = null;
  let roomHalf = 7.4, roomHeight = 4.4;
  let zNear = indoor ? 38 : 42, zFar = indoor ? -33 : -36;
  let roadHalf = 5.2, sidewalkEdge = 10.2;

  // ---- procedural areas, floors and connected transitions ----
  const STAIR_LEN = 4.2;
  const areaPool = indoor ? ROOM_AREAS : STREET_AREAS;
  const themePool = indoor ? ROOM_THEMES : STREET_THEMES;
  const areaNames = shuffleWith(areaPool, rand).slice(0, 3);
  const areaThemes = shuffleWith(themePool, rand);
  const underground = !rooftop && !opts.roomTheme && (rs % (indoor ? 2 : 3) === 0 || locId === 'metro');
  const mixed = !indoor && underground;
  if (underground) {
    areaNames[0] = indoor ? 'station concourse' : 'street entrance';
    areaNames[1] = 'underground car park'; areaNames[2] = 'subway platform';
    areaThemes[0] = indoor ? 'office' : 'street';
    areaThemes[1] = 'parking'; areaThemes[2] = 'subway';
  }
  const expansion=EXPANSION_SPECS[locId];
  if(expansion){areaThemes[0]=expansion.theme;areaNames[0]=indoor?(expansion.indoorLabel||{canal:"flood control station",foundry:"turbine hall",datahub:"server exchange",terminal:"ticket concourse"}[locId]||expansion.label):expansion.label;}
  if(rooftop){areaNames.splice(0,3,opts.roofTheme==='harbour'?'harbour relay helipad':'communications tower roof',opts.roofTheme==='harbour'?'control offices':'network operations centre',opts.roofTheme==='harbour'?'engineering workshop':'service and power floor');areaThemes.splice(0,3,'office',opts.roofTheme==='harbour'?'office':'vault',opts.roofTheme==='harbour'?'museum':'office');}
  if(indoor&&!underground&&!rooftop){
    const labels={suite:'residential suites',office:'Meridian offices',mall:'Halcyon shopping galleria',arcade:'Pixel Nine arcade',club:'Afterimage lounge',hotel:'Sable House hotel lobby',museum:'Saito exhibition gallery',vault:'secure storage',clinic:'Aster medical centre',foodhall:'Lantern food court',theatre:'Mirage cinema lobby'};
    if(opts.roomTheme)areaThemes.splice(0,3,opts.roomTheme,opts.roomTheme==='mall'?'mall':'office',opts.roomTheme==='mall'?'office':'vault');
    for(let i=0;i<3;i++)if(labels[areaThemes[i]])areaNames[i]=labels[areaThemes[i]];
  }
  const theme = areaThemes[0];
  const floorPats = indoor
    ? [[0, 2.2, 4.4], [0, 2.2, 0], [0, 0, 2.2], [0, 2.2, 2.2], [0, 1.8, 3.6], [0, 0, 0], [2.2, 0, 0]]
    : [[0, 1.8, 1.8], [0, 1.8, 0], [0, 0, 1.8], [0, 1.7, 0], [0, 0, 1.7], [0, 0, 0], [1.8, 0, 0]];
  const floorYs = floorPats[Math.floor(rand() * floorPats.length)].slice();
  if (underground) floorYs.splice(0,3,4.4,2.2,0);
  if(rooftop){
    floorYs.splice(0,3,...(opts.roofExtraction?[0,4.2,8.4]:[18,13.8,9.6]));
    if(opts.roofExtraction){areaNames.reverse();areaThemes.reverse();}
  }
  if(opts.connectorStyle==='escalator')floorYs.splice(0,3,0,2.2,4.4);
  const boundaries = indoor ? [14, -7] : [11.6, -6.2];
  const flatBands = [
    [boundaries[0] + STAIR_LEN, indoor ? 37 : zNear],
    [boundaries[1] + STAIR_LEN, boundaries[0]],
    [zFar, boundaries[1]],
  ];
  const transKind = (dy) => {
    if (indoor) {
      if (dy > 0.3) return rand() < 0.35 ? 'escalator-up' : 'stairs-up';
      if (dy < -0.3) return rand() < 0.35 ? 'escalator-down' : 'stairs-down';
      return rand() < 0.5 ? 'archway' : 'corridor';
    }
    // Outdoor routes never pretend to be an indoor room: they turn down a side
    // street, climb a pedestrian footbridge, or pass through a building lobby.
    if (dy > 0.3) return 'pedestrian-bridge';
    if (dy < -0.3) return 'stairs-down';
    return rand() < 0.5 ? 'side-street' : 'enter-building';
  };
  const transLabels = {
    'stairs-up': 'UPSTAIRS', 'stairs-down': 'DOWNSTAIRS', 'escalator-up': 'ESCALATOR UP',
    'escalator-down': 'ESCALATOR DOWN', archway: 'THROUGH THE ARCH', corridor: 'DOWN THE CORRIDOR',
    alley: 'THROUGH THE ALLEY', ramp: 'UP THE RAMP', 'pedestrian-bridge': 'UP THE PEDESTRIAN BRIDGE',
    'side-street': 'DOWN THE SIDE STREET', 'enter-building': 'INTO THE BUILDING',
  };
  const transitions = [0, 1].map((i) => {
    const kind = transKind(floorYs[i + 1] - floorYs[i]);
    return {
      from: i, to: i + 1, kind, label: transLabels[kind] || 'ADVANCING',
      y0: r2(floorYs[i]), y1: r2(floorYs[i + 1]),
      z0: r2(boundaries[i] + STAIR_LEN), z1: r2(boundaries[i]),
      x: 0, halfW: indoor ? 2.15 : 2.4, steps: 12, name: areaNames[i + 1],
    };
  });

  // ---- camera stops on each connected floor (zigzag lateral anchors) ----
  // Room-chain synthesis inspired by graph-based dungeon generators: rooms sit
  // on a linked spine but each rail anchor alternates left/right, so every leg
  // crosses the central doorway sideways and climbs/descends the stair link
  // instead of travelling straight down one axis.
  const sideSign = rand() < 0.5 ? 1 : -1;
  const lateralX = indoor
    ? [-sideSign * 2.95, sideSign * 3.1, -sideSign * 2.65]
    : [-sideSign * 2.75, sideSign * 3.05, -sideSign * 2.45];
  const scenes = [];
  const sign = () => (rand() < 0.5 ? -1 : 1);
  if (indoor) {
    scenes.push(
      { cam: { x: r2(lateralX[0] + (rand() - 0.5) * 0.5), y: r2(floorYs[0] + 1.62), z: r2(30.2 + (rand() - 0.5) * 0.5) }, look: { x: r2(lateralX[0] * 0.28), y: r2(floorYs[0] + 1.45), z: 10 } },
      { cam: { x: r2(lateralX[1] + (rand() - 0.5) * 0.45), y: r2(floorYs[1] + 1.6), z: r2(11.2 + (rand() - 0.5) * 0.4) }, look: { x: r2(lateralX[1] * 0.28), y: r2(floorYs[1] + 1.45), z: -8 } },
      { cam: { x: r2(lateralX[2] + (rand() - 0.5) * 0.4), y: r2(floorYs[2] + 1.6), z: r2(-8.4 + (rand() - 0.5) * 0.4) }, look: { x: r2(lateralX[2] * 0.28), y: r2(floorYs[2] + 1.45), z: -24 } },
    );
    rooms = flatBands.map(([z0, z1], i) => ({ scene: i, z0, z1, floorY: floorYs[i] }));
  } else {
    scenes.push(
      { cam: { x: r2(lateralX[0] + (rand() - 0.5) * 0.7), y: r2(floorYs[0] + 1.65), z: r2(30.0 + (rand() - 0.5) * 0.8) }, look: { x: r2(lateralX[0] * 0.24), y: r2(floorYs[0] + 1.45), z: 8 } },
      { cam: { x: r2(lateralX[1] + (rand() - 0.5) * 0.7), y: r2(floorYs[1] + 1.62), z: r2(10.2 + (rand() - 0.5) * 0.5) }, look: { x: r2(lateralX[1] * 0.24), y: r2(floorYs[1] + 1.45), z: -8 } },
      { cam: { x: r2(lateralX[2] + (rand() - 0.5) * 0.7), y: r2(floorYs[2] + 1.62), z: r2(-7.4 + (rand() - 0.5) * 0.4) }, look: { x: r2(lateralX[2] * 0.24), y: r2(floorYs[2] + 1.45), z: -24 } },
    );
  }
  const railCtrl = transitions.map((t) => ({ x: 0, y: r2(Math.max(t.y0, t.y1) + 1.9), z: r2((t.z0 + t.z1) * 0.5) }));

  // ---- covers + enemy spots, per section ----
  const actionZ = indoor
    ? [[18.9, 23.8], [-1.1, 4.8], [-21.8, -14.2]]
    : [[16.4, 23.6], [-0.9, 5.2], [-22.0, -13.2]];
  const areas = actionZ.map(([zMin, zMax], i) => ({
    scene: i, name: `the ${areaNames[i]}`, theme: areaThemes[i % areaThemes.length],
    zMin, zMax, y: floorYs[i], floorY: floorYs[i], count: 6,
  }));
  const coverPool = indoor ? ROOM_KINDS : STREET_KINDS;
  const lanes = [-4.3, -2.6, -0.9, 0.85, 2.6, 4.3];
  const covers = [];
  const enemySpots = [];
  let enemySeq = 0;

  for (let s = 0; s < 3; s++) {
    const sc = scenes[s];
    const area = areas[s];
    const fy = floorYs[s];
    const kinds = shuffleWith(rooftop&&s===roofIndex?['crates','barrier','planter','crates','barrier','adstand']:area.theme === 'parking' ? PARKING_KINDS : area.theme === 'subway' ? METRO_KINDS : coverPool, rand);
    const lanePick = shuffleWith(lanes, rand).slice(0, area.count).sort((a, b) => a - b);
    const sceneCovers = [];
    const sceneEnemies = [];
    const eyes = [sc.cam, ...peekEyeSpots(sc)];
    for (let k = 0; k < area.count; k++) {
      const kind = k===0&&!rooftop?'pillar':kinds[k % kinds.length];
      const group = GROUP_OF[kind];
      const back = BACK_OF[kind];
      let placed = null;
      for (let attempt = 0; attempt < 36 && !placed; attempt++) {
        const baseX = lanePick[k] != null ? lanePick[k] : lanes[k % lanes.length];
        const x = clampN(baseX + (rand() - 0.5) * 0.75, -4.45, 4.45);
        let z, ex, ez;
        if (indoor) {
          // first few attempts stay in the room's rule-of-thirds depth, then
          // fall back to a deterministic spread so 5 covers always fit.
          z = attempt < 24 ? area.zMin + rand() * (area.zMax - area.zMin) : area.zMin + ((k + 0.5) / area.count) * (area.zMax - area.zMin);
          ex = x; ez = z - back;
          ez = Math.max(rooms[s].z0 + 0.85, ez);
        } else {
          z = attempt < 28 ? area.zMin + rand() * (area.zMax - area.zMin) : area.zMin + ((k + 0.5) / area.count) * (area.zMax - area.zMin);
          const dx = x - sc.cam.x, dz = z - sc.cam.z;
          const len = Math.hypot(dx, dz) || 1;
          ex = x + (dx / len) * back;
          ez = z + (dz / len) * back;
        }
        x: {
          if(kind==='car'&&(z<flatBands[s][0]+2.75||z>flatBands[s][1]-2.75))break x;
          if (sceneCovers.some(c=>!coverGap(c,kind,x,z))) break x;
          if (sceneCovers.some((c) => Math.abs(c.x - x) < 1.75 && Math.abs(c.z - z) < 1.55)) break x;
          if (!screenOk(sc.cam, sc.look, ex, ez, fy + 1.3, 0.86)) break x;
          if (!lineClear(sc.cam, sceneCovers, ex, ez, 0.78)) break x;
          if (!coverExposuresClear(eyes, sceneCovers, sc, x, z, kind, null)) break x;
          if (isPillarKind(kind) && scenes.some((o, oi) => oi !== s && Math.hypot(x - o.cam.x, z - o.cam.z) < 4.0)) break x;
          if (!sceneEnemies.every((e) => lineClear(sc.cam, [{ x, z }], Number.isFinite(e.peekX) ? e.peekX : e.x, Number.isFinite(e.peekZ) ? e.peekZ : e.z, isPillarKind(kind) ? 1.0 : 0.68))) break x;
          if (!enemiesStayVisible(eyes, sc, sceneEnemies, sceneCovers, { x, z, kind })) break x;
          if (indoor && (ez <= rooms[s].z0 + 0.55 || Math.abs(ex) > roomHalf - 0.85)) break x;
          let peek = null;
          if (isPillarKind(kind)) {
            const fx = ex - sc.cam.x, fz = ez - sc.cam.z, fl = Math.hypot(fx, fz) || 1;
            const rx = -fz / fl, rz = fx / fl;
            for (const side of [x >= sc.cam.x ? -1 : 1, x >= sc.cam.x ? 1 : -1]) {
              const px = ex + rx * side * 1.08, pz = ez + rz * side * 1.08;
              if (indoor && (Math.abs(px) > roomHalf - 0.6 || pz <= rooms[s].z0 + 0.45)) continue;
              if (!screenOk(sc.cam, sc.look, px, pz, fy + 1.25, 0.86)) continue;
              if (!lineClear(sc.cam, sceneCovers, px, pz, 0.72)) continue;
              if (!sceneEnemies.every((e) => lineClear(sc.cam, [{ x: px, z: pz }], e.x, e.z, 0.62))) continue;
              if (!coverExposuresClear(eyes, sceneCovers, sc, x, z, kind, { x: px, z: pz })) continue;
              peek = { side, x: r2(px), z: r2(pz) };
              break;
            }
            if (!peek) break x;
          }
          placed = { scene: s, kind, x: r2(x), z: r2(z), y: r2(fy), rot: r2((rand() - 0.5) * 0.24), group };
          if (peek) Object.assign(placed, { peekX: peek.x, peekZ: peek.z, peekSide: peek.side });
        }
      }
      if (!placed) continue;
      sceneCovers.push(placed);
      const eSp = {
        id: `vc-enemy-${++enemySeq}`, group: placed.group, place: VCOP_LABELS[placed.group],
        x: r2(indoor ? placed.x : placed.x + ((placed.x - sc.cam.x) / (Math.hypot(placed.x - sc.cam.x, placed.z - sc.cam.z) || 1)) * back),
        y: r2(fy),
        z: 0,
        faceY: 0, scene: s,
      };
      if (indoor) eSp.z = r2(Math.max(rooms[s].z0 + 0.62, placed.z - back));
      else eSp.z = r2(placed.z + ((placed.z - sc.cam.z) / (Math.hypot(placed.x - sc.cam.x, placed.z - sc.cam.z) || 1)) * back);
      eSp.peekX = placed.peekX != null ? placed.peekX : eSp.x;
      eSp.peekZ = placed.peekZ != null ? placed.peekZ : eSp.z;
      eSp.peekSide = placed.peekSide || 1;
      eSp.faceY = Math.atan2(sc.cam.x - eSp.x, sc.cam.z - eSp.z);
      sceneEnemies.push(eSp);
    }
    // hard guarantee of 6 covers per section: scan a dense grid and validate
    // every fallback spot with the same framing/sightline checks as primary.
    let guard = 0;
    const fallbackKinds = indoor ? ['crates', 'barrier', 'shelf', 'adstand'] : ['barrier', 'crates', 'planter', 'adstand'];
    while (sceneCovers.length < Math.min(7,opts.minCovers || 6) && guard++ < 60) {
      const k = sceneCovers.length;
      const kind = fallbackKinds[k % fallbackKinds.length];
      const back = BACK_OF[kind], group = GROUP_OF[kind];
      // Never relax physical clearance to meet a prop quota.
      let placed = null;
      for (let zi = 0; zi < 16 && !placed; zi++) {
        for (let xi = 0; xi < lanes.length && !placed; xi++) {
          const x = clampN(lanes[(k + xi) % lanes.length] + ((zi % 3) - 1) * 0.25, -4.35, 4.35);
          const z = r2(area.zMin + 0.15 + ((zi + (k % 3) * 0.37) / 15) * (area.zMax - area.zMin - 0.3));
          if (sceneCovers.some(c=>!coverGap(c,kind,x,z))) continue;
          let ez, ex = x;
          if (indoor) { ez = Math.max(rooms[s].z0 + 0.7, z - back); }
          else {
            const dx = x - sc.cam.x, dz = z - sc.cam.z, l = Math.hypot(dx, dz) || 1;
            ex = x + (dx / l) * back; ez = z + (dz / l) * back;
          }
          if (!screenOk(sc.cam, sc.look, ex, ez, fy + 1.3, 0.86)) continue;
          if (!lineClear(sc.cam, sceneCovers, ex, ez, 0.78)) continue;
          if (!coverExposuresClear(eyes, sceneCovers, sc, x, z, kind, null)) continue;
          if (!sceneEnemies.every((e) => lineClear(sc.cam, [{ x, z }], Number.isFinite(e.peekX) ? e.peekX : e.x, Number.isFinite(e.peekZ) ? e.peekZ : e.z, 0.68))) continue;
          if (!enemiesStayVisible(eyes, sc, sceneEnemies, sceneCovers, { x, z, kind })) continue;
          if (indoor && (ez <= rooms[s].z0 + 0.55 || Math.abs(ex) > roomHalf - 0.85 || Math.abs(x) > roomHalf - 0.85)) continue;
          placed = { scene: s, kind, x: r2(x), z, y: r2(fy), rot: 0.05, group, peekX: r2(ex), peekZ: r2(ez), peekSide: 1 };
        }
      }
      if (!placed) continue;
      sceneCovers.push(placed);
      const eSp = {
        id: `vc-enemy-${++enemySeq}`, group: placed.group, place: VCOP_LABELS[placed.group],
        x: placed.peekX, y: r2(fy), z: placed.peekZ,
        faceY: Math.atan2(sc.cam.x - placed.peekX, sc.cam.z - placed.peekZ), scene: s,
        peekX: placed.peekX, peekZ: placed.peekZ, peekSide: 1,
      };
      sceneEnemies.push(eSp);
    }
    // Extend an outside jamb to the facade. Reserve the service door and
    // keep the wing entirely outside the central rail and other cover.
    if(!rooftop)for(const c of sceneCovers){
      if(c.kind!=='pillar'||Math.abs(c.x)<2.55)continue;
      const side=Math.sign(c.x),edge=indoor?roomHalf:sidewalkEdge;
      if(Math.abs(c.z-(flatBands[s][0]+flatBands[s][1])/2)<2.65)continue;
      if(sceneCovers.some(o=>o!==c&&side*o.x>Math.abs(c.x)-1.2&&Math.abs(o.z-c.z)<(o.kind==='car'?3.1:1.55)))continue;
      const wallLen=edge-Math.abs(c.x)-.54;
      const wx0=c.x+side*.54,wx1=c.x+side*(.54+wallLen);
      const blocks=sceneEnemies.some((e,i)=>{
        const cv=sceneCovers[i]; if(!cv)return false;
        return exposurePoints(sc,cv,e).some((p)=>eyes.some((ey)=>sightHitsWall(ey.x,ey.z,p.x,p.z,wx0,wx1,c.z)));
      });
      // A long jamb that would hide an exposed enemy from the resting camera
      // or either peek eye is not built; leave the doorway open instead.
      if(blocks)continue;
      c.rot=0;c.wallSide=side;c.wallLength=wallLen;
      break;
    }
    covers.push(...sceneCovers);
    enemySpots.push(...sceneEnemies);
  }

  // ---- civilians, kept out of firing lanes and off the cover props ----
  const civSpots = [];
  let civSeq = 0;
  for (let s = 0; s < 3; s++) {
    const sc = scenes[s];
    const sameCovers = covers.filter((cv) => cv.scene === s);
    const flat = flatBands[s];
    const fy = floorYs[s];
    const zLo = Math.max(flat[0] + 0.9, sc.cam.z - 17.4);
    const zHi = Math.min(flat[1] - 0.9, sc.cam.z - 7.5);
    const cands = [];
    if (zHi > zLo + 0.6) {
      const depthCount = 9;
      const insets = indoor ? [1.05, 1.9, 2.75, 3.6] : [1.0, 1.9, 2.8, 3.7];
      for (const side of [-1, 1]) {
        for (let k = 0; k < depthCount; k++) {
          const zh = zLo + ((k + 0.35) / depthCount) * (zHi - zLo);
          for (const ins of insets) {
            const x = side * ((indoor ? roomHalf : sidewalkEdge) - ins) + (rand() - 0.5) * 0.35;
            cands.push({ x, z: zh + (rand() - 0.5) * 0.45 });
          }
        }
      }
    }
    shuffleWith(cands, rand);
    const sceneCiv = [];
    const tryAdd = (loose) => {
      for (const c of cands) {
        if (sceneCiv.length >= (loose ? 4 : 6)) break;
        const x = indoor ? clampN(c.x, -roomHalf + 0.9, roomHalf - 0.9) : clampN(c.x, -sidewalkEdge + 0.85, sidewalkEdge - 0.85);
        const z = c.z;
        if (indoor && (z <= rooms[s].z0 + 0.8 || z >= rooms[s].z1 - 0.8)) continue;
        if (sceneCiv.some((cv) => Math.hypot(cv.x - x, cv.z - z) < (loose ? 0.85 : 1.05))) continue;
        if (!screenOk(sc.cam, sc.look, x, z, fy + 1.35, loose ? 0.9 : 0.86)) continue;
        if (civBehindEnemy(enemySpots, s, sc.cam, x, z)) continue;
        if (!loose) {
          if (sameCovers.some((cv) => Math.hypot(cv.x - x, cv.z - z) < 1.35)) continue;
          if (!lineClear(sc.cam, sameCovers, x, z, 1.25)) continue;
        } else {
          if (sameCovers.some((cv) => Math.hypot(cv.x - x, cv.z - z) < 0.95)) continue;
          if (!lineClear(sc.cam, sameCovers, x, z, 1.05)) continue;
        }
        sceneCiv.push({
          id: `vc-civ-${++civSeq}`, group: indoor ? 'vc-floor' : 'vc-sidewalk',
          place: VCOP_LABELS[indoor ? 'vc-floor' : 'vc-sidewalk'],
          x: r2(x), y: r2(fy), z: r2(z), faceY: Math.atan2(sc.cam.x - x, sc.cam.z - z), scene: s,
        });
      }
    };
    tryAdd(false);
    if (sceneCiv.length < 4) tryAdd(true);
    civSpots.push(...sceneCiv);
  }

  // ---- objective pairs, always in section 0 so charges/hostages/medkits are
  // reachable from the opening view ----
  const sc0 = scenes[0];
  const pairCands = [];
  const pairXs = indoor ? [-4.0, 4.0, -4.6, 4.6, -5.2, 5.2, -5.8, 5.8] : [-4.2, 4.2, -4.8, 4.8, -5.4, 5.4, -6.0, 6.0];
  const pairZos = indoor ? [6.8, 7.4, 8.0, 8.6, 9.2, 9.8, 10.4, 10.8] : [7.2, 8.0, 8.8, 9.6, 10.4, 11.2, 12.0, 12.6];
  for (const x of pairXs) for (const zo of pairZos) pairCands.push({ x, z: sc0.cam.z - zo });
  shuffleWith(pairCands, rand);
  const c0 = covers.filter((cv) => cv.scene === 0);
  const e0 = enemySpots.filter((e) => e.scene === 0);
  const room0 = rooms ? rooms[0] : null;
  // Test the pair's hostage, captors and medkit separately: the flanking
  // captors sit +/-0.78 m off-centre and must stay inside the 50-degree frame.
  const pairVisible = (x, z, margin) => {
    for (const [px, pz, py] of [[x, z, 0.95], [x - 0.78, z, 1.5], [x + 0.78, z, 1.5], [x, z, 1.15]]) {
      if (!screenOk(sc0.cam, sc0.look, px, pz, py, margin)) return false;
    }
    return true;
  };
  const pairs = [];
  for (const c of pairCands) {
    if (pairs.length >= 4) break;
    const x = indoor ? clampN(c.x, -roomHalf + 1.25, roomHalf - 1.25) : c.x;
    const z = c.z;
    if (z < flatBands[0][0] + 0.7 || z > sc0.cam.z - 5.5) continue;
    if (indoor && (z <= room0.z0 + 0.9 || z >= room0.z1 - 0.9)) continue;
    if (!pairVisible(x, z, 0.83)) continue;
    if (e0.some((e) => Math.hypot(e.x - x, e.z - z) < 1.55)) continue;
    if (c0.some((cv) => Math.hypot(cv.x - x, cv.z - z) < 1.35)) continue;
    if (![0, -0.78, 0.78].every((ox) => coverClear(sc0.cam, c0, x + ox, z, 0.3))) continue;
    if (civSpots.some((cv) => cv.scene === 0 && Math.hypot(cv.x - x, cv.z - z) < 0.95)) continue;
    if (pairs.some((p) => Math.hypot(p.x - x, p.z - z) < 1.75)) continue;
    pairs.push({
      id: `vc-pair-${pairs.length + 1}`, x: r2(x), y: 0, z: r2(z),
      faceY: Math.atan2(sc0.cam.x - x, sc0.cam.z - z), group: 'vc-open', place: VCOP_LABELS['vc-open'], scene: 0,
    });
  }
  // Hard guarantee of three objective pairs: relax spacing only, never visibility.
  for (let pass = 0; pairs.length < 3 && pass < 3; pass++) {
    for (const c of pairCands) {
      if (pairs.length >= 3) break;
      const x = indoor ? clampN(c.x, -roomHalf + 1.15, roomHalf - 1.15) : c.x;
      const z = c.z;
      if (z < flatBands[0][0] + 0.7 || z > sc0.cam.z - 5.2) continue;
      if (indoor && (z <= room0.z0 + 0.85 || z >= room0.z1 - 0.85)) continue;
      if (!pairVisible(x, z, 0.85)) continue;
      const cw = 1.15 + pass * 0.1;
      if (c0.some((cv) => Math.hypot(cv.x - x, cv.z - z) < cw)) continue;
      if (![0, -0.78, 0.78].every((ox) => coverClear(sc0.cam, c0, x + ox, z, 0.22))) continue;
      if (civSpots.some((cv) => cv.scene === 0 && Math.hypot(cv.x - x, cv.z - z) < 0.85)) continue;
      if (pairs.some((p) => Math.hypot(p.x - x, p.z - z) < 1.1)) continue;
      pairs.push({
        id: `vc-pair-${pairs.length + 1}`, x: r2(x), y: 0, z: r2(z),
        faceY: Math.atan2(sc0.cam.x - x, sc0.cam.z - z), group: 'vc-open', place: VCOP_LABELS['vc-open'], scene: 0,
      });
    }
  }
  // Final safety net: scan a finer grid if the coarse candidates are crowded out.
  if (pairs.length < 3) {
    const fineXs = [];
    for (let fx = -6.4; fx <= 6.4; fx += 0.65) fineXs.push(indoor ? clampN(fx, -roomHalf + 1.18, roomHalf - 1.18) : fx);
    const fineZs = [];
    for (let zo = 6.7; zo <= 15.6; zo += 0.6) fineZs.push(sc0.cam.z - zo);
    for (const pad of [0.24, 0.16, 0.1]) {
      for (const z of fineZs) {
        for (const x of fineXs) {
          if (pairs.length >= 3) break;
          if (z < flatBands[0][0] + 0.7 || z > sc0.cam.z - 5.2) continue;
          if (indoor && (z <= room0.z0 + 0.85 || z >= room0.z1 - 0.85)) continue;
          if (!pairVisible(x, z, 0.85)) continue;
          if (e0.some((e) => Math.hypot(e.x - x, e.z - z) < 1.15)) continue;
          if (c0.some((cv) => Math.hypot(cv.x - x, cv.z - z) < 1.2)) continue;
          if (![0, -0.78, 0.78].every((ox) => coverClear(sc0.cam, c0, x + ox, z, pad))) continue;
          if (civSpots.some((cv) => cv.scene === 0 && Math.hypot(cv.x - x, cv.z - z) < 0.75)) continue;
          if (pairs.some((p) => Math.hypot(p.x - x, p.z - z) < 0.95)) continue;
          pairs.push({
            id: `vc-pair-${pairs.length + 1}`, x: r2(x), y: 0, z: r2(z),
            faceY: Math.atan2(sc0.cam.x - x, sc0.cam.z - z), group: 'vc-open', place: VCOP_LABELS['vc-open'], scene: 0,
          });
        }
        if (pairs.length >= 3) break;
      }
      if (pairs.length >= 3) break;
    }
  }

  // Last-resort pair pass: dense six-cover rooms can crowd the coarse/fine
  // grids, so scan the floor with tighter spacing while still keeping every
  // pair's centre and flanking captors clear of cover props.
  if (pairs.length < 3) {
    for (const relax of [{ e: 0.9, c: 0.9, pad: 0.06, spacing: 0.72, civ: 0.5 }, { e: 0.7, c: 0.7, pad: 0.02, spacing: 0.5, civ: 0.3 }]) {
      for (let z = sc0.cam.z - 5.9; z > flatBands[0][0] + 0.35; z -= 0.45) {
        if (pairs.length >= 3) break;
        for (let x = -6.2; x <= 6.2; x += 0.55) {
          if (pairs.length >= 3) break;
          const xi = indoor ? clampN(x, -roomHalf + 1.1, roomHalf - 1.1) : x;
          if (indoor && (z <= room0.z0 + 0.6 || z >= room0.z1 - 0.6)) continue;
          if (!pairVisible(xi, z, 0.88)) continue;
          if (e0.some((e) => Math.hypot(e.x - xi, e.z - z) < relax.e)) continue;
          if (c0.some((cv) => Math.hypot(cv.x - xi, cv.z - z) < relax.c)) continue;
          if (![0, -0.78, 0.78].every((ox) => coverClear(sc0.cam, c0, xi + ox, z, relax.pad))) continue;
          if (civSpots.some((cv) => cv.scene === 0 && Math.hypot(cv.x - xi, cv.z - z) < relax.civ)) continue;
          if (pairs.some((pp) => Math.hypot(pp.x - xi, pp.z - z) < relax.spacing)) continue;
          pairs.push({
            id: `vc-pair-${pairs.length + 1}`, x: r2(xi), y: 0, z: r2(z),
            faceY: Math.atan2(sc0.cam.x - xi, sc0.cam.z - z), group: 'vc-open', place: VCOP_LABELS['vc-open'], scene: 0,
          });
        }
      }
      if (pairs.length >= 3) break;
    }
  }

  const name = `the ${areaNames[0]} — ${areaNames[1]} — ${areaNames[2]}`;
  const id = `vc-${rooftop?'roof':indoor ? 'rooms' : 'street'}-${locId}-${stageIndex}-${waveIndex}-${routeB ? 'b' : 'a'}-${rs.toString(36)}`;

  // Three oriented blocks (indoor rooms or outdoor street chunks) on a real
  // turning chain. Everything was generated in a canonical local strip looking
  // local -z; each block is rigidly rotated onto its own facing, and each
  // transition is a real L-shaped side-street / corridor with a corner.
  const DIR = { forward: { x: 0, z: -1 }, left: { x: -1, z: 0 }, right: { x: 1, z: 0 } };
  const yawOf = (name) => name === 'right' ? -Math.PI / 2 : name === 'left' ? Math.PI / 2 : 0;
  const chainPlans = [
    { dirs: ['forward', 'forward', 'left'], shapes: ['straight', 'corner'] },
    { dirs: ['forward', 'left', 'left'], shapes: ['corner', 'straight'] },
    { dirs: ['left', 'left', 'forward'], shapes: ['straight', 'corner'] },
    { dirs: ['right', 'forward', 'forward'], shapes: ['corner', 'straight'] },
    { dirs: ['forward', 'left', 'forward'], shapes: ['corner', 'corner'] },
    { dirs: ['left', 'forward', 'right'], shapes: ['corner', 'corner'] },
    { dirs: ['forward', 'right', 'forward'], shapes: ['corner', 'corner'] },
    { dirs: ['right', 'forward', 'left'], shapes: ['corner', 'corner'] },
    { dirs: ['forward', 'forward', 'forward'], shapes: ['straight', 'straight'] },
    { dirs: ['left', 'left', 'left'], shapes: ['straight', 'straight'] },
    { dirs: ['right', 'right', 'forward'], shapes: ['straight', 'corner'] },
    { dirs: ['forward', 'forward', 'right'], shapes: ['straight', 'corner'] },
  ];
  const plan = rooftop ? chainPlans[[0,1,4,8][rs%4]] : chainPlans[Math.abs(rs + (indoor ? 0 : 3)) % chainPlans.length];
  const dirNames = plan.dirs.slice();
  const shapes = plan.shapes.slice();
  const localCenters = flatBands.map(([a, b]) => (a + b) * 0.5);
  const localBounds = flatBands.map(([a, b]) => [Math.min(a, b), Math.max(a, b)]);
  const geoHalfW = indoor ? roomHalf : sidewalkEdge + 4.8;
  const walkHalfW = indoor ? roomHalf : sidewalkEdge;
  const eyeH = indoor ? 1.62 : 1.65;
  const chunkHalfD = localBounds.map(([a, b]) => (b - a) * 0.5);
  const yaws = dirNames.map(yawOf);
  const aabbFor = (c, yaw, hw, hd) => {
    const cw = Math.abs(Math.cos(yaw)), sw = Math.abs(Math.sin(yaw));
    const ex = cw * hw + sw * hd, ez = sw * hw + cw * hd;
    return { x0: r2(c.x - ex), x1: r2(c.x + ex), z0: r2(c.z - ez), z1: r2(c.z + ez) };
  };
  const overlapsAabb = (a, b, pad = 1.2) =>
    a.x0 < b.x1 + pad && a.x1 > b.x0 - pad && a.z0 < b.z1 + pad && a.z1 > b.z0 - pad;
  const chunks = [];
  const centers = [{ x: 0, z: 0 }];
  const makeChunk = (scene, center) => {
    const ch = {
      scene, center: { x: r2(center.x), z: r2(center.z) },
      dir: dirNames[scene], dirVec: DIR[dirNames[scene]], yaw: yaws[scene],
      halfW: geoHalfW, walkHalfW, halfD: chunkHalfD[scene], floorY: floorYs[scene],
    };
    ch.aabb = aabbFor(ch.center, ch.yaw, geoHalfW, chunkHalfD[scene]);
    return ch;
  };
  chunks.push(makeChunk(0, centers[0]));
  const corridors = [];
  for (let i = 0; i < 2; i++) {
    const out = DIR[dirNames[i]], inn = DIR[dirNames[i + 1]];
    const cur = chunks[i];
    const exitPt = { x: cur.center.x + out.x * cur.halfD, z: cur.center.z + out.z * cur.halfD };
    if (shapes[i] === 'straight') {
      let gap = Math.max(indoor ? (i%2===0?1.45:2.6) : 3.5, Math.abs(floorYs[i+1]-floorYs[i])*2.4);
      let entryPt = null, centerNext = null, nextChunk = null;
      for (let tries = 0; tries < 14; tries++, gap += 1.4) {
        entryPt = { x: exitPt.x + out.x * gap, z: exitPt.z + out.z * gap };
        centerNext = { x: entryPt.x + inn.x * chunkHalfD[i + 1], z: entryPt.z + inn.z * chunkHalfD[i + 1] };
        nextChunk = makeChunk(i + 1, centerNext);
        if (!chunks.some((c) => overlapsAabb(nextChunk.aabb, c.aabb))) break;
      }
      chunks.push(nextChunk); centers.push(nextChunk.center);
      const midpoint = { x: r2((exitPt.x + entryPt.x) * 0.5), z: r2((exitPt.z + entryPt.z) * 0.5) };
      corridors.push({
        exit: { x: r2(exitPt.x), z: r2(exitPt.z) }, corner: midpoint,
        entry: { x: r2(entryPt.x), z: r2(entryPt.z) }, dirOut: out, dirIn: inn,
        armA: r2(gap * 0.5), armB: r2(gap * 0.5), straight: true,
      });
      continue;
    }
    const gapB = indoor ? 3.2 : 4.3;
    let armA = geoHalfW + (indoor ? 0.9 : 1.0);
    let corner = null, entryPt = null, centerNext = null, nextChunk = null;
    for (let tries = 0; tries < 24; tries++, armA += 1.0) {
      corner = { x: exitPt.x + out.x * armA, z: exitPt.z + out.z * armA };
      entryPt = { x: corner.x + inn.x * gapB, z: corner.z + inn.z * gapB };
      centerNext = { x: entryPt.x + inn.x * chunkHalfD[i + 1], z: entryPt.z + inn.z * chunkHalfD[i + 1] };
      nextChunk = makeChunk(i + 1, centerNext);
      if (!chunks.some((c) => overlapsAabb(nextChunk.aabb, c.aabb))) break;
    }
    for (let k = 1; k < 10; k++) {
      if (!chunks.some((c) => overlapsAabb(nextChunk.aabb, c.aabb))) break;
      const gb = gapB + k * 1.6;
      entryPt = { x: corner.x + inn.x * gb, z: corner.z + inn.z * gb };
      centerNext = { x: entryPt.x + inn.x * chunkHalfD[i + 1], z: entryPt.z + inn.z * chunkHalfD[i + 1] };
      nextChunk = makeChunk(i + 1, centerNext);
    }
    chunks.push(nextChunk); centers.push(nextChunk.center);
    const armB = Math.hypot(entryPt.x - corner.x, entryPt.z - corner.z);
    corridors.push({
      exit: { x: r2(exitPt.x), z: r2(exitPt.z) }, corner: { x: r2(corner.x), z: r2(corner.z) },
      entry: { x: r2(entryPt.x), z: r2(entryPt.z) }, dirOut: out, dirIn: inn,
      armA: r2(armA), armB: r2(armB), straight: false,
    });
  }
  const localPoint = (s, lx, lz) => {
    const ch = chunks[s], c = Math.cos(ch.yaw), sn = Math.sin(ch.yaw);
    return { x: r2(ch.center.x + lx * c + lz * sn), z: r2(ch.center.z - lx * sn + lz * c) };
  };
  const xf = (s, x, z) => localPoint(s, x, z - localCenters[s]);
  const localCams = scenes.map((sc) => sc.cam.z);
  const shiftObj = (o) => {
    const s = o.scene || 0;
    const q = xf(s, o.x, o.z); o.x = q.x; o.z = q.z;
    if (Number.isFinite(o.peekX)) { const q2 = xf(s, o.peekX, o.peekZ || 0); o.peekX = q2.x; o.peekZ = q2.z; }
    if (Number.isFinite(o.faceY)) o.faceY += yaws[s];
    if (Number.isFinite(o.rot)) o.rot += yaws[s];
  };
  scenes.forEach((sc, s) => {
    const cam = xf(s, sc.cam.x, sc.cam.z), look = xf(s, sc.look.x, sc.look.z);
    sc.cam.x = cam.x; sc.cam.z = cam.z; sc.look.x = look.x; sc.look.z = look.z;
  });
  covers.forEach(shiftObj); enemySpots.forEach(shiftObj); civSpots.forEach(shiftObj); pairs.forEach(shiftObj);

  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const paceFor = {
    archway: 1.35, corridor: 1.22, 'side-street': 1.16, alley: 1.28,
    'pedestrian-bridge': 1.06, 'escalator-up': 1.32, 'escalator-down': 1.32,
    'stairs-up': 0.96, 'stairs-down': 0.96,
  };
  const chainTransitions = corridors.map((co, i) => {
    const y0 = floorYs[i] || 0, y1 = floorYs[i + 1] || 0, dy = y1 - y0;
    const straight = !!co.straight;
    let kind, label;
    const enclosed = indoor || (mixed && i >= 0);
    if (enclosed) {
      if (dy > 0.3) kind = (straight && rand() < 0.55) || rand() < 0.28 ? 'escalator-up' : 'stairs-up';
      else if (dy < -0.3) kind = (straight && rand() < 0.55) || rand() < 0.28 ? 'escalator-down' : 'stairs-down';
      else kind = straight ? (co.armA+co.armB<4.4?'archway':(rand()<.6?'corridor':'archway')) : (rand()<.65?'archway':'corridor');
    } else if (dy > 0.3) kind = 'pedestrian-bridge';
    else if (dy < -0.3) kind = 'stairs-down';
    else kind = straight ? (rand() < 0.5 ? 'alley' : 'side-street') : (rand() < 0.55 ? 'alley' : 'side-street');
    if(opts.roofExtraction&&dy>.3)kind='stairs-up';
    if(opts.connectorStyle==='escalator'&&enclosed&&Math.abs(dy)>.3)kind=dy>0?'escalator-up':'escalator-down';
    label = transLabels[kind] || 'ADVANCING';
    const halfW = enclosed ? 2.15 : (kind === 'alley' ? 2.25 : 2.8);
    const pace = paceFor[kind] || 1;
    const E = co.exit, C = co.corner, N = co.entry, out = co.dirOut, inn = co.dirIn;
    const fromCam = scenes[i].cam, toCam = scenes[i + 1].cam;
    const fromClear = Math.max(0.8, localCams[i] - localBounds[i][0]);
    const toBehind = Math.max(0.5, localBounds[i + 1][1] - localCams[i + 1]);
    const fromDist = clampN(fromClear * 0.32, 0.85, 2.4);
    const toDist = clampN(toBehind * 0.35, 0.55, 2.2);
    const startPt = { x: fromCam.x + out.x * fromDist, z: fromCam.z + out.z * fromDist };
    const endPt = { x: toCam.x - inn.x * toDist, z: toCam.z - inn.z * toDist };
    let raw, iE, iN;
    if (straight) {
      raw = [startPt, E, N, endPt];
      iE = 1; iN = 2;
    } else {
      const r = Math.min(1.7, co.armA * 0.3, co.armB * 0.3);
      const pre = { x: C.x - out.x * r, z: C.z - out.z * r };
      const post = { x: C.x + inn.x * r, z: C.z + inn.z * r };
      raw = [startPt];
      iE = raw.length; raw.push(E);
      const firstLen = Math.hypot(pre.x - E.x, pre.z - E.z);
      if (firstLen > 1.2) raw.push({ x: E.x + out.x * firstLen * 0.5, z: E.z + out.z * firstLen * 0.5 });
      raw.push(pre);
      for (let k = 1; k <= 5; k++) {
        const t = k / 5, u = 1 - t;
        raw.push({ x: u * u * pre.x + 2 * u * t * C.x + t * t * post.x, z: u * u * pre.z + 2 * u * t * C.z + t * t * post.z });
      }
      const secondLen = Math.hypot(N.x - post.x, N.z - post.z);
      if (secondLen > 1.4) raw.push({ x: post.x + inn.x * secondLen * 0.5, z: post.z + inn.z * secondLen * 0.5 });
      iN = raw.length; raw.push(N); raw.push(endPt);
    }
    const cum = [0];
    for (let k = 1; k < raw.length; k++) cum.push(cum[k - 1] + Math.hypot(raw[k].x - raw[k - 1].x, raw[k].z - raw[k - 1].z));
    const span = Math.max(0.001, cum[iN] - cum[iE]);
    const route = raw.map((p, k) => ({
      x: r2(p.x), z: r2(p.z),
      y: r2(y0 + eyeH + (y1 - y0) * clamp01((cum[k] - cum[iE]) / span)),
    }));
    return {
      from: i, to: i + 1, kind, label, shape: straight ? 'straight' : 'corner', straight,
      enclosed, pace, y0: r2(y0), y1: r2(y1),
      exit: co.exit, corner: co.corner, entry: co.entry, dirOut: out, dirIn: inn,
      armA: co.armA, armB: co.armB, halfW, steps: 12, name: areaNames[i + 1], route,
    };
  });
  const roomsWorld = chunks.map((ch, s) => {
    const [lb0, lb1] = localBounds[s];
    const insideFront = xf(s, 0, lb0 + 1.15);
    const insideBack = xf(s, 0, lb1 - 1.15);
    const exitDoor = s < 2 ? corridors[s].exit : localPoint(s, 0, -ch.halfD);
    const entryDoor = s > 0 ? corridors[s - 1].entry : localPoint(s, 0, ch.halfD);
    const enclosed=(indoor||(mixed&&s>0))&&!(rooftop&&s===roofIndex);
    const localTheme=areaThemes[s%areaThemes.length];
    const portalSide=localTheme==='subway'?-1:(s%2?1:-1);
    const portalX=(enclosed?walkHalfW:sidewalkEdge);
    const lp=(x,z)=>localPoint(s,x,z);
    const portal=rooftop&&s===roofIndex?null:{id:'service-'+s,scene:s,side:portalSide,kind:enclosed?'service door':'alley',
      inside:{...lp(portalSide*(portalX-.85),0),y:floorYs[s]},
      threshold:{...lp(portalSide*portalX,0),y:floorYs[s]},
      end:{...lp(portalSide*(portalX+1.63),0),y:floorYs[s]},width:3,depth:2.1};
    const fleeZ = Math.min(lb1 - 2.5, Math.max(lb0 + 2.5, localCams[s] + 4.5));
    return {
      scene: s, center: ch.center, yaw: ch.yaw, dir: ch.dir, dirVec: ch.dirVec,
      halfW: ch.halfW, walkHalfW, halfD: ch.halfD, geoHalfW,
      x0: ch.aabb.x0, x1: ch.aabb.x1, z0: ch.aabb.z0, z1: ch.aabb.z1,
      enclosed: (indoor || (mixed && s > 0))&&!(rooftop&&s===roofIndex), theme: areaThemes[s % areaThemes.length],
      floorY: floorYs[s], portal, exitDoor, entryDoor, exitInside: insideFront, entryInside: insideBack,
      fleeLeft: xf(s, -(sidewalkEdge - 0.65), fleeZ), fleeRight: xf(s, (sidewalkEdge - 0.65), fleeZ),
    };
  });
  let bx0 = Infinity, bx1 = -Infinity, bz0 = Infinity, bz1 = -Infinity;
  for (const ch of chunks) { bx0 = Math.min(bx0, ch.aabb.x0); bx1 = Math.max(bx1, ch.aabb.x1); bz0 = Math.min(bz0, ch.aabb.z0); bz1 = Math.max(bz1, ch.aabb.z1); }
  for (const tr of chainTransitions) for (const p of [tr.exit, tr.corner, tr.entry]) {
    bx0 = Math.min(bx0, p.x - 4); bx1 = Math.max(bx1, p.x + 4);
    bz0 = Math.min(bz0, p.z - 4); bz1 = Math.max(bz1, p.z + 4);
  }
  for(const r of roomsWorld){if(!r.portal)continue;const p=r.portal.end;bx0=Math.min(bx0,p.x-1);bx1=Math.max(bx1,p.x+1);bz0=Math.min(bz0,p.z-1);bz1=Math.max(bz1,p.z+1);}
  const bounds = { xMin: r2(bx0 - 2), xMax: r2(bx1 + 2), zMin: r2(bz0 - 2), zMax: r2(bz1 + 2) };

  const layout = {
    id, name, kind: indoor ? 'rooms' : 'street', rooftop, roofIndex, roofExtraction:!!opts.roofExtraction, roofTheme:opts.roofTheme||null, theme, seed: rs, fov: VCOP_FOV,
    chain: true, lateralRooms: indoor,
    dirs: dirNames.slice(), shapes: shapes.slice(), legDirs: dirNames.slice(0, 2),
    roomDx: centers.map((c) => c.x), roomDz: centers.map((c) => c.z), doorZ: 0, yaw: 0,
    worldXMin: bx0, worldXMax: bx1, bounds,
    scenes: scenes.map((sc) => ({ cam: { ...sc.cam }, look: { ...sc.look } })),
    railCtrl: railCtrl.map((c) => ({ ...c })),
    covers: covers.map((c) => ({ ...c })),
    enemySpots: enemySpots.map((e) => ({ ...e })),
    civSpots: civSpots.map((c) => ({ ...c })),
    spots: enemySpots.concat(civSpots).map((p) => ({ ...p })),
    pairs, routes: [], labels: { ...VCOP_LABELS },
    areas: areas.map((a, i) => ({
      scene: i, name: a.name, theme: a.theme, floorY: a.floorY,
      zMin: chunks[i].aabb.z0, zMax: chunks[i].aabb.z1, center: chunks[i].center, yaw: chunks[i].yaw,
    })),
    floors: floorYs.map((v) => r2(v)),
    transitions: chainTransitions,
    floorBands: chunks.map((ch) => [ch.aabb.z0, ch.aabb.z1]),
    roadHalf, sidewalkEdge, zNear, zFar,
    roomHalf, roomHeight,
    doorHalf: 2.3, doorHeight: 3.15,
    rooms: roomsWorld, portals:roomsWorld.map(r=>r.portal).filter(Boolean),
    env: { kind: indoor ? 'rooms' : 'street', theme, indoor, floors: floorYs.slice(), transitions: chainTransitions.map((t) => ({ ...t })) },
  };
  settleEnemySpots(layout);
  return layout;
}

// Move any soldier position that landed inside a prop or off its own floor
// (through a wall) to the nearest clear point in the same section.
function settleEnemySpots(layout) {
  const boxes = vcopObstacleBoxes(layout);
  const clear = (x, z, scene) => vcopFloorAt(layout, x, z, .2)?.zone === scene && !vcopPointBlocked(layout, x, z, boxes, .2);
  for (const list of [layout.enemySpots, layout.spots]) for (const e of list) {
    if (!e.id.startsWith('vc-enemy') || clear(e.x, e.z, e.scene)) continue;
    search: for (let d = .15; d <= 3; d += .15) for (let i = 0; i < 24; i++) {
      const x = r2(e.x + Math.cos(i * Math.PI / 12) * d), z = r2(e.z + Math.sin(i * Math.PI / 12) * d);
      if (!clear(x, z, e.scene)) continue;
      if (e.peekX === e.x && e.peekZ === e.z) { e.peekX = x; e.peekZ = z; }
      e.x = x; e.z = z; e.faceY = Math.atan2(layout.scenes[e.scene].cam.x - x, layout.scenes[e.scene].cam.z - z);
      break search;
    }
  }
}
