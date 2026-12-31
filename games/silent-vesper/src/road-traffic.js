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
// Recycle only while outside the view. The helicopter can see much farther
// down the road than the rear seat, so use its actual projection.
export function driveTraffic(S,dt,fleetVehicle,chaseRoadPose,inView=()=>false){
 if(S.wave.mode!=='chase'||(S.wave.airborne&&!S.wave.airConvoy)||S.wave.airSniper||S.rail||!S.crowdGroup)return;
 const air=S.wave.airConvoy,forward=air||S.wave.forwardChase,t=S.chaseElapsed;
 const road=S.wave.sgFlight&&window.sgLane?window.sgLane:chaseRoadPose;
 const seat=air?0:S.baseCam.z;
 if(!S.traffic){
  const colors=[0xe3c8a7,0x567489,0x953d38,0xc8d1d5,0x657667,0x494654,0xdbc264];
  S.traffic=colors.map((color,i)=>{
   const car=fleetVehicle({},color,i+1);
   car.visible=false;S.crowdGroup.add(car);
   return {car,z:seat+(forward?-1:1)*(24+i*17),lane:[-4.8,0,4.8][i%3],speed:9+i%4};
  });
 }
 const cars=S.chars.filter(c=>c.car&&!c.pendingChase&&c.carMesh?.visible).map(c=>{
  const g=c.carMesh,b=g.userData.bounds;
  return {x:g.position.x,z:g.position.z,yaw:g.rotation.y,w:b?.hw||1.07,d:b?.hd||2.48};
 });
 if(!air)cars.push({x:S.driverLane||0,z:seat+(forward?-.62:.62),w:1.12,d:2.44,yaw:0});
 for(const [i,actor] of S.traffic.entries()){
  const {car}=actor;
  let a;
  if(i===0&&!air){
   // Never wrap a visible wreck to a new point on the same screen.
   const cycle=Math.floor(t/7);
   if(actor.cycle!=null&&actor.cycle!==cycle){
    if(car.visible&&inView(car.position)){
     car.position.z+=dt*(forward?16:-16);
     continue;
    }
    car.visible=false;
   }
   a=trafficPose(t,forward,seat,actor,S.chars);
   if(!car.visible&&forward&&inView(road(a.z,t,a.lane,forward)))continue;
   S.driverLane=a.driver;
  }else{
   const sign=actor.overtake?-1:forward?1:-1;
   actor.z+=dt*sign*actor.speed;
   if((actor.z-seat)*sign>55&&!inView(car.position)){
    // Alternate slower traffic with overtaking cars entering behind the player.
    actor.overtake=!actor.overtake;
    actor.z=actor.overtake?seat+68:seat-sign*145;
    if(actor.overtake)actor.lane=i%2?-4.8:4.8;
    car.visible=false;
   }
   a={z:actor.z,lane:actor.lane,yaw:0};
  }
  const pos=road(a.z,t,a.lane,forward),b=car.userData.bounds;
  const result=clearTraffic({...pos,w:b.hw,d:b.hd,yaw:pos.yaw+a.yaw},cars);
  if(!car.visible&&inView(result))continue;
  car.visible=true;cars.push(result);
  car.position.set(result.x,pos.y||0,result.z);car.rotation.y=result.yaw+(forward?0:Math.PI);
  for(const wheel of car.userData.wheels)wheel.spin.rotation.x+=(forward?-1:1)*dt*15/wheel.radius;
 }
}
