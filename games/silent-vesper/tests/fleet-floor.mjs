// Run with Three.js 0.170.0 installed. Geometry only, no canvas pixels needed.
import assert from 'node:assert/strict';
import * as T from 'three';
import {fleetVehicle,playerShell} from '../src/sg-cars.js';
const ctx=new Proxy({},{get:(t,k)=>t[k]??(()=>ctx)});
globalThis.OffscreenCanvas=class{getContext(){return ctx}};
for(const car of [fleetVehicle({},0,1),fleetVehicle({},0,0),fleetVehicle({bossVehicle:true},0,0),playerShell(0,1)]){
  car.updateMatrixWorld(true);
  for(const sign of [-1,1]){
    for(let x=-7;x<=7;x++)for(let z=-10;z<=10;z++){
      const ray=new T.Raycaster(new T.Vector3(x/10,sign<0?.82:-.1,z/10),new T.Vector3(0,sign,0),0,.94);
      assert.ok(ray.intersectObject(car).some(hit=>!hit.object.material.transparent),
        car.userData.kind+' floor gap at '+[x/10,z/10,sign]);
    }
  }
}
