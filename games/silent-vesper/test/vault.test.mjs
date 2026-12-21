import assert from 'node:assert/strict';
import {register} from 'node:module';
register('./real-three-loader.mjs',import.meta.url);
const {planVcopVaultPath,planVcopRailPath,vcopObstacleBoxes,vaultSegment,vcopFloorAt}=await import('../src/vcop-nav.js');
const layout={kind:'street',zNear:19,zFar:-19,covers:[{kind:'barrier',x:0,z:0,rot:0,y:0}]};
const a={x:0,y:0,z:4},b={x:0,y:0,z:-4};
const route=planVcopVaultPath(layout,a,b);
assert.deepEqual(route[0],a);assert.deepEqual(route.at(-1),b);
assert(route.some(p=>p.vault!=null));
assert(route.filter(p=>Math.abs(p.z)<=.55).every(p=>p.y>=.92));
assert(route.every(p=>vcopFloorAt(layout,p.x,p.z,.28)));
const reverse=planVcopVaultPath(layout,b,a);
assert(reverse.some(p=>p.vault!=null));assert.deepEqual(reverse.at(-1),a);
assert(planVcopRailPath(layout,a,b,null,[],true).some(p=>p.vault!=null));
for(const kind of ['car','pillar','foundation','adstand']){
 const L={...layout,covers:[{...layout.covers[0],kind}]};
 assert.equal(vaultSegment(L,vcopObstacleBoxes(L),a,b),null);
 const p=planVcopVaultPath(L,a,b);
 assert(p.every(p=>p.vault==null));
}
const blocked=[{x:0,z:-1.4,hw:1,hd:.25}];
assert.equal(vaultSegment(layout,vcopObstacleBoxes(layout,blocked),a,b),null);
assert.equal(vaultSegment(layout,vcopObstacleBoxes(layout),a,{...b,y:2}),null);
assert.equal(vaultSegment(layout,vcopObstacleBoxes(layout),{...a,z:.7},b),null);
const rotated={...layout,covers:[{...layout.covers[0],rot:Math.PI/2}]};
assert(planVcopVaultPath(rotated,{x:4,y:0,z:0},{x:-4,y:0,z:0}).some(p=>p.vault!=null));
console.log('Vaults clear low cover in both directions, including rotated furniture; tall and blocked routes stay grounded.');
const {readFileSync}=await import('node:fs');
const {runInNewContext}=await import('node:vm');
const src=readFileSync(new URL('../src/game.js',import.meta.url),'utf8');
const context={clamp:(x,lo,hi)=>Math.min(hi,Math.max(lo,x))};
const {pathMove,stepAlongPath}=runInNewContext(src.slice(src.indexOf('function pathMove('),src.indexOf('function vcopNavExtras()')).replace('export function','function')+'\n;({pathMove,stepAlongPath})',context);
const m=pathMove(route,1),actor={};
let airborne=0;
for(let i=0;i<=200;i++){
 stepAlongPath(actor,m,i/200);
 if(Math.abs(actor.z)<.55){assert(actor.y>=.92);assert(actor.vaultPhase!=null);airborne++;}
}
assert(airborne>0);assert.equal(actor.vaultPhase,null);assert.equal(actor.y,0);assert.equal(actor.z,b.z);
console.log('Runtime actor sampler preserves clearance and resets vault state at landing.');
