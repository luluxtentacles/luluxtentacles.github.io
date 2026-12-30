import assert from 'node:assert/strict';
import {zoomGain,desktopAim,dragAim} from '../src/desktop-aim.js';
import {nextMeeting,meetBroker,stepMeeting} from '../src/sniper-relief.js';
const rect={width:800,height:400,left:0,top:0},p={x:300,y:140};
const event={movementX:70,movementY:35,clientX:370,clientY:175};
for(const locked of [true,false]){
 assert.deepEqual(desktopAim(p,event,rect,locked,7,3,false,p),{x:330,y:155});
 assert.deepEqual(desktopAim(p,event,rect,locked,7,3,true,p),{x:370,y:175});
}
assert.deepEqual(dragAim(p,{x:370,y:175},p,rect,zoomGain(6,3,false)),{x:335,y:157.5});
assert.deepEqual(dragAim(p,p,p,rect,3/7),p);
let last;
for(let i=0;i<72;i++){
 const plan=nextMeeting(),pair=[{role:'contract'},{role:'civilian',x:plan.x}];
 assert.notDeepEqual(plan,last);last=plan;
 meetBroker(pair,plan);
 for(let t=0;t<120;t+=.5){
  stepMeeting(pair[0],t);
  assert.ok(Math.abs(pair[0].x)>9&&pair[0].z<0&&pair[0].z>-56);
 }
}
console.log('Scope input and broker routes passed');
// A wheel crossing 3x must never resync to an offset hardware cursor.
let cursor={x:350,y:150},raw={x:630,y:180};
for(const zoom of [7,5,3.01,3,2.99,1.8,3,7]){
 assert.deepEqual(dragAim(cursor,raw,raw,rect,zoomGain(zoom,3,false)),cursor);
 const next={x:raw.x+2,y:raw.y};
 const moved=dragAim(cursor,next,raw,rect,zoomGain(zoom,3,false));
 assert.ok(moved.x>cursor.x&&moved.x<=cursor.x+3.34);
 raw=next;cursor=moved;
}
