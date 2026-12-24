import assert from 'node:assert/strict';
import {register} from 'node:module';
register('./three-loader.mjs',import.meta.url);
const {makeRoofOperation,makeStageContract,campaignEvents}=await import('../src/contracts.js?v=sv105');
const {aerialPose}=await import('../src/aerial-flight.js?v=sv105');
const {damageChaseHealth,initChaseDurability}=await import('../src/chase-damage.js?v=sv105');
const {arcadeThreatVisual}=await import('../src/aim-budget.js?v=sv105');
const {vehicleRayHit}=await import('../src/ballistics.js?v=sv105');
for(const bossVehicle of [false,true]){
 const c=initChaseDurability({bossVehicle});
 assert.equal(c.carHp,bossVehicle?30:10);assert.equal(c.driverHp,5);
 for(let n=0;n<3;n++)assert.equal(damageChaseHealth(c,{zone:'wheel',wheelIndex:2,damage:1}).wrecked,false);
 assert.equal(c.wheelHp[0],4);assert.equal(c.wheelHp[2],bossVehicle?4:1);
 assert.equal(damageChaseHealth(c,{zone:'wheel',wheelIndex:2,damage:1}).wrecked,!bossVehicle);
}
const car={car:true,x:0,y:0,z:10,faceY:0,wheels:[{x:-1,y:.34,z:8.7,r:.37},{x:1,y:.34,z:8.7,r:.37}]};
assert.equal(vehicleRayHit(car,{x:1,y:.34,z:0},{x:0,y:0,z:1}).wheelIndex,1);
for(let i=0;i<36;i++)for(const difficulty of ['easy','normal','hard','insane']){
 const [air,ground]=makeRoofOperation(i+1,i%2?3:6,difficulty),layout=air.missionLayout;
 assert.equal(air.linkedRoof,ground.linkedRoof);assert.equal(ground.missionLayout,layout);
 assert.deepEqual(layout.rooms.map(r=>r.floorY),[18,13.8,9.6]);
 assert(air.chars.filter(c=>c.isTarget).every(c=>c.y===18));
 const roofCover=layout.covers.filter(cv=>cv.scene===0);
 assert.equal(air.chars.filter(c=>c.roofReserve).length,Math.min(5,roofCover.length),'one roof reserve per cover, capped at five');
 assert.ok(roofCover.length>=4,'roof fight has cover props');
 assert(air.chars.filter(c=>c.roofReserve).every(c=>layout.covers.some(cv=>cv.scene===0&&cv.group===c.spotGroup)),'roof reinforcements take cover behind roof props');
 assert.equal(air.chars.filter(c=>c.rpgBoss).length,1);
 const gTargets=ground.chars.filter(c=>c.isTarget);
 assert(gTargets.some(c=>c.arcadeScene===0),'ground wave opens with a roof crew');
 assert(gTargets.some(c=>c.arcadeScene>0),'ground wave sweeps the lower floors');
 assert.equal(ground.roofLanding,true);
 assert(layout.transitions.every(t=>Math.abs(t.y1-t.y0)>3));
 for(let t=0;t<100;t+=.5){const {cam,look}=aerialPose(air.airborne,t);assert(cam.y>30&&Number.isFinite(cam.x)&&look.y===19);}
}
assert(arcadeThreatVisual(.1,5).intensity>arcadeThreatVisual(1.2,5).intensity);
for(const i of ['roofHarbour','roofTower'].map(e=>campaignEvents(721).indexOf(e))){const w=makeStageContract(721,i,'a').waves;assert.equal(w.filter(a=>!a.roofExtraction&&!a.airExitRappel).length,w.length-1,'every staged wave apart from the extraction sweep is filtered');const at=w.findIndex(a=>a.airborne);assert(at>0);if(w[at].linkedRoof)assert.equal(w[at].linkedRoof,w[at+1].linkedRoof);else assert.equal(w[at+1].mode,'sniper');}
console.log('Rooftop missions, flight path, threat escalation and vehicle durability passed');
