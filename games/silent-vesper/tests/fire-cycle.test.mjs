import assert from 'node:assert/strict';
import {register} from 'node:module';
register('./three-loader.mjs',import.meta.url);
const {selectAimSlots}=await import('../src/aim-budget.js');
const {shotLimit,countShot,commanderHit}=await import('../src/fire-cycle.js');
for(const [kind,n] of Object.entries({pistol:10,assault:30,heavy:30,shotgun:8,sniper:5})){
 const c={role:'enemy',shotgunner:kind==='shotgun'};
 const limit=shotLimit(c,kind);
 for(let i=1;i<=n;i++)assert.equal(countShot(c,limit),i===n);
}
for(const hits of [[true,true],[false,false,false,false],[true,false,false]]){
 const c={commanderArmor:4,hp:5};
 for(const head of hits)assert.ok(commanderHit(c,head));
 assert.equal(c.hp,1);
 assert.equal(commanderHit(c,false),false);
}
const actor={role:'enemy',isTarget:true,sceneReady:true,aimSlot:true};
const rush={...actor,shotgunner:true,aimSlot:false,rushClose:true};
const squad=[{...actor,role:'boss'},{...actor},{...actor},rush];
const ctx={mode:'vcop',difficulty:'normal',handoffWait:1};
const holders=selectAimSlots(squad,ctx,.05);
assert.equal(holders[0],rush);assert.equal(holders.length,3);
rush.returning=true;
assert.ok(!selectAimSlots(squad,ctx,.05).includes(rush));
console.log('Fire limits, priority, return to cover and commander armour passed');
const {breakBossPlate,fitHelmet}=await import('../src/fire-cycle.js');
for(const hits of [[false,false]]){
 const layers={body:2,helmet:1};
 for(const head of hits)assert.ok(breakBossPlate(layers,head));
 assert.equal(layers.body,0);assert.equal(layers.helmet,0);
 assert.equal(breakBossPlate(layers,false),null);
 assert.equal(breakBossPlate(layers,true),null);
}
assert.equal(breakBossPlate({body:2,helmet:1},true),null);
assert.equal(breakBossPlate({body:1,helmet:1},true),null);
const hat={name:'gear',material:{name:'sf003_helmet'}},hair={name:'Hair_crop',visible:false};
const rig={root:{traverse:fn=>[hat,hair].forEach(fn)}};
assert.equal(fitHelmet(rig,true),true);
assert.equal(fitHelmet(rig,false),false);
assert.equal(hat.visible,false);assert.equal(hair.visible,true);
console.log('Shared sniper boss plate and helmet visibility passed');
