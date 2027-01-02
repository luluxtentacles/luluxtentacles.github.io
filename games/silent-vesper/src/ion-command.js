import {SHOTGUN_RUSHER_HP} from './engagement.js?v=sv212';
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
 if(ch.shotgunner&&!ch.vest){ch.hp=ch.maxHp=SHOTGUN_RUSHER_HP;ch.armor=ch.armorMax=0;return}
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

// Keep the escort off the active roster until its commander actually leaves.
// Separate preloaded rigs keep ordinary reserves available for the floor fight.
export function prepareEscorts(w){
 const L=w.arcadeLayout;
 if(w.mode!=='vcop'||!L?.transitions||w.chars.some(c=>c.escortFor!=null))return;
 const bases=w.chars.filter(c=>c.role==='enemy'&&c.isTarget&&!c.rocketTrooper&&!c.captor&&!c.shotgunner&&!c.walk);
 if(!bases.length)return;
 for(const [i,t] of L.transitions.entries()){
  if(!t?.entry||!t.exit||!L.scenes[i+1])continue;
  if(!w.chars.some(c=>c.ionBoss&&c.arcadeScene===i&&!c.final||c.bossBattle&&c.role==='boss'&&!c.mechanicalBoss&&i<(c.bossPhaseTotal??L.scenes.length)-1))continue;
  for(let k=0;k<2;k++){
   const base=bases[(2*i+k)%bases.length],tag=41000+i*2+k;
   w.chars.push({...base,escortFor:i,arcadeScene:i,tag,id:'escort-'+tag,weapon:k?'rifle_field':'pistol_service',name:'Rear guard'});
  }
 }
}

// The three retail wings share the open upper shop at local x=7.125.
// Convert the folded gallery coordinates once, before warming character rigs.
export function prepareMezzanines(w){
 const L=w.arcadeLayout;
 if(!L?.ascent||w.chars.some(c=>c.upperEntry))return;
 const bases=w.chars.filter(c=>c.role==='enemy'&&c.isTarget&&!c.vest&&!c.captor&&!c.walk&&!c.shotgunner&&!c.rocketTrooper&&c.escortFor==null);
 if(!bases.length)return;
 for(const i of [4,5,7]){
  if(!L.scenes[i])continue;
  const width=i===7?1.3:1.15,y=L.floors[i]+3.975;
  for(const side of [-1,1]){
   const point=u=>i===5?{x:29.625,y,z:152.5+side*u*width}:
    {x:(i===4?65.5:0)+side*u*width,y,z:i===4?135.375:200.875};
   const origin=point(11.55),lane=point(6.16);
   if(i===4&&side<0)lane.z-=1.45;
   if(i===5)lane.x+=1.8;
   const tag=43000+i*2+(side>0?1:0);
   w.chars.push({...bases[tag%bases.length],...origin,arcadeScene:i,upperEntry:{origin,lane},id:'mezz-'+tag,tag,
    weapon:side>0?'rifle_field':'pistol_service',name:'Gallery guard',spotGroup:'vc-barrier'});
  }
 }
}
