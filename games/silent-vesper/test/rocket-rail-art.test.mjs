import assert from 'node:assert/strict';
import {register} from 'node:module';
register('./real-three-loader.mjs',import.meta.url);
const THREE=await import('three');
const {makeRocket,rocketHit,damageRocket,stepRocket,launcherDamage,machineAttackPlan}=await import('../src/rocket-projectiles.js');
const {desktopAim}=await import('../src/desktop-aim.js');
const {firstRailObstruction}=await import('../src/rail-clearance.js');
const {buildMachine,updateMachine}=await import('../src/machine-art.js');
const {makeMachineWave}=await import('../src/mechanical-encounters.js');
const {machineRayHit}=await import('../src/ballistics.js');
const {railTravelDuration,carStopProgress}=await import('../src/rail-motion.js');
const {makeRoofOperation}=await import('../src/contracts.js');
const rect={left:10,top:20,width:1000,height:600};
for(const zoom of [1,3,6,12]){
 const start={x:500,y:300};
 assert.deepEqual(desktopAim(start,{clientX:1009,clientY:619},rect,false,zoom,3,false),{x:998,y:598});
 assert(desktopAim(start,{movementX:20,movementY:20},rect,true,zoom,3,false).x>=514);
}
const r=makeRocket({x:0,y:1,z:25},{x:0,y:1,z:1},1);assert.equal(r.hp,1);
assert(rocketHit(r,{x:0,y:1,z:0},{x:0,y:0,z:1})>24);
const source={down:true};assert(source.down);assert(!stepRocket(r,1));assert(r.z<25);
assert(damageRocket(r,1));assert(!stepRocket(r,3));assert.equal(rocketHit(r,{x:0,y:1,z:0},{x:0,y:0,z:1}),null);
const impact=makeRocket({x:0,y:1,z:25},{x:0,y:1,z:1},2);assert(stepRocket(impact,3));
for(const kind of ['heliv','pursuit']){
 const w=makeMachineWave(kind),c=w.chars[0];c.machineMesh=buildMachine(c.machineKind);updateMachine(c,w,0,0);
 const parts=c.machineMesh.userData.launchers;assert.equal(parts.length,2);assert.equal(machineAttackPlan(c).kind,'rocket');
 for(const part of parts){assert(!launcherDamage(part,2));assert(launcherDamage(part,2));}
 updateMachine(c,w,1,0);assert(!c.machineParts.some(p=>p.partId));assert.equal(machineAttackPlan(c).kind,'gun');assert.equal(c.hp,c.maxHp);
}
const scene=new THREE.Scene(),wall=new THREE.Mesh(new THREE.BoxGeometry(3,3,.2));wall.position.set(0,1.5,0);scene.add(wall);
assert(firstRailObstruction(scene,[[0,1.6,2],[0,1.6,-2]]));
assert.equal(firstRailObstruction(scene,[[2.5,1.6,2],[2.5,1.6,-2]]),null);
assert(railTravelDuration(20)<4);assert.equal(carStopProgress(0).speed,1);assert.equal(carStopProgress(.48).speed,0);
for(let seed=1;seed<25;seed++){
 const [w]=makeRoofOperation(seed,3,'normal');
 const backup=w.chars.filter(c=>c.roofReserve);assert.equal(backup.length,Math.min(5,w.missionLayout.covers.filter(cv=>cv.scene===0).length),'one reserve per roof cover, capped at five');for(const c of backup)assert(Math.hypot(c.roofEntry.x-c.roofDoor.x,c.roofEntry.z-c.roofDoor.z)>2.5);
}
console.log('Sniper desktop range, independent one-HP rockets, detachable launchers, physical rail clearance, roof entrance and continuous braking passed.');
