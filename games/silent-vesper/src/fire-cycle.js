// Count trigger events, never individual pellets or elapsed time.
export function shotLimit(c,kind){
 if(c.vest||c.captor||c.mechanicalBoss||c.rocketTrooper||c.rpgBoss||c.car||!['enemy','sniper'].includes(c.role))return 0;
 if(c.shotgunner||kind==='shotgun')return 8;
 if(c.role==='sniper'||kind==='sniper')return 5;
 return kind==='pistol'?10:30;
}
export function countShot(c,limit){
 if(!limit)return false;
 c.rounds=(c.rounds||0)+1;
 return c.rounds>=limit;
}
export function commanderHit(c,head,damage=head?2:1){
 if(!c.commanderArmor)return false;
 if(damage>c.commanderArmor){c.commanderArmor=0;c.hp=0;return false;}
 c.commanderArmor=Math.max(0,c.commanderArmor-damage);
 c.hp=c.commanderArmor+1;
 return true;
}

// A shared pool means a body hit can finish a boss after a helmet break.
export function breakBossPlate(layers,head){
 if(!layers.body)return null;
 if(head&&layers.body===1){layers.body=layers.helmet=0;return null;}
 layers.body=Math.max(0,layers.body-(head?2:1));
 if(!layers.body)layers.helmet=0;
 return layers.body?'ARMOUR · 1 LEFT':'ARMOUR BROKEN';
}
export function fitHelmet(rig,wear){
 let present=false;
 rig?.root?.traverse(o=>{
  if(o.name==='UrbanHelmet'||/_helmet$/i.test(o.material?.name||'')){
    present=true;o.visible=wear;
  }
 });
 if(present&&!wear)rig.root.traverse(o=>{if(o.name.startsWith('Hair_'))o.visible=true});
 return present&&wear;
}
