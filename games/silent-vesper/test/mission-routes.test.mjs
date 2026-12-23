import assert from 'node:assert/strict';
import {register} from 'node:module';
register('./real-three-loader.mjs',import.meta.url);
const THREE=await import('three');
const {makeStageContract,makeTestContract,makeRoofOperation}=await import('../src/contracts.js');
const {transferKind,transferLabel,roundTransferPath}=await import('../src/mission-transit.js');
const {buildDestinationArrival,buildDeparture,arrivalPose}=await import('../src/destination-arrival.js');
const {avenueWalkable,sniperExitPortals,sniperExitPath}=await import('../src/sniper-nav.js');
const {rocketLockSeconds,chasePeekFuse,aimPriority}=await import('../src/aim-budget.js');
const v=p=>new THREE.Vector3(p.x,p.y,p.z);
assert.equal(rocketLockSeconds({rpgBoss:true},'sniper'),4.25);
assert.equal(rocketLockSeconds({rocketTrooper:true},'vcop',4),5);
assert.equal(rocketLockSeconds({rocketTrooper:true},'sniper',6),7);
assert.equal(chasePeekFuse({rocketTrooper:true,role:'enemy'},()=>0),4.2);
assert.equal(chasePeekFuse({rocketChaseBoss:true}),3.8);
assert.equal(aimPriority({rocketChaseBoss:true}),2);
for(const difficulty of ['easy','normal','hard','insane']){
 const rear=makeTestContract('TCHASER','a',difficulty).waves[0];
 const boss=rear.chars.find(c=>c.rocketChaseBoss);assert(boss);assert.equal(boss.weapon,'rocket_arcade');
 assert(rear.chars.find(c=>c.id===boss.carOwner).rocketBossVehicle);
 assert.deepEqual([...new Set(rear.chars.filter(c=>c.car&&!c.bossVehicle).map(c=>c.chasePhaseGroup))],[0,1,2]);
 const [air]=makeRoofOperation(79,3,difficulty);const rocket=air.chars.find(c=>c.rpgBoss);
 assert(rocket.bossCovers.length>=3);assert(rocket.bossCovers.every(p=>air.missionLayout.enemySpots.some(s=>s.x===p.x&&s.z===p.z)));
}
const cases=['TCHASER','TROOF','TOFFICE','TVCOPO','TCONTRR'].map(s=>makeTestContract(s,'a').waves[0]);
const kinds=new Set();
for(const from of cases)for(const to of cases){
 const kind=transferKind(from,to);kinds.add(kind);assert(transferLabel(kind)[0]);
 const oldCam=v(from.arcadeLayout?.scenes.at(-1)?.cam||from.vantage.cam),oldLook=v(from.arcadeLayout?.scenes.at(-1)?.look||from.vantage.look);
 const scene=new THREE.Scene(),departure=buildDeparture(scene,from,to,oldCam,oldLook);
 assert(arrivalPose(departure,0).cam.distanceTo(oldCam)<.001);
 const arrival=buildDestinationArrival(scene,from,to,oldCam,oldLook);
 assert(arrivalPose(arrival,1).cam.distanceTo(v(to.vantage.cam))<.001,kind);
 for(const set of [departure,arrival])for(let j=0;j<=20;j++){
  const {cam,look}=arrivalPose(set,j/20);assert(cam.toArray().every(Number.isFinite)&&look.toArray().every(Number.isFinite),kind);
  assert(cam.distanceTo(look)>.9,kind);
 }
}
assert(kinds.size>=20,kinds.size);
const [air,ground]=makeRoofOperation(11,2);const landing=buildDestinationArrival(new THREE.Scene(),air,ground,v(air.vantage.cam),v(air.vantage.look));
assert(landing.shared);const landTarget=v(ground.vantage.cam),landStart=arrivalPose(landing,0).cam;assert(landStart.y>landTarget.y+3,'rappel starts above the stance instead of the airborne orbit');assert(arrivalPose(landing,1).cam.distanceTo(landTarget)<.001);for(let j=15;j<=20;j++)assert(arrivalPose(landing,j/20).cam.distanceTo(landTarget)<.05,'camera lands on the cover stance without sliding back');
for(const s of ['TCONTR','TMEET','TDUAL'])for(const c of makeTestContract(s,'a').waves[0].chars.filter(c=>['civilian','contract'].includes(c.role)&&c.y<.55))assert(avenueWalkable(c),JSON.stringify(c));
for(let seed=1;seed<=16;seed++)for(let i=0;i<10;i++)for(const w of makeStageContract(seed,i,'a').waves.filter(w=>w.mode==='sniper'&&w.location==='avenue'))
 for(const c of w.chars.filter(c=>['civilian','contract'].includes(c.role)&&c.y<.55))assert(avenueWalkable(c));
for(const side of [-1,1]){
 const path=sniperExitPath({x:side*8,y:.06,z:-26},sniperExitPortals('avenue',[]),0,0);
 assert(path.every(p=>avenueWalkable(p)&&Math.sign(p.x)===side));
}
assert(roundTransferPath([[0,0,0],[0,0,4],[4,0,4]]).length>3);
console.log('Rocket locks, rear commander, roof cover, '+kinds.size+' distinct transitions, shared landing and sidewalk routes passed using real Three.js.');
