// Procedural Virtua Cop section generator. Pure and seeded: produces the same
// layout shape as the legacy VCOP_LAYOUT plus env metadata for vcop-stage.
// Two families: outdoor neon streets and indoor room-to-room runs. Every layout
// has three rail sections, 4-5 cover props per section (each with a gunman spot
// behind it), civilians kept out of firing lanes, and scene-0 pairs for
// hostage / charge / medkit placement.
import { VCOP_FOV, mulberry32 } from './config.js?v=sv38';

export const VCOP_LABELS = {
  'vc-car': 'behind a car', 'vc-crates': 'behind crates', 'vc-barrier': 'behind a barrier',
  'vc-skip': 'behind a skip', 'vc-desk': 'behind a desk', 'vc-counter': 'behind a counter',
  'vc-sofa': 'behind a sofa', 'vc-shelf': 'behind a shelf',
  'vc-sidewalk': 'on the pavement', 'vc-floor': 'in the room', 'vc-open': 'in the open',
};
const GROUP_OF = {
  car: 'vc-car', crates: 'vc-crates', barrier: 'vc-barrier', dumpster: 'vc-skip',
  desk: 'vc-desk', counter: 'vc-counter', sofa: 'vc-sofa', shelf: 'vc-shelf',
};
// How far behind the cover centre the gunman stands, along the camera ray.
const BACK_OF = {
  car: 2.05, dumpster: 1.55, crates: 1.45, barrier: 1.45,
  desk: 1.35, counter: 1.45, sofa: 1.35, shelf: 1.5,
};
const STREET_KINDS = ['car', 'crates', 'barrier', 'dumpster'];
const ROOM_KINDS = ['desk', 'counter', 'sofa', 'shelf', 'crates', 'barrier'];
const STREET_NAMES = [
  'the neon arcade street', 'the lantern market lane', 'the rain-slick promenade',
  'the harbour boardwalk', 'the night bazaar',
];
const ROOM_NAMES = [
  'the gilded suites', 'the midnight offices', 'the sealed arcade',
  'the velvet lounge', 'the transit galleries',
];
const STREET_THEMES = ['street', 'market', 'docks', 'bazaar'];
const ROOM_THEMES = ['suite', 'office', 'mall', 'arcade', 'club'];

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
  const theme = indoor
    ? ROOM_THEMES[Math.floor(rand() * ROOM_THEMES.length)]
    : STREET_THEMES[Math.floor(rand() * STREET_THEMES.length)];
  const locId = opts.locId || 'avenue';

  // ---- camera rails ----
  const scenes = [];
  let railCtrl;
  let rooms = null;
  let roomHalf = 7.4, roomHeight = 4.4;
  let zNear = 42, zFar = -36, roadHalf = 5.2, sidewalkEdge = 10.2;

  if (indoor) {
    zNear = 38; zFar = -33;
    const sign = () => (rand() < 0.5 ? -1 : 1);
    scenes.push(
      { cam: { x: r2((rand() - 0.5) * 0.6), y: 1.62, z: r2(30.2 + (rand() - 0.5) * 0.5) }, look: { x: 0, y: 1.45, z: 10 } },
      { cam: { x: r2((rand() - 0.5) * 0.5), y: 1.6, z: r2(11.2 + (rand() - 0.5) * 0.4) }, look: { x: 0, y: 1.45, z: -8 } },
      { cam: { x: r2((rand() - 0.5) * 0.4), y: 1.6, z: r2(-8.4 + (rand() - 0.5) * 0.4) }, look: { x: 0, y: 1.45, z: -24 } },
    );
    railCtrl = [
      { x: r2(sign() * (0.45 + rand() * 0.55)), y: 1.86, z: 20.4 },
      { x: r2(sign() * (0.4 + rand() * 0.5)), y: 1.86, z: 1.4 },
    ];
    rooms = [
      { scene: 0, z0: 14, z1: 37 },
      { scene: 1, z0: -7, z1: 14 },
      { scene: 2, z0: -31, z1: -7 },
    ];
  } else {
    zNear = 42; zFar = -36; roadHalf = 5.2; sidewalkEdge = 10.2;
    const sgn = () => (rand() < 0.5 ? -1 : 1);
    scenes.push(
      { cam: { x: r2((rand() - 0.5) * 1.2), y: 1.65, z: r2(30.2 + (rand() - 0.5) * 1.0) }, look: { x: r2((rand() - 0.5) * 1.4), y: 1.45, z: 8 } },
      { cam: { x: r2(sgn() * (1.4 + rand() * 0.9)), y: 1.62, z: r2(12.0 + (rand() - 0.5) * 0.9) }, look: { x: r2(sgn() * (0.7 + rand() * 0.7)), y: 1.45, z: -8 } },
      { cam: { x: r2(sgn() * (1.1 + rand() * 0.8)), y: 1.62, z: r2(-5.4 + (rand() - 0.5) * 0.7) }, look: { x: r2(sgn() * (0.5 + rand() * 0.6)), y: 1.45, z: -24 } },
    );
    railCtrl = [
      { x: r2((scenes[0].cam.x + scenes[1].cam.x) * 0.5 + sgn() * (0.6 + rand() * 0.8)), y: 1.92, z: r2((scenes[0].cam.z + scenes[1].cam.z) * 0.5) },
      { x: r2((scenes[1].cam.x + scenes[2].cam.x) * 0.5 + sgn() * (0.5 + rand() * 0.7)), y: 1.92, z: r2((scenes[1].cam.z + scenes[2].cam.z) * 0.5) },
    ];
  }

  // ---- covers + enemy spots, per section ----
  const areas = indoor
    ? [
        { zMin: 17.9, zMax: 23.8, count: 4 + (rand() < 0.55 ? 1 : 0) },
        { zMin: -1.1, zMax: 4.8, count: 4 + (rand() < 0.55 ? 1 : 0) },
        { zMin: -21.8, zMax: -14.2, count: 4 + (rand() < 0.55 ? 1 : 0) },
      ]
    : scenes.map((sc, i) => ({
        zMin: sc.cam.z - (i === 0 ? 18.4 : 18.0),
        zMax: sc.cam.z - 6.4,
        count: 4 + (rand() < 0.5 ? 1 : 0),
      }));
  const coverPool = indoor ? ROOM_KINDS : STREET_KINDS;
  const lanes = [-4.15, -2.05, 0.05, 2.1, 4.2];
  const covers = [];
  const enemySpots = [];
  let enemySeq = 0;

  for (let s = 0; s < 3; s++) {
    const sc = scenes[s];
    const area = areas[s];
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
          if (!screenOk(sc.cam, sc.look, ex, ez, 1.3, 0.86)) break x;
          if (!lineClear(sc.cam, sceneCovers, ex, ez, 0.78)) break x;
          if (!sceneEnemies.every((e) => lineClear(sc.cam, [{ x, z }], e.x, e.z, 0.68))) break x;
          if (indoor && (ez <= rooms[s].z0 + 0.55 || Math.abs(ex) > roomHalf - 0.85)) break x;
          placed = { scene: s, kind, x: r2(x), z: r2(z), rot: r2((rand() - 0.5) * 0.24), group };
        }
      }
      if (!placed) continue;
      sceneCovers.push(placed);
      const eSp = {
        id: `vc-enemy-${++enemySeq}`, group: placed.group, place: VCOP_LABELS[placed.group],
        x: r2(indoor ? placed.x : placed.x + ((placed.x - sc.cam.x) / (Math.hypot(placed.x - sc.cam.x, placed.z - sc.cam.z) || 1)) * back),
        y: 0,
        z: 0,
        faceY: 0, scene: s,
      };
      if (indoor) eSp.z = r2(Math.max(rooms[s].z0 + 0.62, placed.z - back));
      else eSp.z = r2(placed.z + ((placed.z - sc.cam.z) / (Math.hypot(placed.x - sc.cam.x, placed.z - sc.cam.z) || 1)) * back);
      eSp.faceY = Math.atan2(sc.cam.x - eSp.x, sc.cam.z - eSp.z);
      sceneEnemies.push(eSp);
    }
    // hard guarantee of 4 covers per section: fall back to a lane grid
    let guard = 0;
    while (sceneCovers.length < 4 && guard++ < 8) {
      const k = sceneCovers.length;
      const kind = kinds[k % kinds.length];
      const x = clampN(lanes[k % lanes.length], -4.35, 4.35);
      const z = r2(area.zMin + ((k + 0.5) / 4) * (area.zMax - area.zMin));
      const back = BACK_OF[kind];
      const c = { scene: s, kind, x, z, rot: 0.05, group: GROUP_OF[kind] };
      let ez, ex = x;
      if (indoor) { ez = Math.max(rooms[s].z0 + 0.7, z - back); }
      else {
        const dx = x - sc.cam.x, dz = z - sc.cam.z, l = Math.hypot(dx, dz) || 1;
        ex = x + (dx / l) * back; ez = z + (dz / l) * back;
      }
      const eSp = { id: `vc-enemy-${++enemySeq}`, group: c.group, place: VCOP_LABELS[c.group], x: r2(ex), y: 0, z: r2(ez), faceY: Math.atan2(sc.cam.x - ex, sc.cam.z - ez), scene: s };
      sceneCovers.push(c); sceneEnemies.push(eSp);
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
    const zLo = indoor ? rooms[s].z0 + 1.0 : sc.cam.z - 17.4;
    const zHi = indoor ? sc.cam.z - 7.5 : sc.cam.z - 8.2;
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
        if (!screenOk(sc.cam, sc.look, x, z, 1.35, loose ? 0.9 : 0.86)) continue;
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
          x: r2(x), y: 0, z: r2(z), faceY: Math.atan2(sc.cam.x - x, sc.cam.z - z), scene: s,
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
  const pairZos = indoor ? [7.4, 8.4, 9.4, 10.4, 11.4, 12.4] : [7.4, 8.6, 10.0, 11.4, 12.8, 14.2];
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
    if (indoor && (z <= room0.z0 + 0.9 || z >= room0.z1 - 0.9 || z > sc0.cam.z - 5.5)) continue;
    if (!pairVisible(x, z, 0.83)) continue;
    if (e0.some((e) => Math.hypot(e.x - x, e.z - z) < 1.55)) continue;
    if (c0.some((cv) => Math.hypot(cv.x - x, cv.z - z) < 1.35)) continue;
    if (!lineClear(sc0.cam, c0, x, z, 0.85)) continue;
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
      if (indoor && (z <= room0.z0 + 0.85 || z >= room0.z1 - 0.85 || z > sc0.cam.z - 5.2)) continue;
      if (!pairVisible(x, z, 0.85)) continue;
      const cw = 1.15 + pass * 0.1;
      if (c0.some((cv) => Math.hypot(cv.x - x, cv.z - z) < cw)) continue;
      if (!lineClear(sc0.cam, c0, x, z, 0.72)) continue;
      if (pairs.some((p) => Math.hypot(p.x - x, p.z - z) < 1.1)) continue;
      pairs.push({
        id: `vc-pair-${pairs.length + 1}`, x: r2(x), y: 0, z: r2(z),
        faceY: Math.atan2(sc0.cam.x - x, sc0.cam.z - z), group: 'vc-open', place: VCOP_LABELS['vc-open'], scene: 0,
      });
    }
  }

  const nameList = indoor ? ROOM_NAMES : STREET_NAMES;
  const name = nameList[(stageIndex * 3 + waveIndex + Math.floor(rand() * nameList.length)) % nameList.length];
  const id = `vc-${indoor ? 'rooms' : 'street'}-${locId}-${stageIndex}-${waveIndex}-${routeB ? 'b' : 'a'}-${rs.toString(36)}`;

  return {
    id, name, kind: indoor ? 'rooms' : 'street', theme, seed: rs, fov: VCOP_FOV,
    scenes: scenes.map((sc) => ({ cam: { ...sc.cam }, look: { ...sc.look } })),
    railCtrl: railCtrl.map((c) => ({ ...c })),
    covers: covers.map((c) => ({ ...c })),
    enemySpots: enemySpots.map((e) => ({ ...e })),
    civSpots: civSpots.map((c) => ({ ...c })),
    spots: enemySpots.concat(civSpots).map((p) => ({ ...p })),
    pairs, routes: [], labels: { ...VCOP_LABELS },
    roadHalf, sidewalkEdge, zNear, zFar,
    roomHalf, roomHeight,
    doorHalf: 2.3, doorHeight: 3.15,
    rooms: rooms ? rooms.map((rm) => ({ ...rm })) : null,
    env: { kind: indoor ? 'rooms' : 'street', theme, indoor },
  };
}
