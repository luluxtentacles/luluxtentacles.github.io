import {chaseDurability} from './chase-damage.js?v=sv107';
// Shared timing and geometry for the playable portions of a district.
export function roofShell(layout){
 if(!layout?.rooftop||layout.roofExtraction)return [];
 const r=layout.rooms[0],c=Math.cos(r.yaw||0),s=Math.sin(r.yaw||0);
 const piece=(x,z,hw,hd,h,y=0)=>({x:r.center.x+x*c+(z-r.halfD)*s,z:r.center.z-x*s+(z-r.halfD)*c,hw,hd,h,y:r.floorY+y,rot:r.yaw||0});
 return [-1,1].flatMap(s=>[piece(s*2.37,1.8,.11,1.8,2.9),piece(s*1.72,3.6,.74,.15,2.9)])
   .concat(piece(0,1.8,2.48,1.93,.22,2.89),piece(0,3.6,1.1,.12,.49,2.435));
}
export function outsideAccess(layout,p){
 const r=layout.rooms[0];
 const c=Math.cos(r.yaw||0),s=Math.sin(r.yaw||0),dx=p.x-r.center.x,dz=p.z-r.center.z;
 return Math.abs(dx*c-dz*s)>2.85||dx*s+dz*c>-r.halfD+4.1;
}
export function crewLimit(difficulty){
 return ({easy:2,normal:2,hard:3,insane:3})[difficulty]||2;
}
export function nextActivity(c,random=Math.random){
 const options=c.socialPartner?['talk','look']:['look','phone','pause','stroll','stroll'];
 const bag=options.filter(action=>action!==c.activity);
 return {action:bag[Math.floor(random()*bag.length)],duration:1.3+random()*3.6};
}
export function phaseGuard(car,phase,zone,damage){
 if(!car?.bossVehicle||phase>=2||car.chaseRetreating||zone==='wheel'||zone==='driver')return null;
 // The two shields absorb hits before they can reach the crew or engine.
 const key=zone==='commander'?'commander':'body',hp=chaseDurability(true);
 if(car.guard?.phase!==phase)car.guard={phase,body:hp.body,commander:hp.commander};
 const max=hp[key];
 car.guard[key]=Math.max(0,car.guard[key]-damage);
 return {remaining:car.guard[key],max,broken:car.guard[key]===0};
}
