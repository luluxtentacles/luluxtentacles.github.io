const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
export function trafficPose(t,forward,seat,encounter,targets){
 const cycle=Math.floor(t/7),phase=t%7,side=cycle%2?-1:1;
 if(!forward){
  const old=cycle?-side*3.45:0,lane=side*3.45;
  return {cycle,lane:old,z:seat+32-phase*12,driver:old+(lane-old)*ease((phase-.4)/1.72),yaw:0};
 }
 if(encounter.cycle!==cycle){
  encounter.cycle=cycle;encounter.hit=null;
  encounter.lead=targets.filter(c=>c.car&&!c.pendingChase&&!c.down&&!c.chaseRetreating).sort((a,b)=>a.roadParamZ-b.roadParamZ)[0];
  encounter.lane=encounter.lead?.roadLane||0;
 }
 const lead=encounter.lead;
 let z=seat-65+phase*12;
 if(!encounter.hit&&lead&&!lead.down&&!lead.chaseRetreating){
  encounter.lane+=(lead.roadLane-encounter.lane)*ease(phase/2);
  if(z>=lead.roadParamZ-4.6&&Math.abs(lead.roadLane-encounter.lane)<1.65){
   encounter.hit={t,z:lead.roadParamZ-4.6,dir:Math.sign(encounter.lane)||side};
  }
 }
 const h=encounter.hit,dt=h?t-h.t:0,slide=ease(dt/1.32);
 return {cycle,lane:encounter.lane+((h?.dir||side)*9.35-encounter.lane)*slide,
  z:h?h.z+dt*(3+10*slide):z,driver:0,yaw:h?-h.dir*(.79*Math.sin(slide*Math.PI)+slide*.27):0};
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
 car.position.set(pose.x,pose.y||0,pose.z);car.rotation.y=pose.yaw+a.yaw+(forward?0:Math.PI);
 for(const wheel of car.userData.wheels)wheel.spin.rotation.x+=(forward?-1:1)*dt*15/wheel.radius;
 S.driverLane=a.driver;
}
