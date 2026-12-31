const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
const axis=a=>[Math.cos(a),-Math.sin(a)];
// Separating axes of both vehicle footprints. Include mirrors and a small
// clearance so even two yawed chassis cannot pass through each other.
export function separation(a,b){
 const dx=a.x-b.x,dz=a.z-b.z;
 if(Math.abs(dx)>7||Math.abs(dz)>7)return null;
 const u=axis(a.yaw),v=axis(b.yaw);
 const radius=(o,p,x,z)=>o.w*Math.abs(p[0]*x+p[1]*z)+o.d*Math.abs(p[0]*z-p[1]*x);
 let best=Infinity,out;
 for(const [x,z] of [u,v,[-u[1],u[0]],[-v[1],v[0]]]){
  const proj=dx*x+dz*z;
  const overlap=radius(a,u,x,z)+radius(b,v,x,z)+.065-Math.abs(proj);
  if(overlap<=0)return null;
  if(overlap<best){best=overlap;const k=(Math.sign(proj)||1)*(overlap+.001);out={x:k*x,z:k*z}}
 }
 return out;
}
export function trafficPose(t,forward,seat,encounter,targets){
 const cycle=Math.floor(t/7),phase=t%7,side=cycle%2?-1:1;
 if(!forward){
  const old=cycle?-side*3.45:0,lane=side*3.45;
  return {cycle,lane:old,z:seat+32-phase*12,driver:old+(lane-old)*ease((phase-.4)/1.72),yaw:0};
 }
 const cars=targets.filter(c=>c.car&&!c.pendingChase&&!c.down&&!c.chaseRetreating&&Number.isFinite(c.roadParamZ));
 if(encounter.cycle!==cycle){
  encounter.cycle=cycle;encounter.hit=null;
  encounter.lane=cars.sort((a,b)=>a.roadParamZ-b.roadParamZ)[0]?.roadLane||0;
 }
 const z=seat-65+phase*12;
 if(!encounter.hit){
  const contact=cars.find(c=>Math.abs(c.roadLane-encounter.lane)<2.48&&Math.abs(c.roadParamZ-z)<=4.95);
  if(contact||z>=seat-15){
   encounter.hit={t,z:contact?contact.roadParamZ-4.95:z,dir:Math.sign(encounter.lane)||side,contact};
  }
 }
 const h=encounter.hit;
 if(!h)return {cycle,lane:encounter.lane,z,driver:0,yaw:0};
 const dt=t-h.t,slide=ease(dt/1.22);
 const lane=encounter.lane+(h.dir*9.35-encounter.lane)*slide;
 // Don't release the bumper until the civilian car has cleared the flank.
 const blocked=h.contact&&cars.includes(h.contact)&&Math.abs(lane-h.contact.roadLane)<3.7;
 const travel=h.z+Math.max(0,dt-.68)*14;
 return {cycle,lane,z:blocked?Math.min(h.contact.roadParamZ-4.95,travel):travel,
  driver:0,yaw:-h.dir*(.56*Math.sin(slide*Math.PI)+slide*.23)};
}
export function clearTraffic(pose,obstacles){
 for(let pass=0;pass<10;pass++){
  let moved=false;
  for(const obstacle of obstacles){
   const offset=separation(pose,obstacle);
   if(!offset)continue;
   pose.x+=offset.x;pose.z+=offset.z;moved=true;
  }
  if(!moved)return pose;
 }
 // A closing wedge between two escorts must never trap the third vehicle.
 const dir=Math.sign(pose.x)||1;
 while(obstacles.some(b=>separation(pose,b)))pose.x+=dir*.25;
 return pose;
}
export function driveTraffic(S,dt,fleetVehicle,chaseRoadPose){
 if(S.wave.mode!=='chase'||S.wave.airborne||S.wave.airConvoy||S.wave.airSniper||S.rail||!S.crowdGroup)return;
 if(!S.traffic){
  const car=fleetVehicle({},0xe3c8a7,1);
  S.crowdGroup.add(car);S.traffic={car};
 }
 const {car}=S.traffic,t=S.chaseElapsed,forward=S.wave.forwardChase;
 const a=trafficPose(t,forward,S.baseCam.z,S.traffic,S.chars);
 const road=S.wave.sgFlight&&window.sgLane?window.sgLane:chaseRoadPose;
 const pose=road(a.z,t,a.lane,forward);
 const cars=S.chars.filter(c=>c.car&&!c.pendingChase&&c.carMesh?.visible).map(c=>{
  const g=c.carMesh,b=g.userData.bounds;
  return {x:g.position.x,z:g.position.z,yaw:g.rotation.y,w:b?.hw||1.07,d:b?.hd||2.48};
 });
 cars.push({x:S.driverLane||0,z:S.baseCam.z+(forward?-.62:.62),w:1.12,d:2.44,yaw:0});
 const b=car.userData.bounds;
 const result=clearTraffic({...pose,w:b.hw,d:b.hd,yaw:pose.yaw+a.yaw},cars);
 car.position.set(result.x,pose.y||0,result.z);car.rotation.y=result.yaw+(forward?0:Math.PI);
 for(const wheel of car.userData.wheels)wheel.spin.rotation.x+=(forward?-1:1)*dt*15/wheel.radius;
 S.driverLane=a.driver;
}
