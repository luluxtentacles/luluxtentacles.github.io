import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {register} from 'node:module';
register('./real-three-loader.mjs',import.meta.url);
const THREE=await import('three');
const {isRocketActor}=await import('../src/aim-budget.js');
const source=readFileSync(new URL('../src/game.js',import.meta.url),'utf8');
const beam=source.slice(source.indexOf('const sniperLasers='),source.indexOf('function clearEnemyTracers'));
const actor={isTarget:true,rocketTrooper:true,aimT:3,x:0,y:0,z:-15};
const S={chars:[actor],phase:'playing',clock:0},notes=[];
const step=runInNewContext(source.match(/function rocketAim.*$/m)[0]+'\n'+beam+'\nstepSniperLasers',{
 THREE,S,isRocketActor,scene:new THREE.Scene(),wideCam:new THREE.PerspectiveCamera(),
 UP_V:new THREE.Vector3(0,1,0),clamp:THREE.MathUtils.clamp,isAimingAtPlayer:c=>c.aimT>0,
 tone:freq=>notes.push([S.clock,freq])
});
for(let i=0;i<150;i++){S.clock=i*.02;actor.aimT=3-S.clock;step(.02);}
assert(notes.length>5);
assert(notes.at(-1)[1]>notes[0][1]);
assert(notes.at(-1)[0]-notes.at(-2)[0]<notes[1][0]-notes[0][0]);
const count=notes.length;
actor.aimT=0;step(1);
actor.rocketTrooper=false;actor.aimT=2;step(1);
assert.equal(notes.length,count);
Object.assign(actor,{mechanicalBoss:true,machineAttack:'rocket',machineLauncher:{hp:1,muzzle:new THREE.Group()}});
step(.01);
actor.machineLauncher.hp=0;step(1);
assert.equal(notes.length,count+1);
console.log('Rocket lock accelerates, stops on launch or pod loss, and stays silent for gunfire.');
