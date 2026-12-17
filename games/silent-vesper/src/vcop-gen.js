// Procedural Virtua Cop section generator. Pure and seeded: produces the same
// layout shape as the legacy VCOP_LAYOUT plus env metadata for vcop-stage.
// Two families: outdoor neon streets and indoor room-to-room runs. Every layout
// has three rail sections, 4-5 cover props per section (each with a gunman spot
// behind it), civilians kept out of firing lanes, and scene-0 pairs for
// hostage / charge / medkit placement.
import { VCOP_FOV, mulberry32 } from './config.js?v=sv40';

export const VCOP_LABELS = {
  'vc-car': 'behind a car', 'vc-crates': 'behind crates', 'vc-barrier': 'behind a barrier',
  'vc-skip': 'behind a skip', 'vc-desk': 'behind a desk', 'vc-counter': 'behind a counter',
  'vc-sofa': 'behind a sofa', 'vc-shelf': 'behind a shelf', 'vc-pillar': 'behind a pillar',
  'vc-sidewalk': 'on the pavement', 'vc-floor': 'in the room', 'vc-open': 'in the open',
};
const GROUP_OF = {
  car: 'vc-car', crates: 'vc-crates', barrier: 'vc-barrier', dumpster: 'vc-skip',
  desk: 'vc-desk', counter: 'vc-counter', sofa: 'vc-sofa', shelf: 'vc-shelf', pillar: 'vc-pillar',
};
// How far behind the cover centre the gunman stands, along the camera ray.
const BACK_OF = {
  car: 2.05, dumpster: 1.55, crates: 1.45, barrier: 1.45,
  desk: 1.35, counter: 1.45, sofa: 1.35, shelf: 1.5, pillar: 0.95,
};
const STREET_KINDS = ['car', 'crates', 'barrier', 'dumpster', 'pillar'];
const ROOM_KINDS = ['desk', 'counter', 'sofa', 'shelf', 'crates', 'barrier', 'pillar'];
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

// Rough exposed half-widths of each cover kind, used when a pair of flanking
// captors has to see past a prop.
const COVER_R = {
  car: 1.05, crates: 0.86, barrier: 1.16, dumpster: 1.0, desk: 1.05, counter: 1.2,
  sofa: 1.05, shelf: 0.9, pillar: 0.66,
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
          if (kind === 'pillar' && scenes.some((o, oi) => oi !== s && Math.hypot(x - o.cam.x, z - o.cam.z) < 4.0)) break x;
          if (!sceneEnemies.every((e) => lineClear(sc.cam, [{ x, z }], Number.isFinite(e.peekX) ? e.peekX : e.x, Number.isFinite(e.peekZ) ? e.peekZ : e.z, kind === 'pillar' ? 1.0 : 0.68))) break x;
          if (indoor && (ez <= rooms[s].z0 + 0.55 || Math.abs(ex) > roomHalf - 0.85)) break x;
          let peek = null;
          if (kind === 'pillar') {
            const fx = ex - sc.cam.x, fz = ez - sc.cam.z, fl = Math.hypot(fx, fz) || 1;
            const rx = -fz / fl, rz = fx / fl;
            for (const side of [x >= sc.cam.x ? -1 : 1, x >= sc.cam.x ? 1 : -1]) {
              const px = ex + rx * side * 1.08, pz = ez + rz * side * 1.08;
              if (indoor && (Math.abs(px) > roomHalf - 0.6 || pz <= rooms[s].z0 + 0.45)) continue;
              if (!screenOk(sc.cam, sc.look, px, pz, 1.25, 0.86)) continue;
              if (!lineClear(sc.cam, sceneCovers, px, pz, 0.72)) continue;
              if (!sceneEnemies.every((e) => lineClear(sc.cam, [{ x: px, z: pz }], e.x, e.z, 0.62))) continue;
              peek = { side, x: r2(px), z: r2(pz) };
              break;
            }
            if (!peek) break x;
          }
          placed = { scene: s, kind, x: r2(x), z: r2(z), rot: r2((rand() - 0.5) * 0.24), group };
          if (peek) Object.assign(placed, { peekX: peek.x, peekZ: peek.z, peekSide: peek.side });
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
      eSp.peekX = placed.peekX != null ? placed.peekX : eSp.x;
      eSp.peekZ = placed.peekZ != null ? placed.peekZ : eSp.z;
      eSp.peekSide = placed.peekSide || 1;
      eSp.faceY = Math.atan2(sc.cam.x - eSp.x, sc.cam.z - eSp.z);
      sceneEnemies.push(eSp);
    }
    // hard guarantee of 4 covers per section: fall back to a lane grid
    let guard = 0;
    while (sceneCovers.length < 4 && guard++ < 8) {
      const k = sceneCovers.length;
      let kind = kinds[k % kinds.length];
      const x = clampN(lanes[k % lanes.length], -4.35, 4.35);
      const z = r2(area.zMin + ((k + 0.5) / 4) * (area.zMax - area.zMin));
      if (kind === 'pillar' && scenes.some((o, oi) => oi !== s && Math.hypot(x - o.cam.x, z - o.cam.z) < 4.0)) kind = indoor ? 'crates' : 'barrier';
      const back = BACK_OF[kind];
      const c = { scene: s, kind, x, z, rot: 0.05, group: GROUP_OF[kind] };
      let ez, ex = x;
      if (indoor) { ez = Math.max(rooms[s].z0 + 0.7, z - back); }
      else {
        const dx = x - sc.cam.x, dz = z - sc.cam.z, l = Math.hypot(dx, dz) || 1;
        ex = x + (dx / l) * back; ez = z + (dz / l) * back;
      }
      const eSp = { id: `vc-enemy-${++enemySeq}`, group: c.group, place: VCOP_LABELS[c.group], x: r2(ex), y: 0, z: r2(ez), faceY: Math.atan2(sc.cam.x - ex, sc.cam.z - ez), scene: s };
      if (kind === 'pillar') {
        const fx = ex - sc.cam.x, fz = ez - sc.cam.z, l2 = Math.hypot(fx, fz) || 1;
        const rx = -fz / l2, rz = fx / l2, side = x >= sc.cam.x ? -1 : 1;
        Object.assign(c, { peekX: r2(ex + rx * side * 1.08), peekZ: r2(ez + rz * side * 1.08), peekSide: side });
      }
      eSp.peekX = c.peekX != null ? c.peekX : eSp.x;
      eSp.peekZ = c.peekZ != null ? c.peekZ : eSp.z;
      eSp.peekSide = c.peekSide || 1;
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
      if (indoor && (z <= room0.z0 + 0.85 || z >= room0.z1 - 0.85 || z > sc0.cam.z - 5.2)) continue;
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
          if (indoor && (z <= room0.z0 + 0.85 || z >= room0.z1 - 0.85 || z > sc0.cam.z - 5.2)) continue;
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
