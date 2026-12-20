import assert from 'node:assert/strict';
import {register} from 'node:module';
import {readFileSync} from 'node:fs';
register('../tests/three-loader.mjs',import.meta.url);
const {PLAYER_WEAPONS,projectileDamage}=await import('../src/player-weapons.js');
const {CONTRACT_LEAVE_TIME,LOCATIONS}=await import('../src/config.js');
const {sniperExitPortals,sniperExitPath,bridgeEscape}=await import('../src/sniper-nav.js');
const {vehicleRayHit,hitTestPerson}=await import('../src/ballistics.js');
const {convoyGroup,CONVOY_PHASES,canRetreatConvoy,convoyRetreatOffset,initChaseDurability,damageChaseHealth}=await import('../src/chase-damage.js');
const {makeTestContract}=await import('../src/contracts.js');
const {planVcopPath,vcopFloorAt}=await import('../src/vcop-nav.js');
for(const [key,spec] of Object.entries(PLAYER_WEAPONS))assert.equal(projectileDamage(spec.damage,true),key==='smg'?4:key==='shotgun'?1:2);
assert.equal(PLAYER_WEAPONS.smg.damage,2,'SMG body shot deals 2 damage');
assert.equal(projectileDamage(PLAYER_WEAPONS.smg.damage,false),2,'SMG body shot deals 2 damage');
assert.equal(projectileDamage(PLAYER_WEAPONS.smg.damage,true),4,'SMG headshot deals 4 damage (2x)');
for(const [key,spec] of Object.entries(PLAYER_WEAPONS))assert.equal(projectileDamage(spec.damage,true),projectileDamage(spec.damage,false)*2,key+' headshot doubles damage');
assert.equal(projectileDamage(.5,false)*7+projectileDamage(.5,true)*3,6.5);
assert.equal(CONTRACT_LEAVE_TIME,30);
const car={car:true,x:0,y:0,z:10,faceY:0,carBounds:{hw:.95,hd:2.15,lo:.32,hi:.96,cabin:{hw:.8,z0:-1,z1:1.4,lo:.88,hi:1.5}}};
for(const y of [.7,1.2,1.45])assert.equal(vehicleRayHit(car,{x:0,y,z:0},{x:0,y:0,z:1}).zone,'car');
assert.equal(hitTestPerson(car,{x:.2,y:1.3,z:10}),'car');
assert.equal(vehicleRayHit(car,{x:0,y:2,z:0},{x:0,y:0,z:1}),null);
assert.equal(vehicleRayHit({...car,driverHit:{x:0,y:1.2,z:9.5,r:.25}},{x:0,y:1.2,z:0},{x:0,y:0,z:1}).zone,'driver');
assert.equal(vehicleRayHit({...car,chaseRetreating:true},{x:0,y:1.2,z:0},{x:0,y:0,z:1}),null);
for(let phase=0;phase<CONVOY_PHASES;phase++)assert.equal(canRetreatConvoy(phase,{}),phase<2);
assert.equal(convoyRetreatOffset(0),0);assert.equal(convoyRetreatOffset(3.4),52);
for(let n=6;n<=8;n++)assert.deepEqual([...new Set(Array.from({length:n-1},(_,i)=>convoyGroup(i+1,n)))],[0,1,2]);
const boss=initChaseDurability({bossVehicle:true});
assert.equal(boss.carHp,10);assert.equal(boss.driverHp,5);assert.equal(damageChaseHealth(boss,{zone:'wheel',wheelIndex:0,damage:99}).immune,true);
for(const [id,loc] of Object.entries(LOCATIONS)){
 if(!loc.routes?.length)continue;
 const portals=sniperExitPortals(id,loc.routes);assert(portals.length,id);
 const path=sniperExitPath({x:0,y:0,z:0},portals,0,10);
 assert(portals.some(p=>p.end.x===path.at(-1).x&&p.end.z===path.at(-1).z),id);
}
const stairs=bridgeEscape('avenue',{x:0,y:9.42,z:-30.5});assert(stairs.length>40);assert(stairs.at(-1).y<.2);
let checked=0,missed=0;
for(const code of ['TESCALATOR','TCLINIC','TFOOD','TTHEATRE','TVCOPO','TOFFICE']){
 const w=makeTestContract(code,'a').waves[0],L=w.arcadeLayout;
 assert.equal(L.portals.length,3,code);
 if(code==='TESCALATOR')assert(L.transitions.every(t=>t.kind.startsWith('escalator')));
 for(const portal of L.portals){
  assert.equal(vcopFloorAt(L,portal.end.x,portal.end.z,0)?.zone,portal.scene,code);
  const r=L.rooms[portal.scene],start={...r.entryInside,y:r.floorY};
  const path=planVcopPath(L,start,portal.end,[]);
  if(path?.length>=2)checked++;else missed++;
 }
}
console.log('Portal navigation samples:',checked,'connected,',missed,'blocked');
assert.equal(missed,0);
for(const [code,modes] of [['TELEVATOR',['sniper','vcop']],['TBOARD',['vcop','chase']],['TDISEMBARK',['chase','vcop']]])assert.deepEqual(makeTestContract(code,'a').waves.map(w=>w.mode),modes);
const src=readFileSync(new URL('../src/game.js',import.meta.url),'utf8');
assert.match(src,/if\(firstShot\)beginWaveGunfire\(\)/);
assert.match(src,/projectileDamage\(shot.damage,h.head&&!h.p.car\)/);
// Every target type applies the computed hit.damage (SMG 2 body / 4 head).
assert.match(src,/const dmg = hit\.damage \?\? \(hit\.head \? \(ch\.bossHeadshotDamage/,'boss uses hit.damage');
assert.match(src,/if\(ch\.rpgBoss\)\{ch\.hp=Math\.max\(0,\(ch\.hp\?\?10\)-\(hit\.damage/,'rocket commander uses hit.damage');
assert.match(src,/ch\.hp = hp - \(hit\.damage\?\?1\)/,'VCOP and chase gunners use hit.damage');
assert.match(src,/damageChaseHealth\(ch,hit\)/,'chase vehicles use hit.damage');
assert.match(src,/const dmg=hit\.damage\?\?\(headDrop\?\(ch\.hp\?\?1\):1\)/,'shared armed-target branch uses hit.damage');
assert.match(src,/seed>>>0\)%5!==0/);
console.log('Headshot, contract exits, convoy phases, window collisions and transit regressions passed.');
