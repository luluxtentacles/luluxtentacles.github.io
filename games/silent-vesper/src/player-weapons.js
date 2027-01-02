// Arcade weapon balance; values are game rules, not real-world ballistics.
export const PLAYER_WEAPONS = {
  pistol: {label:'Pistol', interval:0, damage:1},
  // SMG fires 2-damage rounds; projectileDamage doubles that to 4 on headshots.
  smg: {label:'SMG', interval:1/9, damage:2, recoil:.25, special:true},
  shotgun: {label:'Shotgun', interval:.25, damage:.5, pellets:10, special:true},
  dmr:{label:'DMR',interval:.25,damage:4,special:true,zoom:2},
  rifle: {label:'Rifle', interval:0, damage:1},
  machinegun:{label:'Door gun',interval:.105,damage:1,recoil:.19,mounted:true}
};
export function ammoDrop(rng=Math.random, guaranteed=false,vcop=false){
  if(!guaranteed&&rng()>=.5)return null;
  const roll=rng();
  if(vcop&&roll>=.4&&roll<.6)return {weapon:'dmr',count:3};
  return roll<.5 ? {weapon:'smg',count:2+Math.min(2,Math.floor(rng()*3))} : {weapon:'shotgun',count:1};
}
export function weaponForArea(mode,preferred,reserves){
  if(preferred==='dmr'&&mode!=='vcop')preferred='pistol';
  if(mode==='sniper')return 'rifle';
  return PLAYER_WEAPONS[preferred]?.special&&reserves[preferred]>0?preferred:'pistol';
}
export function canSwitchWeapon(mode,kind,reserves){
  if(kind==='dmr'&&mode!=='vcop')return false;
  return mode!=='sniper'&&kind!=='rifle'&&kind!=='machinegun'&&!!PLAYER_WEAPONS[kind]&&(!PLAYER_WEAPONS[kind].special||reserves[kind]>0);
}
export function ammoRewardKey(stage,wave,actorId){return stage+':'+wave+':'+actorId;}
export function pelletPattern(rotation=0){
  return Array.from({length:10},(_,i)=>{
    const r=Math.sqrt((i+.5)/10),a=rotation+i*2.399963229728653;
    return [Math.cos(a)*r,Math.sin(a)*r];
  });
}

// Headshot damage is multiplied per projectile, before pellet aggregation.
export const projectileDamage=(damage,head)=>damage*(head?2:1);
