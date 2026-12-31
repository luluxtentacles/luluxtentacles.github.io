// Use one cast member and fighting style for all appearances on this climb.
// Each appearance owns a regular floor slot so the next floor stays dormant.
export function stageCommander(w,rng=Math.random){
 const L=w.arcadeLayout;
 if(!L?.ascent&&!(w.roofLanding&&L?.sgFlight)||w.chars.some(c=>c.ionBoss))return;
 const style=['marksman','flank','pair'][Math.floor(rng()*3)];
 let cast;
 for(let i=0;i<L.scenes.length;i++){
  const posts=w.chars.filter(c=>c.arcadeScene===i&&c.isTarget&&!c.captor&&!c.vest&&!c.rocketTrooper&&!c.shotgunner&&c.role!=='contract');
  const shared=L.enemySpots.find(s=>s.scene===i&&s.shared);
  const pick=posts.find(c=>!c.walk&&Math.abs((c.y||0)-L.floors[i])<.4&&(!shared||Math.hypot(c.x-shared.x,c.z-shared.z)>1))||posts[0];
  if(!pick)continue;
  cast??=pick.cast;
  const final=i===L.scenes.length-1;
  Object.assign(pick,{cast,role:'boss',ionBoss:true,final,rival:style,walk:null,sniper:style==='marksman',
   weapon:style==='marksman'?'sniper_heavy':style==='pair'?'pistol_service':'rifle_carbine',name:w.roofLanding?'Tower commander':'ION commander',salvos:0});
 }
}
export function fitVcopProtection(ch,hp){
 const armor=ch.ionBoss?10:2;
 ch.hp=ch.maxHp=ch.ionBoss?20:Math.max(1,hp-1);
 ch.armor=ch.armorMax=armor;
}
export function strikeVcop(ch,damage,head){
 if(ch.bossRetreating)return 'retreat';
 const absorbed=Math.min(ch.armor||0,damage);
 ch.armor-=absorbed;
 ch.hp=Math.max(0,ch.hp-damage+absorbed);
 if(ch.ionBoss&&!ch.final&&(ch.armor<=0||ch.hp<=0))return 'withdraw';
 return ch.hp<=0?'kill':absorbed?'armor':'hit';
}
