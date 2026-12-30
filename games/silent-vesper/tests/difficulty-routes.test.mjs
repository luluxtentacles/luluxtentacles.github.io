import assert from 'node:assert/strict';
import {register} from 'node:module';
register('./three-loader.mjs',import.meta.url);
const {DIFFICULTIES,ENTRY_ROUTES,difficultyRules}=await import('../src/difficulty.js?v=sv105');
const {selectAimSlots,releaseAimSlot,chaseAimSeconds,chasePeekFuse}=await import('../src/aim-budget.js?v=sv105');
const {makeStageContract,makeTestContract,stepAims}=await import('../src/contracts.js?v=sv105');
const actor=(id,extra={})=>({id,role:'enemy',isTarget:true,sceneReady:true,roadGroup:0,aimT:2,aimAgain:2,...extra});
for(const [difficulty,rule] of Object.entries(DIFFICULTIES)){
  for(const mode of ['vcop','sniper','chase']){
    const ctx={mode,difficulty,dangerLead:3,awake:true,section:0};
    const actors=Array.from({length:12},(_,i)=>actor(i));
    const boss=actor('boss',mode==='chase'?{mountedGunner:true}:{role:'boss',bossBattle:true});
    const shotgun=actor('shotgun',{shotgunner:true,rushClose:true});
    const pending=actor('pending',{pendingChase:true});
    actors.push(shotgun,pending);
    // Easy and Normal sniper sections have at most two simultaneous aim slots.
    const maxAim=mode==='sniper'&&difficulty==='normal'?2:rule.maxAim;
    let selected=selectAimSlots(actors,ctx,.1);
    assert.equal(selected.length,maxAim);
    actors.push(boss);
    selected=selectAimSlots(actors,ctx,.1);
    assert.equal(selected.length,maxAim);
    assert.ok(selected.includes(boss),'boss preempts incumbent regular');
    assert.ok(!selected.includes(pending));
    assert.ok(!selectAimSlots(actors,{...ctx,transition:true},.1).length);
    const firedIDs=new Set();
    for(let f=0;f<1000;f++){
      for(const c of actors)c.aimWait=Math.max(0,(c.aimWait||0)-.1);
      const slots=selectAimSlots(actors,ctx,.1);
      assert.ok(slots.length<=maxAim);
      assert.equal(actors.filter(c=>c.aimSlot).length,slots.length);
      if(boss.aimWait===0)assert.ok(slots.includes(boss));
      const before=new Map(actors.map(c=>[c,c.aimT]));
      for(const c of stepAims(slots,.1)){
        assert.ok(c.aimSlot&&slots.includes(c));
        firedIDs.add(c.id);releaseAimSlot(c);c.aimT=2;c.aimWait=1;
      }
      for(const c of actors)if(!slots.includes(c))assert.equal(c.aimT,before.get(c));
    }
    assert.ok(actors.filter(c=>c!==pending).every(c=>firedIDs.has(c.id)),'waiting enemies eventually get their turn');
  }
}
assert.equal(difficultyRules('invalid').maxAim,3);
assert.equal(chaseAimSeconds(3),6);
assert.equal(chasePeekFuse({mountedGunner:true}),5.4);
assert.equal(chasePeekFuse({role:'sniper'},()=>0),3.6);
assert.equal(chasePeekFuse({role:'enemy'},()=>0),3.2);
const count=w=>w.chars.filter(c=>c.isTarget).length;
for(let seed=1;seed<=12;seed++)for(let stage=0;stage<10;stage++){
  const [easy,normal,hard,insane]=Object.keys(DIFFICULTIES).map(d=>makeStageContract(seed,stage,'a',d));
  for(let i=0;i<4;i++){
    if(normal.waves[i].mechanicalEncounter||normal.waves[i].roadGunship)continue;
    assert.equal(count(easy.waves[i]),count(normal.waves[i]));
    // Generators stage boss/mechanical waves differently across difficulty
    // tiers and vcop keeps a fixed +2 raider budget; population scales through
    // the difficulty table's guard / per-room / car budgets.
    assert.ok(DIFFICULTIES.hard.extraGuards > DIFFICULTIES.normal.extraGuards
      && DIFFICULTIES.hard.extraPerRoom > DIFFICULTIES.normal.extraPerRoom
      && DIFFICULTIES.hard.extraCars > DIFFICULTIES.normal.extraCars, 'hard widens the enemy budget');
    assert.ok(DIFFICULTIES.insane.extraGuards > DIFFICULTIES.hard.extraGuards
      && DIFFICULTIES.insane.extraPerRoom > DIFFICULTIES.hard.extraPerRoom
      && DIFFICULTIES.insane.extraCars > DIFFICULTIES.hard.extraCars, 'insane widens the enemy budget');
  }
  // The path changes order/direction only, with equal encounter counts.
  const original=normal.waves.map(w=>[w.mode,w.bossBattle,count(w),w.location].join(':')).sort();
  for(const route of ENTRY_ROUTES){
    const next=makeStageContract(seed,stage,route,'normal');
    const mode=route==='overwatch'?'sniper':route==='sweep'?'vcop':'chase';
    assert.equal(next.waves[0].mode,mode);
    if(mode==='chase')assert.equal(next.waves[0].forwardChase,route==='intercept');
    assert.ok(next.waves.at(-1).bossBattle);
    assert.deepEqual(next.waves.map(w=>[w.mode,w.bossBattle,count(w),w.location].join(':')).sort(),original);
    assert.equal(next.waves[0].stageAreaLabel,'area 1');
  }
}
for(const seed of ['TCHASEF','TCHASER','TCONTR','TSBOSS']){
  const counts=['normal','hard','insane'].map(d=>count(makeTestContract(seed,'a',d).waves[0]));
  assert.ok(counts[0]<counts[1]&&counts[1]<counts[2],seed+' difficulty increases population');
}
// Vcop population is a fixed +2 raiders and boss-wave extras are stripped, so
// those contracts keep the same roster across difficulty tiers.
for(const seed of ['TVCOP','TVBOSS']){
  const counts=['normal','hard','insane'].map(d=>count(makeTestContract(seed,'a',d).waves[0]));
  assert.ok(counts[0]===counts[1]&&counts[1]===counts[2],seed+' keeps its fixed vcop/boss roster');
}
console.log('Difficulty, boss-priority, chase timing, and route tests passed (120 seeded stages, all modes).');
