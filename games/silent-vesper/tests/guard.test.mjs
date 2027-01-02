import test from 'node:test';
import assert from 'node:assert/strict';
import {Matrix4,Vector3} from 'three';
import {plateHit,breakPlate} from '../src/guard.js';
import {MAG_SIZE} from '../src/config.js';
test('Pistol capacity and guard collision from both peek positions',()=>{
 assert.equal(MAG_SIZE,15);
 const matrix=new Matrix4().makeTranslation(.065,1.07,.35);
 for(const side of [-1,1]){
  const origin=new Vector3(side*.4,1.6,8);
  const hit=(x,y,z)=>plateHit(matrix,origin,new Vector3(x,y,z).sub(origin).normalize());
  assert.ok(hit(0,1.2,0));assert.ok(hit(0,1.73,0));
  assert.ok(!hit(-.46,1.4,.43));assert.ok(!hit(.12,.08,0));
 }
 const guard={shieldHP:10,guardPlate:{visible:true}};
 for(let i=1;i<=10;i++){
  assert.equal(breakPlate(guard),10-i);assert.equal(guard.guardPlate.visible,i<10);
 }
});
import {Scene,Object3D} from 'three';
import {stepPlates} from '../src/guard.js';
test('Shield takes weapon damage and emits one short burst on break or guard death',()=>{
 for(const down of [false,true]){
  const scene=new Scene(),p={shieldHP:10,guardPlate:new Object3D()};
  assert.equal(breakPlate(p,2),8);
  assert.equal(breakPlate(p,4),4);
  if(down)p.down=true;
  else breakPlate(p,5);
  stepPlates(scene,[p],.016);
  stepPlates(scene,[p],.016);
  assert.equal(p.guardPlate.visible,false);
  assert.equal(scene.children.length,1);
  assert.equal(scene.children[0].count,24);
  stepPlates(scene,[p],1.2);
  assert.equal(scene.children.length,0);
 }
});
import {fitVcopProtection,strikeVcop} from '../src/ion-command.js';
import {SHOTGUN_RUSHER_HP} from '../src/engagement.js';
test('Shield guards have four health, no body armour and an independent plate',()=>{
 const guard={shotgunner:true,shieldHP:10};
 fitVcopProtection(guard,SHOTGUN_RUSHER_HP);
 assert.deepEqual([guard.hp,guard.maxHp,guard.armor,guard.armorMax],[4,4,0,0]);
 assert.equal(strikeVcop(guard,2,false),'hit');
 assert.equal(guard.hp,2);
 assert.equal(guard.shieldHP,10);
 assert.equal(strikeVcop(guard,2,false),'kill');
});
