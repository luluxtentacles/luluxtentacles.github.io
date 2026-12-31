import assert from 'node:assert/strict';
import {register} from 'node:module';
import {approaches,entryDepth,assignRearPosts} from '../src/entry-path.js';
register('./three-loader.mjs',import.meta.url);
const {makeTestContract}=await import('../src/contracts.js');
const {planVcopVaultPath}=await import('../src/vcop-nav.js');
for(const [x,z] of [[1,0],[-1,0],[0,1],[0,-1],[.6,.8]]){
 const at=(d,l=0)=>({x:x*d-z*l,z:z*d+x*l});
 const scene={cam:at(0),look:at(1)},depth=entryDepth(scene.cam,scene.look);
 assert.ok(approaches([at(9,6),at(9,2),at(6)],depth));
 assert.ok(!approaches([at(9,6),at(10,2),at(6)],depth));
 assert.ok(!approaches([at(-1),at(4)],depth));
 const sniper={role:'sniper',...at(5)},guard={role:'enemy',...at(11)};
 assignRearPosts([sniper,guard],scene);
 assert.ok(depth(sniper)>10&&depth(guard)<6);
}
for(const diff of ['easy','normal','hard','insane']){
 const [air,ground]=makeTestContract('TROOF','a',diff).waves;
 assert.ok(air.airborne&&ground.roofLanding);
 const l=ground.arcadeLayout,{cam,look}=l.scenes[0],depth=entryDepth(cam,look);
 const room=l.rooms[0],start={...room.exitInside,y:room.floorY};
 const gate={x:0,z:room.center.z-room.halfD+4.55,y:start.y};
 for(const c of ground.chars.filter(c=>c.arcadeScene===0&&c.isTarget)){
  const path=planVcopVaultPath(l,gate,c,[]);
  assert.ok(path?.length>=2&&approaches([start,...path],depth),JSON.stringify(path));
 }
}
console.log('Entry direction, rear posts and landing paths passed');

for(const diff of ['easy','normal','hard','insane']){
 const [air,landing]=makeTestContract('TROOF','a',diff).waves;
 const L=landing.arcadeLayout;
 for(const spot of L.enemySpots){
  const eye=L.scenes[spot.scene].cam;
  const dx=eye.x-spot.x,dz=eye.z-spot.z;
  assert.ok(L.covers.some(c=>c.scene===spot.scene&&c.group===spot.group&&
    Math.hypot(c.x-spot.x,c.z-spot.z)<1.1&&
    (c.x-spot.x)*dx+(c.z-spot.z)*dz>0&&
    Math.abs((c.x-spot.x)*dz-(c.z-spot.z)*dx)<.001));
 }
 for(const c of air.chars.filter(c=>c.isTarget&&!c.roofReserve)){
  assert.ok(L.covers.some(p=>!p.scene&&Math.hypot(p.x-c.x,p.z-c.z)<1.1));
 }
 const convoy=makeTestContract('TAIRROAD','a',diff).waves[0];
 const trucks=convoy.chars.filter(c=>c.gunTruck);
 assert.equal(convoy.chars.filter(c=>c.rocketChaseBoss).length,1);
 assert.deepEqual(trucks.map(c=>c.chasePhaseGroup),[0,1,2]);
 for(const t of trucks){
  assert.ok(!t.bossVehicle);
  assert.ok(convoy.chars.some(c=>c.mountedGunner&&c.carOwner===t.id));
 }
}
