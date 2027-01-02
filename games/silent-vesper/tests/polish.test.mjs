import { register } from 'node:module';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
register('./three-loader.mjs', import.meta.url);
const {touchAimPoint,touchPress,touchRelease,touchOffset}=await import('../src/touch-controls.js?v=sv105');
const {describeAppearance,CIVILIAN_LOOKS}=await import('../src/appearance.js?v=sv105');
const {CAST,ENEMY_CASTS,targetLabel,enemyWeaponKind,enemyFireMode}=await import('../src/config.js?v=sv105');
const {soldierOrder}=await import('../src/contracts.js?v=sv105');
const {generateVcopLayout}=await import('../src/vcop-gen.js?v=sv105');
const {planVcopPath,vcopFloorAt}=await import('../src/vcop-nav.js?v=sv105');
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
const {partialPeekHit,peekCoverBlocks,rayCastBoxes,boxesBlockSegment}=await import('../src/ballistics.js?v=sv105');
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
const {makeStageContract}=await import('../src/contracts.js?v=sv105');
const {vehicleRayHit}=await import('../src/ballistics.js?v=sv105');
const {chaseRoadOffset,chaseRoadYaw}=await import('../src/chase-stage.js?v=sv105');
const mission=makeStageContract(19,0,'a');
const chase=mission.waves.find(w=>w.mode==='chase');
const cars=chase.chars.filter(c=>c.role==='car');
assert.equal(cars.length,8);
assert.equal(cars.filter(c=>!c.chaseReserve).length,2);
assert.equal(chase.targets.length,chase.chars.filter(c=>c.isTarget).length);
assert.ok(cars.every(c=>c.carMaxHp===(c.bossVehicle?30:10)&&c.driverMaxHp===5));
assert.ok(cars.every(c=>{const crew=chase.chars.filter(g=>g.carOwner===c.id);return crew.length>=1&&crew.length<=2;}));
const pursuit=makeStageContract(19,1,'a').waves.find(w=>w.mode==='chase');
assert.equal(pursuit.forwardChase,true);
assert.equal(pursuit.chars.filter(c=>c.bossVehicle).length,1);
assert.equal(pursuit.chars.filter(c=>c.mountedGunner).length,1);
assert.ok(pursuit.chars.some(c=>c.car&&c.chaseReserve));
assert.ok(cars.filter(c=>c.chaseReserve).every(c=>c.chaseDelay>0));
assert.ok(chase.chars.filter(c=>c.carGunner).every(c=>cars.some(car=>car.id===c.carOwner)));
const rushers=mission.waves.find(w=>w.mode==='vcop').chars.filter(c=>c.shotgunner);
assert.ok(rushers.length>=1&&rushers.every(c=>c.weapon==='pistol_service'&&c.shieldHP===10&&c.role==='enemy'&&!c.captor));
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
const {rushViews,rushInFrame,rushDestinations}=await import('../src/engagement.js?v=sv105');
for(const aspect of [16/9,4/3,9/16])for(const side of [-1,1]){
 const cam={x:0,y:1.62,z:0},look={x:0,y:1.35,z:-12},frame=rushViews(cam,look,side,1.35,.32,50,aspect);
 const p=rushDestinations(cam,frame).find(p=>rushInFrame(frame,{...p,y:0,height:1.8}));
 assert.ok(p,'a complete shotgun silhouette has a visible approach point');
 assert.ok(!rushInFrame(frame,{x:0,y:0,z:2,height:1.8}),'no behind-camera stopping point');
 assert.ok(!rushInFrame(frame,{x:8,y:0,z:-1,height:1.8}),'no offscreen stopping point');
}
const {chaseRoadPose}=await import('../src/chase-stage.js?v=sv105');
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

// SV81: a visible animated forearm, hand, leg and head all have hit volumes;
// the cover surface wins only when it is actually in front of the volume.
const {posedPersonHit,rayCapsule,findAllHits}=await import('../src/ballistics.js?v=sv105');
const straight={x:0,y:0,z:1}, rayStart={x:1.2,y:1.1,z:0};
const volumes=[
 {a:{x:0,y:.7,z:10},b:{x:0,y:1.45,z:10},r:.2,zone:'body'},
 {a:{x:.4,y:1.1,z:10},b:{x:1.25,y:1.1,z:10},r:.09,zone:'body'},
 {a:{x:0,y:1.6,z:10},b:{x:0,y:1.8,z:10},r:.13,zone:'head'},
 {a:{x:0,y:.1,z:10},b:{x:.8,y:.35,z:10},r:.10,zone:'body'}
];
assert.equal(posedPersonHit(volumes,rayStart,straight).zone,'body');
const behind={x:0,y:1.1,z:0},leg={x:.7,y:.32,z:0},headRay={x:0,y:1.72,z:0};
assert.equal(posedPersonHit(volumes,leg,straight).zone,'body');
assert.equal(posedPersonHit(volumes,headRay,straight).zone,'head');
assert.equal(posedPersonHit(volumes,{x:3,y:1,z:0},straight),null);
assert.equal(rayCapsule(rayStart,straight,volumes[1].a,volumes[1].b,.09).toFixed(2),'9.91');
const shield={x:0,y:0,z:7,hw:.7,hd:.25,h:1.5,rot:0};
assert.equal(rayCastBoxes([shield],rayStart,straight),null);
assert.ok(rayCastBoxes([shield],behind,straight).t<posedPersonHit(volumes,behind,straight).s);
const actor={role:'enemy',isTarget:true,hidden:true,hitVolumes:volumes};
assert.equal(findAllHits(rayStart,straight,null,0,[actor]).length,1);
assert.equal(findAllHits(rayStart,straight,null,0,[{...actor,hitVolumes:[]}]).length,0);

const {SNIPER_HABITS,splitSniperPatrols,rushArrived,SHOTGUN_RUSHER_HP,SHOTGUN_COOLDOWN}=await import('../src/engagement.js?v=sv105');
assert.equal(SHOTGUN_COOLDOWN,3.0);
const weaponKindOf=(id)=>{const w=id||'rifle_carbine';return w.startsWith('pistol')?{category:'pistol',id:w}:w.startsWith('sniper')?{category:'sniper',id:w}:{category:'assault',id:w};};
for(let seed=1;seed<=20;seed++)for(let si=0;si<10;si++)for(const w of makeStageContract(seed,si,'a').waves){
 if(w.mode!=='sniper')continue;
 assert.ok(!w.chars.some(c=>c.shotgunner),'no shotgun rusher in sniper sections');
 const armed=w.chars.filter(c=>c.isTarget&&(c.role==='enemy'||c.role==='sniper'));
 const kinds=new Set(armed.map(c=>c.rocketTrooper?'rocket':enemyWeaponKind(weaponKindOf(c.weapon))));
 if(armed.length>=4)assert.ok(kinds.size>=4,'sniper section fields a full enemy mix: '+[...kinds].sort().join(','));
}
// Regular rocket troopers: 3 HP and a seeded trooper in every non-vcop ground
// area; vcop and helicopter waves keep their own launchers.
for(let seed=1;seed<=20;seed++)for(let si=0;si<10;si++)for(const w of makeStageContract(seed,si,'a').waves){
 const rt=w.chars.filter(c=>c.rocketTrooper);
 if(w.mechanicalEncounter||w.airborne||w.scenario==='airstrike'||w.mode==='vcop'||(w.mode==='chase'&&(w.roadGunship||w.chars.some(c=>c.rocketChaseBoss)))){assert.equal(rt.length,0,'vcop / helicopter wave has no regular rocket troopers');continue;}
 assert.ok(rt.length>=1,'ground area has a rocket trooper: '+seed+'/'+si+'/'+w.mode);
 for(const c of rt){
  assert.equal(c.hp,w.mode==='sniper'?1:3,'rocket trooper HP matches mode');
  assert.equal(c.maxHp,c.hp);
  assert.equal(c.weapon,'rocket_arcade');
  assert.equal(c.name,'rocket trooper');
  assert.equal(c.role,'enemy');
 }
}
const {CONTRACT_LEAVE_TIME}=await import('../src/config.js?v=sv105');
assert.equal(CONTRACT_LEAVE_TIME,30,'contract escapes 30 seconds after first shot');
const gameSrc=readFileSync(new URL('../src/game.js',import.meta.url),'utf8');
assert.match(gameSrc,/if \(ch\?\.shotgunner\) return SHOTGUN_COOLDOWN;/);
assert.match(gameSrc,/drawDangerArrow\(g, lx, ly, R, ang, ch\.aimT, \{ w, h \},aimDisplaySpan\(ch\),rocketAim\(ch\)\);/);
assert.ok(!gameSrc.includes('function drawTargetMarker'));
assert.match(gameSrc,/ch\.markT>=\.65\)ch\.markRevealed=true/);
assert.match(gameSrc,/if\(S.contractLeaveT>0\)/);
assert.match(gameSrc,/if \(mode === 'sniper'\) continue;/);
assert.ok(!gameSrc.includes("if (!w || w.mode === 'sniper') return;"));
assert.match(gameSrc,/startContractFlee\(c\)/);
assert.ok(!gameSrc.includes("if (ch.role === 'contract' && ch.isTarget && !ch.down && !ch.escaped) startContractFlee(ch);"),'first shot no longer makes the contract flee');
assert.match(gameSrc,/if \(S\.wave && S\.wave\.mode === 'sniper' && ch && ch\.role !== 'sniper'[\s\S]{0,90}return 1 \+ Math\.random\(\) \* 4;/);
assert.match(gameSrc,/ch\.aimWait = 0;[\s\S]{0,90}ch\.aimT = ch\.aimAgain = Math\.min\(DANGER_LEAD, DANGER_LEAD\*\(habit\?\.fuse\|\|1\)\);/);
assert.match(gameSrc,/ch\.aimWait = \.15 \+ Math\.random\(\) \* \.65;[\s\S]{0,90}ch\.aimT = ch\.aimAgain = DANGER_LEAD;/);
const patrols=[{walk:'a',offset:0,off:-1.65,phase:.5,role:'enemy',isTarget:true,sniperHabit:'patrol'},
 {walk:'a',off:0,phase:1.7,role:'enemy',isTarget:true,sniperHabit:'cautious'},
 {walk:'a',off:1.65,phase:2.9,role:'sniper',isTarget:true,sniperHabit:'aggressive'}];
const patrolGroups={a:{axis:'x',min:-8,max:8,pos:0,dir:1,speed:1,lateral:.1}};
const old=patrols.map(c=>c.off);
splitSniperPatrols(patrols,patrolGroups);
assert.equal(new Set(patrols.map(c=>c.walk)).size,3);
for(let i=0;i<patrols.length;i++){
 const g=patrolGroups[patrols[i].walk];
 assert.equal(g.pos,old[i]);assert.ok(g.min<=g.pos&&g.max>=g.pos);
 if(i)assert.ok(patrolGroups[patrols[i-1].walk].max+.69<=g.min);
}
assert.equal(new Set(patrols.map(c=>patrolGroups[c.walk].speed)).size,3);
assert.equal(Object.keys(SNIPER_HABITS).length,5);
for(let seed=1;seed<=20;seed++)for(const w of makeStageContract(seed,0,'a').waves){
 const soldiers=w.chars.filter(c=>c.isTarget&&c.role!=='contract'&&!c.captor&&!c.bossBattle);
 if(w.mode==='sniper'&&soldiers.length>1)assert.ok(new Set(soldiers.map(c=>c.sniperHabit)).size>1);
 for(const c of w.chars.filter(c=>c.shotgunner))assert.equal(c.hp,SHOTGUN_RUSHER_HP);
}
const goal={x:0,y:0,z:-2.75};
assert.ok(!rushArrived({x:0,y:0,z:-3.1},goal));
assert.ok(rushArrived({x:0,y:0,z:-2.75},goal));
const rushCam={x:0,y:1.62,z:0},rushLook={x:0,y:1.35,z:-15};
const rushFrame=rushViews(rushCam,rushLook,1,1.35,.32,50,16/9);
const closer=rushDestinations(rushCam,rushFrame).find(p=>rushInFrame(rushFrame,{...p,y:0,height:1.8}));
assert.ok(Math.hypot(closer.x,closer.z)<4.35);
const {reportSamples,reportWav}=await import('../src/player-report.js?v=sv105');
for(const mode of ['rifle','pistol']){
 const samples=reportSamples(mode),wav=reportWav(samples),v=new DataView(wav);
 assert.equal(v.getUint32(24,true),44100);
 assert.equal(v.getUint32(40,true),samples.length*2);
 assert.ok(Math.max(...samples)>.4);
 assert.ok(samples.every(Number.isFinite));
 assert.ok(samples[0]===0);
}
const css=readFileSync(new URL('../style.css',import.meta.url),'utf8');
assert.match(css,/\.touch-only-controls #peek-btn, \.touch-only-controls #fire-btn \{ display:none !important;/);
console.log('POSED HIT VOLUMES, PERSONAL PATROLS, RUSHER HP, TOUCH UI AND AUDIO FALLBACK TESTS PASSED');
const {rappelProgress}=await import('../src/engagement.js?v=sv105');
assert.equal(rappelProgress(0),0);assert.equal(rappelProgress(1),1);
for(let i=0;i<100;i++)assert.ok(rappelProgress(i/100)<=rappelProgress((i+1)/100));
assert.ok(rappelProgress(.05)<.05&&rappelProgress(.95)>.95);
console.log('RAPPEL DESCENT CURVE TESTS PASSED');

// Pre-fit V5 clues must give way to the equipped Rocketbox body.
const {roster,shades}=await import('../src/roster58.js');
const fittedClue=(id,rocketbox=roster[id])=>describeAppearance({
  id,rocketbox,fullBody:true,hair58:shades[rocketbox],baseHair:shades[rocketbox],
  jacket:'purple',jacketHex:'#ff00ff',wardrobe:{body:'m_urban',outfit:'street'}
});
for(const model of new Set(Object.values(roster))){
  const clue=fittedClue('a',model);
  assert.equal(clue.gender,model.includes('Female')?'Woman':'Man',model);
  assert.match(clue.clothingHex,/^#[0-9a-f]{6}$/i,model);
  assert.notEqual(clue.clothingHex,'#ff00ff',model);
  assert.doesNotMatch(clue.label,/street jacket|undefined/,model);
}
assert.equal(fittedClue('a').garment,'black suit, red tie');
assert.equal(fittedClue('b').garment,'black suit, white blouse');
assert.equal(fittedClue('g').garment,'black suit, purple shirt');
assert.equal(fittedClue('a','Female_Party_01').garment,'white tank top, turquoise trim');
console.log('Fitted wardrobe clues and swatches passed');
