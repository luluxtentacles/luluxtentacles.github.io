import { register } from 'node:module';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
register('./three-loader.mjs', import.meta.url);
const {touchAimPoint,touchPress,touchRelease,touchOffset}=await import('../src/touch-controls.js?v=sv80');
const {describeAppearance,CIVILIAN_LOOKS}=await import('../src/appearance.js?v=sv80');
const {CAST,ENEMY_CASTS,targetLabel,enemyWeaponKind,enemyFireMode}=await import('../src/config.js?v=sv80');
const {soldierOrder}=await import('../src/contracts.js?v=sv80');
const {generateVcopLayout}=await import('../src/vcop-gen.js?v=sv80');
const {planVcopPath,vcopFloorAt}=await import('../src/vcop-nav.js?v=sv80');
const state={primaryId:null}, rect={left:20,top:30,width:300,height:200};
assert.equal(touchPress(state,1),'aim');
assert.deepEqual(touchAimPoint(100,114,rect,16),{x:80,y:4});
assert.deepEqual(touchAimPoint(100,114,rect,16,1),{x:80,y:68});
assert.deepEqual(touchAimPoint(100,114,rect,16,0),{x:80,y:84});
assert.equal(touchOffset(null),5);assert.equal(touchOffset('0'),0);assert.equal(touchOffset('bad'),5);assert.equal(touchOffset(20),10);
assert.equal(touchPress(state,2),'fire');
assert.equal(state.primaryId,1);
assert.equal(touchRelease(state,2),false);
assert.equal(touchRelease(state,1),true);
assert.equal(touchPress(state,3),'aim');
assert.equal(touchPress(state,3),'ignore');
assert.equal(touchRelease(state,3),true);
assert.equal(ENEMY_CASTS.filter(c=>/female/i.test(c.model)).length,7);
assert.equal(ENEMY_CASTS.filter(c=>!/female/i.test(c.model)).length,7);
for(let seed=0;seed<12;seed++){
 const order=soldierOrder(seed);
 assert.equal(new Set(order.map(c=>c.id)).size,14);
 assert.equal(order.slice(0,4).filter(c=>/female/i.test(c.model)).length,2);
}
for(const cast of CAST) {
 assert.ok(CIVILIAN_LOOKS[cast.id]);
 assert.ok(targetLabel(cast).includes(describeAppearance(cast).gender));
}
assert.equal(describeAppearance(CAST.find(c=>c.id==='g')).hairHex,null);
assert.ok(targetLabel(CAST.find(c=>c.id==='a')).includes('street jacket'));
assert.ok(targetLabel(CAST.find(c=>c.id==='b')).includes('long hair'));
for(const style of ['rooms','street']){
 const layout=generateVcopLayout({seed:19,style,locId:'metro'});
 assert.deepEqual(layout.floors,[4.4,2.2,0]);
 assert.deepEqual(layout.areas.slice(1).map(a=>a.theme),['parking','subway']);
 assert.ok(layout.rooms[1].enclosed && layout.rooms[2].enclosed);
 const from=layout.scenes[0].cam, to=layout.scenes[2].cam;
 const path=planVcopPath(layout,{x:from.x,y:layout.floors[0],z:from.z},{x:to.x,y:layout.floors[2],z:to.z},[]);
 assert.ok(path && path.length > 2,style+' underground route');
 for(const p of path)assert.ok(vcopFloorAt(layout,p.x,p.z,0),style+' on-floor route');
}
const {partialPeekHit,peekCoverBlocks,rayCastBoxes,boxesBlockSegment}=await import('../src/ballistics.js?v=sv80');
const cam={x:0,y:1.5,z:0};
const cover={coverX:0,coverZ:10,coverY:0,coverTop:2.4,coverFront:1,coverWidth:0.55};
assert.equal(peekCoverBlocks(cover,{x:0.1,y:1.5,z:10},cam),true);
assert.equal(peekCoverBlocks(cover,{x:0.9,y:1.5,z:10},cam),false);
const peek={...cover,head:{x:0.9,y:1.5,z:10},torso:{x:0.2,y:1,z:10},headR:0.18,bodyR:0.25};
const d=Math.hypot(0.9,10);
assert.equal(partialPeekHit(peek,cam,{x:0.9/d,y:0,z:10/d}).zone,'head');
assert.equal(partialPeekHit(peek,cam,{x:0,y:0,z:1}),null);
// Cover-box ray casting: bullet stops on the first prop it meets, and a box
// blocks the segment between an enemy and the camera when it lies between them.
const box={x:0,y:0,z:5,rot:0,hw:1,hd:0.5,h:2};
const boxHit=rayCastBoxes([box],{x:0,y:1,z:0},{x:0,y:0,z:1},50);
assert.ok(boxHit && Math.abs(boxHit.t-4.5)<1e-6);
assert.equal(rayCastBoxes([box],{x:0,y:3,z:0},{x:0,y:0,z:1},50),null); // over the top
assert.equal(rayCastBoxes([box],{x:3,y:1,z:0},{x:0,y:0,z:1},50),null); // beside it
assert.equal(rayCastBoxes([box],{x:0,y:1,z:8},{x:0,y:0,z:1},50),null); // behind the ray
const rotBox={x:0,y:0,z:5,rot:Math.PI/2,hw:1,hd:0.5,h:2};
assert.equal(rayCastBoxes([rotBox],{x:0.8,y:1,z:0},{x:0,y:0,z:1},50),null); // 90-deg turn narrows X
assert.ok(rayCastBoxes([rotBox],{x:0.2,y:1,z:0},{x:0,y:0,z:1},50));
assert.equal(boxesBlockSegment([box],{x:0,y:1.2,z:2},{x:0,y:1.5,z:9}),true);
assert.equal(boxesBlockSegment([box],{x:0,y:1.2,z:2},{x:0,y:1.5,z:4}),false); // stops short of prop
assert.equal(boxesBlockSegment([box],{x:0,y:1.2,z:6},{x:0,y:1.5,z:9}),false); // prop behind both
assert.equal(boxesBlockSegment([box],{x:0,y:2.5,z:2},{x:0,y:2.5,z:9}),false); // passes above
// Enemy trigger discipline + gunshot class follow the weapon they carry.
assert.equal(enemyFireMode({category:'pistol',id:'pistol_tactical'}),'semi');
assert.equal(enemyFireMode({category:'assault',id:'rifle_carbine'}),'burst');
assert.equal(enemyFireMode({category:'assault',id:'rifle_tactical'}),'burst');
assert.equal(enemyFireMode({category:'sniper',id:'sniper_marksman'}),'sniper');
assert.equal(enemyFireMode(null),'burst');
assert.equal(enemyWeaponKind({category:'pistol',id:'pistol_tactical'}),'pistol');
assert.equal(enemyWeaponKind({category:'assault',id:'rifle_carbine'}),'assault');
assert.equal(enemyWeaponKind({category:'assault',id:'rifle_tactical'}),'heavy');
assert.equal(enemyWeaponKind({category:'sniper',id:'sniper_marksman'}),'sniper');
assert.equal(enemyWeaponKind(null),'assault');
const weaponManifest=JSON.parse(readFileSync(new URL('../assets/v5/assets/weapons/manifest.json',import.meta.url),'utf8'));
for(const w of weaponManifest){
 assert.ok(['pistol','assault','heavy','sniper'].includes(enemyWeaponKind(w)),w.id+' sound class');
 assert.ok(['semi','burst','sniper'].includes(enemyFireMode(w)),w.id+' fire mode');
}
console.log('ALL POLISH TESTS PASSED');
// Shotgun specialists occupy ordinary VCOP rosters, and chase backup is
// counted from the outset so clearing the opening vehicles cannot skip it.
assert.equal(enemyWeaponKind({category:'shotgun'}),'shotgun');
assert.equal(enemyFireMode({category:'shotgun'}),'pump');
const {makeStageContract}=await import('../src/contracts.js?v=sv80');
const {vehicleRayHit}=await import('../src/ballistics.js?v=sv80');
const {chaseRoadOffset,chaseRoadYaw}=await import('../src/chase-stage.js?v=sv80');
const mission=makeStageContract(19,0,'a');
const chase=mission.waves.find(w=>w.mode==='chase');
const cars=chase.chars.filter(c=>c.role==='car');
assert.equal(cars.length,8);
assert.equal(cars.filter(c=>!c.chaseReserve).length,3);
assert.equal(chase.targets.length,16);
assert.ok(cars.filter(c=>c.chaseReserve).every(c=>c.chaseDelay>0));
assert.ok(chase.chars.filter(c=>c.carGunner).every(c=>cars.some(car=>car.id===c.carOwner)));
const rushers=mission.waves.find(w=>w.mode==='vcop').chars.filter(c=>c.shotgunner);
assert.ok(rushers.length>=1&&rushers.every(c=>c.weapon==='shotgun_pump'&&c.role==='enemy'&&!c.captor));
const car={car:true,x:0,y:0,z:10,faceY:0,wheels:[{x:1,y:.34,z:8.7,r:.37}],driverHit:{x:-.4,y:1.36,z:9.5,r:.25}};
assert.equal(vehicleRayHit(car,{x:1,y:.34,z:0},{x:0,y:0,z:1}).zone,'wheel');
assert.equal(vehicleRayHit(car,{x:-.4,y:1.36,z:0},{x:0,y:0,z:1}).zone,'driver');
assert.equal(vehicleRayHit(car,{x:0,y:.65,z:0},{x:0,y:0,z:1}).zone,'car');
assert.equal(vehicleRayHit({...car,pendingChase:true},{x:0,y:.65,z:0},{x:0,y:0,z:1}),null);
assert.notEqual(chaseRoadOffset(-25,5),chaseRoadOffset(-25,30));
assert.ok(Number.isFinite(chaseRoadYaw(-25,5)));
console.log('SHOTGUN AND CHASE REGRESSION TESTS PASSED');

// Framing regression: a rusher must fit as a complete silhouette through
// both tuck and either peek, including narrow portrait mobile displays.
const {rushViews,rushInFrame,rushDestinations}=await import('../src/engagement.js?v=sv80');
for(const aspect of [16/9,4/3,9/16])for(const side of [-1,1]){
 const cam={x:0,y:1.62,z:0},look={x:0,y:1.35,z:-12},frame=rushViews(cam,look,side,1.35,.32,50,aspect);
 const p=rushDestinations(cam,frame).find(p=>rushInFrame(frame,{...p,y:0,height:1.8}));
 assert.ok(p,'a complete shotgun silhouette has a visible approach point');
 assert.ok(!rushInFrame(frame,{x:0,y:0,z:2,height:1.8}),'no behind-camera stopping point');
 assert.ok(!rushInFrame(frame,{x:8,y:0,z:-1,height:1.8}),'no offscreen stopping point');
}
const {chaseRoadPose}=await import('../src/chase-stage.js?v=sv80');
for(let t=0;t<60;t+=.5)for(let z=-160;z<24;z+=8){
 const p=chaseRoadPose(z,t,0),left=chaseRoadPose(z,t,-6),right=chaseRoadPose(z,t,6);
 assert.ok(Math.abs(Math.hypot(left.x-right.x,left.z-right.z)-12)<1e-8,'lane width invariant on bends');
 const next=chaseRoadPose(z+.1,t,0);
 assert.ok(Math.hypot(next.x-p.x,next.z-p.z)<.25,'curve continuity');
}
const mixed=new Map();
for(let seed=1;seed<=18;seed++)for(const w of makeStageContract(seed,0,'a').waves){
 const roles=mixed.get(w.mode)||{normal:false,sniper:false,both:false};
 const normal=w.chars.some(c=>c.role==='enemy'&&c.isTarget),sniper=w.chars.some(c=>c.role==='sniper'&&c.isTarget);
 roles.normal||=normal;roles.sniper||=sniper;roles.both||=normal&&sniper;mixed.set(w.mode,roles);
}
for(const mode of ['vcop','sniper','chase'])assert.ok(mixed.get(mode).both,mode+' supports both roles in one encounter');
console.log('FRAMING, MIXED ENEMIES AND CURVED ROAD TESTS PASSED');
