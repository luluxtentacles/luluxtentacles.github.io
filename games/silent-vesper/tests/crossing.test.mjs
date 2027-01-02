import test from 'node:test';
import assert from 'node:assert/strict';
import {PLAYER_WEAPONS,ammoDrop,canSwitchWeapon,projectileDamage,weaponForArea} from '../src/player-weapons.js';
import {crossing} from '../orchard/crossing.js';
import {vcopFloorAt} from '../src/vcop-nav.js';
test('DMR drop, damage and section rules',()=>{
 const w=PLAYER_WEAPONS.dmr;
 assert.deepEqual([w.interval,w.zoom,w.damage,projectileDamage(w.damage,true)],[.25,2,4,8]);
 assert.deepEqual(ammoDrop(()=>.45,false,true),{weapon:'dmr',count:3});
 assert.equal(ammoDrop(()=>.45,false,false).weapon,'smg');
 assert.ok(canSwitchWeapon('vcop','dmr',{dmr:1}));
 assert.ok(!canSwitchWeapon('vcop','dmr',{dmr:0}));
 assert.equal(weaponForArea('chase','dmr',{dmr:1}),'pistol');
 assert.equal(weaponForArea('sniper','dmr',{dmr:1}),'rifle');
});
test('Beach Road traverses the native deck before entering Haji Lane',()=>{
 const L=crossing({floors:[],street:{points:[[792,-856]]}});
 assert.equal(L.scenes.length,9);
 assert.deepEqual(L.transitions.filter(t=>t.transfer).map(t=>t.from),[2,5]);
 for(const [i,s] of L.scenes.entries()){
  for(const p of [s.cam,...L.enemySpots.filter(p=>p.scene===i),...s.entries]){
   assert.equal(vcopFloorAt(L,p.x,p.z,.1)?.y,s.floor);
   if(s.floor){
    const x=p.x+792-946.9,z=p.z-856+840.11;
    assert.ok(Math.abs(x*s.dx+z*s.dz)<15.235&&Math.abs(x*s.dz-z*s.dx)<1.35);
   }
  }
 }
});
