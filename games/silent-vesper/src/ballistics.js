// ---------- ballistics (pure) ----------
import * as THREE from 'three';
import { SHOT_SPEED, GRAVITY, WIND_F } from './config.js?v=sv60';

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

// Pursuit cars can be wrecked by wheels, body shots or the cabin/driver zone.
export function hitTestPerson(person, point) {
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
    // Physically crouched behind low cover: below the cover lip is shielded;
    // only a quarter-head crown is exposed above it.
    if (!(person.coverTop > 0) || point.y < baseY + person.coverTop) return null;
    const headY = baseY + person.coverTop - 0.095 * h;
    const headRx = 0.18 * h;
    const headRy = 0.13 * h;
    const dy = point.y - headY;
    return ((rr * rr) / (headRx * headRx) + (dy * dy) / (headRy * headRy) <= 1) ? 'head' : null;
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
  if (Math.abs(dir.z) < 0.05) return [];
  const hits = [];
  for (const p of people) {
    const pose = poseOf ? poseOf(p) : p;
    if (!pose) continue;
    if ((pose.down && !pose.dying) || pose.escaped) continue;
    if (pose.hidden && !pose.coverHittable) continue;
    const s = (pose.z - cam.z) / dir.z;
    if (s < 3 || s > 800) continue; // 4.5x world: targets up to ~400m away
    const pt = bulletAt(cam, dir, right, s, wind);
    const zone = hitTestPerson(pose, pt);
    if (zone) hits.push({ p, s, zone, head: zone === 'head', point: pt });
  }
  hits.sort((a, b) => a.s - b.s);
  return hits;
}
