import test from 'node:test';
import assert from 'node:assert/strict';
import {decision,sectorFor,destination,checkpoint,restore,pace} from '../src/operation.js';
import {selectAimSlots} from '../src/aim-budget.js';
test('only story links enter the campaign',()=>{
 assert.equal(sectorFor(new URLSearchParams('section=bay&route=haji')),null);
 assert.equal(sectorFor(new URLSearchParams('section=ion&campaign=1')),'ion');
 assert.equal(sectorFor(new URLSearchParams('section=ion&campaign=1&flight=drive')),null);
 assert.equal(destination({dest:'https://example.com'}),null);
});
for(const [exit] of decision('lift').options)for(const district of ['chinatown','haji'])for(const sweep of ['river','point']){
 test([exit,district,sweep].join(' → '),()=>{
  let s={operation:'ion',difficulty:'hard',liftExit:exit,score:500,seedStr:'TEST',reserves:{smg:8,shotgun:2},strikes:1};
  for(const dest of [district,sweep]){
   const save=JSON.parse(JSON.stringify(checkpoint(s,dest)));
   const operation=sectorFor(new URL(destination(save),'https://example.com').searchParams);
   assert.equal(operation,dest);
   assert.equal(save.bonus,dest===district?0:15);
   if(dest===sweep)assert.equal(checkpoint({...s,civilianHit:true},dest).bonus,0);
   s={operation,seedStr:'TEST',difficulty:'hard'};
   restore(s,save);
   assert.equal(s.score,500);assert.equal(s.strikes,1);assert.equal(s.reserves.smg,8);assert.equal(s.liftExit,exit);
  }
  assert.deepEqual(s.historyLegs,['ion',district]);assert.equal(decision(s.operation),null);
 });
}
test('pressure ramps up, holds existing warnings and resets after a push',()=>{
 const c=Array.from({length:5},()=>({role:'enemy',isTarget:true,sceneReady:true}));
 const context={mode:'vcop',difficulty:'normal'};
 let d=pace(null,0,false,.1,0);
 selectAimSlots(c,{...context,opening:d.opening},.1);
 assert.equal(c.filter(x=>x.aimSlot).length,1);
 d=pace(d,0,false,4,0);
 selectAimSlots(c,{...context,opening:d.opening},.1);
 assert.equal(c.filter(x=>x.aimSlot).length,3);
 d=pace(d,0,false,.1,1);assert.ok(d.rest);
 c.find(x=>x.aimSlot).down=true;
 selectAimSlots(c,{...context,handoffWait:.1},.1);
 assert.equal(c.filter(x=>x.aimSlot).length,2);
 Object.assign(c[4],{shotgunner:true,rushClose:true});
 selectAimSlots(c,{...context,handoffWait:.1},.1);
 assert.ok(c[4].aimSlot);
 assert.ok(pace(d,0,true,.01,1).opening);
});

import {cutToEntry} from '../src/operation.js';
test('practice joins the selected wave without replaying its inbound transition',()=>{
 for(const [start,index] of Object.entries({train:1,mall:2,roof:3,convoy:4,insert:5,drive:3,street:4})){
  const car=['drive','street'].includes(start);
  const waves=[{},{},{ionExit:true},car?{garageExit:true}:{skyLift:true},car?{crossway:true,cinematic:'crossway'}:{sgFlight:'TAIRROAD',sgPickup:true},{sgFlight:'TROOF',cinematic:'insertion'},{sgFlight:'TROOF'}];
  const expected=waves[index];
  cutToEntry({waves},start);
  assert.equal(waves[0],expected);
  assert.equal(waves.length,7-index);
  assert.ok(!expected.skyLift&&!expected.cinematic&&!expected.sgPickup&&!expected.garageExit);
  if(index<5)assert.equal(waves.at(-2).cinematic,'insertion');
  if(index<=2)assert.ok(waves.some(w=>w.ionExit));
 }
});
test('practice checkpoints stay isolated when navigating into the next district',()=>{
 const s={dest:'haji',history:['ion'],seed:'TEST',difficulty:'normal',stats:{},reserves:{}};
 assert.match(destination(s,true),/storyTest=1/);
 assert.doesNotMatch(destination(s,false),/storyTest/);
});
