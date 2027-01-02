import test from 'node:test';
import assert from 'node:assert/strict';
import {PLAYER_WEAPONS,ammoDrop,canSwitchWeapon,projectileDamage,weaponForArea} from '../src/player-weapons.js';
import {crossing} from '../orchard/crossing.js';
import {vcopFloorAt} from '../src/vcop-nav.js';
test('DMR drop, damage and section rules',()=>{
 const w=PLAYER_WEAPONS.dmr;
 assert.deepEqual([w.interval,w.zoom,w.damage,projectileDamage(w.damage,true)],[.25,2,4,8]);
 assert.deepEqual(ammoDrop(()=>.45,false,true),{weapon:'dmr',count:2});
 assert.equal(ammoDrop(()=>.45,false,false).weapon,'smg');
 assert.ok(canSwitchWeapon('vcop','dmr',{dmr:1}));
 assert.ok(!canSwitchWeapon('vcop','dmr',{dmr:0}));
 assert.equal(weaponForArea('chase','dmr',{dmr:1}),'pistol');
 assert.equal(weaponForArea('sniper','dmr',{dmr:1}),'rifle');
});
test('New Bridge Road uses both stair flights and elevated encounters',()=>{
 const L=crossing({floors:[],street:{points:[[-844,992.7]]}});
 assert.equal(L.scenes.length,9);
 const legs=L.transitions.filter(t=>t.stairs);
 assert.deepEqual(legs.map(t=>t.from),[2,5]);
 assert.ok(!L.transitions.some(t=>t.transfer));
 for(const leg of legs){
  const ys=leg.route.map(p=>p.y);
  assert.ok(ys.some(y=>Math.abs(y-4.42)<.001));
  for(let i=1;i<ys.length;i++)assert.ok((ys[i]-ys[i-1])*(leg.y1-leg.y0)>=0);
 }
 for(const [i,s] of L.scenes.entries()){
  assert.equal(s.floor,i>=3&&i<=5?5.61:0);
  for(const p of [s.cam,...L.enemySpots.filter(p=>p.scene===i),...s.entries])
   assert.equal(vcopFloorAt(L,p.x,p.z,.1)?.y,s.floor);
 }
});
test('Bridge movement follows each flight, with room to pass deck cover',()=>{
 const L=crossing({floors:[],street:{points:[[-844,992.7]]}});
 for(const t of L.transitions.filter(t=>t.deckPath)){
  const s=L.scenes[t.from],points=[s.cam,...t.route,L.scenes[t.to].cam];
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],dx=b.x-a.x,dz=b.z-a.z;
   if(Math.abs(a.y-b.y)>1){
    const bearing=t.from===2?2.431-Math.PI:-.706;
    assert.ok(Math.abs(Math.hypot(dx,dz)-4.2)<.01);
    assert.ok(dx*Math.sin(bearing)+dz*Math.cos(bearing)>4.19);
   }
   if(!s.floor)continue;
   for(let n=0;n<=40;n++){
    const x=a.x+dx*n/40-s.cam.x,z=a.z+dz*n/40-s.cam.z;
    const d=x*s.dx+z*s.dz,u=z*s.dx-x*s.dz;
    if([2.15,8].some(k=>Math.abs(d-k)<.65))assert.ok(Math.abs(u-.69)>.82);
   }
  }
 }
});
