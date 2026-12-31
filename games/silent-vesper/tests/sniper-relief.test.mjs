import assert from 'node:assert/strict';
import {ensureSniperBoss,reliefPlan,updateRelief,meetBroker,stepMeeting} from '../src/sniper-relief.js';
import {describeAppearance} from '../src/appearance.js';
const guard={isTarget:true,role:'enemy',x:0,y:0,z:-20};
for(const watch of ['street','gallery']){
 const relief=reliefPlan({watch,mode:'sniper',chars:[guard]});
 const reserves=relief.actors.map(a=>({...a,pendingRoof:true,rig:{root:{visible:false,rotation:{}}}}));
 const S={relief,chars:[{...guard},...reserves],phase:'playing',losBoxes:[],timeLeft:100,timeMax:145,
  baseCam:{x:0,y:17,z:48},baseLook:{x:0,y:10,z:-16},crowdGroup:{add(){}}};
 let flights=0;
 function run(n){while(n--){
  updateRelief(S,.05,()=>flights++,3,()=>({position:{set(){}},rotation:{},userData:{wheels:[]}}));
  assert.deepEqual(S.baseCam,{x:0,y:17,z:48});
 }}
 run(30);assert.equal(relief.index,-1);
 if(watch==='street'){
  run(400);assert.equal(relief.index,-1);
  S.waveShot=true;run(59);assert.equal(relief.index,-1);
  run(2);assert.equal(S.losBoxes.length,1);
  assert.equal(relief.convoy[0].car.rotation.y,Math.PI);
  const z=S.losBoxes[0].z;run(32);assert.ok(S.losBoxes[0].z>z);
  assert.equal(S.losBoxes.length,2);
  assert.ok(reserves[0].passenger&&!reserves[0].hidden&&reserves[0].rig.root.visible);
  reserves[0].down=true;run(195);
  assert.equal(S.losBoxes.length,3);
  assert.equal(reserves.length,12);
  assert.ok(!reserves[0].deployed);
  assert.ok(reserves.slice(1,6).every(c=>c.carPost&&c.hidden&&c.coverK===1));
  run(140);assert.equal(relief.index,0);
  for(const c of reserves.slice(0,6))c.down=true;
  run(58);assert.equal(relief.index,0);
  run(230);assert.equal(relief.index,1);
  assert.equal(S.losBoxes.length,6);
  assert.ok(reserves.some(c=>c.coverStyle==='barrier'));
  assert.ok(reserves.slice(1).every(c=>c.hasCover&&c.carPost&&Math.abs(c.peekX-c.coverX)>1));
 }else{
  S.chars[0].down=true;run(80);
  assert.ok(reserves[0].passenger&&reserves[0].rig.root.visible);
  run(190);assert.equal(S.losBoxes.length,3);
  for(const c of reserves.filter(c=>c.relief===0)){assert.ok(c.deployed);c.down=true}
  for(const [j,x] of [0,98,-108].entries()){
   run(110);assert.equal(relief.index,j+1);
   assert.equal(S.reliefTitle,['Lucky Plaza','Tong Building','Tang Plaza'][j]);
   assert.ok(!relief.fade);
   assert.ok(reserves.filter(c=>c.relief>j+1).every(c=>c.pendingRoof&&!c.rig.root.visible));assert.ok(Math.abs(S.baseLook.x-x)<1e-6);
   for(const c of reserves.filter(c=>c.relief===j+1)){
    assert.ok(c.deployed&&!c.rappel&&c.rig.root.visible&&c.hasCover&&c.hidden&&c.roofPost);c.down=true;
   }
  }
 }
 assert.equal(reserves.at(-1).role,'boss');
 assert.equal(reserves.at(-1).weapon,'sniper_heavy');
 assert.equal(flights,0);assert.ok(reserves.every(c=>c.down||c.deployed&&!c.pendingRoof));
}
const wave={mode:'sniper',chars:[{...guard},{...guard,role:'sniper'}]};
ensureSniperBoss(wave);ensureSniperBoss(wave);
assert.equal(wave.chars.filter(c=>c.role==='boss').length,1);
assert.equal(wave.chars[1].armor,2);
const pair=[{role:'contract'},{role:'civilian',x:-10}];
meetBroker(pair);
const dist=()=>Math.abs(pair[0].z-pair[1].z);
assert.ok(dist()>9);
for(const c of pair)stepMeeting(c,5);
assert.ok(dist()<1.2);assert.equal(pair[0].activity,'talk');
for(const c of pair)stepMeeting(c,8);
assert.equal(pair[1].activity,'talk');
for(const c of pair)stepMeeting(c,15);
assert.ok(pair.every(c=>!c.activity&&c.z<-13));
const clue=describeAppearance({fullBody:true,rocketbox:'Business_Male_01',fabric:'teal suit, red tie',fabricHex:'#226960'});
assert.equal(clue.garment,'teal suit, red tie');assert.equal(clue.clothingHex,'#226960');
console.log('Sniper reinforcement order, vehicle, roof arrivals and fabric clues passed');
