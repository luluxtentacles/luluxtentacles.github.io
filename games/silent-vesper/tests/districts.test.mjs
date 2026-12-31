import test from 'node:test';
import assert from 'node:assert/strict';
import {reliefPlan,updateRelief} from '../src/sniper-relief.js';
import {streets} from '../orchard/districts.js';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
const city=JSON.parse(gunzipSync(readFileSync(new URL('../orchard/sg/world/city.bin',import.meta.url))));
for(const [key,r] of Object.entries(streets))test(key+' route stays on the mapped road',()=>{
 const e=city.edges[r.edge];
 assert.equal(city.names[e[7]],r.street);
 const pts=e.at(-1);
 let [x,z]=pts,error=Infinity;
 for(let i=3;i<pts.length;i+=3){
  if(Math.hypot(pts[i]/100-r.vector[0],pts[i+1]/100-r.vector[1])<.01)error=Math.min(error,Math.hypot(x/100-r.start[0],z/100-r.start[1]));
  x+=pts[i];z+=pts[i+1];
 }
 assert.ok(error<1);
 assert.equal(r.sides.length,9);
 assert.equal(r.stages.length,3);
 assert.ok(r.sides.every(x=>Math.abs(x)+1.35<e[5]/200));
});
for(const key of ['river','point'])test(key+' shows only the current roof and ends with one commander',async()=>{
 globalThis.location={search:'?section=ion&roof=1&sweep='+key};
 const {sweep}=await import('../orchard/districts.js?test='+key);
 delete globalThis.location;
 const cam={x:0,y:1.75,z:0};
 const wave={mode:'sniper',ionSweep:true,vantage:{cam},chars:[],sweep:sweep.stages,sweepCast:[{isTarget:true,role:'enemy'}]};
 const relief=reliefPlan(wave);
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
