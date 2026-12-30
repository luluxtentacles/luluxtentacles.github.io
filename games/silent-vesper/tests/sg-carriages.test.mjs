import assert from 'node:assert/strict';
import {register} from 'node:module';
register('./three-loader.mjs',import.meta.url);
const {makeTestContract}=await import('../src/contracts.js');
for(const difficulty of ['easy','normal','hard','insane']){
 const w=makeTestContract('TTRAIN','a',difficulty).waves[0],L=w.arcadeLayout;
 assert.equal(w.chars.length,24);
 assert.ok(w.chars.every(c=>c.role!=='civilian'&&c.isTarget));
 assert.deepEqual(w.targets,w.chars.map((c,i)=>i));
 assert.equal(L.scenes.length,3);
 L.scenes.forEach(({cam,advance},i)=>{
  const actors=w.chars.filter(c=>c.arcadeScene===i);
  const stack=L.covers.filter(c=>c.scene===i&&c.shared);
  assert.equal(stack.length,1);
  assert.ok(cam.z-advance.cam.z>6);
  assert.ok(advance.cam.z>stack[0].z&&advance.cam.z-stack[0].z<1.6);
  const rear=actors.filter(c=>advance.cam.z-c.z>5);
  assert.equal(rear.length,4);assert.ok(rear.every(c=>!c.shotgunner));
  assert.ok(rear.some(c=>c.role==='sniper'));
 });
}
console.log('Three MRT cars, four difficulties, 24 hostiles, no civilians, two groups per car.');

const {trainMotion}=await import('../src/train-motion.js');
const train=trainMotion(),leaf=()=>({position:{}});
for(let car=0;car<3;car++)for(const side of [-1,1])train.doors.push({car,side,z:0,leaf:leaf()});
train.lamps.push({lamp:leaf(),offset:2});
train.reset();
assert.deepEqual(train.doors.map(d=>d.leaf.visible),[false,false,true,true,true,true]);
for(let i=0;i<90;i++)train.tick(.05);
assert.ok(train.speed>0&&train.lamps[0].lamp.visible);
assert.ok(train.doors.every(d=>d.leaf.visible));
train.stop();
for(let i=0;i<80;i++){
 train.tick(.05);
 if(train.speed>0)assert.ok(train.doors.every(d=>d.leaf.visible));
 else assert.equal(train.lamps[0].lamp.visible,false);
}
assert.equal(train.phase,'stopped');
assert.deepEqual(train.doors.map(d=>d.leaf.visible),[true,true,true,true,false,false]);
const end=train.distance;
train.tick(1);assert.equal(train.distance,end);
train.reset();assert.equal(train.distance,0);
