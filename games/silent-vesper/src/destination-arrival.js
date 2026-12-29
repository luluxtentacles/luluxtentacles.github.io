import {chaseRoadPose,CHASE_SPEED} from './chase-stage.js?v=sv107';
// Arrival geometry is part of the destination, not a disposable transition set.
import {STOREY,addressAt} from './city-blocks.js?v=sv176';
import {makeCityKit} from './city-kit.js?v=sv107';
import * as THREE from 'three';
import {vehicleMesh} from './asset-models.js?v=sv124';
import {createUrbanVehicle} from './vehicle-art.js?v=sv162';
import {finishEnvironment} from './scene-art.js?v=sv107';
import {sampleTransfer,transferKind,transferLabel,transferEndpoint,roundTransferPath} from './mission-transit.js?v=sv124';
import {railProgress,railTravelDuration,carStopProgress,pullAway,roadsideCarExitPlan} from './rail-motion.js?v=sv171';
import {planVcopPath} from './vcop-nav.js?v=sv149';
import {STAIR,buildStairwell,isContinuousClimb,clearStairwellVolume} from './stairwell.js?v=sv168';
import {nearestTrainSideExit} from './metro-line.js?v=sv176';
const arr=p=>[p.x,p.y,p.z];
const V=p=>new THREE.Vector3(...p);
const pathLength=points=>points.reduce((sum,p,i)=>sum+(i?V(p).distanceTo(V(points[i-1])):0),0);
const limit=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=limit(x);return x*x*(3-2*x);};
export function buildInsertionHelicopter(){
 const imported=vehicleMesh('light-helicopter',0x53636e,false);if(imported)return imported;
 const g=new THREE.Group(),body=new THREE.MeshStandardMaterial({color:0x53616a,metalness:.65,roughness:.38}),dark=new THREE.MeshStandardMaterial({color:0x17262e,metalness:.55,roughness:.3}),glass=new THREE.MeshStandardMaterial({color:0x274a5f,metalness:.45,roughness:.18}),light=new THREE.MeshBasicMaterial({color:0xff9054});
 const box=(w,h,d,x,y,z,m=body,p=g)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);p.add(o);return o;};
 const egg=(x,y,z,sx,sy,sz,m)=>{const o=new THREE.Mesh(new THREE.SphereGeometry(1,20,12),m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);g.add(o);return o;};
 egg(0,1.45,-1.29,1.06,.92,.94,body);egg(0,1.8,-1.36,.91,.59,.85,glass);
 egg(0,1.45,1.38,1.06,.90,.70,body);
 box(2.05,.16,1.85,0,.73,.05,dark);box(2.08,.24,1.9,0,2.25,.05,body);
 for(const x of [-1.02,1.02]){for(const z of [-.88,.92])box(.13,1.45,.18,x,1.47,z,body);box(.12,.14,1.7,x,.87,.06,dark);}
 box(1.65,.18,.50,0,.95,1.0,dark);box(1.65,.64,.18,0,1.28,1.29,dark);
 const tail=box(.44,.46,3.4,0,1.54,2.74);tail.rotation.x=-.085;
 box(.15,1.1,.76,0,1.84,4.02);box(1.55,.12,.52,0,1.66,3.53);
 for(const x of [-.92,.92]){box(.16,.19,3.65,x,.19,-.1,dark);for(const z of [-.9,.9])box(.13,.75,.13,x,.58,z,body);}
 box(.23,.54,.23,0,2.55,0,dark);const rotor=new THREE.Group();rotor.position.set(0,2.84,0);g.add(rotor);box(7.5,.055,.23,0,0,0,dark,rotor);box(.23,.055,7.5,0,0,0,dark,rotor);
 box(.12,.12,.12,-1.02,1.58,1.1,light);box(.12,.12,.12,1.02,1.58,1.1,light);
 g.userData.rotor=rotor;return g;
}
export function buildDestinationArrival(scene,from,to,oldCam,oldLook){
 const root=new THREE.Group();root.name='destination-arrival';scene.add(root);
 const target=arr(to.vantage.cam),look=arr(to.vantage.look),kind=transferKind(from,to),shared=kind==='linked-roof-landing';
 let [title,sub]=shared?['ROOFTOP RAPPEL','Descend from the hovering helicopter and clear the tower']:transferLabel(kind);
 const mat=(color)=>new THREE.MeshStandardMaterial({color,roughness:.78,metalness:.16});
 const floor=mat(0x4e555b),wall=mat(0x3a4a57),metal=mat(0x23333e),trim=mat(0x828d90);
 const glow=new THREE.MeshBasicMaterial({color:0xaedfe9});
 const box=(w,h,d,x,y,z,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);root.add(o);return o;};
 let points,heli=null,heliStart=null,heliEnd=null,car=null,lift=null,liftFloor=0,flightCabin=null;
 if(isContinuousClimb(from,to)){
   const r=to.arcadeLayout.rooms[0],e=r.entryDoor,cs=Math.cos(r.yaw),sn=Math.sin(r.yaw);
   // The head of the stairs is this area's entry door.
   root.position.set(e.x+sn*STAIR.length,r.floorY-STAIR.rise,e.z+cs*STAIR.length);root.rotation.y=r.yaw;root.updateMatrixWorld(true);
   const well=buildStairwell();root.add(well.group);
   const local=(x,y,z)=>root.localToWorld(new THREE.Vector3(x,y,z));
   const eye=target[1]-r.floorY,inside=local(0,STAIR.rise+eye,-STAIR.length-.9);
   const path=planVcopPath(to.arcadeLayout,{x:inside.x,y:r.floorY,z:inside.z},{x:target[0],y:r.floorY,z:target[2]});
   points=[...STAIR.route.slice(5).map(p=>local(p.x,p.y+STAIR.eye,-p.z).toArray()),
     inside.toArray(),...(path||[]).slice(1,-1).map(p=>[p.x,(p.y??r.floorY)+eye,p.z]),target];
   root.userData.exitLeaves=well.leaves;root.userData.gate=local(0,STAIR.rise+STAIR.eye,-STAIR.length).toArray();
   clearStairwellVolume(scene,root);
   return {root,points:roundTransferPath(points,.18),target,look,oldLook:arr(oldLook),kind,title,sub,dur:pathLength(points)/3,continuous:true};
 }
 if(to.roofLanding){
   const r=to.missionLayout.rooms[0],yaw=r.yaw,cs=Math.cos(yaw),sn=Math.sin(yaw);
   root.position.set(r.center.x,r.floorY,r.center.z);root.rotation.y=yaw;
   const local=(x,y,z)=>[r.center.x+x*cs+z*sn,r.floorY+y,r.center.z-x*sn+z*cs];
   root.updateMatrixWorld(true);
   // Rappel straight down to the player's stance behind the cover. The rope
   // sits on the stance instead of beside the pad, so landing no longer
   // slides the camera sideways/backwards into the cover afterwards.
   const stance=root.worldToLocal(V(target).clone());
   const pad=stance.z, ropeX=stance.x;
   title='ROOFTOP RAPPEL';sub='Descend the rope while the helicopter holds position';
   heli=buildInsertionHelicopter();root.add(heli);
   heliEnd=local(ropeX-1.35,9,pad);heliStart=heliEnd;
   const rope=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,1,10),metal);
   rope.position.set(ropeX,5,pad);rope.scale.y=10;root.add(rope);
   root.userData.rappelRope=rope;root.userData.transientAircraft=true;
   const top=local(ropeX,10.1,pad), bottom=local(ropeX,1.62,pad);
   points=[top,bottom,target];
   // arrivalPose reads four slots: top, bottom, sideways step, end. The
   // linked-roof helicopter orbits the SAME layout as this roof, so its
   // previous camera pose is prepended: the fly-in from orbit to hover over
   // the rope is one continuous move, no fade and no cut.
   root.userData.rappelPoints=[top,bottom,bottom,target];
   if(shared){points=[arr(oldCam),...points];heliStart=[oldCam.x-1.35*cs,oldCam.y-1.1,oldCam.z+1.35*sn];}
 }else if(to.airborne){
   // Already in the helicopter: hold its initial orbit vantage. The hand
   // over from the roof/street is a cut through the fade, not a climb.
   points=[target,target];
 }else if(to.mode==='vcop'&&to.arcadeLayout?.rooms?.[0]){
   const r=to.arcadeLayout.rooms[0],e=r.entryDoor,cs=Math.cos(r.yaw),sn=Math.sin(r.yaw);
   root.position.set(e.x,r.floorY,e.z);root.rotation.y=r.yaw;
   const local=(x,y,z)=>[e.x+x*cs+z*sn,r.floorY+y,e.z-x*sn+z*cs];
   if(to.arcadeLayout.train){title='NIGHT LINE';sub='Board the westbound train';}
   if(from?.arcadeLayout?.train){title='CENTRAL STATION';sub='Leave the platform via the concourse';}
   const carArrival=from?.mode==='chase',stairs=from?.mode==='sniper'&&!from?.airborne;
   const metro=to.location==='metro'&&r.enclosed&&!to.arcadeLayout.train;
   if(metro&&!from?.arcadeLayout?.train){
     title='CENTRAL STATION';sub='Step off the train and climb the stairs up to the street';
     const drop=STOREY,run=6.8;
     root.userData.floorPlan={base:r.floorY,floors:3,storey:STOREY,entrance:local(0,0,1)};
     root.userData.flightSteps=20;
     const kit=makeCityKit(52,'tower');
     const tunnel=new THREE.MeshBasicMaterial({color:0x04070c});
     // Street-level landing outside the destination door, then a stair down to
     // the platform.
     box(4.2,.24,2,0,-.12,1,floor);
     for(let i=0;i<20;i++){
       const top=-(i+1)*drop/20,h=top+drop;
       if(h>.05)box(4,h,.34,0,-drop+h/2,2+(i+.5)*.34,wall);
       box(4,.022,.049,0,top+.012,2.03+i*.34,trim);
     }
     // Enclosed underground hall: platform, track well, walls, ceiling and
     // tunnel mouths so the platform has a real backdrop instead of open sky.
     const yF=-drop,yC=yF+4.2,xL=-8.6,xR=10.4,xEdge=-3.3,xT=-5.4,z0=.6,z1=26;
     box(xR-xEdge,.22,z1-z0,(xR+xEdge)/2,yF-.11,(z0+z1)/2,floor);
     box(xEdge-xL,.2,z1-z0,(xL+xEdge)/2,yF-.72,(z0+z1)/2,metal);
     for(const x of [xT-.72,xT+.72])box(.09,.12,z1-z0,x,yF-.55,(z0+z1)/2,trim);
     for(let z=z0+.6;z<z1-.2;z+=.82)box(4.5,.07,.22,xT,yF-.6,z,wall);
     box(.2,.65,z1-z0,xEdge-.02,yF-.33,(z0+z1)/2,trim);
     box(.24,.03,z1-z0-.8,xEdge+.55,yF+.015,(z0+z1)/2,glow);
     for(let z=z0+.8;z<z1-.6;z+=.36)box(.26,.028,.12,xEdge+.55,yF+.03,z,glow);
     const yBot=yF-1.2,midH=(yBot+yC)/2,hallH=yC-yBot;
     box(.3,hallH,z1-z0+.6,xL-.15,midH,(z0+z1)/2,wall);
     box(.3,yC-yF,z1-z0+.6,xR+.15,(yF+yC)/2,(z0+z1)/2,wall);
     box(6.75,hallH,.3,-5.525,midH,.45,wall);
     box(8.55,hallH,.3,6.425,midH,.45,wall);
     box(xR+.3-xEdge,hallH,.3,(xEdge+xR+.3)/2,midH,z1+.15,wall);
     box(6.75,.25,26,-5.525,yC+.125,13.3,metal);
     box(8.55,.25,26,6.425,yC+.125,13.3,metal);
     box(4.3,.25,17.1,0,yC+.125,17.75,metal);
     box(5,.26,9.6,0,2.73,4.6,metal);
     // Dark mouth at the near end of the track; the far end opens into a real
     // tunnel so the westbound train can arrive out of it.
     box(5.2,4.2,.1,(xL+xEdge)/2,(yF+yC)/2,z0+.06,tunnel);
     const tunLen=20,tunC=(xL+xEdge)/2;
     box(xEdge-xL,.2,tunLen,tunC,yF-.72,z1+tunLen/2,metal);
     box(.18,hallH,tunLen,xL+.09,midH,z1+tunLen/2,tunnel);
     box(.18,hallH,tunLen,xEdge-.09,midH,z1+tunLen/2,tunnel);
     box(xEdge-xL,.18,tunLen,tunC,yC+.09,z1+tunLen/2,tunnel);
     box(xEdge-xL,hallH,.2,tunC,midH,z1+tunLen+.1,tunnel);
     // Stairwell side walls, handrails and wall lights.
     for(const side of [-1,1]){
       box(.3,drop+2.6,9.2,side*2.13,(2.6-drop)/2,4.6,wall);
       const rail=box(.09,.1,Math.hypot(run,drop),side*1.82,-drop/2+.95,5.4,glow);
       rail.rotation.x=Math.atan2(drop,run);
       for(let j=0;j<4;j++)box(.1,.5,.1,side*2.0,1.0+j*.62,1.6+j*1.6,glow);
     }
     box(4.3,.44,.16,0,2.28,9.2,metal);
     box(4.0,.36,.06,0,2.28,9.31,kit.marqueeMat('M  CENTRAL  ·  WAY OUT',0x76e4db,false));
     // Hall ceiling lights, columns and platform furniture.
     for(const z of [3.2,7.4,11.6,15.8,20,24.2]){
       box(5.6,.05,.24,3.2,yC-.025,z,glow);
       box(3.6,.05,.2,-5.95,yC-.025,z+2,glow);
     }
     for(const z of [7.5,12.5,17.5,22.5]){box(.42,yC-yF,.42,6.6,(yF+yC)/2,z,metal);box(.52,.12,.52,6.6,yF+.06,z,trim);}
     box(2.4,.2,.62,9.6,yF+.5,13.6,trim);
     box(4.6,.52,.07,5.4,yF+2.6,25.93,kit.marqueeMat('M  CENTRAL  ·  PLATFORM 2',0x76e4db,false));
     box(.07,.52,3.6,xL+.05,yF+2.5,19.0,kit.marqueeMat('LINE 02  ·  WESTBOUND',0xb8e0e5,false));
     for(const z of [7,15,22]){const l=new THREE.PointLight(0xcfe9f5,15,24,2);l.position.set(2.2,yC-.45,z);root.add(l);}
     // The westbound train brakes in beside the platform out of the tunnel.
     const train=new THREE.Group();train.position.set(xT,yF-.62,14.8);root.add(train);
     for(const cz of [-4.75,4.75]){
       const car_=new THREE.Group();car_.position.set(0,0,cz);train.add(car_);
       const tb=(w,h,d,x,y,z,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);car_.add(o);return o;};
       tb(2.62,2.9,9.05,0,1.68,0,metal);tb(2.5,.22,8.8,0,3.2,0,trim);
       tb(1.05,.34,8.2,0,.55,0,wall);
       for(const z of [-3.3,-1.65,0,1.65,3.3])tb(.06,.92,1.18,1.33,2.02,z,glow);
       for(const z of [-2.5,2.5]){tb(.08,2.0,1.15,1.34,1.42,z,trim);tb(.09,1.6,.1,1.36,1.42,z,glow);}
       tb(.06,.14,8.2,1.34,1.05,0,glow);
       for(const z of [-3.1,3.1])tb(2.3,.5,1.6,0,.14,z,wall);
       tb(.5,.34,.08,-1.34,.9,-4.5,glow);tb(.5,.34,.08,-1.34,.9,4.5,glow);
     }
     root.userData.rollingStock=train;train.userData.z0=35.8;train.userData.z1=14.8;train.position.z=train.userData.z1;
     points=[local(-1.4,1.62-drop,14.6),local(0,1.62-drop,9.5),local(0,1.62,2),local(0,1.62,-.9),target];
   }else if(to.arcadeLayout.train){
     // Board via the lit end vestibule, across an actual platform edge.
     box(18,.22,7,0,-.11,3.5,floor);
     box(18,.21,7,0,3.56,3.5,wall);
     box(18,3.6,.24,0,1.8,7,wall);
     for(const s of [-1,1]){
       box(7.8,3.2,.18,s*5.06,1.6,.12,metal);
       box(7.5,.16,.05,s*5.06,1.06,.24,trim);
       for(const z of [1.3,4.65]){
         box(.55,3.5,.55,s*6,1.75,z,trim);
         box(7,.09,.22,s*4,3.38,z,glow);
       }
       for(const x of [2,4.5,7])box(1.84,1.25,.09,s*x,1.84,.24,wall);
       box(.24,3.55,7,s*9,1.75,3.5,wall);
     }
     for(let i=-30;i<=30;i++)box(.18,.02,.27,i*.28,.015,.65,glow);
     points=[local(-4.7,1.62,3.4),local(-1.45,1.62,3.1),local(-.25,1.62,2),local(0,1.62,.65),local(0,1.62,-.72),target];
   }else if(carArrival){
     if(r.enclosed){
       for(const side of [-1,1]){
         box(.22,3.3,5.9,side*2.25,1.65,2.95,wall);
         box(.09,.075,5.7,side*2.11,.72,2.95,glow);
         for(const z of [.6,3.1,5.7])box(.17,3.1,.18,side*2.09,1.55,z,metal);
       }
       box(4.7,.2,6,0,3.22,3,metal);
       for(const z of [1.5,4.5])box(1.35,.08,.35,0,3.06,z,glow);
     }
     box(15,.20,15,0,-.12,7.5,floor);
     box(4,.18,6,0,-.04,3.03,trim);
     for(const x of [-3.4,3.4]){box(.42,3.25,.42,x,1.625,2,metal);box(4,.25,2.4,x,3.2,1.3,wall);}
     car=createUrbanVehicle({color:0x465765,kind:'sedan',player:true});car.position.set(3.6,0,7.7);car.rotation.y=Math.PI/2;root.add(car);
     points=[local(1.5,1.62,5.3),local(0,1.62,3.5),local(0,1.62,-.9),target];
   }else if(stairs&&(to.arrivalKind==='elevator'||['office','clinic','foodhall','theatre'].includes(r.theme||to.arcadeLayout.theme))){
     title='SERVICE ELEVATOR';sub='Descend to the next floor and exit the lift';
     lift=new THREE.Group();lift.position.set(0,3.6,4.5);root.add(lift);liftFloor=r.floorY;
     const panel=(w,h,d,x,y,z,m)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);mesh.position.set(x,y,z);lift.add(mesh);};
     panel(3.35,.18,2.75,0,-.09,0,floor);panel(3.35,.18,2.75,0,2.8,0,metal);
     for(const x of [-1.62,1.62])panel(.16,2.8,2.75,x,1.4,0,wall);
     panel(3.35,2.8,.18,0,1.4,1.37,wall);panel(2.8,.06,.16,0,2.69,0,glow);
     panel(.22,.8,.06,1.28,1.3,1.23,trim);
     for(const x of [-2,2])box(.25,7,3.3,x,3.3,4.5,metal);
     box(4,.2,3.4,0,-.12,1.7,floor);
     points=[local(0,5.22,4.5),local(0,1.62,4.5),local(0,1.62,2.1),local(0,1.62,-.9),target];
   }else if(stairs){
     const n=20,run=6.8,rise=3.4;
     box(4.5,.2,2,0,-.12,.99,floor);
     for(let i=0;i<n;i++){const h=(i+1)*rise/n;box(3.6,h,run/n,0,h/2,2+(i+.5)*run/n,floor);}
     box(4.1,.22,2.4,0,rise-.11,10,trim);
     for(const x of [-2.03,2.03]){box(.24,6.2,11.2,x,2.7,5.6,wall);let rail=box(.07,.08,Math.hypot(run,rise),x*.86,.94+rise/2,2+run/2,trim);rail.rotation.x=-Math.atan2(rise,run);}
     box(4.5,.23,7.8,0,6,7,wall);
     points=[local(0,rise+1.62,10),local(0,rise+1.62,8.8),local(0,1.62,2),local(0,1.62,-.9),target];
   }else if(!r.enclosed||kind==='building-entry'||kind==='heli-inside'){
     if(r.enclosed){
       const kit=makeCityKit(39,'tower');
       const plan=root.userData.floorPlan={base:r.floorY,floors:5,storey:STOREY,entrance:local(0,0,0)};
       // Split the frontage around the real doorway, including a visible lobby.
       for(const side of [-1,1]){
         box(9,STOREY*5,.45,side*6.25,STOREY*2.5,.35,wall);
         box(.21,3.3,.67,side*1.62,1.65,.5,metal);
         box(.09,2.65,.1,side*1.54,1.36,.88,glow);
       }
       box(3.52,STOREY*4,.45,0,STOREY*3,.35,wall);
       box(3.46,.57,.13,0,3.01,.76,kit.marqueeMat(addressAt(plan,r.floorY)+' / MERIDIAN',0xffdaa1,false));
     }
     box(14,.22,10,2,-.14,5,floor);
     box(8,.04,2.4,3,-.005,5.5,trim);
     if(!r.enclosed)box(6.8,3.6,3.2,5.7,1.8,1.7,wall);
     box(.18,2.7,.18,2.5,1.35,3.4,metal);box(.18,2.7,.18,-2.5,1.35,3.4,metal);
     box(5.3,.19,2.7,0,2.75,2.1,metal);
     points=[local(0,1.62,5.5),local(0,1.62,2.8),local(0,1.62,-.9),target];
   }else{
     box(4.7,.22,7.8,0,-.12,3.9,floor);
     if(r.enclosed){for(const x of [-2.38,2.38])box(.2,3.2,7.8,x,1.6,3.9,wall);box(4.9,.2,7.8,0,3.25,3.9,wall);box(.22,.07,1.2,0,3.1,3.5,glow);}
     points=[local(0,1.62,6.2),local(0,1.62,1.6),local(0,1.62,-.9),target];
   }
   // Open, framed doorway aligned with the generated room entrance.
   if(r.enclosed){for(const side of [-1,1])box(.15,2.55,.26,side*1.22,1.275,.14,trim);box(2.59,.18,.26,0,2.56,.14,trim);}
 }else if(to.mechanicalEncounter&&to.mode==='vcop'){
   // Ground arena: approach on its actual pavement behind the combat camera.
   const dx=look[0]-target[0],dz=look[2]-target[2],m=Math.hypot(dx,dz)||1;
   points=[[target[0]-dx/m*7,target[1],target[2]-dz/m*7],[target[0]-dx/m*3,target[1],target[2]-dz/m*3],target];
 }else if(to.mode==='chase'){
   // The camera boards the actual back seat on the active road.
   points=kind==='car-continuation'?[target,target]:[[target[0]+3.4,target[1]+.35,target[2]+.5],[target[0]+1.55,target[1]+.16,target[2]+.08],target];
 }else{
   const dx=look[0]-target[0],dz=look[2]-target[2],mag=Math.hypot(dx,dz)||1;
   const fx=dx/mag,fz=dz/mag;
   root.position.set(target[0],target[1]-1.62,target[2]);root.rotation.y=Math.atan2(-fx,-fz);
   const local=(x,y,z)=>[target[0]+x*(-fz)-z*fx,target[1]-1.62+y,target[2]+x*fx-z*fz];
   // Keep the approach short and supported; the existing destination facade
   // and sniper nest remain visible instead of replacing them with another set.
   box(3.0,.20,4.5,0,-.10,2.8,floor);
   for(const x of [-1.48,1.48]){box(.08,.08,4.5,x,.95,2.8,trim);for(const z of [1,2.7,4.8])box(.07,.95,.07,x,.47,z,metal);}
   points=[local(0,1.62,4.2),local(0,1.62,2.2),target];
   root.userData.nestArrival=true; // let the fade-in clear before the vantage
 }
 finishEnvironment(root);
 return {root,boarding:!to.airborne&&to.mode==="chase"&&kind!=="car-continuation",rollingStock:root.userData.rollingStock||null,points:roundTransferPath(points,.18),target,look,shared,heli,heliStart,heliEnd,flightCabin,kind,title,sub,dur:to.roofLanding?5.6:to.airborne?.9:lift?4.4:heli?4.8:kind==='car-continuation'?1.1:to.mode==="chase"?4.8:root.userData.nestArrival?Math.max(1.9,railTravelDuration(pathLength(points),kind,kind.includes('stairs'))):root.userData.flightSteps?railTravelDuration(pathLength(points),kind,true):railTravelDuration(pathLength(points),kind,kind.includes('stairs')),oldLook:oldLook?arr(oldLook):look,car,lift,liftFloor};
}
export function arrivalPose(set,t){
 const stop=set.carStop,brake=stop?carStopProgress(t):null;
 if(set.rollingStock){
   const r=set.rollingStock, d=Math.max(0,Math.min(1,t/0.42)), e=1-Math.pow(1-d,3);
   r.position.z=r.userData.z1+(r.userData.z0-r.userData.z1)*(1-e);
 }
 if(stop){
   // The curb and the road use exactly the same signed travel distance.
   // Integrating the brake curve also removes frame-rate-dependent drift.
   const travel=set.dur*.24,elapsed=travel*brake.distanceFraction;
   stop.clock=stop.startClock+elapsed;
   const remaining=CHASE_SPEED*(travel-elapsed);
   const z=stop.park[2],p=chaseRoadPose(z+(stop.forward?-remaining:remaining),stop.clock,0,stop.forward);
   const end=stop.finalPose??=chaseRoadPose(z,stop.startClock+travel,0,stop.forward);
   const yaw=p.yaw-end.yaw;
   set.root.rotation.y=yaw;
   set.root.position.set(p.x-end.x*Math.cos(yaw)-end.z*Math.sin(yaw),0,p.z+end.x*Math.sin(yaw)-end.z*Math.cos(yaw));
 }
 const u=limit(t),p=set.continuous?(set.departure?u*u*(2-u):u+u*u-u*u*u):set.boarding?pullAway(t).board:railProgress(brake?brake.walk:t);
 let cam=brake&&t<=.48?V(stop.start).lerp(V(stop.park),brake.merge):V(sampleTransfer(set.points,p)),finalDir=V(set.look).sub(V(set.target)).normalize();
 let direction=V(sampleTransfer(set.points,Math.min(1,p+(stop?.22:.11)))).sub(V(sampleTransfer(set.points,Math.max(0,p-.05)))).normalize();
 if(direction.lengthSq()<.1)direction.copy(finalDir);
 if(set.continuous&&set.departure&&t>.85){direction.lerp(new THREE.Vector3(1,0,0).applyQuaternion(set.root.quaternion),smooth((t-.85)/.15)).normalize();}
 else if(stop&&t<.62){const first=V(set.oldLook).sub(V(stop.start)).normalize();direction.lerp(first,1-smooth((t-.39)/.23)).normalize();}
 else if((set.shared||set.departure)&&t<.2){const first=V(set.oldLook).sub(V(set.points[0])).normalize();direction.lerp(first,1-smooth(t/.2)).normalize();}
 if(set.root?.userData.transientAircraft){
   const [top,bottom,side,end]=set.root.userData.rappelPoints;
   const approach=set.shared?.32:0,dropEnd=.72;
   if(t<approach)cam=V(set.points[0]).lerp(V(top),smooth(t/approach));
   else if(t<dropEnd)cam=V(top).lerp(V(bottom),smooth((t-approach)/(dropEnd-approach)));
   else cam=V(sampleTransfer([bottom,side,end],smooth((t-dropEnd)/(1-dropEnd))));
   direction.copy(finalDir);
 }
 if(!set.departure)direction.lerp(finalDir,smooth((p-.86)/.14)).normalize();
 if(set.root?.userData.gate){
   const gap=cam.distanceTo(V(set.root.userData.gate));
   const open=smooth((5-gap)/3);
   for(const {leaf,side,axis="x"} of set.root.userData.exitLeaves)leaf.position[axis]=side*(.58+1.19*open);
 }
 if(set.parkedHeli?.userData.rotor)set.parkedHeli.userData.rotor.rotation.y=t*65;
 if(set.flightCabin){set.flightCabin.position.copy(cam).add(new THREE.Vector3(0,-1.62,0));set.flightCabin.rotation.y=Math.atan2(-direction.x,-direction.z)+Math.PI/2;set.flightCabin.userData.rotor.rotation.y=t*75;}
 if(set.lift)set.lift.position.y=Math.max(0,Math.min(3.6,cam.y-set.liftFloor-1.62));
 if(set.heli){
   const f=set.root.userData.transientAircraft?(set.shared?smooth(t/.32):1):smooth(t/.66),a=set.heliStart,b=set.heliEnd;
   set.heli.position.copy(set.root.worldToLocal(V(a.map((v,i)=>v+(b[i]-v)*f))));
   if(set.heli.userData.rotor)set.heli.userData.rotor.rotation.y=t*75;
   if(set.root.userData.transientAircraft){
     const leave=smooth((t-.73)/.27);
     set.heli.position.x-=leave*14;set.heli.position.y+=leave*8;
     const rope=set.root.userData.rappelRope;
     if(rope){rope.scale.y=Math.max(.02,10*(1-leave)*smooth((t-(set.shared?.27:0))/.08));rope.position.y=10-rope.scale.y*.5;rope.visible=t>=(set.shared?.27:0)&&leave<.99;}
     set.heli.visible=t<.995;
   }
 }
 if(set.boarding){
   cam.x+=pullAway(t).offset;
   cam.y-=.13*Math.sin(Math.PI*p);
 }
 return {cam,look:cam.clone().add(direction)};
}


// Leave from the ACTUAL final camera and the actual room's exit. The map swap
// occurs only behind the service portal / cabin cut, not on a camera swivel.
export function buildDeparture(scene,from,to,oldCam,oldLook,obstacles=[]){
 const root=new THREE.Group();root.name='mission-departure';scene.add(root); // mounted when built, before the rail
 const kind=transferKind(from,to);
 let [title,sub]=transferLabel(kind);
 // Captions name the place actually being crossed (not a generic corridor).
 {
   const trainFrom=!!from?.arcadeLayout?.train;
   if(trainFrom&&kind==='exit-side-street'){title='CENTRAL STATION';sub='Step onto the platform and up to the street';}
   else if(kind==='garage-exit'){title='GARAGE EXIT';sub='Take the stairs down to the parked car';}
   else if(kind==='arrival-roof'){title='ROOF ACCESS';sub='Through the lobby and lift to the roof door';}
   else if(kind==='doorway'&&from?.arcadeLayout&&to?.arcadeLayout){title='NEXT ROOM';sub='Step through into the adjoining office';}
   else if(kind==='roof-heli'&&!from?.roofExtraction){title='ROOF PICK-UP';sub='Board the waiting helicopter';}
   else if(kind==='roof-walk'){title='ROOF BRIDGE';sub='Cross up to the next roof';}
 }
 const a=arr(oldCam),f=oldLook.clone().sub(oldCam);f.y=0;if(f.lengthSq()<.01)f.set(0,0,-1);f.normalize();
 if(from.arcadeLayout?.newton&&to.arcadeLayout?.train){
   const points=[a,[-2.2,a[1],-38.5],[-7,a[1],-38.5]];
   root.userData.gate=points.at(-1);root.userData.trainBoard=true;root.userData.exitLeaves=[];
   return {root,points:roundTransferPath(points,.18),target:points.at(-1),look:[-9,a[1],-38.5],oldLook:arr(oldLook),departure:true,kind,title:'NS21 NEWTON',sub:'Board for Orchard',dur:railTravelDuration(pathLength(points),kind,false)};
 }
 const metal=new THREE.MeshStandardMaterial({color:0x34424c,roughness:.7,metalness:.35});
 const floor=new THREE.MeshStandardMaterial({color:0x555e63,roughness:.9});
 const lamp=new THREE.MeshBasicMaterial({color:0xf0ce95});
 const wall=new THREE.MeshStandardMaterial({color:0x3a4a57,roughness:.78,metalness:.16});
 const box=(w,h,d,x,y,z,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);root.add(o);return o;};
 let points,heli=null,heliStart=null,heliEnd=null,flightCabin=null,parkedHeli=null,carStop=null,dur=2.4;
 const blockedDeparture=()=>{
   root.removeFromParent();metal.dispose();floor.dispose();lamp.dispose();
   return {root:null,points:[a,a],target:a,look:arr(oldLook),oldLook:arr(oldLook),departure:true,kind,title,sub,dur:.85,routeBlocked:true};
 };
 if(isContinuousClimb(from,to)){
   const r=from.arcadeLayout.rooms.at(-1),side=r.portal&&!r.enclosed;
   const exit=r.exitInside,door=r.exitDoor,eye=oldCam.y-r.floorY;
   const path=planVcopPath(from.arcadeLayout,{x:oldCam.x,y:r.floorY,z:oldCam.z},{...exit,y:r.floorY},obstacles);
   if(path&&path.length){
     root.position.set(door.x,r.floorY,door.z);root.rotation.y=r.yaw;root.updateMatrixWorld(true);
     root.add(buildStairwell().group);
     const local=(y,z)=>root.localToWorld(new THREE.Vector3(0,y,z)).toArray();
     points=[a,...path.slice(1).map(p=>[p.x,(p.y??r.floorY)+eye,p.z]),...STAIR.route.slice(0,6).map(p=>root.localToWorld(new THREE.Vector3(p.x,p.y+STAIR.eye,-p.z)).toArray())];
     root.userData.exitLeaves=scene.userData.exitLeaves||[];root.userData.gate=local(STAIR.eye,0);
     clearStairwellVolume(scene,root);
     return {root,points:roundTransferPath(points,.18),target:points.at(-1),look:V(points.at(-1)).add(f).toArray(),oldLook:arr(oldLook),departure:true,kind,title,sub,dur:pathLength(points)/3,continuous:true};
   }
   return blockedDeparture();
 }
 if(from.roofExtraction&&to.airborne){
   const r=from.arcadeLayout.rooms.at(-1),eye=oldCam.y-r.floorY;
   root.position.set(r.center.x,r.floorY,r.center.z);root.rotation.y=r.yaw;root.updateMatrixWorld(true);
   const local=(x,y,z)=>root.localToWorld(new THREE.Vector3(x,y,z));
   // The pad is on the far side of the combat roof. Find the walkable route.
   const pad=local(0,0,-r.halfD+3.2),start={x:oldCam.x,y:r.floorY,z:oldCam.z};
   const path=planVcopPath(from.arcadeLayout,start,pad,obstacles);
   if(!path||!path.length)return blockedDeparture();
   const end=path.at(-1),roofPoint=new THREE.Vector3(end.x,r.floorY,end.z);
   const padLocal=root.worldToLocal(roofPoint.clone());
   points=[a,...(path||[start]).slice(1).map(p=>[p.x,(p.y??r.floorY)+eye,p.z]),[end.x,r.floorY+8.9,end.z]];
   parkedHeli=buildInsertionHelicopter();root.add(parkedHeli);
   parkedHeli.position.set(padLocal.x-1.4,8,padLocal.z);
   const rope=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,8.9,10),metal);
   rope.position.set(padLocal.x,4.45,padLocal.z);root.add(rope);
   dur=railTravelDuration(pathLength(points),kind,false)+1.8;
 }else if(from.mode==='vcop'&&from.arcadeLayout?.rooms?.length){
   // The train is left through its side platform door, not its nose/coupling.
   // Pick the carriage from the live camera so a three-car consist exits at
   // the carriage actually occupied by the player.
   if(from.arcadeLayout.train&&!to.arcadeLayout?.train){
     const selected=nearestTrainSideExit(from.arcadeLayout,{x:oldCam.x,z:oldCam.z});
     if(!selected)return blockedDeparture();
     const {room:r,portal}=selected,fy=r.floorY||0;
     const path=planVcopPath(from.arcadeLayout,{x:oldCam.x,y:fy,z:oldCam.z},{x:portal.inside.x,y:fy,z:portal.inside.z},obstacles);
     if(!path||!path.length)return blockedDeparture();
     const eye=oldCam.y-fy,at=p=>[p.x,fy+eye,p.z];
     points=[a,...path.slice(1).map(p=>[p.x,(p.y??fy)+eye,p.z])];
     for(const p of [portal.inside,portal.threshold,portal.end]){
       const next=at(p),last=points.at(-1);
       if(Math.hypot(next[0]-last[0],next[2]-last[2])>.04)points.push(next);
     }
     root.userData.gate=at(portal.end);
     root.userData.exitLeaves=[];
     title=to.arcadeLayout?.ascent?'NS22 ORCHARD':'CENTRAL STATION';
     sub=to.arcadeLayout?.ascent?'Exit for ION Orchard':'Leave the carriage through its side door, cross the platform and climb the stairs to street level';
     dur=railTravelDuration(pathLength(points),kind,false);
     return {root,points:roundTransferPath(points,.18),target:points.at(-1),look:V(points.at(-1)).add(f).toArray(),oldLook:arr(oldLook),departure:true,kind,title,sub,dur,gateWidth:portal.width||2.4,stationExit:true};
   }
   const r=from.arcadeLayout.rooms.at(-1),sidePortal=r.portal&&!r.enclosed;
   // The station platform boards the parked train through its nearest side
   // door at the platform-facing carriage face. The old end-wall exit walked
   // off the platform into a generic door, which read as entering a room.
   if(r.theme==='subway'&&to.arcadeLayout?.train&&!from.arcadeLayout?.train&&!sidePortal){
     const cs=Math.cos(r.yaw),sn=Math.sin(r.yaw);
     const lx=(x,z)=>({x:r.center.x+x*cs+z*sn,z:r.center.z-x*sn+z*cs});
     const dx=oldCam.x-r.center.x,dz=oldCam.z-r.center.z;
     const localZ=dx*sn+dz*cs;
     const hd=r.halfD||10.5,rh=r.walkHalfW||7.4;
     const doors=[];
     for(let z=-hd+2;z<hd-1.8;z+=3.8)doors.push(z+1.0);
     const doorZ=doors.length?doors.reduce((best,z)=>Math.abs(z-localZ)<Math.abs(best-localZ)?z:best,doors[0]):0;
     const stand=lx(rh-1.25,doorZ),face=lx(rh-.55,doorZ);
     const path=planVcopPath(from.arcadeLayout,{x:oldCam.x,y:r.floorY,z:oldCam.z},{x:stand.x,y:r.floorY,z:stand.z},obstacles);
     if(!path||!path.length)return blockedDeparture();
     const eye=oldCam.y-r.floorY;
     points=[a,...path.slice(1).map(p=>[p.x,(p.y??r.floorY)+eye,p.z]),[face.x,r.floorY+eye,face.z]];
     root.position.set(face.x,r.floorY,face.z);root.rotation.y=Math.atan2(cs,-sn);root.updateMatrixWorld(true);
     root.userData.exitLeaves=scene.userData.exitLeaves||[];
     root.userData.trainBoard=true;
     title='NIGHT LINE';sub='The westbound train pulls in; board through the side door';
     dur=railTravelDuration(pathLength(points),kind,false);
     return {root,points:roundTransferPath(points,.18),target:points.at(-1),look:V(points.at(-1)).add(f).toArray(),oldLook:arr(oldLook),departure:true,kind,title,sub,dur};
   }
   const exit=sidePortal?r.portal.inside:r.exitInside,door=sidePortal?r.portal.threshold:r.exitDoor,d=r.dirVec;
   const start={x:oldCam.x,y:r.floorY,z:oldCam.z};
   const path=planVcopPath(from.arcadeLayout,start,{...exit,y:r.floorY},obstacles);
   if(!path||!path.length)return blockedDeparture();
   const eye=oldCam.y-r.floorY;
   points=[a,...path.slice(1).map(p=>[p.x,(p.y??r.floorY)+eye,p.z]),
     [door.x,r.floorY+eye,door.z],sidePortal?[door.x+(r.portal.end.x-door.x)*.65,r.floorY+eye,door.z+(r.portal.end.z-door.z)*.65]:[door.x+d.x*1.9,r.floorY+eye,door.z+d.z*1.9]];
   if(path&&(r.enclosed||sidePortal)){
     root.position.set(door.x,r.floorY,door.z);root.rotation.y=r.yaw-(sidePortal?r.portal.side*Math.PI/2:0);root.updateMatrixWorld(true);
     const at=(x,y,t)=>root.localToWorld(new THREE.Vector3(x,eye+y,-t)).toArray();
     const rise=(from.arcadeLayout?.train&&!to.arcadeLayout?.train)||kind==='stairs-up'||kind==='tower-heli'||r.theme==='subway'&&kind==='exit-side-street'?3.06:kind==='garage-exit'?-1.7:0;
     const count=Math.round(Math.abs(rise)/.17),run=count*.32,end=4.55+run;
     // A lit landing either side of a real 17 cm flight. The camera follows
     // the tread slope and looks into the turn before reaching the landing.
     root.userData.exitLeaves=scene.userData.exitLeaves||[];
     root.userData.gate=at(0,0,sidePortal?2.27:3.36);
     if(sidePortal){
       box(3.6,.18,1.4,0,-.09,-2.9,floor);box(3.7,.21,1.4,0,3.28,-2.9,metal);
       for(const side of [-1,1])box(.18,3.3,1.4,side*1.75,1.65,-2.9,metal);
     }
     for(const {leaf,side,axis="x"} of root.userData.exitLeaves)leaf.position[axis]=side*.58;
     if(from.arcadeLayout.train||to.arcadeLayout?.train){
       const line=new THREE.MeshBasicMaterial({color:0x51dfbd});
       for(const side of [-1,1]){
         for(let j=0;j<6;j++)box(.05,.08,.85,side*1.72,2.52,-4-j,line);
         for(let i=0;i<3;i++)box(.12,2.85,.13,side*1.63,1.425,-4-i*.23,metal);
       }
     }
     box(3.6,.18,1,0,-.09,-4.05,floor);
     for(let i=0;i<count;i++){
       const top=(i+1)*rise/count;
       box(3.6,.19,.32,0,top-.095,-4.55-(i+.5)*.32,floor);
       box(3.56,.026,.042,0,top+.008,-4.58-i*.32,lamp);
     }
     for(const side of [-1,1]){
       box(.2,3.6+Math.abs(rise),run+1.15,side*1.84,1.8+rise/2,-4.03-run/2,metal);
       if(count){
         const rail=box(.08,.09,Math.hypot(run,rise),side*1.62,1+rise/2,-4.55-run/2,lamp);
         rail.rotation.x=Math.atan2(rise,run);
       }
     }
     box(3.9,.2,run+1.1,0,3.55+Math.max(0,rise),-4.05-run/2,metal);
     box(10,.18,4,3,rise-.09,-end-2,floor);
     box(10,.2,4,3,rise+3.55,-end-2,metal);
     box(10,3.6,.18,3,rise+1.8,-end-4,metal);
     box(.2,3.6,4,-1.91,rise+1.8,-end-2,metal);
     box(6.2,3.6,.18,4.9,rise+1.8,-end,metal);
     box(.2,3.6,4,8,rise+1.8,-end-2,metal);
     for(const x of [0,2,4,6]){box(.33,.08,2.7,x,rise+3.38,-end-2,lamp);box(.09,3.1,.08,x,rise+1.55,-end-3.86,floor);}
     box(8,.09,.06,2.1,rise+.62,-end-3.84,lamp);
     points.push(at(0,0,4.55));if(count)points.push(at(0,rise,end));
     points.push(at(.12,rise,end+1.28),at(.9,rise,end+1.94),at(4.3,rise,end+2));
     if(from.arcadeLayout.train){
       const teal=new THREE.MeshBasicMaterial({color:0x46cfbb});
       for(const side of [-1,1]){
         box(.35,1.02,1.46,side*1.22,rise+.51,-end-1.02,metal);
         box(.29,.04,1.22,side*1.22,rise+1.04,-end-1.02,teal);
       }
       for(let i=0;i<8;i++)box(.91,.18,.045,i-1,rise+2.5,-end-3.86,teal);
     }
     root.userData.flightSteps=count;
   }
   dur=railTravelDuration(pathLength(points),kind,false)+(root.userData.flightSteps||0)*.03;
 }else if(from.mode==='chase'&&!from.airborne){
   if(kind==='car-continuation'){points=[a,a];dur=1.1;}
   else{
     if(kind==='arrival-building'){
       // Park at the actual open side of the player's cabin. Screen-right is
       // derived from the live look vector, so both chase orientations leave
       // through their passenger door and continue forward along the pavement.
       const exitPlan=roadsideCarExitPlan(oldCam,f);
       const {park}=exitPlan;
       carStop={start:a,park,startClock:scene.userData.chaseClock||0,forward:!!from.forwardChase};
       points=exitPlan.points;
       root.userData.gate=exitPlan.entrance;
       title='BUILDING ENTRY';
       sub='Step out on the pavement and continue forward through the building entrance';
       // Only a pavement apron and wayfinding frame are authored here. The
       // destination's real facade and its actual door supply the building;
       // no oversized placeholder facade is placed over the traffic lane.
       const pavement=box(5.6,.14,14,exitPlan.pavementCenter[0],-.06,exitPlan.pavementCenter[2],floor);
       pavement.rotation.y=exitPlan.yaw;
       for(const side of [-1,1]){
         const edge=box(.13,.13,13.6,
           exitPlan.pavementCenter[0]+exitPlan.right.x*2.68,.025,
           exitPlan.pavementCenter[2]+exitPlan.right.z*2.68,lamp);
         edge.rotation.y=exitPlan.yaw;
       }
       const signPos=exitPlan.entrance;
       const sign=box(.12,.42,2.6,signPos[0],3.02,signPos[2],new THREE.MeshBasicMaterial({color:0xffd9a0,toneMapped:false}));
       sign.rotation.y=exitPlan.yaw;
       const postL=box(.12,2.8,.12,signPos[0]-exitPlan.forward.x*1.28,1.4,signPos[2]-exitPlan.forward.z*1.28,metal);
       const postR=box(.12,2.8,.12,signPos[0]+exitPlan.forward.x*1.28,1.4,signPos[2]+exitPlan.forward.z*1.28,metal);
       postL.rotation.y=postR.rotation.y=exitPlan.yaw;
       const glow=box(.08,.055,2.25,signPos[0],2.68,signPos[2],lamp);
       glow.rotation.y=exitPlan.yaw;
     }else{
       const park=[7.15,a[1],a[2]-1.1],x=park[0],z=park[2];
       carStop={start:a,park,startClock:scene.userData.chaseClock||0,forward:!!from.forwardChase};
       points=[park,[x+.65,a[1]+.08,z],[x+1.75,1.65,z],[x+2.85,1.65,z-.85],[x+2.85,1.65,z-3.9]];
       if(kind==='car-heli'||kind==='arrival-roof'){
         const center=x+2.85,frontZ=z-2.3;
         const kit=makeCityKit(83,'tower');
         box(11,.14,3.4,center,-.04,z-1.2,floor);
         for(const side of [-1,1]){
           const fw=side<0?.52:4.6;
           box(fw,13.6,.5,center+side*(1.42+fw/2),6.85,frontZ,kit.facade(side<0?kit.pickFacade(.55):kit.pickFacade(.5),fw,13.6));
           box(.24,3.2,5.4,center+side*1.46,1.6,z-5.0,wall);
           box(.08,.07,5.2,center+side*1.32,2.92,z-5.0,lamp);
           box(.24,2.9,.3,center+side*1.58,1.45,z-2.02,metal);
           box(.1,2.5,.1,center+side*1.42,1.3,z-1.9,lamp);
         }
         box(2.86,10.6,.5,center,8.3,frontZ,kit.facade(kit.pickFacade(.35),2.86,10.6));
         box(3.08,.34,.36,center,3.1,z-2.2,metal);
         box(4.2,.16,1.6,center,3.46,z-1.45,metal);
         box(3.6,.07,.16,center,3.36,z-.95,lamp);
         box(2.5,.1,.12,center,3.24,z-2.08,lamp);
         box(3.2,.55,.1,center,4.02,z-2.12,kit.marqueeMat(kind==='arrival-roof'?'ROOF ACCESS':'NIGHT ENTRY',0xffd9a0,false));
         box(3.08,.2,5.2,center,3.24,z-5.0,metal);
         box(3.2,.12,5.4,center,-.02,z-5.0,floor);
         box(2.2,.07,1.4,center,3.06,z-4.4,lamp);
         points.push([center,1.65,z-7.6]);
         box(1.65,.09,.5,center,3.12,z-3.8,lamp);
       }
     }
     dur=Math.max(4.2,railTravelDuration(pathLength(points),kind,!!root.userData.flightSteps)/.52);
   }
 }else if(from.airborne){
   points=[a,oldCam.clone().addScaledVector(f,2.0).add(new THREE.Vector3(0,.8,0)).toArray(),oldCam.clone().addScaledVector(f,8).add(new THREE.Vector3(0,2.1,0)).toArray()];
   // The view is already inside the first-person cabin.
 }else{
   root.position.set(a[0],a[1]-1.62,a[2]);root.rotation.y=Math.atan2(-f.x,-f.z);
   root.updateMatrixWorld(true);
   const local=(x,y,z)=>root.localToWorld(new THREE.Vector3(x,y,z)).toArray();
   if(kind==='roof-heli'&&!from.roofExtraction){
     // Rooftop pick-up AHEAD of the vantage (local -z is forward): a lit
     // landing strip with the waiting helicopter. The camera walks straight
     // up to the cabin door, then the departure fade cuts to the airborne
     // orbit - boarding is never a corridor into the sky.
     box(3.4,.18,10.4,0,-.1,-3.8,floor);
     box(.14,.9,.14,-1.6,.45,-.4,metal);box(.14,.9,.14,1.6,.45,-.4,metal);
     box(3.3,.03,.14,0,-.004,-1.2,lamp);box(3.3,.03,.14,0,-.004,-5.6,lamp);
     parkedHeli=buildInsertionHelicopter();root.add(parkedHeli);
     parkedHeli.position.set(1.35,-.12,-6.7);parkedHeli.rotation.y=Math.PI/2;
     points=[a,local(0,1.62,-2.3),local(.7,1.62,-3.6),local(1.35,1.62,-4.9)];
     dur=Math.max(1.3,railTravelDuration(pathLength(points),kind,false));
   }else{
     box(3.6,.20,5.2,0,-.1,3.0,floor);
     for(const x of [-1.78,1.78]){box(.08,1.0,.08,x,.5,1,metal);box(.08,.08,5.2,x,1,3,metal);}
     for(const x of [-1.40,1.40])box(.9,2.9,.22,x,1.45,5.6,metal);box(2.0,.48,.22,0,2.66,5.6,metal);box(.8,.08,.18,0,2.48,5.45,lamp);
     points=[a,local(0,1.62,2.5),local(0,1.62,4.8)];
     const rise=(from.arcadeLayout?.train&&!to.arcadeLayout?.train)||kind==='stairs-up'?3.06:0;
     box(3.6,.18,1,0,-.09,6,floor);
     if(rise)for(let i=0;i<18;i++)box(3.4,.18,.32,0,(i+1)*.17-.09,6.66+i*.32,floor);
     const length=rise?5.76:0;
     box(3.6,.2,3.6,0,rise-.1,8.3+length,floor);
     for(const side of [-1,1])box(.16,3.4+rise,4.5+length,side*1.72,1.7+rise/2,7.85+length/2,metal);
     box(3.6,.18,4.5+length,0,3.4+rise,7.85+length/2,metal);
     box(1.6,.06,.55,0,3.22+rise,8+length,lamp);
     points.push(local(0,1.62,6.5),local(0,1.62+rise,8.6+length));
     dur=railTravelDuration(pathLength(points),kind,!!rise);
   }
 }
 root.updateMatrixWorld(true);finishEnvironment(root);
 const end=V(points.at(-1)),prev=V(points.at(-2)||points.at(-1)),finalDir=end.clone().sub(prev).normalize();
 return {root,points:roundTransferPath(points,.18),target:points.at(-1),look:end.add(finalDir).toArray(),oldLook:arr(oldLook),departure:true,kind,title,sub,dur,flightCabin,parkedHeli,carStop,gateWidth:kind==='arrival-building'?2.8:undefined};
}
