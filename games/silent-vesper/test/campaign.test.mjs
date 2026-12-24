import assert from 'node:assert/strict';
import {register} from 'node:module';
register('./real-three-loader.mjs',import.meta.url);
const {makeStageContract,campaignEvents}=await import('../src/contracts.js');
const firstFlights=new Set(),orders=new Set();
for(let seed=1;seed<=32;seed++){
  const events=campaignEvents(seed);
  firstFlights.add(events[0]);
  const run=events.map((event,i)=>{
    const waves=makeStageContract(seed,i,'a').waves;
    // An opening flight stage always sweeps the roof first; a ground wave or a
    // sniper insertion may sit between the sweep and the airborne stage.
    if(i===0){assert(waves[1].roofExtraction);assert(waves.slice(2,4).some(x=>x.airborne)); }
    assert(waves.at(-1).bossBattle);
    if(event?.startsWith('roof')){
      const at=waves.findIndex(w=>w.linkedRoof);
      assert(at>0 && waves[at+1].roofLanding);
      assert.equal(waves[at].linkedRoof,waves[at+1].linkedRoof);
    }else if(event==='metro') assert(waves.some(w=>w.locationTitle==='Night Line'));
    else if(event)assert(waves.some(w=>w.mechanicalEncounter===event||w[event]));
    else orders.add(waves.slice(0,3).map(w=>w.mode).join());
    return waves;
  });
  assert.equal(run.flat().filter(w=>w.airborne).length,4);
  for(const [route,mode] of Object.entries({intercept:'chase',escape:'chase',sweep:'vcop',overwatch:'sniper'})){
    const w=makeStageContract(seed,0,route,'insane').waves;
    assert.equal(w[0].mode,mode);
    assert(w[1].roofExtraction);
    // The flight launches after the extraction sweep; a ground sniper insertion
    // may sit between the sweep and the airborne stage.
    assert(w.slice(2,4).some(x=>x.airborne));
  }
}
assert.equal(firstFlights.size,4);
assert.equal(orders.size,6);
console.log('32 campaigns, four opening flights, all six regular orders and all entry choices passed');
