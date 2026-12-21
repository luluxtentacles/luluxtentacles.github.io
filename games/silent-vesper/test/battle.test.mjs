import assert from 'node:assert/strict';
import {register} from 'node:module';
register('./real-three-loader.mjs',import.meta.url);
const THREE=await import('three');
const {makeTestContract,makeStageContract,campaignEvents,makeRoofOperation}=await import('../src/contracts.js');
const {battlePhase,machinePose}=await import('../src/mechanical-encounters.js');
const {warningRGB,rivalAction}=await import('../src/battle.js');
const {buildMachine,updateMachine}=await import('../src/machine-art.js');
const {railTravelDuration}=await import('../src/rail-motion.js');
const {machineAttackPlan}=await import('../src/rocket-projectiles.js');
const {aerialPose}=await import('../src/aerial-flight.js');
const {machineRayHit}=await import('../src/ballistics.js');
const wave=id=>makeTestContract(id,'a').waves[0];
assert.equal(warningRGB(4,4,false),'255,213,67');
assert.equal(warningRGB(.5,4,false),'255,35,54');
assert.equal(warningRGB(.2,4,true),'48,255,121');
assert.equal(warningRGB(2.25,4,false),'255,124,61');
assert(railTravelDuration(20)<2.5);
assert(railTravelDuration(20,'stairs',true)<4);
for(const [id,style,action] of [['TFLANK','flank','shift'],['TPAIR','pair','follow'],['TGUARD','guard','hold']]){
 const c=wave(id).chars.find(c=>c.bossBattle);
 assert.equal(c.rival,style);
 assert.equal(rivalAction({...c,salvos:1}),action);
}
for(const [id,forward,rocket] of [['TCHASEF',true,false],['TCHASER',false,true],['TFRPG',true,true],['TRGUN',false,false],['TAIRROAD',true,true]]){
 const w=wave(id);
 assert.equal(w.forwardChase,forward);
 assert.equal(w.chars.some(c=>c.rocketChaseBoss),rocket);
 assert.equal(w.chars.some(c=>c.mountedGunner),!rocket);
}
for(const key of ['airConvoy','roadGunship']){
 const stage=campaignEvents(19).indexOf(key);
 const w=makeStageContract(19,stage,'a').waves.find(w=>w[key]);
 assert(w);
 if(w.airConvoy)assert(aerialPose(w.airborne,2).cam.y>10);
 else assert.equal(w.chars.length,1);
}
for(const seed of ['TIFV','THELIV','TCARSKY','THELICHASE','TAIRTAIL']){
 const w=wave(seed),c=w.chars[0];
 assert.equal(!!w.airborne?.reverse,seed==='TAIRTAIL');
 c.machineMesh=buildMachine(c.machineKind);
 for(let i=0;i<3;i++){
   c.hp=c.maxHp*(3-i)/3;c.battleStage=battlePhase(c);
   assert.equal(c.battleStage,i);c.phaseBlend=i;
   const t=3*i,pose=machinePose(c,t,w);
   assert(Number.isFinite(pose.x+pose.y+pose.z));
   updateMachine(c,w,t,.1);
   assert.equal(machineAttackPlan(c).kind,'rocket');
   const cam=new THREE.Vector3().copy(w.airborne?aerialPose(w.airborne,t).cam:w.vantage.cam);
   const weak=c.machineParts.filter(p=>p.weak);
   assert.equal(weak.length,seed==='TIFV'?1+i:1);
   for(const part of weak){
     const dir=new THREE.Vector3(...part.min).lerp(new THREE.Vector3(...part.max),.5).sub(cam).normalize();
     assert(machineRayHit(c,cam,dir)?.head,seed+' visible weak spot phase '+i);
   }
 }
}
for(let seed=0;seed<12;seed++)for(const difficulty of ['normal','insane']){
 const [air]=makeRoofOperation(seed,2,difficulty),l=air.missionLayout;
 const threshold=l.rooms[0].center.z-l.rooms[0].halfD+4.1;
 for(const cover of l.covers.filter(c=>!c.scene))assert(cover.z>threshold+1.2);
 for(const c of air.chars)assert(c.z>threshold);
}
console.log('Threat colours, rivals, four convoy matchups, highway crossovers, roof lanes and machine weak points passed.');
