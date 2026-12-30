import assert from 'node:assert/strict';
import {trafficPose} from '../src/road-traffic.js';
const event={},lead={car:true,roadParamZ:-23,roadLane:2};
let prev=0;
for(let n=0;n<42*60;n++){
 const t=n/60,p=trafficPose(t,false,0,{},[]);
 assert.ok(Math.abs(prev-p.driver)<.11);
 if(Math.abs(p.z)<5)assert.ok(Math.abs(p.driver-p.lane)>3);
 prev=p.driver;
 const f=trafficPose(t,true,0,event,[lead]);
 if(t%7>5)assert.ok(f.lane>9);
 if(t%7<2)assert.equal(f.lane,2);
}
console.log('Rear avoidance clearance and forward impacts passed');
