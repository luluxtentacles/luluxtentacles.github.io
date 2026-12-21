import assert from 'node:assert/strict';
import {register} from 'node:module';
register('./real-three-loader.mjs',import.meta.url);
const {generateVcopLayout}=await import('../src/vcop-gen.js');
const {planVcopVaultPath,vcopObstacleBoxes,vcopPointBlocked}=await import('../src/vcop-nav.js');
let moves=0;const failures=[];
for(let seed=1;seed<=24;seed++){
 const L=generateVcopLayout({seed}),boxes=vcopObstacleBoxes(L);
 for(const a of L.enemySpots){
  assert(!vcopPointBlocked(L,a.x,a.z,boxes,.05),`seed ${seed} ${a.id} is blocked`);
  for(const b of L.enemySpots){
   if(a===b||a.scene!==b.scene||Math.hypot(a.x-b.x,a.z-b.z)<=2)continue;
   moves++;
   const p=planVcopVaultPath(L,a,b);
   if(!p||Math.hypot(p.at(-1).x-b.x,p.at(-1).z-b.z)>.05)failures.push(`${seed}:${a.id}>${b.id}`);
  }
 }
}
assert.deepEqual(failures,[],`${failures.length}/${moves} cover changes fail`);
console.log(`${moves} cover changes reach their destinations.`);
