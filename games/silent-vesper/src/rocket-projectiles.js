// Independent arcade projectiles. A launched missile never depends on its
// source actor's state. All values are fictional game-play units.
export const ROCKET_HP=1;
export function barragePattern(phase){
 const count=2+Math.max(0,Math.min(2,phase|0));
 return Array.from({length:count},(_,i)=>({delay:i*.54,lane:(i-(count-1)/2)*1.55}));
}
export function makeRocket(from,to,serial=0,duration=2.8){
 return {id:'incoming-'+serial,hp:ROCKET_HP,maxHp:ROCKET_HP,role:'rocketProjectile',isTarget:true,height:.48,from:{...from},target:{...to},x:from.x,y:from.y,z:from.z,time:0,duration,down:false};
}
export function stepRocket(r,dt,target=r.target){
 if(r.down)return false;
 r.time=Math.min(r.duration,r.time+dt);
 const k=r.time/r.duration,e=.35*k+.65*k*k;
 // Arc keeps it separately visible from the launching actor.
 r.x=r.from.x+(target.x-r.from.x)*e+(r.lane||0)*Math.sin(Math.PI*k);
 r.y=r.from.y+(target.y-r.from.y)*e+Math.sin(k*Math.PI)*Math.min(2.2,Math.hypot(target.x-r.from.x,target.z-r.from.z)*.05);
 r.z=r.from.z+(target.z-r.from.z)*e;
 return r.time>=r.duration;
}
export function rocketHit(r,cam,dir){
 if(r.down||r.delay>0)return null;
 const x=r.x-cam.x,y=r.y-cam.y,z=r.z-cam.z,depth=x*dir.x+y*dir.y+z*dir.z;
 if(depth<.5)return null;
 // A generous arcade hit volume corresponding to the glowing projectile.
 const radius=.48;
 const d2=x*x+y*y+z*z-depth*depth;
 if(d2>radius*radius)return null;
 return Math.max(.5,depth-Math.sqrt(Math.max(0,radius*radius-d2)));
}
export function damageRocket(r,damage){
 r.hp=Math.max(0,r.hp-damage);if(r.hp===0)r.down=true;return r.down;
}
export function launcherDamage(launcher,amount){
 if(!launcher||launcher.hp<=0)return false;
 launcher.hp=Math.max(0,launcher.hp-amount);return launcher.hp===0;
}
export function machineAttackPlan(c){
 const available=(c.machineMesh?.userData.launchers||[]).filter(p=>p.hp>0);
 const stage=c.battleStage||0,cycle=c.machineCycle||0,rocket=available.length>0&&(c.machineSlot===0?(c.machineEncounter==='pursuit'?cycle%4!==3:cycle%(3+stage)!==2):c.machineEncounter!=='pursuit'&&cycle%2===0);
 return {kind:rocket?'rocket':'gun',launcher:rocket?available[cycle%available.length]:null,span:rocket?(c.machineEncounter==='pursuit'?2.15:3.1):c.bossShootTime-stage*.45};
}
