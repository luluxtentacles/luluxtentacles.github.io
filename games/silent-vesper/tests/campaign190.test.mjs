import test from 'node:test';
import assert from 'node:assert/strict';
import {stageCommander,fitVcopProtection,strikeVcop} from '../src/ion-command.js';
import {clearTraffic,separation} from '../src/road-traffic.js';

test('VCOP head damage depletes plates and retreat preserves points opportunities',()=>{
 const soldier={};
 fitVcopProtection(soldier,4);
 assert.deepEqual([soldier.hp,soldier.armor],[3,2]);
 assert.equal(strikeVcop(soldier,2,true),'armor');
 assert.deepEqual([soldier.armor,soldier.hp],[0,3]);
 assert.equal(strikeVcop(soldier,3,false),'kill');
 const wave={arcadeLayout:{ascent:true,scenes:[{},{}],enemySpots:[],floors:[0,0]},
 chars:[0,1].map(i=>({isTarget:true,arcadeScene:i,cast:'actor'+i}))};
 stageCommander(wave,()=>0);
 const [first,last]=wave.chars;
 for(const c of wave.chars)fitVcopProtection(c,3);
 assert.equal(first.cast,last.cast);
 assert.equal(strikeVcop(first,10,false),'withdraw');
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

import {projectileDamage,PLAYER_WEAPONS} from '../src/player-weapons.js';
import {initChaseDurability,damageChaseHealth} from '../src/chase-damage.js';
import {phaseGuard} from '../src/continuity.js';
import {commanderHit} from '../src/fire-cycle.js';
test('one plate absorbs exactly one point of pistol and SMG headshots',()=>{
 for(const [kind,hp] of [['pistol',4],['smg',2]]){
  const c={hp:5,armor:1};
  strikeVcop(c,projectileDamage(PLAYER_WEAPONS[kind].damage,true),true);
  assert.deepEqual([c.armor,c.hp],[0,hp]);
 }
 assert.equal(commanderHit({commanderArmor:1,hp:2},true),false);
});
test('cab and tyres count in both retreats and the final vehicle fight',()=>{
 const c=initChaseDurability({bossVehicle:true});
 for(const phase of [0,1]){
  assert.equal(phaseGuard(c,phase,'driver',2).remaining,28);
  assert.equal(phaseGuard(c,phase,'wheel',1).remaining,27);
  assert.ok(phaseGuard(c,phase,'body',27).broken);
 }
 assert.equal(phaseGuard(c,2,'wheel',1),null);
 assert.equal(damageChaseHealth(c,{zone:'driver',damage:2}).remaining,28);
 assert.equal(damageChaseHealth(c,{zone:'wheel',wheelIndex:1,damage:1}).remaining,27);
 assert.ok(damageChaseHealth(c,{zone:'driver',damage:27}).wrecked);
});
