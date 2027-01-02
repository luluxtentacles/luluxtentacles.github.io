import test from 'node:test';
import assert from 'node:assert/strict';
import {PLAYER_WEAPONS,ammoDrop,canSwitchWeapon,projectileDamage,weaponForArea} from '../src/player-weapons.js';
import {crossing} from '../orchard/crossing.js';
import {fillStreet} from '../orchard/street-layout.js';
import {blocks} from '../orchard/blocks.js';
test('DMR drop, damage and section rules',()=>{
 const w=PLAYER_WEAPONS.dmr;
 assert.deepEqual([w.interval,w.zoom,w.damage,projectileDamage(w.damage,true)],[.25,2,4,8]);
 assert.deepEqual(ammoDrop(()=>.45,false,true),{weapon:'dmr',count:2});
 assert.equal(ammoDrop(()=>.45,false,false).weapon,'smg');
 assert.ok(canSwitchWeapon('vcop','dmr',{dmr:1}));
 assert.ok(!canSwitchWeapon('vcop','dmr',{dmr:0}));
 assert.equal(weaponForArea('chase','dmr',{dmr:1}),'dmr');
 for(const mode of ['vcop','chase'])for(const weapon of ['pistol','smg','shotgun','dmr']){
  assert.ok(canSwitchWeapon(mode,weapon,{smg:2,shotgun:1,dmr:2}));
  assert.ok(!canSwitchWeapon('sniper',weapon,{smg:2,shotgun:1,dmr:2}));
 }
 assert.equal(weaponForArea('sniper','dmr',{dmr:1}),'rifle');
});
test('Chinatown starts in Mosque Street and crosses below two bridge teams to Exit A',()=>{
 const L=crossing(fillStreet({scenes:[],areas:[],transitions:[],civSpots:[],enemySpots:[],covers:[]},blocks.chinatown));
 assert.match(L.areas[0].name,/Mosque Street/);
 assert.equal(L.scenes.length,7);
 for(let i=0;i<3;i++){
  const sc=L.scenes[i],spots=L.enemySpots.filter(p=>p.scene===i);
  assert.equal(spots.length,6);
  const hold=L.covers.find(c=>c.scene===i&&c.shared);
  assert.ok(Math.abs(Math.hypot(hold.x-sc.advance.cam.x,hold.z-sc.advance.cam.z)-2.15)<.01);
 }
 assert.equal(L.scenes.filter(s=>s.partner?.overpass).length,2);
 assert.equal(L.transitions.length,6);
 for(const t of L.transitions){
  assert.equal(t.kind,'walk');
  assert.ok(t.route.every(p=>p.y===1.62));
 }
 assert.deepEqual(L.scenes.filter(s=>s.upper?.overpass).map(s=>s.upper.y),[5.61,5.61]);
 assert.ok(L.scenes.every(s=>s.cam.y===1.62));
 assert.ok(!L.enemySpots.some(p=>p.scene>=6));
 assert.match(L.areas.at(-1).name,/Chinatown MRT/);
});
