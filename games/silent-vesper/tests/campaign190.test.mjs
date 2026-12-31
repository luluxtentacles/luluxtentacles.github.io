import test from 'node:test';
import assert from 'node:assert/strict';
import {stageCommander,fitVcopProtection,strikeVcop} from '../src/ion-command.js';
import {clearTraffic,separation} from '../src/road-traffic.js';

test('VCOP head damage bypasses plates and retreat preserves points opportunities',()=>{
 const soldier={};
 fitVcopProtection(soldier,4);
 assert.deepEqual([soldier.hp,soldier.armor],[3,2]);
 assert.equal(strikeVcop(soldier,2,true),'hit');
 assert.equal(soldier.armor,2);
 assert.equal(strikeVcop(soldier,3,false),'kill');
 const wave={arcadeLayout:{ascent:true,scenes:[{},{}],enemySpots:[],floors:[0,0]},
 chars:[0,1].map(i=>({isTarget:true,arcadeScene:i,cast:'actor'+i}))};
 stageCommander(wave,()=>0);
 const [first,last]=wave.chars;
 for(const c of wave.chars)fitVcopProtection(c,3);
 assert.equal(first.cast,last.cast);
 assert.equal(strikeVcop(first,5,false),'withdraw');
 first.bossRetreating=true;
 assert.equal(strikeVcop(first,5,true),'retreat');
 assert.equal(first.hp,20);
 assert.deepEqual([last.hp,last.armor],[20,10]);
 assert.equal(strikeVcop(last,10,false),'armor');
 assert.equal(strikeVcop(last,20,true),'kill');
});
test('civilian footprints clear both player and angled escorts through a squeeze',()=>{
 const car=(x,z,yaw)=>({x,z,yaw,w:1.12,d:2.48});
 for(let i=0;i<=200;i++){
  const obstacles=[car(0,0,0),car(2.8,-4,i/180),car(-2.6,-5,-i/240)];
  const pose=clearTraffic(car(Math.sin(i/30),i/12-10,i/140),obstacles);
  for(const other of obstacles)assert.equal(separation(pose,other),null);
 }
});
