// ---------- ballistics (pure) ----------
import * as THREE from 'three';
import { SHOT_SPEED, GRAVITY, WIND_F } from './config.js?v=sv48';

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

export function hitTestPerson(person, point) {
  const dx = point.x - person.x;
  const dz = point.z - person.z;
  const rr = Math.hypot(dx, dz);
  const baseY = person.y || 0;
  const h = person.height || 1.8;
  // A raider tucked behind low cover is still hittable anywhere above the
  // cover's top edge; below that line the cover shields them.
  if (person.hidden && person.coverHittable && person.coverTop > 0 && point.y < baseY + person.coverTop) return null;
  // Measured on the Quaternius Suit_Male rig: face spans ~0.77-0.86 H, the
  // head+hair cap runs to ~1.0 H and the head bone sits at ~0.83 H. Centre the
  // head ellipsoid there and keep it wide enough that aiming at the visible
  // head/hair always reads as a headshot; the torso capsule ends below it.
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
