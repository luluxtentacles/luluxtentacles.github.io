import {SHOTGUN_RUSHER_HP} from './engagement.js?v=sv212';
// Single source of truth for encounter HP and its visible protection tier.
export const ROCKET_TROOPER_HP=3;
export const rocketTrooperHp=mode=>mode==='sniper'?1:ROCKET_TROOPER_HP;
export const armourClassForHp=hp=>hp>=5?'heavy':hp>=4?'medium':'light';
export function assignEnemyArmour(ch,mode,seed,index){
 if(!ch.isTarget||ch.role==='contract'||ch.role==='car'||ch.bossBattle||ch.rpgBoss||ch.rocketChaseBoss||ch.mountedGunner)return ch;
 if(ch.role==='boss'){
   if(mode==='vcop')ch.hp=ch.maxHp=5;
   return ch; // commanders retain their individual wardrobe
 }
 if(ch.rocketTrooper)ch.hp=ch.maxHp=rocketTrooperHp(mode);
 else if(mode==='vcop')ch.hp=ch.maxHp=ch.shotgunner?SHOTGUN_RUSHER_HP:ch.role==='subboss'?5:(ch.maxHp??ch.hp??3+(((seed>>>0)+Math.imul(index,2654435761))>>>0)%3);
 if(['enemy','sniper','subboss'].includes(ch.role))ch.armourClass=armourClassForHp(ch.maxHp??ch.hp??1);
 return ch;
}
