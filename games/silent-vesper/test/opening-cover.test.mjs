import assert from 'node:assert/strict';
import {stageOpeningCover,stepOpeningHold} from '../src/opening-cover.js';
const base={hasCover:true,coverX:3,coverY:2,coverZ:-4,x:7,y:0,z:8,popUp:true,coverK:0,peekStyle:'side',aimSlot:true,runT:3,walk:'lane'};
for(const role of ['enemy','sniper','boss','subboss']){
  for(const random of [0,.4,.999]){
    const ch={...base,role};
    assert(stageOpeningCover(ch,()=>random));
    assert.deepEqual([ch.x,ch.y,ch.z],[3,2,-4]);
    assert(ch.hidden&&ch.openingHidden&&!ch.popUp&&!ch.aimSlot&&ch.coverK===1&&ch.peekStyle===null&&ch.runT===0&&ch.walk===null);
    const hold=ch.openingHold;
    assert(hold>=1&&hold<2);
    assert(!stepOpeningHold(ch,10,false),'camera movement does not consume opening delay');
    assert.equal(ch.openingHold,hold);
    assert(!stepOpeningHold(ch,hold-.01,true));
    assert(stepOpeningHold(ch,.02,true));
    assert(!ch.openingHidden);
  }
}
for(const key of ['captor','mechanicalBoss','carGunner','vcopReserve']){
  const ch={...base,[key]:true};assert(!stageOpeningCover(ch),'special encounter behavior preserved');
}
console.log('Opening cover: full concealment, independent 1–2 second holds and camera-gated action passed.');
