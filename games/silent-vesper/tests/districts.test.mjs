import {vcopFloorAt} from '../src/vcop-nav.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {reliefPlan,updateRelief,roofPost} from '../src/sniper-relief.js';
import {streets} from '../orchard/districts.js';
import {frames} from '../orchard/blocks.js?v=sv200';
import {fillStreet} from '../orchard/street-layout.js';
for(const [key,b] of Object.entries(streets))test(key+' street turns, cover and exits',()=>{
 const f=frames(b);
 const L=fillStreet({scenes:[],areas:[],transitions:[],enemySpots:[],covers:[],civSpots:[]},b);
 assert.equal(L.scenes.length,9);
 if(key==='haji'){assert.ok(L.scenes.filter(s=>s.advance).length>3);assert.ok(!L.covers.some(c=>c.shop))}
 if(key==='haji')assert.ok(L.covers.filter(c=>c.natural).length>=6);
 if(key==='purvis'){
  assert.equal(L.scenes.filter(s=>s.upper?.balcony).length,5);
  assert.ok(L.scenes.filter(s=>s.upper?.y>7).length>=7);
 }
 assert.equal(L.transitions.filter(t=>!t.straight).length,2);
 assert.equal(L.civSpots.length,18);
 for(const [i,s] of f.entries()){
  assert.ok(!(L.scenes[i].upper?.roof&&L.scenes[i].drop));
  const end=s.at(0,s.span);
  if(i<8){
   const p=f[i+1].at(0,0);
   assert.ok(Math.hypot(p.x-end.x,p.z-end.z)<.001);
   if(i%3===2)assert.ok(Math.abs(s.dx*f[i+1].dx+s.dz*f[i+1].dz)<.96);
  }
  const covers=L.covers.filter(c=>c.scene===i);
  assert.ok(covers.some(c=>c.shared));
  assert.ok(covers.every(c=>!c.natural||c.stack));
  for(const c of L.civSpots.filter(c=>c.scene===i)){
   const a=c.escape.at(-1),o=s.at(0,0);
   assert.ok((a.x-o.x)*s.dx+(a.z-o.z)*s.dz<0);
  }
 }
 assert.ok(L.fronts.length);
 for(const e of L.scenes.flatMap(s=>s.entries))if(e.kind==="shop")assert.ok(vcopFloorAt(L,e.x,e.z,.2));
});
for(const key of ['river','point'])test(key+' shows only the current roof and ends with one commander',async()=>{
 globalThis.location={search:'?section=ion&roof=1&sweep='+key};
 const {sweep}=await import('../orchard/districts.js?test='+key);
 delete globalThis.location;
 const cam={x:0,y:1.75,z:0};
 assert.ok(sweep.stages.some(s=>s.openings.some(Boolean)));
 for(const [x,y,z] of sweep.stages.flatMap(s=>s.spots))assert.ok(Math.hypot(x,y-cam.y,z)<=200);
 const wave={mode:'sniper',ionSweep:true,vantage:{cam},chars:[],sweep:sweep.stages,sweepCast:[{isTarget:true,role:'enemy'}]};
 const relief=reliefPlan(wave);
 for(const c of relief.actors){
  if(c.opening)continue;
  assert.ok(c.rim);
  const fixed=roofPost(c,cam),moved=roofPost(c,{x:12,y:3,z:4});
  assert.deepEqual(fixed,moved);
  assert.ok(Math.abs(Math.hypot(c.rim.nx,c.rim.nz)-1)<.001);
 }
 assert.equal(relief.actors.filter(a=>a.sniperChief).length,1);
 const S={phase:'playing',wave,relief,baseCam:cam,baseLook:{x:0,y:0,z:-100},timeLeft:100,timeMax:145,chars:relief.actors.map(a=>({...a,pendingRoof:true,rig:{root:{visible:false}}}))};
 for(let j=0;j<3;j++){
  for(let i=0;i<70;i++)updateRelief(S,.05,null,1);
  const crew=S.chars.filter(c=>!c.pendingRoof&&!c.down);
  assert.equal(crew.length,3);
  assert.ok(crew.every(c=>c.relief===j&&c.hasCover&&c.rig.root.visible));
  assert.equal(crew.some(c=>c.sniperChief),j===2);
  assert.ok(S.chars.filter(c=>c.pendingRoof).every(c=>!c.rig.root.visible));
  crew.forEach(c=>c.down=true);
 }
});

import {grids,wallDistance} from '../orchard/sweep-walls.js';
test('Every upper facade has recessed bays and solid spandrels independent of enemy slots',()=>{
 for(const [key,count] of Object.entries({canal:546,corner:672,gallery:1265})){
  const faces=grids[key];
  assert.equal(faces.flatMap(f=>f.bays).length,count);
  for(const f of faces){
   assert.ok(f.bays.length>0);
   for(const b of f.bays){
    assert.ok(b.sill>=f.low&&b.lintel<=f.high&&b.depth>0);
    assert.ok(b.along-b.w/2>=-1e-5&&b.along+b.w/2<=f.len+1e-5);
    const eye={x:b.z+2*b.nz,z:-b.x-2*b.nx,y:b.sill+.3};
    const dir={x:-b.nz,z:b.nx,y:0};
    assert.equal(wallDistance([f],[0,0,0],eye,dir),Infinity);
    eye.y=b.sill-.01;
    assert.ok(Math.abs(wallDistance([f],[0,0,0],eye,dir)-2)<1e-6);
   }
  }
 }
});

test('River contract and hostage variants stay on their own floors until activated',async()=>{
 globalThis.location={search:'?section=ion&roof=1&sweep=river'};
 const {sweep}=await import('../orchard/districts.js?test=river');
 assert.equal(sweep.origin[1],85);
 const cam={x:0,y:1.75,z:0},guest={height:1.72,cast:{id:1}};
 for(const contract of [0,1,2])for(const holder of [0,1])for(const low of [true,false]){
  const wave={mode:'sniper',ionSweep:true,vantage:{cam},chars:[],sweep:sweep.stages,
    sweepCast:[{isTarget:true,role:'enemy'}],riverEvent:{holder,low,guest,origin:sweep.origin,
     people:sweep.stages[0].candidates.flat().filter(b=>!sweep.stages[0].openings.includes(b)).slice(contract,contract+7).map(bay=>({bay,person:guest}))}};
  const relief=reliefPlan(wave);
  const chars=relief.actors.map(a=>({...a,pendingRoof:true,rig:{root:{visible:false}}}));
  const state={chars,wave,relief,baseCam:cam,baseLook:{x:0,y:0,z:-80},phase:'playing',timeLeft:120,timeMax:145};
  for(let j=0;j<3;j++){
   for(let i=0;i<70;i++)updateRelief(state,.05,null,1);
   const active=chars.filter(c=>!c.pendingRoof&&!c.down);
   if(j===0){assert.ok(!state.waveShot);assert.equal(state.sniperAwake,false);state.waveShot=true;}
   assert.equal(active.length,j===0?10:j===2?4:3);
   assert.ok(active.every(c=>c.y===(c.officeGuest?c.opening.y-sweep.origin[1]:sweep.stages[j].spots[c.slot][1])));
   assert.equal(active.filter(c=>c.role==='contract'&&c.opening).length,j===0?1:0);
   assert.equal(active.filter(c=>c.role==='civilian').length,j===0?6:0);
   if(j===1)assert.ok(active.every(c=>c.role==='sniper'&&!c.hasCover));
   if(j===2){
    const captive=active.find(c=>c.suiteGuest),guard=active.find(c=>c.captor);
    assert.equal(guard.slot,holder);
    assert.equal(captive.holderId,guard.id);
    assert.equal(guard.shieldId,captive.id);
    assert.equal(captive.isTarget,false);
    assert.ok(Math.hypot(captive.x-guard.x,captive.z-guard.z)>.3);
   }
   active.forEach(c=>c.down=true);
  }
 }
});
