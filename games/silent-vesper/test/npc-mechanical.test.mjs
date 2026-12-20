import assert from 'node:assert/strict';
import {register} from 'node:module';
register('./real-three-loader.mjs',import.meta.url);
// Canvas rasterization is a browser responsibility; build full real Three.js
// geometry and textures here using a no-op 2D canvas adapter.
globalThis.document={createElement:()=>{
 const cv={width:1,height:1};
 const pixels=(w,h)=>({data:new Uint8ClampedArray(w*h*4),width:w,height:h});
 const g=new Proxy({canvas:cv,createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),measureText:s=>({width:String(s).length*8}),getImageData:(x,y,w,h)=>pixels(w,h),createImageData:pixels},{get:(o,k)=>k in o?o[k]:()=>{}});
 cv.getContext=()=>g;return cv;
}};
const THREE=await import('three');
const {makeTestContract,makeStageContract}=await import('../src/contracts.js');
const {rocketCanEnter,shelterRoute,hostagePairPose,hostageHeadOnly}=await import('../src/npc-behaviour.js');
const {rocketTrooperHp}=await import('../src/enemy-armour.js');
const {buildMachine,updateMachine,buildMachineArena}=await import('../src/machine-art.js');
const {machineRayHit,boxesBlockSegment}=await import('../src/ballistics.js');
const {airPursuitPose}=await import('../src/mechanical-encounters.js');
const {railProgress,railTravelDuration,carStopProgress}=await import('../src/rail-motion.js');
const {buildDeparture,arrivalPose}=await import('../src/destination-arrival.js');
const {projectileDamage,PLAYER_WEAPONS}=await import('../src/player-weapons.js');
assert.equal(rocketTrooperHp('sniper'),1);
assert.equal(rocketTrooperHp('vcop'),3);
const active={rocketTrooper:true,hidden:true,roadGroup:0},candidate={rocketTrooper:true,pendingRoof:true,roadGroup:0};
assert.equal(rocketCanEnter([active,candidate],candidate,0),false);
assert.equal(rocketCanEnter([{...active,down:true},candidate],candidate,0),true);
assert.equal(rocketCanEnter([{...active,roadGroup:1},candidate],candidate,0),true);
assert.equal(rocketCanEnter([{...active,pendingRoof:true},candidate],candidate),true);
for(let seed=1;seed<=12;seed++)for(let i=0;i<10;i++)for(const w of makeStageContract(seed,i,'a').waves){
 const rockets=w.chars.filter(c=>c.rocketTrooper);
 for(const c of rockets)assert.equal(c.hp,rocketTrooperHp(w.mode));
 if(w.mode==='vcop'){const groups=new Map();for(const c of rockets){const g=c.arcadeScene??0;groups.set(g,(groups.get(g)||0)+1);}assert([...groups.values()].every(n=>n<=1));}
 if(w.mode==='chase'&&(w.roadGunship||w.chars.some(c=>c.rocketChaseBoss)))assert.equal(rockets.length,0);
}
const obstacle={x:0,y:0,z:0,hw:1.5,hd:.5,h:2.8,rot:0};
const start={x:2.5,y:0,z:1},eye={x:0,y:2,z:10};
const chosen=shelterRoute(start,eye,[obstacle]);
assert(chosen&&boxesBlockSegment([obstacle],eye,{...chosen.goal,y:.83}));
assert(chosen.path.slice(1).every((p,i)=>!boxesBlockSegment([obstacle],{...chosen.path[i],y:.37},{...p,y:.37})));
const pair=hostagePairPose({x:0,y:0,z:0},eye);
assert(pair.hostage.z>pair.holder.z);
const holder={shieldId:'hostage'},hostage={id:'hostage'};
assert(hostageHeadOnly(holder,'sniper',false,[hostage]));
assert(!hostageHeadOnly(holder,'sniper',true,[hostage]));
assert(!hostageHeadOnly(holder,'vcop',false,[hostage]));
assert(!hostageHeadOnly(holder,'sniper',false,[{...hostage,escaping:true}]));
const hw=makeTestContract('THOSTGI','a').waves[0];assert.equal(hw.mode,'vcop');assert(hw.chars.some(c=>c.shieldId));assert(hw.chars.some(c=>c.holderId));
for(const seed of ['TIFV','THELIV','THELICHASE']){
 const w=makeTestContract(seed,'a').waves[0],sc=new THREE.Scene();assert(w.mechanicalEncounter);
 buildMachineArena(sc,w.mechanicalEncounter);
 for(const c of w.chars){c.machineMesh=buildMachine(c.machineKind);sc.add(c.machineMesh);updateMachine(c,w,0,0,w.vantage.cam);assert(c.machineParts.length>=4);
  const cam=new THREE.Vector3(w.vantage.cam.x,w.vantage.cam.y,w.vantage.cam.z);
  let sensorHit=false;
  for(const v of c.machineParts.filter(p=>p.weak)){const target=new THREE.Vector3(...v.min).lerp(new THREE.Vector3(...v.max),.5);const dir=target.clone().sub(cam).normalize();const hit=machineRayHit(c,cam,dir);if(hit?.head)sensorHit=true;}
  assert(sensorHit,seed+' visible sensor');
  const old=c.machineMesh.position.clone();updateMachine(c,w,1,.1,w.vantage.cam);assert(old.distanceTo(c.machineMesh.position)>.02,seed);
  assert(c.machineParts.every(b=>[...b.min,...b.max].every(Number.isFinite)));
 }
 sc.updateMatrixWorld(true);sc.traverse(o=>assert(o.matrixWorld.elements.every(Number.isFinite),seed+' '+o.type));
}
assert.equal(projectileDamage(PLAYER_WEAPONS.machinegun.damage,true),2);
assert(Math.abs(airPursuitPose(1).cam.x-airPursuitPose(0).cam.x)>5);
assert.equal(railProgress(0),0);assert.equal(railProgress(1),1);
assert(Math.abs((railProgress(.6)-railProgress(.5))-(railProgress(.5)-railProgress(.4)))<1e-8);
assert(railTravelDuration(10,'stairs',true)>railTravelDuration(10));
assert.equal(carStopProgress(0).speed,1);assert.equal(carStopProgress(.48).speed,0);assert.equal(carStopProgress(1).walk,1);
const from=makeTestContract('TCHASEF','a').waves[0],to=makeTestContract('TVCOP','a').waves[0],sc=new THREE.Scene(),cam=new THREE.Vector3(from.vantage.cam.x,from.vantage.cam.y,from.vantage.cam.z),look=new THREE.Vector3(from.vantage.look.x,from.vantage.look.y,from.vantage.look.z);
const stop=buildDeparture(sc,from,to,cam,look);
assert(stop.carStop&&stop.dur>=4&&stop.dur<6);
assert(arrivalPose(stop,0).cam.distanceTo(cam)<1e-6);
assert(arrivalPose(stop,.48).cam.distanceTo(new THREE.Vector3(...stop.carStop.park))<1e-6);
assert(arrivalPose(stop,1).cam.x>stop.carStop.park[0]);
console.log('Rocket exclusivity, linked hostages, shelter routes, all three animated machine bosses and smooth car stop passed.');
