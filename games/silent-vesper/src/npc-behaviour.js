import {boxesBlockSegment,rayCastBoxes} from './ballistics.js?v=sv103';
// Pending reserves do not occupy the launcher slot. A hidden/covered living
// launcher does: hiding, entering or reloading never frees the reservation.
export const rocketEnemy=c=>!!(c?.rocketTrooper||c?.rocketChaseBoss||c?.rpgBoss);
export function rocketCanEnter(chars,candidate,section=null){
 if(!rocketEnemy(candidate))return true;
 return !chars.some(c=>c!==candidate&&rocketEnemy(c)&&!c.down&&!c.escaped&&!c.pendingChase&&!c.pendingRoof&&!(c.vcopReserve&&!c.vcopReleased)&&!c.chaseRetreating&&(section==null||c.roadGroup==null||c.roadGroup===section));
}
export function shelterRoute(start,eye,boxes,allowed=()=>true,routeFor=(a,b)=>[a,b],occupied=()=>false){
 const options=[];
 const near=boxes.filter(b=>Math.abs((b.y||0)-start.y)<.5&&b.h>.85&&Math.hypot(b.x-start.x,b.z-start.z)<17);
 const clear=(a,b)=>!boxesBlockSegment(boxes,{...a,y:a.y+.37},{...b,y:b.y+.37});
 for(const b of near){
  const dx=b.x-eye.x,dz=b.z-eye.z,l=Math.hypot(dx,dz)||1,ux=dx/l,uz=dz/l,rot=b.rot||0;
  const lx=ux*Math.cos(rot)-uz*Math.sin(rot),lz=ux*Math.sin(rot)+uz*Math.cos(rot);
  const d=Math.min(Math.abs(lx)>1e-6?b.hw/Math.abs(lx):Infinity,Math.abs(lz)>1e-6?b.hd/Math.abs(lz):Infinity)+.42;
  const g={x:b.x+ux*d,y:start.y,z:b.z+uz*d};
  if(!allowed(g)||occupied(g)||!boxesBlockSegment([b],eye,{...g,y:g.y+.83}))continue;
  // Try both corners to avoid running straight through the prop.
  const wps=[[],...[-1,1].map(s=>{const tangentX=-uz*s,tangentZ=ux*s;
    const lateral=Math.abs(tangentX*Math.cos(rot)-tangentZ*Math.sin(rot))*b.hw+Math.abs(tangentX*Math.sin(rot)+tangentZ*Math.cos(rot))*b.hd+.49;
    return [{x:b.x+tangentX*lateral-ux*.35,y:start.y,z:b.z+tangentZ*lateral-uz*.35},{x:g.x+tangentX*lateral,y:start.y,z:g.z+tangentZ*lateral}];})];
  for(const wp of wps){
   const pts=[start,...wp,g];if(!pts.every(allowed)||!pts.slice(1).every((p,i)=>clear(pts[i],p)))continue;
   let path=[start],valid=true;
   for(let i=1;i<pts.length;i++){const p=routeFor(pts[i-1],pts[i]);if(!p||p.length<2){valid=false;break;}path.push(...p.slice(1));}
   if(!valid)continue;
   const n=path.slice(1).reduce((a,p,i)=>a+Math.hypot(p.x-path[i].x,p.z-path[i].z),0);
   options.push({path,goal:g,box:b,cost:n});break;
  }
 }
 return options.sort((a,b)=>a.cost-b.cost)[0]||null;
}
// A linked standing pair faces the combat camera, with the hostage ahead of
// the captor and slightly lowered. The scene's actual posed heads determine hits.
export function hostagePairPose(pair,cam,kind='shield'){
 const dx=cam.x-pair.x,dz=cam.z-pair.z,l=Math.hypot(dx,dz)||1,ux=dx/l,uz=dz/l;
 const f=Math.atan2(ux,uz),y=pair.y||0;
 return {holder:{x:pair.x-ux*.33,y,z:pair.z-uz*.33,faceY:f},hostage:{x:pair.x+ux*.28,y,z:pair.z+uz*.28,faceY:f},crouch:kind==='low-shield'?.55:.29};
}
export function hostageHeadOnly(ch,mode,head,chars){
 return mode==='sniper'&&!head&&!!ch.shieldId&&chars.some(c=>c.id===ch.shieldId&&!c.down&&!c.escaped&&!c.escaping);
}
