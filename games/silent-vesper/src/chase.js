import {fleetVehicle,armourMount} from './sg-cars.js?v=drive1';
import {solveArm} from './weapons.js?v=sv108';
import {pullAway} from './rail-motion.js?v=sv108';
import {rocketCanEnter} from './npc-behaviour.js?v=sv107';
import {ROCKET_TROOPER_HP} from './enemy-armour.js?v=sv107';
// Pursuit vehicles: original modular mesh, exact wheel and driver volumes.
import * as THREE from 'three';
import {chasePeekFuse,releaseAimSlot} from './aim-budget.js?v=sv107';
import {clamp} from './config.js?v=sv176';
import {createUrbanVehicle,mountConvoyGun} from './vehicle-art.js?v=sv162';
import {createPersonRig,setAnim} from './characters.js?v=sv120';
import {initChaseDurability,chaseDurability,convoyRetreatOffset,CONVOY_PHASES} from './chase-damage.js?v=sv107';
import {chaseRoadPose} from './chase-stage.js?v=sv170';
export function loadChaseModel(){return Promise.resolve();}
export function seatDriver(vehicle,driver){
 const {root,bones,mixer}=driver;
 mixer.stopAllAction();driver.animName=null;
 setAnim(driver,'SitDown',{freeze:true});mixer.update(0);
 root.rotation.y=Math.PI;root.position.set(0,0,0);root.updateMatrixWorld(true);
 const seat=vehicle.userData.driverSeat,hip=bones.pelvis||bones.hips;
 if(hip){
   const pelvis=hip.getWorldPosition(new THREE.Vector3());
   const head=bones.head?.getWorldPosition(new THREE.Vector3());
   const anchor=vehicle.userData.driverHip;
   const scale=head?clamp((seat.y-anchor.y)/Math.max(.1,head.y-pelvis.y),.60,1):1;
   root.scale.multiplyScalar(scale);
   root.position.copy(anchor).sub(pelvis.multiplyScalar(scale));
 }else if(bones.head)root.position.copy(seat).sub(bones.head.getWorldPosition(new THREE.Vector3()));
 // Pose the wrists before parenting so every target is vehicle-local.
 root.updateMatrixWorld(true);
 const wheel=vehicle.getObjectByName('steering_wheel');
 const center=wheel?vehicle.worldToLocal(wheel.getWorldPosition(new THREE.Vector3())):
   new THREE.Vector3(-.40,1.02+vehicle.userData.driverHip.y-.88,-.67);
 for(const side of ['l','r']){
   const sign=side==='l'?-1:1;
   const grip=center.clone().add(new THREE.Vector3(sign*.125,.07,.045));
   solveArm(bones['upperarm_'+side],bones['lowerarm_'+side],bones['hand_'+side],grip,new THREE.Vector3(sign*.5,-1,0));
 }
 vehicle.add(root);vehicle.userData.driver=driver;
}
export function buildChaseCar(ch,parent,sg=false){
 const colors=[0x285d70,0x6e3339,0x74674b,0x46555b,0x35374d,0x56665c,0x626975,0x392f41];
 const i=Number.parseInt(String(ch.id||'0').replace(/[^0-9]/g,''))||0;
 const g=sg?fleetVehicle(ch.gunTruck?{...ch,bossVehicle:true}:ch,colors[i%colors.length],i):createUrbanVehicle({color:colors[i%colors.length],variant:i,kind:ch.vehicleKind,frontOpen:!!ch.rocketBossVehicle});
 if(ch.gunTruck||ch.bossVehicle&&!ch.rocketBossVehicle)g.userData.mountedGun=mountConvoyGun(g);
 if(sg&&g.userData.mountedGun)armourMount(g.userData.mountedGun);
 const driver=createPersonRig(ch.cast,1.72,{armed:false});
 if(driver)seatDriver(g,driver);
 g.position.set(ch.x,ch.y||0,ch.z);g.rotation.y=ch.faceY??Math.PI;
 if(parent)parent.add(g);
 return g;
}
export function syncChaseCar(ch){
 if(!ch||!ch.carMesh)return;
 const g=ch.carMesh;g.position.set(ch.x,ch.y||0,ch.z);g.rotation.y=ch.faceY??Math.PI;g.updateMatrixWorld(true);
 ch.wheels=g.userData.wheels.map((w,i)=>{const p=w.pivot.getWorldPosition(new THREE.Vector3());return {x:p.x,y:p.y,z:p.z,index:i,hp:ch.wheelHp?.[i]??4,damaged:w.damaged,r:w.radius+.025};});
 const head=g.userData.driver?.bones.head;
 const p=head?head.getWorldPosition(new THREE.Vector3()):g.localToWorld(g.userData.driverSeat.clone());
 ch.driverHit={x:p.x,y:p.y,z:p.z,r:.25};ch.carBounds=g.userData.bounds;
}
export function damageChasePart(ch,hit){
 if(!ch.carMesh)return;
 const g=ch.carMesh;
 if(hit.zone==='wheel'){
  const wheels=ch.wheels||[];
  let best=wheels.find(w=>w.index===hit.wheelIndex)||null,dist=best?0:Infinity;
  if(!best)for(const w of wheels){const d=Math.hypot(w.x-hit.point.x,w.y-hit.point.y,w.z-hit.point.z);if(d<dist){best=w;dist=d;}}
  if(best){const w=g.userData.wheels[best.index];if(w){w.damaged=true;w.tyre.scale.set(...(g.userData.sgFleet?[1,.65,.65]:[.65,1,.65]));w.tyre.material=w.tyre.material.clone();w.tyre.material.color.setHex(0x272526);ch.crashSide=w.side;}}
 }else if(hit.zone==='driver'){
  ch.crashSide=(ch.x>=0?1:-1);
  const d=g.userData.driver;
  if(d)d.root.rotation.z=.45;
 }
}
// The same commander/vehicle persist across two retreats. Each phase's
// escorts are separately seeded; future phase targets remain off-screen.
export function beginConvoyRetreat(S,car){
 if(!car||car.chaseRetreating||S.convoyRetreat)return false;
 S.convoyRetreat={car,t:0,phase:S.chasePhase||0};
 car.chaseRetreating=true;
 for(const g of S.chars)if(g.carOwner===car.id&&!g.down){g.chaseRetreating=true;releaseAimSlot(g);g.aimWait=1;}
 return true;
}
function arriveConvoyPhase(S,car){
 S.chasePhase=Math.min(CONVOY_PHASES-1,(S.chasePhase||0)+1);S.chasePhaseT=0;S.lastChaseArrival=0;
 car.chaseRetreating=false;car.returnTime=0;car.carHp=car.carMaxHp;
 for(const g of S.chars)if(g.carOwner===car.id&&!g.down){
   if(g.mountedGunner||g.rocketChaseBoss)g.hp=g.maxHp;
   g.chaseRetreating=false;g.aimWait=2.9;g.aimT=chasePeekFuse(g);g.chaseAimSpan=g.aimT;
 }
 S.convoyRetreat=null;
 S.banner={text:'CONVOY PHASE '+(S.chasePhase+1)+' / '+CONVOY_PHASES,sub:(car.rocketBossVehicle?'Rocket':'Gunner')+' commander regrouping '+(S.wave.forwardChase?'ahead':'behind us'),t:0,life:2.2,kind:'bad'};
}
export function stepChase(S, dt, inView=()=>false) {
  if (!S || !S.wave || S.wave.mode !== 'chase' || !S.chars) return;
  const elapsed=S.chaseElapsed??S.waveT??0;
  S.chasePhaseT=(S.chasePhaseT||0)+dt;
  const phase=S.chasePhase||0,forward=!!S.wave.forwardChase;
  const active=S.chars.filter(c=>c.car&&!c.down&&!c.pendingChase&&!c.chaseRetreating).length;
  const reserve=S.chars.find(c=>c.car&&!c.down&&c.pendingChase&&c.chasePhaseGroup===phase&&S.chars.filter(g=>g.carOwner===c.id).every(g=>rocketCanEnter(S.chars,g)));
  if(S.boardingTime==null&&reserve&&(active<2||S.chasePhaseT>=reserve.chaseDelay)&&(!S.lastChaseArrival||elapsed-S.lastChaseArrival>2.0)){
    // Check the actual bend and projected car volume before releasing the crew.
    if(!S.wave.airborne){
      const desired=reserve.chaseLane;
      const available=[desired,-5,5,0].find(x=>!S.chars.some(o=>o.car&&!o.down&&!o.pendingChase&&!o.escaped&&
        Math.abs(o.chaseZ-reserve.chaseZ)<9&&[o.chaseLane,o.change?.to].some(v=>Math.abs(x-v)<3.4)));
      if(available!=null)reserve.chaseLane=available;
    }
    const lane=(Math.sign(reserve.chaseLane)||1)*5.6;
    const road=S.wave.sgFlight&&window.sgLane?window.sgLane:chaseRoadPose;
    const start=S.wave.airConvoy?48:(S.baseCam?.z??24)+12;
    if(!inView(road(start,elapsed,lane,forward))){
    S.lastChaseArrival=elapsed;reserve.pendingChase=false;reserve.hidden=false;reserve.carMesh.visible=true;
    reserve.arrivalT=0;reserve.chaseT=0;
    reserve.mergeLane=lane;
    for(const g of S.chars)if(g.carOwner===reserve.id){g.pendingChase=false;g.hidden=true;g.gunCycleT=0;g.aimWait=3;}
    }
  }
  if(S.convoyRetreat){
    const r=S.convoyRetreat;r.t+=dt;
    if(r.t>=3.4){
      // Stay in the distance while the escorts catch up.
      if(!S.chars.some(c=>c.car&&!c.bossVehicle&&!c.down&&c.chasePhaseGroup===phase))arriveConvoyPhase(S,r.car);
    }
  }
  for (const ch of S.chars) {
    if (!ch.car || ch.down || ch.escaped || ch.pendingChase) continue;
    ch.chaseT=(ch.chaseT||0)+dt;
    const t=ch.chaseT;
    const sway=Math.sin(t*(ch.chaseWob||.55)+(ch.chasePhase||0))*.7;
    let z=(ch.chaseZ||-10)+Math.sin(t*.42+(ch.chasePhase||0)*.7)*1.6;
    if(S.boardingTime!=null)z-=pullAway(S.boardingTime).gap;
    if(ch.chaseRetreating)z-=convoyRetreatOffset(S.convoyRetreat?.t||0);
    else if(ch.returnTime!=null){
      z-=convoyRetreatOffset(3.4-ch.returnTime);
      ch.returnTime+=dt;
      if(ch.returnTime>3.4)ch.returnTime=null;
    }
    let merge=0;
    if(ch.arrivalT!=null&&!ch.chaseRetreating){
      ch.arrivalT+=dt;
      const k=Math.min(1,ch.arrivalT/4.6);
      // Approach from behind the camera in the passing lane, then merge.
      const start=(S.wave.airConvoy?48:(S.baseCam?.z??24)+12);
      z+=(start-z)*(1-k)**2;
      const u=clamp((k-.38)/.62,0,1);
      merge=1-u*u*(3-2*u);
      if(k>=1)ch.arrivalT=null;
    }
    // Reserve the whole merge corridor so two cars cannot exchange lanes through one another.
    let lane=ch.chaseLane||0,steer=0;
    if(!S.wave.airborne&&!merge&&!ch.chaseRetreating){
      ch.nextMerge??=t+2+Math.random()*3;
      if(t>=ch.nextMerge){
        ch.nextMerge=t+4+Math.random()*4;
        const open=[-5,0,5].filter(x=>Math.abs(x-lane)>2&&Math.abs(x-lane)<7&&
          !S.chars.some(o=>o!==ch&&o.car&&!o.down&&!o.pendingChase&&!o.escaped&&
            Math.abs((o.roadParamZ??o.chaseZ)-z)<9&&
            [o.roadLane,o.change?.to,o.chaseLane].some(v=>v>=Math.min(x,lane)-3.4&&v<=Math.max(x,lane)+3.4)));
        if(open.length)ch.change={start:t,to:open[Math.floor(Math.random()*open.length)]};
      }
      if(ch.change){
        const k=Math.min(1,(t-ch.change.start)/2.1);
        steer=(S.wave.forwardChase?-1:1)*(ch.change.to-lane)*.023*Math.sin(k*Math.PI);
        lane+=(ch.change.to-lane)*k*k*(3-2*k);
        if(k===1){ch.chaseLane=lane;ch.change=null;}
      }
    }
    ch.roadParamZ=z;ch.roadLane=clamp(lane+sway*.35,-7.2,7.2);
    if(merge)ch.roadLane+=(ch.mergeLane-ch.roadLane)*merge;
    const pose=S.wave.sgFlight&&window.sgLane?window.sgLane(z,elapsed,ch.roadLane):chaseRoadPose(z,elapsed,ch.roadLane,!!S.wave.forwardChase),yaw=pose.yaw;
    ch.x=pose.x;
    ch.z=pose.z;ch.y=(Number.isFinite(ch.baseY)?ch.baseY:0)+(pose.y||0);ch.faceY=(S.wave.forwardChase?0:Math.PI)+yaw+steer+Math.cos(t*.65)*.025;
    syncChaseCar(ch);
    if(ch.carMesh)for(const w of ch.carMesh.userData.wheels){w.spin.rotation.x-=(S.wave.forwardChase?1:-1)*dt*26/w.radius;if(w.front)w.pivot.rotation.y=yaw*.4;}
  }
  // Each pursuit car carries a gunner who leans out of its window, aims on a
  // fresh clock and fires with the normal enemy rules, then ducks back in.
  const cars = new Map();
  for (const c of S.chars) if (c.car) cars.set(c.id, c);
  for (const g of S.chars) {
    if (!g.carGunner || g.escaped || g.pendingChase) continue;
    const side = g.rocketChaseBoss?1:g.gunnerSide >= 0 ? 1 : -1;
    if (g.down) {
      // Dead crew leave the car behind: drop onto the road once, then stay put.
      if (!g.detached) {
        g.detached = true;
        g.hidden = false;
        g.x += side * 0.4; g.z += 0.3; g.y = 0.05;
        if (g.rig) {
          g.rig.root.visible = true;
          g.rig.root.position.set(g.x, g.y, g.z);
        }
      }
      continue;
    }
    const car = cars.get(g.carOwner);
    if (!car) continue;
    if (car.down) {
      // Fallback for any wreck path that skipped resolveShot's crew cleanup.
      g.down = true; g.dying = false; g.hidden = false; g.detached = true; g.kick = 1;
      g.x = car.x + side * 0.62; g.y = 0.05; g.z = car.z + 0.55;
      if (g.rig) { g.rig.root.visible = true; g.rig.root.position.set(g.x, g.y, g.z); }
      S.targetsDown = Math.min(S.targetsTotal || 0, (S.targetsDown || 0) + 1);
      continue;
    }
    if(g.mountedGunner&&car.carMesh.userData.mountedGun){
      const gun=car.carMesh.userData.mountedGun;
      const local=car.carMesh.worldToLocal(new THREE.Vector3(S.baseCam.x,S.baseCam.y,S.baseCam.z));
      gun.mount.rotation.y=Math.atan2(local.x-gun.mount.position.x,local.z-gun.mount.position.z);
      const wp=car.carMesh.localToWorld(new THREE.Vector3(0,.92,1.18));
      g.x=wp.x;g.y=wp.y;g.z=wp.z;g.faceY=Math.atan2(S.baseCam.x-g.x,S.baseCam.z-g.z);
      g.mountedMuzzle=gun.muzzle.getWorldPosition(new THREE.Vector3());
      if(g.hidden){g.aimT=chasePeekFuse(g);g.chaseAimSpan=g.aimT;g.aimWait=0;}
      g.hidden=false;if(g.rig){g.rig.root.visible=true;g.rig.root.position.set(g.x,g.y,g.z);}
      continue;
    }
    g.chaseT = (g.chaseT || 0) + dt;
    // A granted aim keeps the shooter leaned outside until the doubled
    // fuse completes or a hit interrupts it. Idle/queued crew keep cycling.
    const holdingAim=!!g.aimSlot&&!g.hidden&&!(g.aimWait>0)&&g.aimT>0&&!(g.duckT>0);
    if(!holdingAim)g.gunCycleT = (g.gunCycleT || 0) + dt;
    if(g.rocketChaseBoss)g.duckT=Math.max(0,(g.duckT||0)-dt);
    else if (g.duckT > 0) {
      g.duckT = Math.max(0, g.duckT - dt);
      g.hidden = true;
      g.gunLean = clamp((g.gunLean || 0) - dt * 8, 0, 1);
      g.x = car.x + side * (0.2 + 0.68 * g.gunLean);
      g.y = car.y + Math.max(.22,(car.carBounds?.hi||.88)-.66); g.z = car.z + 0.12;
      if (g.rig) g.rig.root.visible = false;
      if (g.duckT > 0) continue;
    }
    const period = 4.8 + ((g.chasePhase || 0) % 1) * 1.2;
    const cyc = ((g.gunCycleT + (g.chasePhase || 0) * 0.7) % period) / period;
    const wantOut = g.rocketChaseBoss?g.duckT<=0:holdingAim || (cyc > 0.26 && cyc < 0.9);
    if (wantOut && g.hidden) {
      g.hidden = false;
      // Fresh random re-aim delay after every duck or previous shot.
      g.aimT=chasePeekFuse(g);g.chaseAimSpan=g.aimT;
      // Preserve a post-shot recovery clock through window cycling.
    } else if (!wantOut && !g.hidden) {
      g.hidden = true;releaseAimSlot(g);
    }
    g.gunLean = clamp((g.gunLean || 0) + ((wantOut ? 1 : 0) - (g.gunLean || 0)) * Math.min(1, dt * 7), 0, 1);
    const profile=car.carMesh.userData.profile;
    const seat=car.carMesh.userData.driverSeat;
    const seatWidth=g.rocketChaseBoss?Math.abs(seat?.x??-.39)+.13*g.gunLean:Math.min(.53,(profile?.width||.9)*.58);
    const seatHeight=(profile?.belt||.88)-.09;
    g.seatAnchor=car.carMesh.localToWorld(new THREE.Vector3(side*seatWidth,seatHeight,g.rocketChaseBoss?(seat?.z??-.48):.56));
    g.seatYaw=car.faceY+Math.PI;g.seatTilt=side*(.08+(g.rocketChaseBoss?.64:.66)*g.gunLean);
    g.x=g.seatAnchor.x;g.y=Math.max(0,g.seatAnchor.y-.56);g.z=g.seatAnchor.z;
    g.faceY = Math.atan2(S.baseCam.x-g.x,S.baseCam.z-g.z);
    if (g.rig) {
      g.rig.root.position.set(g.x, g.y, g.z);
      // Facial yaw is set by the character animation/aim pass.
      g.rig.root.visible = !!g.rocketChaseBoss || wantOut && !g.hidden;
    }
  }
}

