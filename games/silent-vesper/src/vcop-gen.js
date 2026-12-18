// Procedural Virtua Cop section generator. Pure and seeded: produces the same
// layout shape as the legacy VCOP_LAYOUT plus env metadata for vcop-stage.
// Two families: outdoor neon streets and indoor room-to-room runs. Every layout
// has three connected camera areas (often on different floors, linked by real
// stairs/escalators/corridors), 6 cover props per section (each with a gunman
// spot behind it), civilians off the firing lanes, and scene-0 pairs for
// hostage / charge / medkit placement.
import { VCOP_FOV, mulberry32 } from './config.js?v=sv69';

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
const ROOM_THEMES = ['suite', 'office', 'mall', 'arcade', 'club', 'hotel', 'museum', 'vault'];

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

// Rough exposed half-widths of each cover kind, used when a pair of flanking
// captors has to see past a prop.
const COVER_R = {
  car: 1.05, crates: 0.86, barrier: 1.16, dumpster: 1.0, desk: 1.05, counter: 1.2,
  sofa: 1.05, shelf: 0.9, pillar: 0.66, adstand: 0.84, planter: 0.95, foundation: 0.7,
};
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
  const indoor = style ? style === 'rooms' : (rand() < 0.5);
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
  const theme = areaThemes[0];
  const floorPats = indoor
    ? [[0, 2.2, 4.4], [0, 2.2, 0], [0, 0, 2.2], [0, 2.2, 2.2], [0, 1.8, 3.6]]
    : [[0, 1.8, 1.8], [0, 1.8, 0], [0, 0, 1.8], [0, 1.7, 0], [0, 0, 1.7]];
  const floorYs = floorPats[Math.floor(rand() * floorPats.length)].slice();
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
    const kinds = shuffleWith(coverPool, rand);
    const lanePick = shuffleWith(lanes, rand).slice(0, area.count).sort((a, b) => a - b);
    const sceneCovers = [];
    const sceneEnemies = [];
    for (let k = 0; k < area.count; k++) {
      const kind = kinds[k % kinds.length];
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
          if (sceneCovers.some((c) => Math.hypot(c.x - x, c.z - z) < 2.15)) break x;
          if (sceneCovers.some((c) => Math.abs(c.x - x) < 1.75 && Math.abs(c.z - z) < 1.55)) break x;
          if (!screenOk(sc.cam, sc.look, ex, ez, fy + 1.3, 0.86)) break x;
          if (!lineClear(sc.cam, sceneCovers, ex, ez, 0.78)) break x;
          if (isPillarKind(kind) && scenes.some((o, oi) => oi !== s && Math.hypot(x - o.cam.x, z - o.cam.z) < 4.0)) break x;
          if (!sceneEnemies.every((e) => lineClear(sc.cam, [{ x, z }], Number.isFinite(e.peekX) ? e.peekX : e.x, Number.isFinite(e.peekZ) ? e.peekZ : e.z, isPillarKind(kind) ? 1.0 : 0.68))) break x;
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
    while (sceneCovers.length < 6 && guard++ < 60) {
      const k = sceneCovers.length;
      const kind = fallbackKinds[k % fallbackKinds.length];
      const back = BACK_OF[kind], group = GROUP_OF[kind];
      const spacing = guard > 36 ? 0.85 : (guard > 18 ? 1.2 : 1.6);
      let placed = null;
      for (let zi = 0; zi < 16 && !placed; zi++) {
        for (let xi = 0; xi < lanes.length && !placed; xi++) {
          const x = clampN(lanes[(k + xi) % lanes.length] + ((zi % 3) - 1) * 0.25, -4.35, 4.35);
          const z = r2(area.zMin + 0.15 + ((zi + (k % 3) * 0.37) / 15) * (area.zMax - area.zMin - 0.3));
          if (sceneCovers.some((c) => Math.hypot(c.x - x, c.z - z) < spacing)) continue;
          let ez, ex = x;
          if (indoor) { ez = Math.max(rooms[s].z0 + 0.7, z - back); }
          else {
            const dx = x - sc.cam.x, dz = z - sc.cam.z, l = Math.hypot(dx, dz) || 1;
            ex = x + (dx / l) * back; ez = z + (dz / l) * back;
          }
          if (!screenOk(sc.cam, sc.look, ex, ez, fy + 1.3, 0.86)) continue;
          if (!lineClear(sc.cam, sceneCovers, ex, ez, 0.78)) continue;
          if (!sceneEnemies.every((e) => lineClear(sc.cam, [{ x, z }], Number.isFinite(e.peekX) ? e.peekX : e.x, Number.isFinite(e.peekZ) ? e.peekZ : e.z, 0.68))) continue;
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
  const id = `vc-${indoor ? 'rooms' : 'street'}-${locId}-${stageIndex}-${waveIndex}-${routeB ? 'b' : 'a'}-${rs.toString(36)}`;

  // Mixed room chain: each leg picks forward (back into the scene), left, or
  // right; floorYs carries stairs up/down. Rooms are real world-space boxes.
  const lateralRooms = indoor;
  const corridorGap = 4.4;
  const stepX = roomHalf * 2 + corridorGap;
  const depths = flatBands.map(([a, b]) => b - a);
  const localCenters = flatBands.map(([a, b]) => (a + b) / 2);
  const legMixes = [
    ['forward', 'left'], ['forward', 'right'], ['left', 'forward'],
    ['right', 'forward'], ['left', 'right'], ['right', 'left'],
  ];
  const legDirs = lateralRooms ? legMixes[Math.abs(rs) % legMixes.length] : ['forward', 'forward'];
  const centers = [{ x: 0, z: 0 }];
  for (let i = 0; i < 2; i++) {
    const prev = centers[i];
    if (!lateralRooms) { centers.push({ x: 0, z: prev.z - 24 }); continue; }
    const dir = legDirs[i];
    if (dir === 'left') centers.push({ x: prev.x - stepX, z: prev.z });
    else if (dir === 'right') centers.push({ x: prev.x + stepX, z: prev.z });
    else centers.push({ x: prev.x, z: prev.z - (depths[i] + depths[i + 1]) * 0.5 - corridorGap });
  }
  const roomDx = lateralRooms ? centers.map((c) => c.x) : [0, 0, 0];
  const roomDz = lateralRooms ? centers.map((c, i) => c.z - localCenters[i]) : [0, 0, 0];
  if (lateralRooms) {
    scenes.forEach((sc, i) => {
      sc.cam.x = r2(sc.cam.x + roomDx[i]); sc.cam.z = r2(sc.cam.z + roomDz[i]);
      sc.look.x = r2(sc.look.x + roomDx[i]); sc.look.z = r2(sc.look.z + roomDz[i]);
    });
    const shiftSpot = (o) => {
      const i = o.scene || 0;
      o.x = r2(o.x + roomDx[i]); o.z = r2(o.z + roomDz[i]);
      if (Number.isFinite(o.peekX)) { o.peekX = r2(o.peekX + roomDx[i]); o.peekZ = r2((o.peekZ || 0) + roomDz[i]); }
    };
    covers.forEach(shiftSpot); enemySpots.forEach(shiftSpot); civSpots.forEach(shiftSpot); pairs.forEach(shiftSpot);
    rooms = rooms.map((rm, i) => ({ ...rm, z0: r2(rm.z0 + roomDz[i]), z1: r2(rm.z1 + roomDz[i]), floorY: floorYs[i] }));
    areas.forEach((a, i) => { a.zMin = r2(a.zMin + roomDz[i]); a.zMax = r2(a.zMax + roomDz[i]); a.ox = roomDx[i]; });
    for (let i = 0; i < 3; i++) {
      flatBands[i] = [r2(flatBands[i][0] + roomDz[i]), r2(flatBands[i][1] + roomDz[i])];
    }
  }
  transitions.forEach((t, i) => {
    const y0 = floorYs[i] || 0, y1 = floorYs[i + 1] || 0;
    if (lateralRooms) {
      const dir = legDirs[i];
      let exitPt, entryPt;
      if (dir === 'left' || dir === 'right') {
        const sign = dir === 'right' ? 1 : -1;
        const zDoor = r2(centers[i].z);
        exitPt = { x: r2(centers[i].x + sign * roomHalf), z: zDoor };
        entryPt = { x: r2(centers[i + 1].x - sign * roomHalf), z: zDoor };
        t.axis = 'x';
      } else {
        const xDoor = r2(centers[i].x);
        exitPt = { x: xDoor, z: r2(centers[i].z - depths[i] * 0.5) };
        entryPt = { x: xDoor, z: r2(centers[i + 1].z + depths[i + 1] * 0.5) };
        t.axis = 'z';
      }
      const dx = entryPt.x - exitPt.x, dz = entryPt.z - exitPt.z;
      const dl = Math.hypot(dx, dz) || 1;
      const ux = dx / dl, uz = dz / dl;
      t.exit = exitPt; t.entry = entryPt;
      t.x = exitPt.x; t.x1 = entryPt.x; t.z0 = exitPt.z; t.z1 = entryPt.z;
      t.worldAxis = t.axis;
      t.route = [
        { x: r2(exitPt.x - ux * 1.8), y: r2(y0 + 1.62), z: r2(exitPt.z - uz * 1.8) },
        { x: r2((exitPt.x + entryPt.x) * 0.5), y: r2((y0 + y1) * 0.5 + 1.62), z: r2((exitPt.z + entryPt.z) * 0.5) },
        { x: r2(entryPt.x + ux * 1.8), y: r2(y1 + 1.62), z: r2(entryPt.z + uz * 1.8) },
      ];
    } else {
      t.worldAxis = 'z';
      t.route = [
        { x: 0, y: r2(y0 + 1.62), z: r2(t.z0) },
        { x: 0, y: r2(y1 + 1.62), z: r2(t.z1) },
      ];
    }
  });

  // Orient each room's camera along the leg the player takes next (and the
  // last room along its arrival leg), so every room faces travel direction
  // instead of the old sideways strafe view. The rail then yaws with the path.
  if (lateralRooms) {
    const dirVec = (d) => d === 'left' ? { x: -1, z: 0 } : d === 'right' ? { x: 1, z: 0 } : { x: 0, z: -1 };
    scenes.forEach((sc, i) => {
      const dv = dirVec(legDirs[Math.min(i, 1)]);
      const dy = sc.look.y - sc.cam.y;
      sc.look.x = r2(sc.cam.x + dv.x * 12);
      sc.look.y = r2(sc.cam.y + dy);
      sc.look.z = r2(sc.cam.z + dv.z * 12);
    });
  }

  return {
    id, name, kind: indoor ? 'rooms' : 'street', theme, seed: rs, fov: VCOP_FOV,
    lateralRooms, roomDx, roomDz, doorZ: 0, yaw: 0, legDirs,
    worldXMin: lateralRooms ? Math.min(...roomDx) - roomHalf - 1 : undefined,
    worldXMax: lateralRooms ? Math.max(...roomDx) + roomHalf + 1 : (indoor ? roomHalf : sidewalkEdge),
    scenes: scenes.map((sc) => ({ cam: { ...sc.cam }, look: { ...sc.look } })),
    railCtrl: railCtrl.map((c) => ({ ...c })),
    covers: covers.map((c) => ({ ...c })),
    enemySpots: enemySpots.map((e) => ({ ...e })),
    civSpots: civSpots.map((c) => ({ ...c })),
    spots: enemySpots.concat(civSpots).map((p) => ({ ...p })),
    pairs, routes: [], labels: { ...VCOP_LABELS },
    areas: areas.map((a) => ({ scene: a.scene, name: a.name, theme: a.theme, floorY: a.floorY, zMin: a.zMin, zMax: a.zMax })),
    floors: floorYs.map((v) => r2(v)),
    transitions: transitions.map((t) => ({ ...t })),
    floorBands: flatBands.map((b) => [r2(b[0]), r2(b[1])]),
    roadHalf, sidewalkEdge, zNear, zFar,
    roomHalf, roomHeight,
    doorHalf: 2.3, doorHeight: 3.15,
    rooms: rooms ? rooms.map((rm) => ({ ...rm })) : null,
    env: { kind: indoor ? 'rooms' : 'street', theme, indoor, floors: floorYs.slice(), transitions: transitions.map((t) => ({ ...t })) },
  };
}
