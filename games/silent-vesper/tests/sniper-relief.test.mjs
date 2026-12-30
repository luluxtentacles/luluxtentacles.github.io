import assert from 'node:assert/strict';
import {reliefPlan,updateRelief} from '../src/sniper-relief.js';
import {describeAppearance} from '../src/appearance.js';
const guard={isTarget:true,role:'enemy',x:0,y:0,z:-20};
for(const watch of ['street','gallery']){
 const relief=reliefPlan({watch,mode:'sniper',chars:[guard]});
 const reserves=relief.actors.map(a=>({...a,pendingRoof:true,rig:{root:{visible:false,rotation:{}}}}));
 const S={relief,chars:[{...guard},...reserves],phase:'playing',losBoxes:[],timeLeft:100,timeMax:145,
  baseCam:{x:0,y:17,z:48},baseLook:{x:0,y:10,z:-16},crowdGroup:{add(){}}};
 let flights=0;
 function run(n){while(n--)updateRelief(S,.05,()=>flights++,3,()=>({position:{set(){}}}))}
 run(30);assert.equal(relief.index,-1);
 S.chars[0].down=true;run(25);assert.ok(reserves.every(c=>c.pendingRoof));
 run(170);assert.equal(relief.index,0);
 assert.ok(reserves.filter(c=>c.relief===0).every(c=>c.deployed&&c.rig.root.visible&&!c.roofEntering));
 if(watch==='street'){
  assert.equal(relief.car.position.z,-28);assert.equal(flights,0);assert.equal(S.losBoxes[0].z,-28);
 }else{
  assert.equal(flights,3);
  for(const c of reserves.filter(c=>c.relief===0))c.down=true;
  run(160);assert.equal(flights,6);assert.equal(relief.index,1);
  assert.ok(reserves.every(c=>!c.pendingRoof&&!c.rappel));
  assert.equal(S.baseLook.x,100);
 }
}
const clue=describeAppearance({fullBody:true,rocketbox:'Business_Male_01',fabric:'teal suit, red tie',fabricHex:'#226960'});
assert.equal(clue.garment,'teal suit, red tie');assert.equal(clue.clothingHex,'#226960');
console.log('Sniper reinforcement order, vehicle, roof arrivals and fabric clues passed');
