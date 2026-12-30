import assert from 'node:assert/strict';
import {register} from 'node:module';
register('./three-loader.mjs',import.meta.url);
const {aimHandoffDelay,stepAimHandoff,recordAimHandoff,selectAimSlots,releaseAimSlot}=await import('../src/aim-budget.js?v=sv105');
const {generateVcopLayout}=await import('../src/vcop-gen.js?v=sv105');
const {streetSightScreens}=await import('../src/vcop-connectors.js?v=sv105');
const {boxesBlockSegment}=await import('../src/ballistics.js?v=sv105');
const {planVcopRailPath,vcopFloorAt}=await import('../src/vcop-nav.js?v=sv105');
for(const [mode,min,max] of [['chase',2,4],['vcop',1,2],['sniper',0,0]]){
  assert.equal(aimHandoffDelay(mode,()=>0),min);
  assert.equal(aimHandoffDelay(mode,()=>1),max);
  assert.equal(recordAimHandoff(max,mode,()=>0),max,'multiple completed shots cannot shorten the wait');
  const a=Array.from({length:6},(_,i)=>({id:i,isTarget:true,role:'enemy',sceneReady:true,roadGroup:0,aimT:4}));
  const ctx={mode,difficulty:'normal',dangerLead:6,awake:true,section:0};
  const cap=mode==='sniper'?2:3;
  assert.equal(selectAimSlots(a,ctx,.1).length,cap);
  const prev=a.slice(0,cap);releaseAimSlot(prev[0]);prev[0].aimWait=5;
  let wait=recordAimHandoff(0,mode,()=>.5);
  if(wait>0){
    while(wait>0){
      const chosen=selectAimSlots(a,{...ctx,handoffWait:wait},.05);
      assert.equal(chosen.length,2);
      assert.ok(chosen.every(c=>prev.slice(1).includes(c)),'no replacement starts early');
      wait=stepAimHandoff(wait,.05);
    }
  }
  a.push({id:'boss',isTarget:true,role:'boss',sceneReady:true,roadGroup:0,aimT:4});
  const resumed=selectAimSlots(a,{...ctx,handoffWait:wait},.05);
  assert.equal(resumed.length,cap);assert.ok(resumed.some(c=>c.role==='boss'));
}
let rayChecks=0,legs=0;
const geometryKinds=new Set(),routeShapes=new Set();
for(const style of ['rooms','street']){
  for(let seed=1;seed<=40;seed++){
    const layout=generateVcopLayout({seed,style,stageIndex:3,waveIndex:1});
    const boxes=streetSightScreens(layout);
    routeShapes.add(layout.shapes.join('+'));
    for(let i=0;i<2;i++){
      const tr=layout.transitions[i]; geometryKinds.add(tr.kind);
      if(style==='street'&&!tr.straight&&!tr.enclosed){
        for(const e of layout.enemySpots.filter(e=>e.scene===i+1)){
          assert.ok(boxesBlockSegment(boxes,layout.scenes[i].cam,{...e,y:e.y+1.5}),'next combat area occluded by corner geometry');
          rayChecks++;
        }
      }
      const path=planVcopRailPath(layout,{...layout.scenes[i].cam,y:tr.y0},{...layout.scenes[i+1].cam,y:tr.y1},tr);
      assert.ok(path&&path.length>=3,'connector is reachable');
      for(const p of [tr.exit,...(!tr.straight?[tr.corner]:[]),tr.entry]){
        assert.ok(path.some(pt=>Math.hypot(pt.x-p.x,pt.z-p.z)<.5),'path traverses connector');
      }
      for(const p of path)assert.ok(vcopFloorAt(layout,p.x,p.z,0),'path remains on stage floor');
      legs++;
    }
  }
}
assert.ok(rayChecks>=100);
assert.ok(routeShapes.has('straight+straight')&&routeShapes.has('corner+corner'));
assert.ok(geometryKinds.has('archway')&&geometryKinds.has('stairs-down')&&geometryKinds.has('stairs-up')&&geometryKinds.has('pedestrian-bridge'));
console.log('Aim handoff, boss priority and transition tests passed:',legs,'connector paths,',rayChecks,'blocked outdoor sightlines;',geometryKinds.size,'transition styles.');
