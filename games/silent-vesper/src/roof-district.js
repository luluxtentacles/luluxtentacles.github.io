import * as THREE from 'three';
import {makeCityKit} from './city-kit.js?v=sv107';

// A fresh seed keeps the skyline independent of how many props were built.
export function addRoofDistrict(scene, groundY, x=0, z=0){
  const kit=makeCityKit(0x200F,'rooftop');
  const groundedSkyline=new THREE.Group();
  groundedSkyline.name='roof-district';
  groundedSkyline.position.set(x,groundY,z);
  scene.add(groundedSkyline);
  kit.addSkyline(groundedSkyline, { zNear: -38, zFar: -200, xNear: 26, xFar: 108, perSide: 16, minH: 74, maxH: 196, adChance: 0.35, center: true, centerCount: 9 });
  kit.addSpire(groundedSkyline, 22, -166, 20, 46, { tiers: 5, neonA: 0xff6ad5, neonB: 0x57e0ff });
}
