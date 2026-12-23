// Original mission transfer sets. The choreography follows a physical
// journey, with a short fade at the district boundary rather than a swivel.
import * as THREE from 'three';
import {createUrbanVehicle} from './vehicle-art.js?v=sv160';
import {finishEnvironment} from './scene-art.js?v=sv107';

export function transferEndpoint(w,exit=false){
 if(w?.airborne)return 'air';
 if(w?.mode==='chase')return 'car';
 if(w?.mechanicalEncounter&&w.mode==='vcop')return 'street';
 if(w?.mode==='vcop'){
   const rooms=w.arcadeLayout?.rooms||[];
   const room=exit?rooms.at(-1):rooms[0];
   if((!exit&&w.roofLanding)||(exit&&w.roofExtraction))return 'roof';
   return room?.enclosed===false?'street':'inside';
 }
 return 'roof';
}
export function transferKind(from,to){
 const a=transferEndpoint(from,true),b=transferEndpoint(to);
 if(from?.airborne&&to?.roofLanding&&from.linkedRoof&&from.linkedRoof===to?.linkedRoof)return 'linked-roof-landing';
 if(b==='air')return ({car:'car-heli',air:'air-reposition',street:'street-heli',inside:'tower-heli',roof:'roof-heli'})[a];
 if(a==='air')return ({car:'heli-car',inside:'heli-inside',street:'heli-street',roof:'heli-rooftop'})[b];
 if(b==='car')return ({car:'car-continuation',roof:'roof-escape',inside:'garage-exit',street:'street-exit-car'})[a];
 if(a==='car')return ({roof:'arrival-roof',inside:'arrival-building',street:'arrival-street'})[b];
 if(b==='roof')return a==='roof'?'roof-walk':'stairs-up';
 if(a==='roof')return b==='inside'?'stairs-down':'roof-to-street';
 if(a==='inside'&&b==='street')return 'exit-side-street';
 if(a==='street'&&b==='inside')return 'building-entry';
 if(a==='street'&&b==='street')return 'alley-turn';
 return 'doorway';
}
const labels={
 'linked-roof-landing':['ROOFTOP LANDING','Rappel onto the cleared rooftop'],
 'car-heli':['AIR EXTRACTION','Leave the pursuit car and transfer to the helicopter'],
 'air-reposition':['CHANGE OF ORBIT','Reposition to the next building'],
 'street-heli':['AIRLIFT','Reach the extraction pad'],
 'tower-heli':['ROOF ACCESS','Take the service stairs to the extraction pad'],
 'roof-heli':['AIR EXTRACTION','Board the waiting helicopter'],
 'heli-car':['GROUND EXTRACTION','Land and transfer to the getaway car'],
 'heli-inside':['AIR INSERTION','Land near the building entrance'],
 'heli-street':['STREET INSERTION','Land near the service avenue'],
 'heli-rooftop':['OVERWATCH INSERTION','Land and take position overlooking the district'],
 'car-continuation':['PURSUIT CONTINUES','Stay in the rear seat'],
 'garage-exit':['PARKING ACCESS','Reach the waiting car'],
 'street-exit-car':['STREET EXTRACTION','Board the getaway car'],
 'arrival-building':['CURBSIDE ARRIVAL','Enter the building through its service entrance'],
 'arrival-street':['SIDE STREET','Leave the car and advance on foot'],
 'roof-to-street':['STREET ACCESS','Descend to the pavement below'],
 'exit-side-street':['SIDE EXIT','Leave the building through its service entrance'],
 'building-entry':['BUILDING ENTRY','Approach the open entrance from the pavement'],
 'alley-turn':['SIDE STREET','Advance around the building corner'],

 arrival:['ARRIVING AT THE BUILDING','Pull in, leave the car and enter through the service door'],
 'arrival-roof':['ARRIVING AT THE ROOF ACCESS','Leave the car at the stairwell entrance'],
 escape:['EXTRACTION','Leave through the service exit and board the waiting car'],
 'roof-escape':['ROOFTOP EXTRACTION','Descend the access stairs and reach the getaway car'],
 'stairs-up':['TAKING HIGH GROUND','Climb the access staircase to the next vantage'],
 'stairs-down':['LEAVING THE VANTAGE','Descend to the building below'],
 'roof-walk':['REPOSITIONING','Cross the rooftop access walkway'],
 doorway:['ADVANCING','Pass through the adjoining service corridor'],
};
export const transferLabel=kind=>labels[kind]||labels.doorway;
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
export function roundTransferPath(points,radius=.45){
 const out=[points[0]];
 for(let i=1;i<points.length-1;i++){
  const a=V3(points[i-1]),b=V3(points[i]),c=V3(points[i+1]);
  const d1=a.distanceTo(b),d2=b.distanceTo(c),r=Math.min(radius,d1*.24,d2*.24);
  if(r<.01){out.push(points[i]);continue;}
  const start=b.clone().lerp(a,r/d1),end=b.clone().lerp(c,r/d2);
  for(let j=0;j<=4;j++){const t=j/4;out.push(start.clone().multiplyScalar((1-t)**2).addScaledVector(b,2*t*(1-t)).addScaledVector(end,t*t).toArray());}
 }
 out.push(points.at(-1));return out;
}
const V3=p=>new THREE.Vector3(...p);
export function sampleTransfer(points,t) {
 t=Math.max(0,Math.min(1,t));
 const dist=[0];
 for(let j=1;j<points.length;j++)dist.push(dist.at(-1)+Math.hypot(...points[j].map((v,k)=>v-points[j-1][k])));
 const target=t*dist.at(-1);
 let i=0;while(i<points.length-2&&target>dist[i+1])i++;
 const f=(target-dist[i])/Math.max(.0001,dist[i+1]-dist[i]);
 return points[i].map((x,j)=>lerp(x,points[i+1][j],f));
}
export function buildMissionTransit(kind) {
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x101c2a);scene.fog=new THREE.Fog(0x101c2a,24,90);
 const mat=(color,roughness=.8,metalness=.12)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
 const concrete=mat(0x59636d),wall=mat(0x394b59),floor=mat(0x393d42),steel=mat(0x202c35,.55,.6),trim=mat(0x8f9392),glass=mat(0x263f50,.24,.4);
 const glow=new THREE.MeshBasicMaterial({color:0xa7e2ec}),warm=new THREE.MeshBasicMaterial({color:0xffd49a}),roadMark=mat(0xb9a587);
 const box=(w,h,d,x,y,z,m,parent=scene)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);parent.add(o);return o;};
 scene.add(new THREE.HemisphereLight(0xb6d9f7,0x41414b,2.1));
 const light=new THREE.DirectionalLight(0xffdcc8,1.9);light.position.set(8,14,10);scene.add(light);
 const lamp=(x,y,z)=>{box(.28,.10,1.2,x,y,z,glow);const l=new THREE.PointLight(0xc0eaff,13,10);l.position.set(x,y-.2,z);scene.add(l);};
 const door=(x,y,z,depth=.24)=>{box(.25,2.6,depth,x-1.1,y+1.3,z,steel);box(.25,2.6,depth,x+1.1,y+1.3,z,steel);box(2.45,.24,depth,x,y+2.6,z,steel);box(.68,.075,.12,x,y+2.43,z+.18,warm);};
 let points,car=null,carMotion=null;
 const stairs=(z0=-2,base=0,side=1)=>{
   const n=22,run=7.48,rise=3.74;
   for(let i=0;i<n;i++){const h=rise*(i+1)/n;box(3.15,h+.14,run/n,0,base+h/2-.07,z0-(i+.5)*run/n,concrete);}
   box(3.4,.22,3.4,0,base+rise-.11,z0-run-1.7,concrete);
   for(const x of [-1.61,1.61]){const rail=box(.065,.065,Math.hypot(run,rise),x,base+rise/2+.9,z0-run/2,trim);rail.rotation.x=Math.atan2(rise,run);for(let i=0;i<7;i++)box(.05,.9,.05,x,base+rise*i/6+.45,z0-run*i/6,trim);}
   return {bottom:z0,top:z0-run,height:base+rise};
 };
 const city=()=>{for(let i=0;i<9;i++){const x=(i%2?1:-1)*(14+i%3*2),z=13-i*7,h=8+i%5*2.9;box(7,h,6,x,h/2,z,wall);for(let yy=2;yy<h-1;yy+=2.3)for(let zz=-1;zz<=1;zz++)box(.06,.85,1.5,x-Math.sign(x)*3.53,yy,z+zz*1.75,(i+zz)%3?glass:glow);}};
 if(['arrival','arrival-roof','escape','roof-escape'].includes(kind)){
   city();
   box(23,.22,44,0,-.11,-5,floor);box(5,.2,40,7,.1,-6,concrete);
   for(let z=-22;z<16;z+=5)box(.12,.015,2.4,-2,.016,z,roadMark);
   // Building with an actual open portal, canopy, and recessed lobby.
   const front=-10;
   box(8,7,.65,-5,3.5,front,wall);box(8,7,.65,5,3.5,front,wall);box(2.1,4.1,.65,0,4.95,front,wall);
   box(17,.26,2.9,0,3,-9,steel);door(0,0,front+.36);lamp(0,2.82,-8.5);
   box(9,.22,8,0,-.11,-14,concrete);box(.3,4,8,-4.5,2,-14,wall);box(.3,4,8,4.5,2,-14,wall);box(9,.22,8,0,3.95,-14,wall);
   for(let x of [-6,-3,3,6])box(1.4,2.1,.06,x,4.6,front+.36,glass);
   box(8.8,.26,.28,0,.35,-17.8,steel);
   car=createUrbanVehicle({player:true,color:0x526071});scene.add(car);
   const arriving=kind.startsWith('arrival');
   if(arriving){
     // Behind the arriving car, then step around it to the open lobby.
     carMotion=t=>{const k=Math.min(1,t/.38);car.position.set(3,0,lerp(11,-5,smooth(k)));};
     points=[[3.1,2.65,15],[3.1,2.65,8],[3.1,2.45,-.9],[.8,1.68,-3.2],[0,1.68,-7.3],[0,1.68,-12.5],[0,1.68,-15.9]];
     if(kind==='arrival-roof'){box(3.4,.24,2.8,0,.08,-16.5,concrete);for(let i=0;i<8;i++)box(2.7,.17*(i+1),.34,0,.085*(i+1),-16-i*.34,concrete);points[points.length-1]=[0,2.8,-19.2];}
   }else{
     carMotion=t=>{const k=Math.max(0,(t-.82)/.18);car.position.set(3,0,lerp(-5,-9,smooth(k)));};
     points=[[0,1.68,-16],[0,1.68,-11.8],[0,1.68,-7.6],[.9,1.68,-4.9],[2.0,1.55,-4.2],[2.65,1.28,-4.5],[3,1.30,-4.1]];
     if(kind==='roof-escape'){for(let i=0;i<12;i++)box(3.0,.17*(i+1),.35,0,.085*(i+1),-13-i*.35,concrete);points.unshift([0,3.7,-17.1]);points[1]=[0,2.5,-14.6];}
   }
 }else if(kind.startsWith('stairs')){
   const st=stairs();
   box(4,.22,5,0,-.11,.5,concrete);box(.25,8,16,-2,4,-5,wall);box(.25,8,16,2,4,-5,wall);
   box(4.3,.24,16,0,7.9,-5,wall);box(4.3,.24,4,0,-.12,1,concrete);
   lamp(0,3.4,.4);lamp(0,7.3,-8.2);door(0,st.height,-12);
   box(8,.22,6,0,st.height-.11,-15,concrete);
   const up=[[0,1.68,2.5],[0,1.68,st.bottom],[0,1.68+st.height*.33,st.bottom-2.49],[0,1.68+st.height*.66,st.bottom-4.99],[0,1.68+st.height,st.top],[0,1.68+st.height,-11],[0,1.68+st.height,-14.5]];
   points=kind==='stairs-down'?up.reverse():up;
 }else{
   const roof=kind==='roof-walk',y=roof?4:0;
   box(5,.24,20,0,y-.12,-4,concrete);
   for(const x of [-2.5,2.5])box(.28,roof?1.05:3.4,20,x,y+(roof?.525:1.7),-4,wall);
   if(!roof)box(5.3,.23,20,0,y+3.5,-4,wall);else city();
   for(const z of [3,-3,-9]){door(0,y,z);if(!roof)lamp(0,y+3.32,z);}
   points=[[0,y+1.68,5],[0,y+1.68,1.8],[0,y+1.68,-3],[0,y+1.68,-7.5],[0,y+1.68,-13.5]];
 }
 if(carMotion)carMotion(0);
 finishEnvironment(scene);
 return {scene,points,car,carMotion,kind};
}
export function transferPose(set,t) {
 const p=sampleTransfer(set.points,t),next=sampleTransfer(set.points,Math.min(1,t+.035)),prev=sampleTransfer(set.points,Math.max(0,t-.025));
 const d=new THREE.Vector3(next[0]-prev[0],next[1]-prev[1],next[2]-prev[2]);
 if(d.lengthSq()<1e-5)d.set(0,0,-1);
 d.y*=.55;d.normalize();
 const cam=new THREE.Vector3(...p);cam.y+=Math.sin(t*34)*.026*Math.sin(t*Math.PI);
 if(set.carMotion){const old=set.car.position.z;set.carMotion(t);const dz=set.car.position.z-old;for(const wheel of set.car.userData.wheels||[])wheel.spin.rotation.x-=dz/wheel.radius;
  if(set.kind.endsWith('escape')||set.kind==='escape'){
    if(t>.82){const e=smooth((t-.82)/.18);cam.lerp(new THREE.Vector3(3.34,1.31,set.car.position.z+.85),e);d.lerp(new THREE.Vector3(0,0,-1),e).normalize();}
  }
 }
 return {cam,look:cam.clone().add(d)};
}
