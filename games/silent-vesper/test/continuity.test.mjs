import assert from 'node:assert/strict';
import {register} from 'node:module';
register('./real-three-loader.mjs',import.meta.url);
const THREE=await import('three');
const {beginConvoyRetreat,stepChase}=await import('../src/chase.js');
const {phaseGuard}=await import('../src/continuity.js');
const {initChaseDurability,damageChaseHealth}=await import('../src/chase-damage.js');
const {barragePattern,makeRocket,damageRocket,rocketHit}=await import('../src/rocket-projectiles.js');
for(let phase=0;phase<3;phase++){
 const pattern=barragePattern(phase);
 assert.equal(pattern.length,phase+2);
 assert.equal(new Set(pattern.map(p=>p.lane)).size,pattern.length);
 const camera={x:0,y:0,z:0},dir={x:0,y:0,z:-1};
 for(const [i,shot] of pattern.entries()){
  const r=Object.assign(makeRocket({...camera,z:-20},camera,i),shot);
  assert.equal(rocketHit(r,camera,dir)!==null,i===0);
  r.delay=0;
  assert.ok(rocketHit(r,camera,dir)>0);
  assert.equal(damageRocket(r,1),true);
 }
}
for(const forwardChase of [true,false]){
 const car=initChaseDurability({id:'c',bossVehicle:true,car:true,carMesh:new THREE.Group(),chaseZ:-10});
 Object.assign(car.carMesh.userData,{wheels:[],driverSeat:new THREE.Vector3()});
 const casualty={down:true,carOwner:car.id,hp:0};
 const state={wave:{mode:'chase',forwardChase},chars:[car,casualty],chasePhase:0};
 for(const [phase,zone,max] of [[0,'body',30],[1,'commander',15]]){
  for(const part of ['driver','wheel'])assert.ok(damageChaseHealth(car,{zone:part,wheelIndex:0,damage:100}).immune);
  assert.equal(phaseGuard(car,phase,zone,max-1).remaining,1);
  assert.ok(phaseGuard(car,phase,zone,1).broken);
  assert.ok(beginConvoyRetreat(state,car));
  let last=car.roadParamZ;
  for(let i=0;i<450;i++){
   stepChase(state,.016);
   if(last!=null)assert.ok(Math.abs(last-car.roadParamZ)<1);
   last=car.roadParamZ;
   assert.ok(car.carMesh.visible);
  }
  assert.equal(state.chasePhase,phase+1);
  assert.equal(car.carHp,30);
  assert.ok(casualty.down);
 }
 assert.equal(phaseGuard(car,2,'body',1),null);
}
