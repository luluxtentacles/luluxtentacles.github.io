// Project against the actual stop, including turns and camera advances.
export function entryDepth(cam,look){
 const x=look.x-cam.x,z=look.z-cam.z,len=Math.hypot(x,z)||1;
 return p=>((p.x-cam.x)*x+(p.z-cam.z)*z)/len;
}
export function approaches(route,depth){
 if(!route||route.length<2||depth(route[0])<=0)return false;
 let nearest=Infinity;
 for(const p of route){
  const d=depth(p);
  if(!Number.isFinite(d)||d>nearest+.08)return false;
  nearest=Math.min(d,nearest);
 }
 return true;
}
export function rearFirst(ch,depth,a,b){
 return ch.sniper||ch.role==='sniper'?Math.floor(depth(b))-Math.floor(depth(a)):0;
}

// Swap posts, never actor identities, weapons or the shared point defence.
export function assignRearPosts(crew,scene,shared){
 const depth=entryDepth(scene.cam,scene.look);
 const available=crew.filter(c=>!c.captor&&!c.shotgunner&&!c.vest&&!c.upperPost&&
  !(shared&&Math.hypot(c.x-shared.x,c.z-shared.z)<.1));
 const changed=new Set();
 for(const sniper of available.filter(c=>c.sniper||c.role==='sniper')){
  const rear=available.filter(c=>!c.sniper&&c.role==='enemy'&&depth(c)>depth(sniper)+.3)
   .sort((a,b)=>depth(b)-depth(a))[0];
  if(!rear)continue;
  for(const key of ['x','y','z','homeX','homeZ','coverX','coverY','coverZ','peekX','peekZ','peekSide','faceY','coverGroup','spotGroup']){
   [sniper[key],rear[key]]=[rear[key],sniper[key]];
  }
  changed.add(sniper);changed.add(rear);
 }
 return changed;
}
