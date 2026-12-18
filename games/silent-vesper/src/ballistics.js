// ---------- ballistics (pure) ----------
import * as THREE from 'three';
import { SHOT_SPEED, GRAVITY, WIND_F } from './config.js?v=sv68';

export function bulletAt(cam, dir, right, s, wind) {
  // Dead-straight arcade round: no gravity, no wind drift.
  return new THREE.Vector3(
    cam.x + dir.x * s,
    cam.y + dir.y * s,
    cam.z + dir.z * s
  );
}

export function groundImpactDistance(cam, dir) {
  if (dir.y >= -0.02) return null;
  let s = -cam.y / dir.y;
  for (let i = 0; i < 4; i++) {
    const t = s / SHOT_SPEED;
    const drop = 0.5 * GRAVITY * t * t;
    s = (cam.y - drop) / (-dir.y);
  }
  return s;
}

// Effective cover lip at the target's depth from the camera's eye. A barrier
// 0.95m in front of a distant raider projects its top lower on the raider's
// own vertical plane when the camera is above it (especially sniper roofs),
// so clipping at the physical cover height would block exposed bodies.
export function effectiveCoverTop(person, cam) {
  const baseY = person.y || 0;
  const coverH = person.coverTop > 0 ? person.coverTop : 0;
  if (!coverH || !cam) return coverH;
  const d = Math.max(0, Number.isFinite(person.coverFront) ? person.coverFront : 0.95);
  const D = Math.hypot((person.x || 0) - cam.x, (person.z || 0) - cam.z);
  if (D <= d + 0.25) return coverH;
  const k = D / (D - d);
  const apparentY = cam.y + (baseY + coverH - cam.y) * k;
  return Math.max(0, apparentY - baseY);
}

// Pursuit cars can be wrecked by wheels, body shots or the cabin/driver zone.
export function hitTestPerson(person, point, occluderTop) {
  const dx = point.x - person.x;
  const dz = point.z - person.z;
  const rr = Math.hypot(dx, dz);
  const baseY = person.y || 0;
  if (person.car || person.role === 'car') {
    if (!Array.isArray(person.wheels)) return null;
    const R = 0.72;
    for (const w of person.wheels) {
      const wx = point.x - w.x, wy = point.y - w.y, wz = point.z - w.z;
      if (wx * wx + wy * wy + wz * wz <= R * R) return 'wheel';
    }
    const adx = Math.abs(dx), adz = Math.abs(dz);
    if (adx <= 1.15 && adz <= 2.15 && point.y >= baseY - 0.08 && point.y <= baseY + 1.26) {
      if (point.y >= baseY + 0.58 && adx <= 0.62 && adz <= 1.05) return 'driver';
      return 'car';
    }
    return null;
  }
  const h = person.height || 1.8;
  const tucked = !!(person.hidden && person.coverHittable);
  if (tucked) {
    // Physically crouched behind low cover: anything below the cover lip is
    // shielded, but every revealed part of the body above it is hittable.
    // coverK blends from 0 (still upright, mid duck/pop) to 1 (fully tucked),
    // so a body caught while taking cover is not treated as a head-only target.
    const coverH = person.coverTop > 0 ? person.coverTop : 0;
    const shieldH = occluderTop == null ? coverH : Math.max(0, occluderTop);
    if (!coverH || point.y < baseY + shieldH) return null;
    const k = Math.max(0, Math.min(1, person.coverK == null ? 1 : person.coverK));
    const drop = Math.max(0.72 * (h / 1.8), h - coverH - 0.06) * k;
    const headY = baseY + h * 0.85 - drop;
    const headRx = 0.19 * h;
    const headRy = 0.17 * h;
    const dy = point.y - headY;
    if ((rr * rr) / (headRx * headRx) + (dy * dy) / (headRy * headRy) <= 1) return 'head';
    // Shoulders/torso/arms poking above the cover line also count as body hits.
    const bodyLo = Math.max(baseY + shieldH, baseY + h * 0.015 - drop);
    const bodyHi = baseY + h * 0.79 - drop;
    const bodyR = 0.17 * h;
    if (point.y >= bodyLo && point.y <= bodyHi && rr <= bodyR) return 'body';
    return null;
  }
  // Standing body/head hitboxes measured on the Quaternius rig.
  const headY = baseY + h * 0.85;
  const headRx = 0.19 * h;
  const headRy = 0.17 * h;
  const dyH = point.y - headY;
  if ((rr * rr) / (headRx * headRx) + (dyH * dyH) / (headRy * headRy) <= 1) return 'head';
  const bodyR = 0.15 * h;
  if (point.y > baseY + h * 0.015 && point.y < baseY + h * 0.79 && rr <= bodyR) return 'body';
  return null;
}

export function findAllHits(cam, dir, right, wind, people, poseOf) {
  const hits = [];
  for (const p of people) {
    const pose = poseOf ? poseOf(p) : p;
    if (!pose) continue;
    if ((pose.down && !pose.dying) || pose.escaped) continue;
    if (pose.hidden && !pose.coverHittable) continue;
    // Project the target centre onto the shot ray instead of assuming the
    // camera always looks down world -Z: VCOP rooms turn sideways and the rail
    // camera looks along +/-X in those layouts.
    const cy = (pose.y || 0) + (pose.height || 1.8) * 0.55;
    const s = (pose.x - cam.x) * dir.x + (cy - cam.y) * dir.y + (pose.z - cam.z) * dir.z;
    if (s < 3 || s > 800) continue; // 4.5x world: targets up to ~400m away
    const pt = bulletAt(cam, dir, right, s, wind);
    const shieldTop = pose.hidden && pose.coverHittable ? effectiveCoverTop(pose, cam) : undefined;
    const zone = hitTestPerson(pose, pt, shieldTop);
    if (zone) hits.push({ p, s, zone, head: zone === 'head', point: pt });
  }
  hits.sort((a, b) => a.s - b.s);
  return hits;
}
