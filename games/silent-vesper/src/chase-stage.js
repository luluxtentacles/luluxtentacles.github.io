// Dedicated car-chase stage. The player is inside their own car looking back
// down a moving neon highway at pursuing cars; no VCOP stairs/rooms are used.
import * as THREE from 'three';

export const CHASE_CAM = { x: 0, y: 1.72, z: 24 };
export const CHASE_LOOK = { x: 0, y: 1.35, z: -24 };

export function buildChaseStage(scene) {
  scene.background = new THREE.Color(0x04060e);
  scene.fog = new THREE.Fog(0x070c19, 38, 210);
  scene.add(new THREE.HemisphereLight(0x8cc8ff, 0x120c18, 1.05));
  const key = new THREE.DirectionalLight(0xbfe4ff, 1.5);
  key.position.set(-10, 20, 14);
  scene.add(key);

  const roadMat = new THREE.MeshStandardMaterial({ color: 0x0b1220, roughness: 0.28, metalness: 0.55 });
  const kerbMat = new THREE.MeshStandardMaterial({ color: 0x1a2436, roughness: 0.8, metalness: 0.18 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0x394860, roughness: 0.4, metalness: 0.7 });
  const blockMat = new THREE.MeshStandardMaterial({ color: 0x0b111e, roughness: 0.78, metalness: 0.22 });
  const blockMat2 = new THREE.MeshStandardMaterial({ color: 0x111a2c, roughness: 0.72, metalness: 0.28 });
  const stripWhite = new THREE.MeshBasicMaterial({ color: 0xd9ecff, toneMapped: false });
  const stripPink = new THREE.MeshBasicMaterial({ color: 0xff4fd8, toneMapped: false });
  const stripCyan = new THREE.MeshBasicMaterial({ color: 0x4fe6ff, toneMapped: false });
  const stripAmber = new THREE.MeshBasicMaterial({ color: 0xffc857, toneMapped: false });
  const strips = [stripPink, stripCyan, stripAmber];

  const box = (parent, w, h, d, x, y, z, mat) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };

  // Road slab and kerbs span far beyond the fog line.
  const road = box(scene, 21.6, 0.4, 330, 0, -0.22, -118, roadMat);
  for (const sx of [-11.2, 11.2]) {
    box(scene, 0.5, 0.32, 330, sx, 0.08, -118, kerbMat);
    box(scene, 0.14, 0.12, 330, sx * 0.94, 0.75, -118, railMat);
    box(scene, 0.08, 0.45, 330, sx * 0.94, 0.45, -118, railMat);
  }
  // Continuous lane edge glows.
  for (const sx of [-8.1, -4.0, 0, 4.0, 8.1]) {
    box(scene, 0.05, 0.025, 330, sx, 0.02, -118,
      Math.abs(sx) > 7 ? stripAmber : stripCyan);
  }

  // Everything in `travel` streams toward -z and wraps by one PERIOD; the
  // spacing inside each period is identical, so the reset is seamless.
  const PERIOD = 48;
  const speed = 27;
  const travel = new THREE.Group();
  scene.add(travel);

  for (let k = 0; k < 8; k++) {
    const z0 = 52 - k * PERIOD;
    // Lane dashes: 4 lane boundaries x 8 dashes per 48 m.
    for (let j = 0; j < 8; j++) {
      const z = z0 - j * 6;
      for (const lane of [-6.05, -2.0, 2.0, 6.05]) {
        box(travel, 0.14, 0.026, 3.1, lane, 0.025, z, stripWhite);
      }
    }
    // Street lamps both sides.
    for (const side of [-1, 1]) {
      box(travel, 0.12, 6.2, 0.12, side * 11.7, 3.1, z0, railMat);
      box(travel, 1.3, 0.1, 0.12, side * 11.15, 6.12, z0, railMat);
      box(travel, 0.55, 0.13, 0.3, side * 10.55, 6.06, z0, strips[k % strips.length]);
    }
    // A chunky neon block per station, alternating sides so sightlines stay open.
    const bs = k % 2 ? 1 : -1;
    const bh = 13 + (k * 7 % 11);
    const bw = 7.5 + (k % 3) * 1.2;
    const bx = bs * (16.2 + (k % 2) * 1.2);
    const bz = z0 - 15;
    box(travel, bw, bh, 15, bx, bh * 0.5, bz, k % 3 ? blockMat : blockMat2);
    box(travel, 0.12, bh * 0.62, 0.22, bx - bs * (bw * 0.5 + 0.08), bh * 0.56, bz - 4.5, strips[(k + 1) % 3]);
    box(travel, 0.12, bh * 0.42, 0.22, bx - bs * (bw * 0.5 + 0.08), bh * 0.48, bz + 4.5, strips[(k + 2) % 3]);
    // Lit window bands on the road-facing wall.
    for (let w = 0; w < 4; w++) {
      const wy = 3.2 + w * (bh - 5.5) / 4;
      box(travel, 0.09, 0.16, 5.2 + (w % 2) * 2.2, bx - bs * (bw * 0.5 + 0.06), wy, bz + ((w % 2) - 0.5) * 2.1,
        w % 2 ? stripCyan : stripAmber);
    }
  }
  // Overhead gantries with neon underlight, every other period.
  for (let k = 0; k < 5; k++) {
    const z0 = 38 - k * PERIOD * 2;
    box(travel, 22.4, 0.32, 0.34, 0, 8.9, z0, railMat);
    box(travel, 0.3, 8.9, 0.34, -11.2, 4.45, z0, railMat);
    box(travel, 0.3, 8.9, 0.34, 11.2, 4.45, z0, railMat);
    box(travel, 9.4, 0.1, 0.2, 0, 8.68, z0 - 0.1, strips[k % 3]);
    box(travel, 3.6, 1.1, 0.18, 0, 8.05, z0, blockMat2);
  }

  let offset = 0;
  const updater = (dt) => {
    offset = (offset + speed * dt) % PERIOD;
    travel.position.z = -offset;
  };
  return { decor: [], updaters: [updater], rain: null };
}
