import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
register('./three-loader.mjs',import.meta.url);
globalThis.location={search:'?section=ion'};
const {makeTestContract}=await import('../src/contracts.js');
const {selectLeg,generateVcopLayout}=await import('../orchard/layout.js');
const {planVcopVaultPath}=await import('../src/vcop-nav.js');
const {approaches,reverseConnector,entryDepth,alertDefender}=await import('../src/entry-path.js');
const {stepOpeningHold}=await import('../src/opening-cover.js');

test('hit wakes a rear defender without waking the next car',()=>{
 const guard={openingHidden:true,openingHold:2,rearHold:true,sceneReady:true,roadGroup:1};
 assert.equal(alertDefender(guard,{idx:0}),false);
 assert.ok(guard.rearHold);
 assert.ok(alertDefender(guard,{idx:1}));
 assert.equal(guard.rearHold,false);
 assert.ok(stepOpeningHold(guard,.016));
});
selectLeg('ascent');
const layouts=[
 makeTestContract('TTRAIN','a').waves[0].arcadeLayout,
 generateVcopLayout({locId:'metro',seed:5}),
 makeTestContract('TOFFICE','a').waves[0].arcadeLayout
];
for(const L of layouts){
 L.transitions.forEach((t,i)=>test(L.name+' connector '+i,()=>{
  const sc=L.scenes[i].advance||L.scenes[i],depth=entryDepth(sc.cam,sc.look);
  const incoming=reverseConnector(L,i,1);
  const reachable=L.enemySpots.filter(p=>p.scene===i&&!p.shared).filter(p=>{
   const path=planVcopVaultPath(L,incoming.at(-1),p,[]);
   return path&&approaches([...incoming.slice(L.nsLine?1:0),...path.slice(1)],depth);
  });
  assert.ok(reachable.length>=2);
  assert.equal(reverseConnector(L,L.scenes.length-1,1),null);
  if(L.nsLine)assert.ok(Math.abs(incoming[0].x)>1.14);
 }));
}
