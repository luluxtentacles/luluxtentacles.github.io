import assert from 'node:assert/strict';
import {PLAYER_WEAPONS,ammoDrop,pelletPattern} from '../src/player-weapons.js';
import {railHeading,sampleHeading} from '../src/rail-motion.js';
assert.equal(60/PLAYER_WEAPONS.smg.interval,600);
assert.equal(PLAYER_WEAPONS.smg.damage,1);
assert.equal(PLAYER_WEAPONS.shotgun.interval,1);
assert.equal(PLAYER_WEAPONS.shotgun.pellets*PLAYER_WEAPONS.shotgun.damage,5);
const pattern=pelletPattern(.53);
assert.equal(pattern.length,10);
assert.ok(pattern.every(([x,y])=>Math.hypot(x,y)<=1));
assert.ok(new Set(pattern.map(p=>p.join(','))).size===10);
assert.deepEqual(ammoDrop(()=>0),{weapon:'smg',count:2});
let i=0;assert.deepEqual(ammoDrop(()=>i++?.99:.25),{weapon:'smg',count:3});
assert.deepEqual(ammoDrop(()=>.9),{weapon:'shotgun',count:1});
const pts=[{x:0,z:0},{x:-8,z:.2},{x:-16,z:-.15},{x:-16,z:-8},{x:-22,z:-8}];
const cum=[0];for(let j=1;j<pts.length;j++)cum.push(cum.at(-1)+Math.hypot(pts[j].x-pts[j-1].x,pts[j].z-pts[j-1].z));
const from={x:-1,y:-.1,z:.001},to={x:-1,y:.1,z:-.001};
const rail=railHeading(pts,cum,from,to);
let prev=sampleHeading(rail,0).yaw;
for(let k=1;k<=1000;k++){
 const yaw=sampleHeading(rail,k/1000).yaw;
 assert.ok(Math.abs(yaw-prev)<.12,'continuous heading across branch cut');prev=yaw;
}
assert.ok(Math.abs(Math.cos(prev)-to.x)<.001);
console.log('WEAPON RULES, AMMO DROPS, PELLET DISK AND RAIL HEADING TESTS PASSED');
