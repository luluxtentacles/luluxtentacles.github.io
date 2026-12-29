// Authored rolling stock. Coordinates are shared by encounters, navigation,
// door thresholds and the vehicle shell. Negative Z runs towards the cab.
export function metroLine(seed=1){
 const rooms=[],scenes=[],covers=[],enemySpots=[],civSpots=[],transitions=[],areas=[];
 const point=(x,z)=>({x,y:0,z});
 for(let i=0;i<3;i++){
   const z=-23*i,side=i%2?1:-1,doorZ=i?z:z+9.25,inside=point(side*2,doorZ);
   const portal={id:'train-door-'+i,scene:i,side,kind:'vestibule',width:2,depth:2.1,inside,threshold:point(side*2.8,doorZ),end:point(side*4.55,doorZ)};
   rooms.push({scene:i,center:point(0,z),yaw:0,dir:'forward',dirVec:{x:0,z:-1},halfD:10.5,halfW:2.8,walkHalfW:2.8,geoHalfW:2.8,x0:-2.8,x1:2.8,z0:z-10.5,z1:z+10.5,floorY:0,theme:'train',enclosed:true,portal,entryDoor:point(0,z+10.5),entryInside:point(0,z+9.5),exitDoor:point(0,z-10.5),exitInside:point(0,z-9.5),fleeLeft:point(-2,z),fleeRight:point(2,z)});
   scenes.push({seatSide:i?side:(seed&1?1:-1),cam:{x:i?side*.24:(seed&1?1:-1)*1.35,y:1.59,z:z+8.9},look:{x:i?0:(seed&1?1:-1)*.65,y:1.32,z:z-6}});
   areas.push({scene:i,name:['Westbound local','Quiet carriage','Front carriage'][i],floorY:0,theme:'train'});
   for(let j=0;j<8;j++){
     const s=j%2?1:-1,x=s*1.61,p=z+3.7-Math.floor(j/2)*3.5-(j%2)*.45;
     covers.push({...point(x,p),scene:i,kind:'shelf',group:'vc-shelf',rot:0});
     enemySpots.push({...point(x,p-1.5),scene:i,id:'commuter-'+i+'-'+j,place:'behind a seat',group:'vc-shelf',faceY:0,peekSide:-s,peekX:x,peekZ:p-1.5});
   }
   for(const s of [-1,1])civSpots.push({...point(s*1.86,z+5.1),scene:i,id:'passenger-'+i+'-'+s,group:'passenger',place:'in the aisle',faceY:0});
   for(const [x,zc] of [[-1.86,1.7],[1.86,1.7],[-1.86,-5.4],[1.86,-5.4]])civSpots.push({...point(x,z+zc),scene:i,id:'passenger-'+i+'-'+civSpots.length,group:'passenger',place:'in the aisle',faceY:0});
   if(i){
     const exit=rooms[i-1].exitDoor,entry=rooms[i].entryDoor;
     transitions.push({from:i-1,to:i,exit,entry,corner:point(0,z+11.5),dirOut:{x:0,z:-1},dirIn:{x:0,z:-1},straight:true,enclosed:true,armA:1,armB:1,halfW:1.14,y0:0,y1:0,z0:exit.z,z1:entry.z,kind:'corridor',label:'NEXT CARRIAGE',route:[exit,entry].map(p=>({...p,y:1.59}))});
   }
 }
 return {id:'night-line-'+seed,name:'Night Line · Westbound',seed,train:true,chain:true,kind:'rooms',theme:'train',yaw:0,rooms,scenes,areas,covers,enemySpots,civSpots,spots:[...enemySpots,...civSpots],labels:{'vc-shelf':'behind a seat',passenger:'in the carriage'},pairs:[],routes:[],portals:rooms.map(r=>r.portal),transitions,railCtrl:transitions.map(t=>t.corner),floors:[0,0,0],floorBands:rooms.map(r=>[r.z0,r.z1]),roomHalf:2.8,doorHalf:1.14,roomHeight:2.92,bounds:{xMin:-5,xMax:5,zMin:-60,zMax:12}};
}


// Resolve the side-platform door of the carriage that contains the live camera.
// The last room is not always the active carriage during a multi-car train run.
export function nearestTrainSideExit(layout, position) {
  const rooms = Array.isArray(layout?.rooms) ? layout.rooms : [];
  if (!position || !Number.isFinite(position.x) || !Number.isFinite(position.z)) return null;
  let best = null, bestDistance = Infinity;
  for (const room of rooms) {
    const portal = room?.portal;
    if (!portal?.inside || !portal?.threshold || !portal?.end) continue;
    const dx = position.x - portal.inside.x, dz = position.z - portal.inside.z;
    const distance = dx * dx + dz * dz;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = { room, portal, distanceSq: distance };
    }
  }
  return best;
}
