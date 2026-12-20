import {airPursuitPose} from './mechanical-encounters.js?v=sv108';
// Flight choreography in the exact coordinates of the connected roof map.
// The camera orbits a limited arc so every roof target remains in frame.
export function rooftopFlight(layout){
 const room=layout.rooms[0],cam=layout.scenes[0].cam;
 const center={x:room.center.x,y:room.floorY+1,z:room.center.z};
 const bearing=Math.atan2(cam.x-center.x,cam.z-center.z);
 return {center,bearing,radius:31,height:19.5,roofY:room.floorY};
}
export function aerialPose(flight,t){
 if(flight.kind==='convoy')return {cam:{x:5+Math.sin(t*.21)*3,y:13+Math.sin(t*.33)*.8,z:29+Math.sin(t*.17)*2},look:{...flight.center}};
 if(flight.kind==='pursuit')return airPursuitPose(t,flight.reverse);
 const a=flight.bearing+Math.sin(t*.105)*.65;
 const radius=flight.radius+Math.sin(t*.14)*1.1;
 return {cam:{x:flight.center.x+Math.sin(a)*radius,y:flight.roofY+flight.height+Math.sin(t*.54)*.25,z:flight.center.z+Math.cos(a)*radius},
 look:{...flight.center}};
}
