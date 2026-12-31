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

// Enter from the next room on the same floor path the player will traverse.
// In a moving train start beside the gangway, behind the end bulkhead.
export function reverseConnector(layout,i,order){
 const t=layout.transitions?.[i];
 if(!t?.exit||!t.entry||!layout.scenes[i+1])return null;
 const exit={...t.exit,y:t.exit.y??t.y0??0},entry={...t.entry,y:t.entry.y??t.y1??exit.y};
 if(layout.nsLine){
  const side=order%2?1:-1;
  return [{...entry,x:entry.x+side*1.78,z:entry.z-.62},
          {...entry,x:entry.x+side*.55,z:entry.z-.48},entry,exit];
 }
 const via=t.via??(!t.straight&&t.corner?[t.corner]:[]);
 return [entry,...via.slice().reverse().map(p=>({...p,y:p.y??exit.y})),exit];
}

// A hit wakes only the current section. The ordinary peek and aim-slot
// logic still controls line of sight, warning time and simultaneous attacks.
export function alertDefender(ch,road){
 if(!road||ch.roadGroup!==road.idx||!ch.sceneReady||ch.vcopEntering)return false;
 if(!ch.openingHidden&&!(ch.hasCover&&ch.hidden&&road.advancedAt!==road.idx))return false;
 ch.rearHold=false;
 ch.openingHold=ch.aimWait=ch.reactT=ch.popT=0;
 return true;
}
