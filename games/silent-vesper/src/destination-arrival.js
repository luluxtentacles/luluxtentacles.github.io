// Arrival geometry is part of the destination, not a disposable transition set.
import * as THREE from 'three';
import {createUrbanVehicle} from './vehicle-art.js?v=sv100';
import {finishEnvironment} from './scene-art.js?v=sv100';
import {sampleTransfer,transferKind,transferLabel} from './mission-transit.js?v=sv100';
const arr=p=>[p.x,p.y,p.z];
const V=p=>new THREE.Vector3(...p);
const limit=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=limit(x);return x*x*(3-2*x);};
export function buildInsertionHelicopter(){
 const g=new THREE.Group(),body=new THREE.MeshStandardMaterial({color:0x53616a,metalness:.65,roughness:.38}),dark=new THREE.MeshStandardMaterial({color:0x17262e,metalness:.55,roughness:.3}),glass=new THREE.MeshStandardMaterial({color:0x274a5f,metalness:.45,roughness:.18}),light=new THREE.MeshBasicMaterial({color:0xff9054});
 const box=(w,h,d,x,y,z,m=body,p=g)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);p.add(o);return o;};
 const egg=(x,y,z,sx,sy,sz,m)=>{const o=new THREE.Mesh(new THREE.SphereGeometry(1,20,12),m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);g.add(o);return o;};
 egg(0,1.45,0,1.06,.96,2.0,body);egg(0,1.62,-1.25,.91,.69,.86,glass);
 box(.17,.88,1.65,-1.04,1.49,.13,dark);box(.17,.88,1.65,1.04,1.49,.13,dark);
 const tail=box(.44,.46,3.4,0,1.54,2.74);tail.rotation.x=-.085;
 box(.15,1.1,.76,0,1.84,4.02);box(1.55,.12,.52,0,1.66,3.53);
 for(const x of [-.92,.92]){box(.16,.19,3.65,x,.19,-.1,dark);for(const z of [-.9,.9])box(.13,.75,.13,x,.58,z,body);}
 box(.23,.54,.23,0,2.55,0,dark);const rotor=new THREE.Group();rotor.position.set(0,2.84,0);g.add(rotor);box(7.5,.055,.23,0,0,0,dark,rotor);box(.23,.055,7.5,0,0,0,dark,rotor);
 box(.12,.12,.12,-1.02,1.58,1.1,light);box(.12,.12,.12,1.02,1.58,1.1,light);
 g.userData.rotor=rotor;return g;
}
export function buildDestinationArrival(scene,from,to,oldCam,oldLook){
 const root=new THREE.Group();root.name='destination-arrival';scene.add(root);
 const target=arr(to.vantage.cam),look=arr(to.vantage.look),kind=transferKind(from,to),shared=!!(from?.airborne&&from.linkedRoof===to.linkedRoof);
 let [title,sub]=shared?['ROOFTOP LANDING','Touch down at the cleared helipad and enter the tower']:to.airborne?['AIRBORNE INSERTION','Approach the tower and establish a firing orbit']:transferLabel(kind);
 const mat=(color)=>new THREE.MeshStandardMaterial({color,roughness:.78,metalness:.16});
 const floor=mat(0x4e555b),wall=mat(0x3a4a57),metal=mat(0x23333e),trim=mat(0x828d90);
 const glow=new THREE.MeshBasicMaterial({color:0xaedfe9});
 const box=(w,h,d,x,y,z,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);root.add(o);return o;};
 let points,heli=null,heliStart=null,heliEnd=null,car=null,lift=null,liftFloor=0;
 if(shared){
   const r=to.missionLayout.rooms[0],yaw=r.yaw,cs=Math.cos(yaw),sn=Math.sin(yaw);
   root.position.set(r.center.x,r.floorY,r.center.z);root.rotation.y=yaw;
   const local=(x,y,z)=>[r.center.x+x*cs+z*sn,r.floorY+y,r.center.z-x*sn+z*cs];
   const pad=r.halfD-4.3;
   heli=buildInsertionHelicopter();heli.position.set(0,0,pad);root.add(heli);
   heliEnd=local(0,0,pad);
   heliStart=[oldCam.x,oldCam.y-1.7,oldCam.z];
   points=[arr(oldCam),local(-4.1,12,pad+3),local(-3.7,4.5,pad),local(-3.7,1.65,pad),target];
 }else if(to.airborne){
   const f=to.airborne;const dx=target[0]-f.center.x,dz=target[2]-f.center.z;
   points=[[target[0]+dx*.42,target[1]+4,target[2]+dz*.42],[target[0]+dx*.12,target[1]+1.2,target[2]+dz*.12],target];
 }else if(to.mode==='vcop'&&to.arcadeLayout?.rooms?.[0]){
   const r=to.arcadeLayout.rooms[0],e=r.entryDoor,cs=Math.cos(r.yaw),sn=Math.sin(r.yaw);
   root.position.set(e.x,r.floorY,e.z);root.rotation.y=r.yaw;
   const local=(x,y,z)=>[e.x+x*cs+z*sn,r.floorY+y,e.z-x*sn+z*cs];
   const carArrival=from?.mode==='chase',stairs=from?.mode==='sniper';
   if(carArrival){
     box(15,.20,15,0,-.12,7.5,floor);
     box(4,.18,6,0,-.04,3.03,trim);
     for(const x of [-3.4,3.4]){box(.42,3.25,.42,x,1.625,2,metal);box(4,.25,2.4,x,3.2,1.3,wall);}
     car=createUrbanVehicle({color:0x465765,kind:'sedan',player:true});car.position.set(3.6,0,7.7);car.rotation.y=Math.PI/2;root.add(car);
     points=[local(4.16,1.28,7.35),local(4.16,1.47,6.47),local(3.25,1.62,5.3),local(0,1.62,3.5),local(0,1.62,-.9),target];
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
   }else{
     box(4.7,.22,7.8,0,-.12,3.9,floor);
     if(r.enclosed){for(const x of [-2.38,2.38])box(.2,3.2,7.8,x,1.6,3.9,wall);box(4.9,.2,7.8,0,3.25,3.9,wall);box(.22,.07,1.2,0,3.1,3.5,glow);}
     points=[local(0,1.62,6.2),local(0,1.62,1.6),local(0,1.62,-.9),target];
   }
 }else if(to.mode==='chase'){
   // The camera boards the actual back seat on the active road.
   points=[[target[0]+2.9,target[1]+.35,target[2]+.5],[target[0]+1.35,target[1]+.16,target[2]+.08],target];
 }else{
   const dx=look[0]-target[0],dz=look[2]-target[2],mag=Math.hypot(dx,dz)||1;
   const fx=dx/mag,fz=dz/mag;
   root.position.set(target[0],target[1]-1.62,target[2]);root.rotation.y=Math.atan2(-fx,-fz);
   const local=(x,y,z)=>[target[0]+x*(-fz)-z*fx,target[1]-1.62+y,target[2]+x*fx-z*fz];
   // Keep the approach short and supported; the existing destination facade
   // and sniper nest remain visible instead of replacing them with another set.
   box(2.8,.20,3.6,0,-.10,2.7,floor);
   for(const x of [-1.37,1.37]){box(.08,.08,3.6,x,.95,2.7,trim);for(const z of [1,2.7,4.45])box(.07,.95,.07,x,.47,z,metal);}
   points=[local(0,1.62,4.2),local(0,1.62,2.2),target];
 }
 finishEnvironment(root);
 return {root,points,target,look,shared,heli,heliStart,heliEnd,title,sub,dur:shared?8:to.airborne?4:lift?6.4:kind.includes('stairs')?4.6:from?.mode==='chase'?5:3.3,oldLook:oldLook?arr(oldLook):look,car,lift,liftFloor};
}
export function arrivalPose(set,t){
 const p=smooth(t),cam=V(sampleTransfer(set.points,p)),finalDir=V(set.look).sub(V(set.target)).normalize();
 let direction=V(sampleTransfer(set.points,Math.min(1,p+.035))).sub(V(sampleTransfer(set.points,Math.max(0,p-.035)))).normalize();
 if(direction.lengthSq()<.1)direction.copy(finalDir);
 if(set.shared&&t<.2){const first=V(set.oldLook).sub(V(set.points[0])).normalize();direction.lerp(first,1-smooth(t/.2)).normalize();}
 direction.lerp(finalDir,smooth((p-.48)/.52)).normalize();
 if(set.lift)set.lift.position.y=Math.max(0,Math.min(3.6,cam.y-set.liftFloor-1.62));
 if(set.heli){
   const f=smooth(t/.66),a=set.heliStart,b=set.heliEnd;
   set.heli.position.copy(set.root.worldToLocal(V(a.map((v,i)=>v+(b[i]-v)*f))));
   set.heli.userData.rotor.rotation.y=t*75;
 }
 return {cam,look:cam.clone().add(direction)};
}
