import * as THREE from 'three';
import {addVesperCityBackdrop} from './city-kit.js?v=sv169';

// A fresh seed keeps the skyline independent of how many props were built.
export function addRoofDistrict(scene, groundY, x=0, z=0){
  const groundedSkyline=new THREE.Group();
  groundedSkyline.name='roof-district';
  groundedSkyline.position.set(x,groundY,z);
  scene.add(groundedSkyline);
  addVesperCityBackdrop(groundedSkyline);
}
