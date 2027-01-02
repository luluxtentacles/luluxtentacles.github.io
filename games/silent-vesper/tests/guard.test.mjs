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
