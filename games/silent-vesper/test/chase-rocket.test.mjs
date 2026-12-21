import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {register} from 'node:module';
import {runInNewContext} from 'node:vm';
register('./real-three-loader.mjs',import.meta.url);
const THREE=await import('three');
const {makeTestContract}=await import('../src/contracts.js');
const rockets=await import('../src/rocket-projectiles.js');
const {rocketCommander,isRocketActor}=await import('../src/aim-budget.js');
const source=readFileSync(new URL('../src/game.js',import.meta.url),'utf8');
const code=source.slice(source.indexOf('let rocketSerial='),source.indexOf('function rocketImpact('));
for(const id of ['TCHASEF','TRGUN']){
 const wave=makeTestContract(id,'a').waves[0];
 const shooter=wave.chars.find(c=>c.carGunner&&c.rocketTrooper);
 assert(shooter && isRocketActor(shooter) && !rocketCommander(shooter));
 const S={wave,rockets:[]},wideCam=new THREE.PerspectiveCamera();
 const noop=()=>{};
 runInNewContext(code+'launchIncomingRocket(shooter)',{...rockets,S,THREE,shooter,rocketCommander,wideCam,
   scene:new THREE.Scene(),enemyShotGeometry:()=>({muzzle:new THREE.Vector3(2,1,-24)}),
   spawnMuzzleFlash:noop,noiseBurst:noop,startCombatPanic:noop,rocketImpact:()=>assert.fail('instant impact')});
 assert.equal(S.rockets.length,1);
 const [r]=S.rockets;
 assert(r.mesh.visible);
 assert.equal(rockets.stepRocket(r,1),false);
 const dir=new THREE.Vector3(r.x,r.y,r.z).normalize();
 assert(rockets.rocketHit(r,wideCam.position,dir)>0);
 assert(rockets.damageRocket(r,1));
 assert.equal(rockets.rocketHit(r,wideCam.position,dir),null);
}
console.log('Both chase directions launch one interceptable window-gunner rocket.');
