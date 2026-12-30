import assert from 'node:assert/strict';
import {register} from 'node:module';
register('./three-loader.mjs',import.meta.url);
const {makeTestContract,TEST_SEED_CODES}=await import('../src/contracts.js');
const {ensureSniperBoss}=await import('../src/sniper-relief.js');
let count=0;
for(const difficulty of ['easy','normal','hard','insane']){
 for(const k of TEST_SEED_CODES){
  const waves=makeTestContract(k,'a',difficulty).waves;
  for(const w of waves){
   if(w.mode!=='sniper'||w.mechanicalEncounter||k==='TTRANS'&&!w.chars.length)continue;
   const commander=w.chars.find(c=>c.rpgBoss);
   ensureSniperBoss(w);ensureSniperBoss(w);
   const chiefs=w.chars.filter(c=>c.sniperChief);
   assert.equal(chiefs.length,1,k+' '+difficulty);
   assert.equal(chiefs[0].weapon,'sniper_heavy');
   assert.ok(chiefs[0].isTarget&&!chiefs[0].captor&&chiefs[0].role==='boss');
   if(commander)assert.equal(commander.weapon,'rocket_arcade');
   count++;
  }
 }
}
console.log(count+' sniper encounters checked across four difficulties');
