// Arcade weapon balance; values are game rules, not real-world ballistics.
export const PLAYER_WEAPONS = {
  pistol: {label:'Pistol', interval:0, damage:1},
  smg: {label:'SMG', interval:.1, damage:1, special:true},
  shotgun: {label:'Shotgun', interval:1, damage:.5, pellets:10, special:true},
  rifle: {label:'Rifle', interval:0, damage:1}
};
export function ammoDrop(rng=Math.random){
  return rng()<.5 ? {weapon:'smg',count:2+Math.floor(rng()*2)} : {weapon:'shotgun',count:1};
}
export function pelletPattern(rotation=0){
  return Array.from({length:10},(_,i)=>{
    const r=Math.sqrt((i+.5)/10),a=rotation+i*2.399963229728653;
    return [Math.cos(a)*r,Math.sin(a)*r];
  });
}
