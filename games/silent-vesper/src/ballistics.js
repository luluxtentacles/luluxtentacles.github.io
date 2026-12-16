// ---------- ballistics (pure) ----------
import * as THREE from 'three';
import { SHOT_SPEED, GRAVITY, WIND_F } from './config.js';

export function bulletAt(cam, dir, right, s, wind) {
  const t = s / SHOT_SPEED;
  const drop = 0.5 * GRAVITY * t * t;
  const drift = wind * t * WIND_F;
  return new THREE.Vector3(
    cam.x + dir.x * s + right.x * drift,
    cam.y + dir.y * s - drop,
    cam.z + dir.z * s + right.z * drift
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
  const k = h / 1.8;
  const headY = baseY + h * 0.935;
  // hitbox volumes scale with the character's world size
  if (Math.abs(point.y - headY) <= 0.3 * k && rr <= 0.3 * k) return 'head';
  if (point.y > baseY + 0.3 * k && point.y < baseY + h * 0.85 && rr <= 0.6 * k) return 'body';
  return null;
}

export function findAllHits(cam, dir, right, wind, people) {
  if (Math.abs(dir.z) < 0.05) return [];
  const hits = [];
  for (const p of people) {
    if (p.down) continue;
    const s = (p.z - cam.z) / dir.z;
    if (s < 3 || s > 800) continue; // 4.5x world: targets up to ~400m away
    const pt = bulletAt(cam, dir, right, s, wind);
    const zone = hitTestPerson(p, pt);
    if (zone) hits.push({ p, s, zone, head: zone === 'head', point: pt });
  }
  hits.sort((a, b) => a.s - b.s);
  return hits;
}
