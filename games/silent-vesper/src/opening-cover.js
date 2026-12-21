// Opening defenders start at the authored cover anchor, not the peek point.
// The hold is independent per actor and consumes only active combat time.
export function stageOpeningCover(ch, random=Math.random){
  if(!ch.hasCover||ch.captor||ch.mechanicalBoss||ch.carGunner||ch.vcopReserve)return false;
  ch.openingHold=1+random();
  ch.openingHidden=true;
  ch.coverState='cover';ch.popCycle=true;ch.popUp=false;ch.coverK=1;
  ch.coverMotion=null;ch.coverLean=0;ch.peekStyle=null;ch.peekHit=null;
  ch.runT=0;ch.reactT=0;ch.walk=null;
  ch.x=ch.coverX;ch.z=ch.coverZ;ch.y=ch.coverY||0;
  ch.hidden=true;ch.inDanger=false;ch.vcopAimOn=false;
  ch.aimSlot=false;ch.aimQueueTime=0;ch.popT=0;ch.aimWait=0;
  return true;
}
export function stepOpeningHold(ch,dt,arrived=true){
  if(!ch.openingHidden)return true;
  if(!arrived)return false;
  ch.openingHold=Math.max(0,ch.openingHold-dt);
  if(ch.openingHold>1e-8)return false;
  ch.openingHidden=false;
  return true;
}
