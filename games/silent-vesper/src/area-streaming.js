// Shared transition space.
//
// Both the area being left and the area being entered stay loaded and are
// rendered together in one host scene. The destination is rigidly aligned to
// the source exit anchor, a connector bridges the gap, and the camera follows
// one continuous rail from the old camera position to the new combat vantage.
// Gameplay coordinates remain local to each environment: the destination is
// transformed only while it is parented into the host, then handed back with
// identity transforms when the player crosses its doorway.
import {firePlan} from './fire-stairs.js?v=sv168';
import * as THREE from 'three';
import {createNightSkyDome, NIGHT_SKY_BG} from './night-sky.js?v=sv162';
import {sampleTransfer, roundTransferPath} from './mission-transit.js?v=sv124';
import {planVcopPath} from './vcop-nav.js?v=sv150';
import {firstRailObstruction} from './rail-clearance.js?v=sv126';
import {railProgress, sampleHeading, railHeading, railTravelDuration} from './rail-motion.js?v=sv108';

export const TRANSITION_EYE = 1.62;
const clamp01 = x => Math.max(0, Math.min(1, x));
// Inverse of railProgress(t, r): the time fraction at which the eased rail has
// covered `d` of its distance. Used so the doorway handoff lands on the same
// instant whether we think in time (update loop) or distance (geometry).
function timeForDistance(d, r = 0.14) {
  d = clamp01(d);
  if (d <= 0) return 0;
  if (d >= 1) return 1;
  const edge = r / (2 * (1 - r));
  if (d <= edge) return Math.sqrt(2 * r * (1 - r) * d);
  const cruiseEnd = 1 - edge;
  if (d <= cruiseEnd) return d * (1 - r) + r / 2;
  return 1 - Math.sqrt(Math.max(0, 2 * r * (1 - r) * (1 - d)));
}
const smooth = x => { x = clamp01(x); return x * x * (3 - 2 * x); };
const forwardOf = yaw => new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
const yawOf = (x, z) => Math.atan2(x, z);
const V = p => p && p.isVector3 ? p.clone() : new THREE.Vector3(p[0] ?? p.x, p[1] ?? p.y, p[2] ?? p.z);
const flat = v => new THREE.Vector3(v.x, 0, v.z);
function lookDir(yaw, pitch) {
  const c = Math.cos(pitch);
  return new THREE.Vector3(Math.cos(yaw) * c, Math.sin(pitch), Math.sin(yaw) * c);
}

// Return the prefix of a polyline ending near `endPoint`, optionally backed
// off along the path. Used to stop synthetic departure walks at the real exit
// leaf plane instead of letting them wander into the connector gap.
export function trimTransferPath(points, endPoint, backoff = 0) {
  if (!Array.isArray(points) || points.length < 2) return null;
  const pts = points.map(V);
  const end = V(endPoint);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), ab = new THREE.Vector3(), ap = new THREE.Vector3();
  let best = null;
  for (let i = 1; i < pts.length; i++) {
    a.copy(pts[i - 1]); b.copy(pts[i]); ab.copy(b).sub(a);
    const len2 = ab.lengthSq();
    if (len2 < 1e-9) continue;
    ap.copy(end).sub(a);
    const t = Math.max(0, Math.min(1, ap.dot(ab) / len2));
    const q = a.clone().addScaledVector(ab, t);
    const d2 = q.distanceToSquared(end);
    if (!best || d2 < best.d2) best = { d2, i, q };
  }
  if (!best) return null;
  let upTo = 0;
  for (let i = 1; i < best.i; i++) upTo += pts[i].distanceTo(pts[i - 1]);
  upTo += best.q.distanceTo(pts[best.i - 1]);
  const stopAt = Math.max(0, upTo - Math.max(0, backoff));
  const out = [pts[0].clone()];
  let run = 0;
  for (let i = 1; i < pts.length; i++) {
    const a2 = pts[i - 1], b2 = pts[i], seg = a2.distanceTo(b2);
    if (seg < 1e-9) continue;
    if (run + seg >= stopAt) {
      const t = Math.max(0, Math.min(1, (stopAt - run) / seg));
      if (t > 1e-4) out.push(a2.clone().lerp(b2, t));
      break;
    }
    out.push(b2.clone());
    run += seg;
  }
  const cleaned = [];
  for (const p of out) {
    if (!cleaned.length || V(cleaned.at(-1)).distanceTo(p) > 1e-4) cleaned.push([p.x, p.y, p.z]);
  }
  return cleaned.length >= 2 ? cleaned : null;
}

// Pull a submitted departure rail back to the physical exit gate. The source
// world is clipped at that same plane and the real connector continues from
// there, so the fake landing beyond the door is never part of the view.
export function trimDepartureAtGate(depSet, backoff = 0) {
  const gate = depSet?.root?.userData?.gate;
  if (!gate || !Array.isArray(depSet.points)) return false;
  const oldTarget = V(depSet.target), oldLook = V(depSet.look);
  const heading = oldLook.clone().sub(oldTarget);
  if (heading.lengthSq() < 1e-6) heading.set(0, 0, -1);
  heading.normalize();
  const trimmed = trimTransferPath(depSet.points, V(gate), backoff);
  if (!trimmed) return false;
  depSet.points = trimmed;
  const last = V(trimmed.at(-1));
  depSet.target = last.toArray();
  depSet.look = last.clone().add(heading).toArray();
  const len = trimmed.reduce((sum, p, i) => i ? sum + V(p).distanceTo(V(trimmed[i - 1])) : 0, 0);
  depSet.dur = Math.max(0.8, railTravelDuration(len, depSet.kind, false));
  return true;
}

// Cache keys must tell two procedural layouts of the same location apart.
export function vcopSceneKey(locId, layout) {
  const lay = layout || {};
  return [locId || 'vcop', lay.id || 'vcop-static', lay.seed ?? '', lay.waveIndex ?? ''].join(':');
}

// Collect every geometry, material and texture owned by live scenes so an
// evicted scene can release its own resources without breaking its neighbours.
export function preservedResources(scenes, extra) {
  const keep = new Set();
  const visit = (scn) => {
    if (!scn) return;
    scn.traverse(o => {
      if (o.geometry) keep.add(o.geometry);
      const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      for (const m of mats) {
        if (!m) continue;
        keep.add(m);
        for (const k of ['map', 'emissiveMap', 'alphaMap', 'bumpMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'displacementMap', 'envMap']) {
          if (m[k]) keep.add(m[k]);
        }
      }
    });
  };
  for (const s of scenes || []) visit(s);
  if (extra) for (const s of extra) visit(s);
  return keep;
}

// Release one scene's GPU resources. Anything marked shared or still visible
// through another live scene is left alone.
export function disposeSceneTree(scn, keep) {
  if (!scn) return;
  scn.traverse((o) => {
    if (o.geometry && o.geometry.dispose && !keep?.has(o.geometry) && !o.geometry.userData?.shared) o.geometry.dispose();
    const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : null;
    if (mats) for (const m of mats) {
      if (!m || keep?.has(m) || m.userData?.shared) continue;
      for (const k of ['map', 'emissiveMap', 'alphaMap', 'bumpMap', 'normalMap']) {
        if (m[k] && m[k].dispose && !m[k].userData?.shared && !keep?.has(m[k])) m[k].dispose();
      }
      if (m.dispose) m.dispose();
    }
  });
}

// Source exit: the far end of the departure walk, where the old area opens on
// to the connector. The anchor carries position, heading, floor height and the
// doorway dimensions that the connector frame is built to.
export function sourceExitAnchor(depSet) {
  const pts = (depSet?.points || []).map(V);
  if (pts.length < 2) return null;
  const end = pts.at(-1).clone();
  let prev = pts.at(-2).clone();
  for (let i = pts.length - 3; i >= 0; i--) {
    if (Math.hypot(end.x - pts[i].x, end.z - pts[i].z) > 0.35) { prev = pts[i]; break; }
  }
  let dir = flat(end).sub(flat(prev));
  if (dir.lengthSq() < 1e-6) dir.set(0, 0, -1);
  dir.normalize();
  const yaw = yawOf(dir.x, dir.z);
  return {
    pos: {x: end.x, y: end.y - TRANSITION_EYE, z: end.z},
    yaw, floorY: end.y - TRANSITION_EYE,
    eyeY: end.y,
    width: depSet?.gateWidth || 2.4, height: 2.8,
  };
}

// Destination entrance: the actual entry door of the first area in the new
// environment. Its outward yaw points back out through the door.
export function destinationEntrance(wave) {
  const mode = wave?.mode || 'sniper';
  const target = V(wave?.vantage?.cam), look = V(wave?.vantage?.look);
  const view = flat(look.sub(target));
  if (view.lengthSq() < 1e-6) view.set(0, 0, -1);
  view.normalize();
  if(wave?.arcadeLayout?.ascent)return {
    pos:{x:58.5,y:0,z:-24},yaw:-Math.PI/2,floorY:0,eye:TRANSITION_EYE,width:1.35,height:2.5,
    inside:{x:60,y:0,z:-24},insideDir:new THREE.Vector3(1,0,0),layoutKind:'orchard-platform'
  };
  // A train is boarded through the side vestibule facing the platform, never
  // through the carriage end coupling used to move between cars.
  if (mode === 'vcop' && wave?.arcadeLayout?.train && wave.arcadeLayout.rooms?.length) {
    const r = wave.arcadeLayout.rooms[0], p = r.portal;
    if (p?.threshold && p?.inside) {
      const inward = flat(new THREE.Vector3(p.inside.x - p.threshold.x, 0, p.inside.z - p.threshold.z));
      if (inward.lengthSq() < 1e-6) inward.copy(view);
      inward.normalize();
      return {
        pos: {x: p.threshold.x, y: r.floorY || 0, z: p.threshold.z},
        yaw: yawOf(-inward.x, -inward.z),
        floorY: r.floorY || 0,
        eye: TRANSITION_EYE,
        width: 1.35, height: 2.5,
        inside: {x: p.inside.x, y: r.floorY || 0, z: p.inside.z},
        insideDir: inward,
        layoutKind: 'train-side-door',
      };
    }
  }
  if (mode === 'chase') {
    // The player sits in the rear passenger seat and the open door is on the
    // world +x side of the parked cabin for both chase orientations. Entering
    // through the nose/tail put the camera through the body shell; this anchor
    // puts the doorway on the actual side opening at z=vantage.z.
    const openSide = !!wave.forwardChase ? 1 : -1;
    const carCenterX = target.x - .54;
    const doorX = carCenterX + .90 + .04;
    const eye = Math.max(.9, Math.min(2.4, target.y));
    return {
      pos: {x: doorX, y: 0, z: target.z},
      yaw: Math.PI / 2,
      floorY: 0, eye,
      width: 1.0, height: 2.15,
      inside: {x: target.x + .10, y: 0, z: target.z},
      insideDir: new THREE.Vector3(-1, 0, 0),
      layoutKind: openSide < 0 ? 'chase-side-door-left' : 'chase-side-door-right',
    };
  }
  if (mode === 'vcop' && wave?.arcadeLayout?.rooms?.length) {
    const r = wave.arcadeLayout.rooms[0];
    const door = r.entryDoor || r.exitDoor;
    const inside = r.entryInside || r.exitInside;
    if (door && inside) {
      const inward = flat(new THREE.Vector3(inside.x - door.x, 0, inside.z - door.z));
      if (inward.lengthSq() < 1e-6) inward.copy(view);
      inward.normalize();
      return {
        pos: {x: door.x, y: r.floorY || 0, z: door.z},
        yaw: yawOf(-inward.x, -inward.z),
        floorY: r.floorY || 0,
        eye: TRANSITION_EYE,
        width: 2.5, height: 2.8,
        inside: {x: inside.x, y: r.floorY || 0, z: inside.z},
        insideDir: inward,
        layoutKind: wave.arcadeLayout.kind,
      };
    }
  }
  // Sniper / overworld / mechanical arena / chase seat: the doorway sits just
  // behind the firing position on the line the camera is already facing, so
  // the final stretch walks straight into the vantage without a swivel.
  const depth = 3.6;
  // Chase destinations were handled above (side door). Other seated/world
  // destinations keep their native vantage floor.
  const floorY = target.y - TRANSITION_EYE;
  const eye = Math.max(0.9, Math.min(2.4, target.y - floorY));
  const pos = new THREE.Vector3(target.x - view.x * depth, floorY, target.z - view.z * depth);
  return {
    pos: {x: pos.x, y: floorY, z: pos.z},
    yaw: yawOf(-view.x, -view.z),
    floorY, eye,
    width: 2.3, height: 2.9,
    inside: {x: target.x - view.x * depth * 0.42, y: floorY, z: target.z - view.z * depth * 0.42},
    insideDir: view.clone(),
    layoutKind: 'open',
  };
}

// Rigid transform taking destination-local coordinates into the shared host.
// The destination's entrance plane is placed `gap` metres along the source
// exit heading, and its outward heading is turned back toward the source.
export function alignEntrance(exitA, enterA, gap, rise = 0) {
  const out = forwardOf(exitA.yaw);
  const placed = {
    x: exitA.pos.x + out.x * gap,
    y: exitA.floorY + rise,
    z: exitA.pos.z + out.z * gap,
  };
  const theta = (exitA.yaw + Math.PI) - enterA.yaw;
  const c = Math.cos(theta), s = Math.sin(theta);
  const src = enterA.pos;
  return {
    theta, c, s, placed, gap, rise,
    placedPoint: new THREE.Vector3(placed.x, placed.y, placed.z),
    apply(p) {
      const v = V(p), x = v.x - src.x, y = v.y - src.y, z = v.z - src.z;
      return new THREE.Vector3(placed.x + x * c + z * s, placed.y + y, placed.z - x * s + z * c);
    },
    applyDir(v) {
      return new THREE.Vector3(v.x * c + v.z * s, v.y, -v.x * s + v.z * c);
    },
    invert(p) {
      const v = V(p), x = v.x - placed.x, y = v.y - placed.y, z = v.z - placed.z;
      return new THREE.Vector3(src.x + x * c - z * s, src.y + y, src.z + x * s + z * c);
    },
    invertDir(v) {
      return new THREE.Vector3(v.x * c - v.z * s, v.y, v.x * s + v.z * c);
    },
  };
}

// One deterministic stair plan drives both the built flights/landings and the
// camera rail, so long climbs follow real decks instead of floating diagonally
// past the steps. Every slab ends exactly on its neighbour's edge: overlap here
// becomes coplanar z-fighting at the seam.
const STAIR_STEP_RISE = 0.17, STAIR_STEP_RUN = 0.30, STAIR_FLIGHT_MAX = 18, STAIR_LANDING = 0.95;
function staircasePlan(rise, gap) {
  const total = Math.max(1, Math.round(Math.abs(rise) / STAIR_STEP_RISE));
  const flightCount = Math.min(total, Math.max(1, Math.ceil(total / STAIR_FLIGHT_MAX)));
  const counts = [];
  let left = total;
  for (let f = 0; f < flightCount; f++) { const n = Math.ceil(left / (flightCount - f)); counts.push(n); left -= n; }
  const start = 0.04, finish = gap - 0.04, inter = flightCount > 1 ? STAIR_LANDING : 0;
  const baseRun = 1.44 + (flightCount - 1) * inter;
  const spare = Math.max(0, finish - start - total * STAIR_STEP_RUN - baseRun);
  const endPad = 0.72 + spare / 2, stepRise = rise / total;
  const platforms = [], segments = [], route = [{z: 0, y: 0}];
  let z = start, y = 0;
  platforms.push({z0: z, z1: z + endPad, y: 0});
  route.push({z: start, y: 0}, {z: start + endPad, y: 0});
  z += endPad;
  for (let f = 0; f < flightCount; f++) {
    const n = counts[f], run = n * STAIR_STEP_RUN, z0 = z, y0 = y;
    z += run; y += n * stepRise;
    segments.push({z0, z1: z, y0, y1: y, count: n, stepRise});
    if (f === flightCount - 1) {
      platforms.push({z0: z, z1: finish, y: rise});
      route.push({z, y}, {z: gap, y: rise});
      z = finish;
    } else {
      const lz = z; z += inter;
      platforms.push({z0: lz, z1: z, y});
      route.push({z, y});
    }
  }
  return {rise, gap, total, stepRise, stepRun: STAIR_STEP_RUN, landing: inter, platforms, segments, route, start, finish};
}
function stairsGap(rise, multi) {
  const total = Math.max(1, Math.round(Math.abs(rise) / STAIR_STEP_RISE));
  const flights = multi ? Math.min(total, Math.max(1, Math.ceil(total / STAIR_FLIGHT_MAX))) : 1;
  return total * STAIR_STEP_RUN + 1.44 + (flights - 1) * STAIR_LANDING + 0.08;
}

// Distinct physical connectors per kind of area change. When the real pair
// anchors are supplied, the connector takes its rise from the two floors and
// grows a proper flight/landing plan to match. Airborne rigs keep their own
// level: their scene height is a camera rig offset, not a building floor.
export function connectorProfile(kind, opts) {
  let base;
  if (kind === 'stairs-up') base = {archetype: 'stairs', gap: 7.2, rise: 3.06};
  else if (kind === 'stairs-down' || kind === 'roof-to-street') base = {archetype: 'stairs', gap: 7.2, rise: -3.06};
  else if (kind === 'building-entry' || kind === 'exit-side-street' || kind === 'heli-inside' || kind === 'arrival-building') base = {archetype: 'vestibule', gap: 2.2, rise: 0};
  else if (kind === 'alley-turn' || kind === 'arrival-street') base = {archetype: 'alley', gap: 2.4, rise: 0};
  else if (kind === 'garage-exit' || kind === 'street-exit-car' || kind === 'car-heli' || kind === 'roof-escape') base = {archetype: 'service', gap: 2.2, rise: 0};
  else if (kind === 'roof-walk' || kind === 'heli-rooftop' || kind === 'roof-heli' || kind === 'street-heli') base = {archetype: 'roof', gap: 1.8, rise: 0};
  else base = {archetype: 'corridor', gap: 1.6, rise: 0};
  if (!opts?.exitA || !opts?.enterA) return base;
  const {fromWave, toWave} = opts;
  const trainBoard = !!toWave?.arcadeLayout?.train && !fromWave?.arcadeLayout?.train
    && (fromWave?.arcadeLayout?.newton||fromWave?.arcadeLayout?.rooms?.at(-1)?.theme === 'subway');
  const carBoard = toWave?.mode === 'chase';
  // The carriage waits at the platform: its own side doors open 75 mm off the
  // platform edge. No corridor, no connector, no extra leaves.
  if (trainBoard) base = {...base, archetype: 'train-boarding', gap: 0.075, half: 1.15, height: 2.45, noConnector: true};
  else if (carBoard) base = {...base, gap: Math.min(base.gap, 1.7), half: 1.2, height: 2.45};
  const airLift = toWave?.airborne && (kind === 'roof-heli' || kind === 'car-heli' || kind === 'street-heli' || kind === 'tower-heli');
  const rigLevel = (toWave?.airborne && !airLift) || toWave?.roofLanding
    || fromWave?.airborne || ['linked-roof-landing'].includes(kind);
  const trainExit = !!fromWave?.arcadeLayout?.train && !toWave?.arcadeLayout?.train;
  if(trainExit&&toWave.arcadeLayout?.ascent)return {...base,gap:.075,noConnector:true,rise:0,half:1.15,height:2.45};
  if (trainExit && !rigLevel) {
    // Leaving the carriage: step out onto the underground platform, then climb
    // one storey of station stairs to the ground-level exit.
    const rise = 3.06, gap = Math.max(base.gap, 13.4);
    return {...base, archetype: 'station-exit', gap, rise, half: 2.6, height: 3.4, layout: staircasePlan(rise, gap)};
  }
  const diff = Number(opts.enterA.floorY) - Number(opts.exitA.floorY);
  if (rigLevel || !Number.isFinite(diff) || Math.abs(diff) < 0.14) return {...base, rise: 0};
  const rise = Number(diff.toFixed(3));
  // Roof and tower access rides the lift: any climb taller than one storey is
  // an enclosed lift core with closed doors and a floor counter, never a stair
  // to the sky. Only a single storey of stairs is built (fire-stairs.js).
  const climb = Math.abs(rise) > 3.4;
  if (climb && !airLift) {
    const gap = Math.min(base.gap, 1.8), top = Math.abs(rise);
    const storeys = top / 3.06;
    return {...base, archetype: 'lift', gap, rise, closedDoors: true, floorCounter: true,
      floors: Math.max(2, Math.round(storeys) + (Math.abs(storeys - Math.round(storeys)) > 0.2 ? 1 : 0)),
      layout: { route: [{z: 0, y: 0}, {z: gap * 0.4, y: top}, {z: gap, y: top}] }};
  }
  if (airLift) {
    const gap = Math.min(base.gap, 1.8), top = Math.abs(rise);
    return {...base, archetype: 'airlift', gap, rise,
      layout: { route: [{z: 0, y: 0}, {z: gap * 0.3, y: top * 0.5}, {z: gap * 0.65, y: top * 0.9}, {z: gap, y: top}] }};
  }
  if (base.archetype === 'stairs' && Math.abs(rise) >= 2.55) {
    // One storey only (<= 3.4 m): the shared one-storey fire-stairs plan.
    const layout = firePlan(rise);
    return {...base, layout, gap: layout.gap, rise, half: 2.55};
  }
  const gap = Math.max(base.gap, stairsGap(rise, base.archetype === 'stairs'));
  const profile = {...base, gap, rise};
  profile.layout = staircasePlan(rise, gap);
  return profile;
}

// Connector geometry is built in a frame whose origin is the source exit
// threshold and whose +z runs along the exit heading toward the destination.
let linkTexture;
export function connectorSurfaceTexture() {
  if(linkTexture)return linkTexture;
  const n=64, pixels=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=(y*n+x)*4,h=(Math.imul(x+7,73856093)^Math.imul(y+9,19349663))>>>0;
    const v=(x===0||y===0)?153:218+(h%29);
    pixels[i]=pixels[i+1]=pixels[i+2]=v;pixels[i+3]=255;
  }
  linkTexture=new THREE.DataTexture(pixels,n,n);
  linkTexture.wrapS=linkTexture.wrapT=THREE.RepeatWrapping;
  linkTexture.colorSpace=THREE.SRGBColorSpace;
  linkTexture.magFilter=THREE.LinearFilter;linkTexture.minFilter=THREE.LinearMipmapLinearFilter;
  linkTexture.generateMipmaps=true;linkTexture.needsUpdate=true;linkTexture.userData.shared=true;
  return linkTexture;
}
const _floorTints = new WeakMap();
function textureMean(tex) {
  const img = tex?.image;
  if (!img) return null;
  if (_floorTints.has(tex)) return _floorTints.get(tex);
  let r = 1, g = 1, b = 1;
  try {
    if (img.data && img.width) {
      const d = img.data, n = img.width * img.height;
      r = g = b = 0;
      for (let i = 0; i < n * 4; i += 4) { r += d[i] / 255; g += d[i + 1] / 255; b += d[i + 2] / 255; }
      r /= n; g /= n; b /= n;
    } else if (typeof document !== 'undefined') {
      const c = document.createElement('canvas'); c.width = c.height = 8;
      const x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(img, 0, 0, 8, 8);
      const d = x.getImageData(0, 0, 8, 8).data;
      r = g = b = 0;
      for (let i = 0; i < d.length; i += 4) { r += d[i] / 255; g += d[i + 1] / 255; b += d[i + 2] / 255; }
      const n = d.length / 4; r /= n; g /= n; b /= n;
    }
  } catch (e) { r = g = b = 1; }
  const out = { r, g, b };
  _floorTints.set(tex, out);
  return out;
}
// Average visible colour of the floor just inside the destination entrance.
// The connector floor is untinted geometry; without this the floor under the
// eye changes colour the frame the connector is removed.
function approachFloorColor(scene, enterA) {
  const P = enterA?.inside || enterA?.pos;
  if (!scene || !P || !Number.isFinite(enterA.floorY)) return null;
  const fy = enterA.floorY, box = new THREE.Box3();
  let best = null, bestScore = 0;
  scene.traverse(o => {
    if (!o.isMesh || !o.visible || !o.material || Array.isArray(o.material)) return;
    if (o.name === 'night-sky' || o.name === '360-degree-background') return;
    box.setFromObject(o);
    if (box.isEmpty() || Math.abs(box.max.y - fy) > 0.45) return;
    if (P.x < box.min.x - 0.4 || P.x > box.max.x + 0.4 || P.z < box.min.z - 0.4 || P.z > box.max.z + 0.4) return;
    const score = (box.max.x - box.min.x) * (box.max.z - box.min.z);
    if (score > bestScore) { best = o.material; bestScore = score; }
  });
  if (!best) return null;
  const c = best.color ? best.color.clone() : new THREE.Color(0.2, 0.2, 0.22);
  const tm = textureMean(best.map);
  if (tm) c.multiply(new THREE.Color(tm.r ** 2.2, tm.g ** 2.2, tm.b ** 2.2));
  return c;
}

export function buildConnector(profile, exitA, enterA, kind, floorTint = null) {
  const {archetype, gap, rise, half: profileHalf, height: profileHeight} = profile;
  const floors = Math.max(2, profile.floors || 2);
  // Train boarding has no corridor and no added leaves: the parked carriage's
  // own side doors are the only doors.
  if (archetype === 'train-boarding' || profile.noConnector) {
    const group = new THREE.Group(); group.name = 'area-connector';
    return {group, owned: [], doors: [], half: profileHalf ?? 1.15, height: profileHeight ?? 2.45, gap, rise};
  }
  const group = new THREE.Group();
  group.name = 'area-connector';
  group.position.set(exitA.pos.x, exitA.floorY, exitA.pos.z);
  group.rotation.y = exitA.yaw;
  const owned = [];
  const mat = (color, extra) => {
    const m = new THREE.MeshStandardMaterial({color, map:connectorSurfaceTexture(), emissive:color, emissiveIntensity:.34, roughness: 0.82, metalness: 0.14, ...extra});
    owned.push(m); return m;
  };
  const lit = color => { const m = new THREE.MeshBasicMaterial({color, toneMapped: false}); owned.push(m); return m; };
  const box = (w, h, d, x, y, z, m) => {
    const geo = new THREE.BoxGeometry(w, h, d); owned.push(geo);
    const uv=geo.attributes.uv;
    for(let face=0;face<6;face++)for(let k=0;k<4;k++){
      const i=face*4+k, u=(face<2?d:w)/1.7,v=(face===2||face===3?d:h)/1.7;
      uv.setXY(i,uv.getX(i)*u,uv.getY(i)*v);
    }
    uv.needsUpdate=true;
    const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); group.add(o); return o;
  };
  const wallCol = archetype === 'alley' ? 0x27313b
    : archetype === 'service' ? 0x2a3036
    : archetype === 'stairs' ? 0x344450
    : archetype === 'station-exit' ? 0x2e3c47
    : archetype === 'vestibule' ? 0x2f3f4b : 0x35434e;
  const floorCol = archetype === 'alley' ? 0x363d44
    : archetype === 'service' ? 0x272d33
    : archetype === 'stairs' ? 0x4c565d
    : archetype === 'station-exit' ? 0x4a545b : 0x4a5259;
  const wall = mat(wallCol);
  const floorBase = floorTint && archetype !== 'service' && archetype !== 'alley' ? floorTint : new THREE.Color(floorCol);
  const floor = new THREE.MeshStandardMaterial({color:floorBase, emissive:floorBase, emissiveIntensity:.22, roughness:.9, metalness:.06});
  floor.userData.transitionFloor = true;
  owned.push(floor);
  const trim = mat(0x7a8790), metal = mat(0x1d272f, {metalness: 0.55, roughness: 0.48});
  const lampCol = archetype === 'service' ? 0xffb45c : archetype === 'stairs' ? 0xf0ce95 : archetype === 'station-exit' ? 0xd9eef5 : 0xbde8f3;
  const lamp = lit(lampCol), stripe = lit(archetype === 'service' ? 0xffb45c : 0x86dceb);
  const half = profileHalf ?? (archetype === 'alley' ? 2.2 : archetype === 'vestibule' ? 2.3 : archetype === 'service' ? 2.4 : 2.35);
  const height = profileHeight ?? (archetype === 'alley' ? 4.6 : archetype === 'vestibule' ? 3.7 : archetype === 'roof' ? 2.6 : 3.2);
  // The link climbs or descends by `rise`, so enclosing geometry spans the
  // whole elevation range instead of only the exit floor's storey.
  const topY = Math.max(0, rise) + height;
  const botY = Math.min(0, rise);
  const spanH = topY - botY;
  const midY = (topY + botY) / 2;

  // Floor / stair flights. Platforms and steps stop exactly on their shared
  // edges, and the whole connector spans +0.04..gap-0.04 so it meets the two
  // scene clip planes without overlapping either floor (no seam z-fighting).
  const verticalCore = archetype === 'lift' || archetype === 'airlift';
  if (verticalCore) {
    const topFloor = Math.max(0, rise);
    if (archetype === 'lift') {
      for (const side of [-1, 1]) {
        box(0.24, spanH, gap - 0.08, side * (half + 0.12), midY, gap / 2, wall);
        box(0.05, 0.09, gap - 0.6, side * (half - 0.02), 1.05, gap / 2, trim);
        box(0.05, 0.07, gap - 0.6, side * (half - 0.03), topFloor - 0.42, gap / 2, stripe);
      }
      box(half * 2 + 0.5, 0.22, gap - 0.08, 0, topFloor + height + 0.05, gap / 2, metal);
      box(half * 2 + 0.5, 0.22, gap - 0.08, 0, -0.22, gap / 2, metal);
      box(half * 2 + 0.5, 0.18, gap - 0.08, 0, topFloor - 0.09, gap / 2, floor);
      box(0.22, 0.42, 0.08, half - 0.12, 1.3, 0.26, trim);
      box(0.06, 0.06, 0.03, half - 0.12, 1.36, 0.21, lit(0xffd49a));
    } else {
      box(half * 2 + 0.5, 0.18, gap - 0.08, 0, -0.09, gap / 2, floor);
      for (const side of [-1, 1]) box(0.26, 1.0, gap - 0.08, side * (half + 0.13), 0.5, gap / 2, wall);
    }
  }
  const plan = verticalCore ? null : (profile.layout || (Math.abs(rise) > 0.05 ? staircasePlan(rise, gap) : null));
  if (!plan && !verticalCore) {
    box(half * 2 + 0.5, 0.18, gap - 0.08, 0, -0.09, gap / 2, floor);
   } else if (plan?.parts) {
    for(const [w,h,d,x,y,z,id] of plan.parts)box(w,h,d,x,y,z,{wall,floor,trim}[id]);
  } else if (plan) {
    for (const p of plan.platforms) {
      box(half * 2 + 0.5, 0.18, Math.max(0.02, p.z1 - p.z0), 0, p.y - 0.09, (p.z0 + p.z1) / 2, floor);
    }
    for (const f of plan.segments) {
      const dz = (f.z1 - f.z0) / f.count;
      for (let i = 0; i < f.count; i++) {
        const last = i === f.count - 1;
        const top = f.y0 + (i + 1) * f.stepRise, z = f.z0 + (i + 0.5) * dz + (last ? 0 : 0.006);
        // Overlap intermediate treads slightly to avoid cracks, but end the
        // last tread exactly at the landing edge: a 12 mm extension there
        // would sit coplanar with the landing and flicker.
        const depth = dz + (last ? 0 : 0.012);
        if (rise > 0) {
          const bottom = f.y0 - 0.19, h = top - bottom;
          box(half * 2, Math.max(0.19, h), depth, 0, (top + bottom) / 2, z, floor);
        } else {
          box(half * 2, 0.19, depth, 0, top - 0.095, z, floor);
          box(half * 2, 0.5, 0.14, 0, top - 0.42, z - dz * 0.43, wall);
        }
        box(half * 2 - 0.06, 0.03, 0.05, 0, top + 0.012, z + dz * 0.5 - 0.03, trim);
      }
    }
  }

  const openAbove = archetype === 'alley' || archetype === 'roof' || archetype === 'airlift';
  if (archetype === 'lift' || archetype === 'airlift') {
    // vertical core walls/ceiling were built above
  } else if (archetype === 'roof') {
    // Low parapets so the destination skyline stays visible across the link.
    for (const side of [-1, 1]) {
      box(0.26, 1.0, gap - 0.08, side * (half + 0.13), 0.5 + Math.max(0, rise), gap / 2, wall);
      box(0.34, 0.1, gap - 0.08, side * (half + 0.13), 1.05 + Math.max(0, rise), gap / 2, trim);
    }
    box(1.5, 0.8, 1.2, half - 0.9, rise + 0.4, gap * 0.42, metal);
    box(1.2, 0.05, 0.9, half - 0.9, rise + 0.83, gap * 0.42, lamp);
  } else if (archetype === 'alley') {
    for (const side of [-1, 1]) {
      box(0.24, height + 3, gap - 0.08, side * (half + 0.12), (height + 3) / 2 - 0.5, gap / 2, wall);
      for (let z = 0.8; z < gap; z += 1.8) box(0.06, 0.07, 1.1, side * (half - 0.03), 2.55, z, stripe);
    }
    // A dumpster and service pipes keep the lane from reading as a corridor.
    box(1.25, 0.95, 0.8, -half + 0.75, 0.475, gap * 0.56, metal);
    box(1.3, 0.08, 0.86, -half + 0.75, 0.98, gap * 0.56, trim);
    box(0.12, height, 0.12, half - 0.24, height / 2, gap * 0.36, metal);
    box(0.12, height, 0.12, half - 0.24, height / 2, gap * 0.72, metal);
  } else {
    for (const side of [-1, 1]) {
      box(0.24, spanH, gap - 0.08, side * (half + 0.12), midY, gap / 2, wall);
      // Waist/belt trim and a lit strip along each side.
      box(0.05, 0.12, gap - 0.5, side * (half - 0.02), 1.02, gap / 2, trim);
      box(0.05, 0.07, gap - 1.2, side * (half - 0.03), topY - 0.42, gap / 2, stripe);
    }
    box(half * 2 + 0.5, 0.22, gap - 0.08, 0, topY + 0.05, gap / 2, archetype === 'vestibule' ? trim : metal);
    for (let z = 1.2; z < gap; z += 1.7) box(1.05, 0.05, 0.16, 0, topY - 0.1, z, lamp);
  }
  if (archetype === 'vestibule') {
    // Glass frontage and a canopy facing the exit: a real building threshold.
    for (const side of [-1, 1]) {
      box(0.1, 2.35, gap - 1.2, side * (half - 0.05), rise + 1.6, gap / 2, mat(0x29465a, {metalness: 0.3, roughness: 0.22, transparent: true, opacity: 0.55}));
      box(0.2, 2.65, 0.2, side * (half - 0.08), 1.38, 0.36, metal);
      box(0.2, 2.65, 0.2, side * (half - 0.08), rise + 1.38, gap - 0.36, metal);
    }
    box(half * 2 + 1.2, 0.14, 1.1, 0, rise + 2.98, gap - 0.65, metal);
    box(1.7, 0.42, 0.12, 0, rise + 2.62, gap - 0.56, lit(0xffd69a));
  }
  if (archetype === 'service') {
    for (const side of [-1, 1]) {
      box(0.3, height, 0.34, side * (half - 0.1), rise + height / 2, gap - 0.25, metal);
      box(0.32, 0.5, 0.36, side * (half - 0.1), rise + 0.9, gap - 0.25, stripe);
    }
    box(half * 2 + 0.4, 0.55, 0.34, 0, rise + height - 0.2, gap - 0.25, metal);
    box(1.8, 0.18, 0.16, 0, rise + height - 0.56, gap - 0.42, lamp);
    box(0.26, 0.02, gap * 0.55, 0, 0.012, gap * 0.35, stripe);
  }
  if (archetype === 'station-exit') {
    // Leaving the train at a subway platform: safety strip along the platform
    // edge, a station roundel on the wall and a lit way-out panel over the
    // foot of the stairs.
    const p0 = plan?.platforms?.[0];
    const pz1 = p0 ? p0.z1 : gap * 0.30;
    box(0.22, 0.024, Math.max(0.6, pz1 - 0.35), half - 0.5, 0.013, Math.max(0.4, (0.04 + pz1) / 2), lit(0xffc845));
    for (let z = 0.5; z < pz1 - 0.1; z += 0.42) box(0.42, 0.02, 0.12, half - 0.5, 0.028, z, lit(0xffc845));
    box(0.08, 0.56, 2.6, -half + 0.05, 2.45, Math.max(1.5, pz1 * 0.62), lit(0x76e4db));
    box(0.08, 0.2, 2.2, -half + 0.05, 1.95, Math.max(1.5, pz1 * 0.62), stripe);
    box(0.2, 0.42, 0.1, 0, 2.95, pz1 + 0.2, lamp);
    for (const side of [-1, 1]) box(0.14, 1.0, 0.1, side * 1.1, 1.8, pz1 + 0.2, wall);
  }
  // Frames around both doorways (the far frame sits on the destination floor).
  for (const side of [-1, 1]) {
    box(0.2, 2.75, 0.26, side * (half - 0.02), rise + 1.375, gap - 0.32, metal);
    box(0.2, 2.75, 0.26, side * (half - 0.02), 1.375, 0.22, metal);
  }
  box(half * 2, 0.22, 0.26, 0, rise + 2.78, gap - 0.32, metal);
  box(half * 2, 0.22, 0.26, 0, 2.78, 0.22, metal);
  // Sliding leaves on the destination doorway.
  const doors = [];
  const leafMat = archetype === 'vestibule'
    ? mat(0x35566b, {metalness: 0.35, roughness: 0.3, transparent: true, opacity: 0.72})
    : mat(0x43515a, {metalness: 0.3, roughness: 0.62});
  for (const side of [-1, 1]) {
    const leaf = box(1.06, 2.62, 0.1, side * 0.58, rise + 1.31, gap - 0.34, leafMat);
    doors.push({leaf, side});
  }
  if (archetype === 'lift') {
    // Roof-access lift: closed landing doors at the lower end too, and a floor
    // counter with one lit segment per storey beside the upper doorway.
    for (const side of [-1, 1]) doors.push({leaf: box(1.06, 2.62, 0.1, side * 0.58, 1.31, 0.24, leafMat), side});
    box(0.56, 0.24 + floors * 0.09, 0.05, -half + 0.5, rise + 1.62, gap - 0.36, metal);
    for (let i = 0; i < floors; i++) box(0.3, 0.03, 0.04, -half + 0.5, rise + 1.5 + i * 0.09, gap - 0.33, lamp);
  }
  // One soft practical light so the link reads under either lighting rig.
  const lamps=Math.max(2,Math.ceil(gap/4));
  for(let i=0;i<lamps;i++){
    const t=(i+.5)/lamps;
    const pl=new THREE.PointLight(lampCol,22,12,2);
    pl.position.set(0,rise*t+2.65,gap*t);
    group.add(pl);owned.push(pl);
  }
  return {group, owned, doors, half, height, gap, rise};
}

// Destination-local path from the entrance to the first combat vantage, at
// eye height, using the destination's own navigation graph where it has one.
export function destinationLocalPath(wave, enterA, toScene) {
  const target = V(wave.vantage.cam);
  const eye = enterA.eye ?? TRANSITION_EYE;
  const inside = new THREE.Vector3(enterA.inside.x, (enterA.floorY || 0) + eye, enterA.inside.z);
  const layout = wave.arcadeLayout;
  if(enterA.layoutKind==='orchard-platform')return [inside,target];
  if(enterA.layoutKind==='train-side-door'){
    // The vestibule is clear across the whole car, directly behind row one.
    return [inside, target];
  }
  if (wave.mode === 'vcop' && layout?.rooms?.length) {
    const extras = toScene?.userData?.vcopNavObstacles || [];
    const goalFloor = {x: target.x, y: enterA.floorY, z: target.z};
    const plan = planVcopPath(layout, {x: enterA.inside.x, y: enterA.floorY, z: enterA.inside.z}, goalFloor, extras);
    const pts = [];
    if (plan && plan.length >= 2) {
      for (const p of plan) {
        const y = (p.y ?? enterA.floorY) + eye;
        const v = new THREE.Vector3(p.x, y, p.z);
        if (!pts.length || v.distanceTo(pts.at(-1)) > 0.08) pts.push(v);
      }
    }
    if (!pts.length) {
      // No planner route: the straight doorway-to-vantage line is only
      // allowed when it is actually clear. A blocked approach must fail the
      // shared transition (legacy transfer, logged) instead of walking the
      // camera through a wall or a prop.
      const line = [inside.clone(), target.clone()];
      if (firstRailObstruction(toScene, line, toScene.userData.vcopPlayerCovers || [])) return null;
      return line;
    }
    const last = pts.at(-1);
    if (last.distanceTo(target) > 0.05) pts.push(target.clone());
    else pts[pts.length - 1] = target.clone();
    return pts;
  }
  // Straight approach on the firing line; the doorway was placed behind the
  // vantage along that line by destinationEntrance(). Same rule: an obstructed
  // line is refused, never walked through.
  const pts = [inside.clone()];
  if (inside.distanceTo(target) > 0.05) pts.push(target.clone());
  else pts[0] = target.clone();
  if (firstRailObstruction(toScene, pts, toScene.userData.vcopPlayerCovers || [])) return null;
  return pts;
}

// A scene may paint its sky with a 360-degree-background dome over a dark
// fallback background colour. Blend the dome map when present; blending the
// fallback colour turns the destination sky black during the host view.
function sceneSky(scene) {
  const bg = scene?.background;
  if (bg?.isTexture) return bg;
  let map = null;
  scene?.traverse?.(o => {
    if (map) return;
    if (o.name === '360-degree-background' && o.material?.map?.isTexture) map = o.material.map;
  });
  return map || bg || null;
}

// Blend scene backgrounds inside the shared host instead of swapping a
// room colour for a photo sky at one arbitrary point along the walk.
function createTransitionBackground(host, fromBg, toBg, fromIntensity = 1, toIntensity = 1) {
  // One night sky for the whole game: the host shows the same dome every
  // scene carries, so the sky colour never changes while crossing an area.
  // fromBg/toBg are accepted for callers/tests but no longer blended.
  const mesh = createNightSkyDome('transition-background-blend');
  mesh.renderOrder = -10000;
  host.background = new THREE.Color(NIGHT_SKY_BG);
  host.add(mesh);
  const uniforms = { mixFactor: { value: 0 } };
  return {
    mesh,
    uniforms,
    setMix(t) { uniforms.mixFactor.value = Math.max(0, Math.min(1, t)); },
    adopt(scene) { mesh.removeFromParent(); scene.add(mesh); },
    dispose() {
      mesh.removeFromParent();
      mesh.geometry.dispose();
      mesh.material.dispose();
    },
  };
}


// Continuous camera pose over the whole transition. `p` is the eased distance
// fraction along the host path; the leg flips at the destination doorway and
// the eye is converted back into destination-local coordinates there.
function createSampler(stage) {
  const {hostPts, cum, total, heading, M, kHandoff, handoffFrac, doors, gatePos, lights, fromScene, toScene, host, fromRoot, toRoot} = stage;
  const fromBg = stage.fromSky ?? fromScene.background, toBg = stage.toSky ?? toScene.background;
  const colorLerp = (fromBg?.isColor && toBg?.isColor) ? new THREE.Color() : null;
  const mixStart = Number.isFinite(stage.mixStart) ? stage.mixStart : 0;
  const mixEnd = Number.isFinite(stage.mixEnd) && stage.mixEnd > mixStart ? stage.mixEnd : Math.max(mixStart + 1e-4, handoffFrac || 1);
  const backgroundBlend = stage.backgroundBlend;
  const fromFog = fromScene.fog, toFog = toScene.fog;
  const fogColor = new THREE.Color();
  let lastMix = -1, sourceOpen=0;
  function setMix(t) {
    t = clamp01(t);
    // A non-finite mix (degenerate path data, division by zero) must never
    // reach the lights: NaN intensity renders the whole host black.
    if (!Number.isFinite(t)) return;
    if (t===lastMix || (t>0 && t<1 && Math.abs(t-lastMix)<.0005)) return;
    lastMix = t;
    // Both rigs (globals and local practicals) crossfade across the connector
    // window only: the source room keeps its own lamps through the walk, and
    // the destination is lit by its own lamps alone at the doorway, so the
    // source's practicals never bleed onto the destination floor.
    for (const l of lights) l.light.intensity = l.base * (l.side === 'from' ? (1 - t) : t);
    for(const light of stage.connector.children) if(light.isPointLight)
      light.intensity=22*4*t*(1-t);
    if (backgroundBlend) {
      // This also covers the colour-to-equirectangular-sky case; the blend is
      // continuous in the same shader all the way to the handoff.
      backgroundBlend.setMix(t);
      host.background = null;
    } else if (colorLerp) {
      colorLerp.copy(fromBg).lerp(toBg, t);
      host.background = colorLerp;
    } else {
      host.background = fromBg ?? toBg ?? null;
    }

    // Fade one-sided fog into/out of clear air instead of cutting it at 50%.
    if (fromFog || toFog) {
      if (!host.fog) host.fog = new THREE.Fog(0x000000, 1, 100000);
      const nearFrom = fromFog?.near ?? 0;
      const nearTo = toFog?.near ?? 0;
      const farFrom = fromFog?.far ?? 100000;
      const farTo = toFog?.far ?? 100000;
      fogColor.copy(fromFog?.color || toFog.color).lerp(toFog?.color || fromFog.color, t);
      host.fog.color.copy(fogColor);
      host.fog.near = nearFrom + (nearTo - nearFrom) * t;
      host.fog.far = farFrom + (farTo - farFrom) * t;
    } else {
      host.fog = null;
    }

    // One reflection environment for the whole walk: swapping maps mid-rail
    // changes every standard material's shader variant and stalls the rail.
    const fromEnv = fromScene.environment, toEnv = toScene.environment;
    const env = toEnv || fromEnv || null;
    host.environment = env;
    host.environmentIntensity = env ? (env === toEnv ? (toScene.environmentIntensity ?? 1) : (fromScene.environmentIntensity ?? 1)) : 1;
    host.backgroundIntensity = backgroundBlend ? 1
      : (fromScene.backgroundIntensity ?? 1) * (1 - t) + (toScene.backgroundIntensity ?? 1) * t;
  }
  function sample(k) {
    const t = clamp01(k);
    const p = railProgress(t, 0.14);
    const posHost = V(sampleTransfer(hostPts.map(p => p.toArray()), p));
    const head = sampleHeading(heading, p);
    const leg = t < kHandoff ? 'host' : 'destination';
    // Crossfade only from the physical exit gate to the destination threshold;
    // source lights/background stay at full strength during the whole room walk.
    const mix = clamp01((p - mixStart) / Math.max(1e-5, mixEnd - mixStart));
    if (!Number.isFinite(mix)) return { cam: posHost, look: posHost.clone().add(lookDir(head.yaw, head.pitch)), yaw: head.yaw, pitch: head.pitch, leg, mix: lastMix >= 0 ? lastMix : 0, posHost };
    if (!stage.activated) {
      setMix(smooth(mix));
      if(stage.sourceGate){
        sourceOpen=Math.max(sourceOpen,smooth((5-posHost.distanceTo(stage.sourceGate))/3));
        for(const {leaf,side,axis='x'} of stage.sourceLeaves)leaf.position[axis]=side*(.58+1.19*sourceOpen);
      }
      const gateDist = posHost.distanceTo(gatePos);
      const open = smooth((4.3 - gateDist) / 2.5);
      for (const {leaf, side} of doors) leaf.position.x = side * (0.58 + 1.18 * open);
    }
    let cam, yaw, pitch;
    if (leg === 'host') {
      cam = posHost; yaw = head.yaw; pitch = head.pitch;
    } else {
      cam = M.invert(posHost);
      yaw = head.yaw + M.theta;
      pitch = head.pitch;
    }
    return {cam, look: cam.clone().add(lookDir(yaw, pitch)), yaw, pitch, leg, mix, posHost};
  }
  return {sample, setMix};
}

// Build the shared host scene for one transition. Returns null when the pair
// cannot be joined (the caller keeps the legacy transfer as a fallback).
export function createAreaTransition(opts) {
  const {fromScene, toScene, fromWave, toWave, depSet, kind} = opts || {};
  if (!fromScene || !toScene || !depSet || !toWave?.vantage) return null;
  if (fromScene === toScene) return null;
  const exitA = sourceExitAnchor(depSet);
  const enterA = opts.enterA || destinationEntrance(toWave);
  if (!exitA || !enterA) return null;
  const profile = opts.profile || connectorProfile(kind, {fromWave, toWave, exitA, enterA});

  const M = alignEntrance(exitA, enterA, profile.gap, profile.rise);

  // Host path: actual current camera -> source exit -> connector -> dest door
  // -> dest interior -> next combat vantage.
  const hostPts = [];
  const push = p => { const v = V(p); if (!hostPts.length || v.distanceTo(hostPts.at(-1)) > 0.05) hostPts.push(v); };
  // A car-stop departure drives its brake prelude from the live camera to the
  // parked position; the rail must begin at that same live camera.
  // Braking plays in the original scene before this walk starts.
  for (const p of depSet.points) push(p);
  const localPts = opts.localPts || destinationLocalPath(toWave, enterA, toScene);
  if (!localPts) return null; // no clear approach: caller keeps the legacy transfer
  const thresholdLocal = new THREE.Vector3(enterA.pos.x, enterA.floorY + (enterA.eye ?? TRANSITION_EYE), enterA.pos.z);
  // Long climbs follow each landing through the same plan that built the
  // floors, so the eye lands on every deck rather than cutting diagonally.
  if (profile.layout?.route?.length > 2) {
    const out = forwardOf(exitA.yaw);
    for (const q of profile.layout.route.slice(1, -1)) {
      push(new THREE.Vector3(exitA.pos.x + out.x * q.z + out.z*(q.x||0), exitA.floorY + q.y + TRANSITION_EYE, exitA.pos.z + out.z * q.z - out.x*(q.x||0)));
    }
  }
  const thresholdIdx = hostPts.length;
  push(M.apply(thresholdLocal));
  for (const p of localPts) push(M.apply(p));
  const toTarget = V(toWave.vantage.cam);
  push(M.apply(toTarget));
  if (hostPts.length < 3) return null;

  // Slightly rounded joints keep the eye smooth while staying clear of frames.
  const rounded = roundTransferPath(hostPts.map(p => p.toArray()), 0.14).map(V);
  const usePts = rounded.length >= hostPts.length ? rounded : hostPts;
  // Locate the destination threshold in the (possibly denser) rounded path.
  const roundedThreshold = M.apply(thresholdLocal);
  let handIdx = 0, handDist = Infinity, acc = 0;
  const cum = [0];
  for (let i = 1; i < usePts.length; i++) {
    acc += usePts[i].distanceTo(usePts[i - 1]);
    cum.push(acc);
    const d = usePts[i].distanceTo(roundedThreshold);
    if (d < handDist) { handDist = d; handIdx = i; }
  }
  const total = cum.at(-1) || 1;
  const handoffDist = Math.max(0, Math.min(total - Math.min(.1,total*.01), cum[handIdx] + 0.85));
  const handoffFrac = handoffDist / total;
  const kHandoff = timeForDistance(handoffFrac, 0.14);
  // Locate the source exit gate on the same rounded rail. The lighting/sky
  // crossfade belongs to the connector between gate and destination threshold,
  // never to the room walk leading to the gate.
  const gateHost = depSet.root?.userData?.gate ? V(depSet.root.userData.gate) : V(depSet.points.at(-1));
  let gatePathIdx = 0, gateNear = Infinity;
  for (let i = 0; i < usePts.length; i++) {
    const d = usePts[i].distanceTo(gateHost);
    if (d < gateNear) { gateNear = d; gatePathIdx = i; }
  }
  const mixStart = Math.max(0, Math.min(1, (cum[gatePathIdx]-3) / total));
  const mixEnd = Math.min(1, Math.max(mixStart + 0.004, cum[handIdx] / total));

  const fromDir = V(depSet.oldLook || fromWave?.vantage?.look || usePts[0]).sub(depSet.carStop?V(depSet.carStop.start):usePts[0]);
  if (fromDir.lengthSq() < 1e-6) fromDir.set(0, 0, -1);
  if(depSet.carStop && depSet.parkLook)fromDir.copy(depSet.parkLook).sub(usePts[0]);
  const combatDir = fromDir.clone();
  const rawToDir = V(toWave.vantage.look).sub(toTarget);
  if (rawToDir.lengthSq() < 1e-6) rawToDir.set(0, 0, -1);
  const toDirHost = M.applyDir(rawToDir);
  // Entering a chase car keeps the walk view on the car until the final
  // metre inside (so a rear-facing chase look is never applied while still
  // outside); leaving the car turns from the chase view to the walk at once.
  const headingOpts = {};
  if (fromWave?.mode === 'chase') headingOpts.startDist = 1.5;
  if (toWave?.mode === 'chase') headingOpts.endDist = 1.15;
  const heading = railHeading(usePts, cum, fromDir, toDirHost, headingOpts);

  // Host scene with independent roots for both environments.
  const host = new THREE.Scene();
  host.name = 'shared-transition';
  const fromRoot = new THREE.Group(); fromRoot.name = 'from-area';
  const toRoot = new THREE.Group(); toRoot.name = 'to-area';
  host.add(fromRoot, toRoot);
  fromRoot.add(fromScene);
  toRoot.add(toScene);
  toRoot.position.copy(M.placedPoint);
  toRoot.rotation.y = M.theta;
  // Offset the scene inside a child group so the rigid alignment pivot is the
  // destination entrance anchor while the scene keeps identity transforms.
  const toInner = new THREE.Group();
  toRoot.remove(toScene);
  toInner.add(toScene);
  toInner.position.set(-enterA.pos.x, -enterA.pos.y, -enterA.pos.z);
  toRoot.add(toInner);
  host.updateMatrixWorld(true);

  // Both worlds' sky domes are replaced by the shared blend layer. Hide both
  // sets so the source dome cannot cover the destination sky through the
  // connector, and keep each scene's actual dome map for the blend.
  const fromSky = sceneSky(fromScene);
  const toSky = sceneSky(toScene);
  const hiddenBackdrops = [];
  const hiddenFromBackdrops = [];
  const hideBackdrops = (scn, bucket = hiddenBackdrops) => scn.traverse(o => {
    if (!o.visible) return;
    const backdrop = (o.isMesh && o.userData?.keepBackdrop && o.name!=='continuous-city-foundation') || o.name === '360-degree-background' || o.name==='flight-sky' || o.name==='night-sky'
      || (o.isMesh && o.material?.fog === false && o.material?.depthWrite === false && !o.material?.transparent
        && o.geometry?.parameters?.width >= 100);
    if (backdrop) { o.visible = false; hiddenBackdrops.push(o); bucket.push(o); }
  });
  hideBackdrops(fromScene, hiddenFromBackdrops);
  hideBackdrops(toScene);

  // Partition the two independently generated worlds at their doorway planes.
  // Without this, large city blocks and floors extend across the connector
  // and intersect the other environment — geometry pokes into the passage and
  // the camera walks through it. Planes are in host/world space; union
  // semantics (clipIntersection false) carve everything past the door line.
  const connector = buildConnector(profile, exitA, enterA, kind, approachFloorColor(toScene, enterA));
  const axis = forwardOf(exitA.yaw);
  const sourcePlane = new THREE.Plane().setFromNormalAndCoplanarPoint(
    axis.clone().negate(), V(exitA.pos).addScaledVector(axis, 0.04));
  const destinationPlane = new THREE.Plane().setFromNormalAndCoplanarPoint(
    axis.clone(), M.placedPoint.clone().addScaledVector(axis, -0.04));
  const clippedMeshes = [], clippedMaterials = [];
  function partition(root, plane) {
    const copies = new Map();
    const copy = material => {
      if (!material) return material;
      if (!copies.has(material)) {
        const m = material.clone();
        m.clippingPlanes = [...(material.clippingPlanes || []), plane];
        m.clipIntersection = false;
        copies.set(material, m);
        clippedMaterials.push(m);
      }
      return copies.get(material);
    };
    root.traverse(o => {
      if (!o.isMesh || !o.material || !o.visible) return;
      if (o.name === '360-degree-background' || o.name === 'flight-sky' || o.name === 'night-sky' ||
          (o.userData?.keepBackdrop && o.name !== 'continuous-city-foundation')) return;
      const original = o.material;
      const clipped = Array.isArray(original) ? original.map(copy) : copy(original);
      clippedMeshes.push({o, original, clipped, plane});
      o.material = clipped;
    });
  }
  partition(fromScene, sourcePlane);
  partition(toScene, destinationPlane);
  // The fragment clip removes the far side visually, but Three still traverses
  // and submits those meshes. Hide any mesh whose whole bounds lie on the
  // clipped-away side so the two worlds do not double the draw calls.
  const culledMeshes = [];
  for (const rec of clippedMeshes) {
    const o = rec.o;
    if (!o?.isMesh || !o.geometry) continue;
    const box = new THREE.Box3().setFromObject(o);
    if (box.isEmpty()) continue;
    const center = box.getCenter(new THREE.Vector3());
    const radius = box.getSize(new THREE.Vector3()).length() * 0.5;
    if (rec.plane.distanceToPoint(center) + radius < -0.05) {
      o.visible = false;
      culledMeshes.push(o);
    }
  }
  function applyPartitions() {
    for (const rec of clippedMeshes) rec.o.material = rec.clipped;
    for (const o of culledMeshes) o.visible = false;
  }
  function suspendPartitions() {
    for (const rec of clippedMeshes) rec.o.material = rec.original;
    for (const o of culledMeshes) o.visible = true;
  }
  function restorePartitions() {
    suspendPartitions();
    for (const m of clippedMaterials) m.dispose();
    clippedMeshes.length = clippedMaterials.length = culledMeshes.length = 0;
  }

  // Lighting rigs of both scenes. Global lights (hemisphere / directional /
  // ambient) apply to every mesh in the host, so they morph between the two
  // rigs. Local lights also fade so they cannot tint the other room.
  const lights = [];
  const attachedTargets = [];
  const collectLights = (scn, side) => {
    const orphans = [];
    scn.traverse(o => {
      if (!o.isLight) return;
      lights.push({light: o, base: o.intensity, side, local: !!(o.isPointLight || o.isSpotLight || o.isRectAreaLight)});
      // A DirectionalLight/SpotLight target outside the scene graph keeps a
      // world-space origin instead of moving with its scene, so the host rail
      // lights the scene from a different direction and snaps at activation.
      if ((o.isDirectionalLight || o.isSpotLight) && o.target && !o.target.parent) orphans.push(o);
    });
    for (const o of orphans) { scn.add(o.target); o.target.updateMatrixWorld(true); attachedTargets.push(o.target); }
  };
  collectLights(fromScene, 'from');
  collectLights(toScene, 'to');
  for (const l of lights) if (l.side === 'to' ) l.light.intensity = 0;

  host.add(connector.group);
  const backgroundBlend = createTransitionBackground(
    host, fromSky, toSky,
    fromScene.backgroundIntensity ?? 1, toScene.backgroundIntensity ?? 1,
  );
  const gateLocal = new THREE.Vector3(0, TRANSITION_EYE + (profile.rise || 0), profile.gap - 0.32);
  const gatePos = gateLocal.applyAxisAngle(new THREE.Vector3(0, 1, 0), exitA.yaw)
    .add(new THREE.Vector3(exitA.pos.x, exitA.floorY, exitA.pos.z));

  const stage = {
    kind, profile, host, fromScene, toScene, fromRoot, toRoot, toInner, M, exitA, enterA,
    hostPts: usePts, cum, total, heading, kHandoff, handoffDist, handoffFrac, localPts,
    mixStart, mixEnd, fromSky, toSky,
    connector: connector.group, connectorOwned: connector.owned, doors: connector.doors,
    gatePos, lights, hiddenBackdrops, backgroundBlend, fromBg: fromSky,
    sourceGate: depSet.root?.userData?.gate ? V(depSet.root.userData.gate) : V(exitA.pos),
    sourceLeaves: Array.from(new Set([
      ...(fromScene.userData?.exitLeaves || []),
      ...(depSet.root?.userData?.exitLeaves || []),
    ])),
    clippedMeshes,
    culledMeshes,
    attachedTargets,
    dur: Math.max(1.15, total / (profile.layout?.parts ? 4.2 : 7.0)),
    fadeFree: true,
    activated: false,
    owns(scn) { return scn === host || scn === fromScene || scn === toScene; },
  };
  const sourceDoorPositions=stage.sourceLeaves.map(({leaf,axis='x'})=>leaf.position[axis]);
  const sampler = createSampler(stage);
  stage.sample = sampler.sample;
  stage.setMix = sampler.setMix;
  stage.destinationLocalPose = (k) => {
    const s = sampler.sample(k);
    return s.leg === 'destination' ? s : null;
  };
  // Prep runs while the old area is still visible behind the stats card.
  // Suspend the clip/cull while prebuilding; re-apply it when the host commits.
  stage.suspend = () => {
    suspendPartitions();
    for(const l of lights)if(l.side==='from')l.light.intensity=l.base;

    for (const o of hiddenFromBackdrops) o.visible = true;
    stage.sourceLeaves.forEach(({leaf,axis='x'},i)=>{ leaf.position[axis]=sourceDoorPositions[i]; });
  };
  stage.resume = () => {
    applyPartitions();
    stage.setMix(0);
    for (const o of hiddenFromBackdrops) o.visible = false;
  };
  // Detach both environments and hand the destination back at identity.
  stage.activate = () => {
    if (stage.activated) return toScene;
    stage.activated = true;
    stage.sourceLeaves.forEach(({leaf,axis='x'},i)=>leaf.position[axis]=sourceDoorPositions[i]);
    restorePartitions();
    for (const o of hiddenBackdrops) o.visible = true;
    for (const l of lights) l.light.intensity = l.base;
    for (const t of attachedTargets) t.removeFromParent(); attachedTargets.length = 0;
    for (const o of culledMeshes) o.visible = true;
    fromRoot.remove(fromScene);
    toRoot.remove(toInner);
    toInner.remove(toScene);
    host.remove(connector.group);
    host.remove(fromRoot); host.remove(toRoot);
    for (const owned of connector.owned) { if (owned?.dispose) owned.dispose(); }
    toScene.position.set(0, 0, 0);
    toScene.rotation.set(0, 0, 0);
    toScene.scale.set(1, 1, 1);
    toScene.updateMatrixWorld(true);
    if (backgroundBlend) {
      // If the destination already regained its own night dome above, retire
      // the shared blend dome instead of stacking two skies on the first frame.
      const ownSky = ['night-sky', '360-degree-background', 'flight-sky'].some(n => {
        const o = toScene.getObjectByName?.(n);
        return o && o.visible;
      });
      if (ownSky) backgroundBlend.dispose(); else backgroundBlend.adopt(toScene);
    }
    return toScene;
  };
  stage.release = () => {
    if (!stage.activated) {
      stage.activated = true;
      stage.sourceLeaves.forEach(({leaf,axis='x'},i)=>leaf.position[axis]=sourceDoorPositions[i]);
      restorePartitions();
    for (const o of hiddenBackdrops) o.visible = true;
      for (const l of lights) l.light.intensity = l.base;
      for (const t of attachedTargets) t.removeFromParent(); attachedTargets.length = 0;
      for (const o of culledMeshes) o.visible = true;
      if (fromScene.parent === fromRoot) fromRoot.remove(fromScene);
      if (toScene.parent === toInner) toInner.remove(toScene);
      host.remove(connector.group);
      for (const owned of connector.owned) { if (owned?.dispose) owned.dispose(); }
      toScene.position.set(0, 0, 0); toScene.rotation.set(0, 0, 0); toScene.scale.set(1, 1, 1);
    }
    if (backgroundBlend) backgroundBlend.dispose();
    host.environment = null;
  };
  return stage;
}

// Warm the real screen-pipeline shaders and upload every texture the walk can
// show. Rendering into a WebGLRenderTarget compiles a different variant (no
// tone mapping, linear output), so the live canvas still pays for its programs
// on the first frame; compileAsync ignores the per-material clip planes. A tiny
// scissored pass through the real canvas path warms the clipped host and the
// unclipped destination (with its own light rig) exactly as played.
export function warmSharedStage(renderer, stage, aspect = 16 / 9, fov = 60) {
  if (!renderer || !stage || !stage.host || !stage.sample) return false;
  const prevTarget = renderer.getRenderTarget?.();
  const prevAutoClear = renderer.autoClear;
  const prevScissorTest = renderer.getScissorTest?.();
  const prevScissor = renderer.getScissor?.(new THREE.Vector4());
  const cam = new THREE.PerspectiveCamera(fov, aspect, 0.1, 1500);
  const swapped = [], revealed = [];
  try {
    const seen = new Set();
    const upload = tex => {
      if (!tex?.isTexture || seen.has(tex)) return;
      seen.add(tex);
      try { renderer.initTexture?.(tex); } catch (e) { /* texture stays lazy */ }
    };
    const collect = root => root?.traverse?.(o => {
      for (const m of (Array.isArray(o.material) ? o.material : [o.material])) {
        if (!m) continue;
        for (const k in m) upload(m[k]);
      }
    });
    collect(stage.host);
    collect(stage.toScene);
    for (const sc of [stage.host, stage.toScene]) upload(sc.environment);
    // 1x1 scissor on the live canvas: same tone mapping, output colour space and
    // per-material clip-plane state as the real frame, at one pixel of fill.
    renderer.setRenderTarget(null);
    renderer.autoClear = false;
    renderer.setScissorTest?.(true);
    renderer.setScissor?.(0, 0, 2, 2);
    stage.host.updateMatrixWorld(true);
    const aim = (pos, look) => {
      cam.up.set(0, 1, 0);
      cam.position.copy(pos); cam.lookAt(look); cam.updateMatrixWorld(true);
    };
    // Clipped host from rail samples, including the last host frame at the door.
    const hostKs = [0, 0.22, 0.44, 0.63, Math.max(0, stage.kHandoff - 0.01)];
    for (const k of new Set(hostKs.map(x => +x.toFixed(4)))) {
      const p = stage.sample(k);
      if (p.leg !== 'host') continue;
      aim(p.cam, p.look);
      renderer.render(stage.host, cam);
    }
    // Unclipped destination originals with the destination's own light rig:
    // what the renderer gets at activation and along the arrival leg.
    for (const rec of stage.clippedMeshes || []) if (rec?.o) { swapped.push(rec); rec.o.material = rec.original; }
    for (const o of stage.culledMeshes || []) if (o && !o.visible) { revealed.push([o, o.visible]); o.visible = true; }
    for (const o of stage.hiddenBackdrops || []) {
      if (o && !o.visible && stage.toScene.getObjectById?.(o.id)) { revealed.push([o, o.visible]); o.visible = true; }
    }
    const destKs = [Math.min(1, stage.kHandoff + 0.01), 0.92, 1];
    for (const k of new Set(destKs.map(x => +x.toFixed(4)))) {
      const p = stage.sample(k);
      const localCam = p.leg === 'host' ? stage.M.invert(p.cam) : p.cam;
      const localLook = p.leg === 'host' ? stage.M.invert(p.look) : p.look;
      aim(stage.M.apply(localCam), stage.M.apply(localLook));
      renderer.render(stage.toScene, cam);
    }
    return true;
  } catch (e) {
    console.warn('Shared transition warmup skipped', e);
    return false;
  } finally {
    for (const rec of swapped) rec.o.material = rec.clipped;
    for (const [o, visible] of revealed) o.visible = visible;
    try { stage.setMix?.(0); } catch (e) { /* restore best effort */ }
    try {
      if (prevScissor) renderer.setScissor?.(prevScissor.x, prevScissor.y, prevScissor.z, prevScissor.w);
      renderer.setScissorTest?.(!!prevScissorTest);
      renderer.setRenderTarget(prevTarget);
      renderer.autoClear = prevAutoClear;
    } catch (e) { /* renderer state stays best effort */ }
  }
}
