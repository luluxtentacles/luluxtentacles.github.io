import * as T from 'three';
import {fixture} from './finishes.js?v=stone1';
import {fleetVehicle} from '../src/sg-cars.js?v=drive1';
const query=new URLSearchParams(location.search);
export const watch=query.get('section')==='ion'&&['street','gallery'].includes(query.get('flight'))?query.get('flight'):null;
const street=watch==='street';
export const name=street?'Orchard Road · Crosswalk':'Lucky Plaza · Gallery';
export const goal=street?'Identify the Broker and clear the roadblock. Protect the pedestrians.':'Find the Director among the gallery staff and clear the raiders on all floors.';
const streetSpots=[[-6,0,-6],[5,0,-20],[-3,0,-39],[7,0,-47],[-7,0,-55],[2,0,-60],[4,0,-9]];
const bay=i=>(i%8-3.5)*4.8;
export function prepare(c){
 const w=c.waves[street?0:1],cam=street?{x:0,y:12,z:53}:{x:0,y:13,z:48};
 for(const t of w.targetsInfo)t.place=street?"Orchard crossing":"gallery offices";
 Object.assign(w,{watch,locationTitle:name,stageAreaLabel:name,objective:goal,objectiveShort:street?'Identify the Broker':'Identify the Director',objectives:[goal],note:goal,time:145,rangeMin:50,rangeMax:125});
 w.vantage={name,cam,look:{x:0,y:street?1:11,z:street?-23:-11}};
 let enemy=0,guest=0;
 const seats=[1,30,18,11,23,34,6,26],taken=new Set();
 for(const a of w.chars)if(a.isTarget)taken.add(a.role==='contract'?13:seats[enemy++]);
 enemy=0;
 for(const a of w.chars){
  let x,y,z;
  if(street){
   if(a.role==='contract')[x,y,z]=[-10.55,.15,-28.5];
   else if(a.isTarget)[x,y,z]=streetSpots[enemy++];
   else {const i=guest++;x=(i%2?1:-1)*(9.6+(i%3)*.65);y=.15;z=-3-Math.floor(i/2)*4.3;}
  }else{
   let i;
   if(a.isTarget)i=a.role==='contract'?13:seats[enemy++];
   else{while(taken.has(guest))guest++;i=guest++}
   x=bay(i)+.58;y=3.5+Math.floor(i/8)*4;z=-11.6;
  }
  Object.assign(a,{x,y,z,homeX:x,homeZ:z,faceY:Math.atan2(cam.x-x,cam.z-z),place:street?'crosswalk':'gallery',spotGroup:street?'road':'window'});
  if(a.role==='civilian'){a.walk=null;a.off=0;a.lateral=0}
  if(a.walk){
   const g=w.walkGroups[a.walk],along=street,v=along?z:x;
   Object.assign(g,{axis:along?'z':'x',fixedX:x,fixedZ:z,min:v-.85,max:v+.85,pos:v});
  }
 }
 return Object.assign(c,{title:name,place:name,location:w.location,storyIn:goal,storyOut:'Sector secured.',rangeMin:w.rangeMin,rangeMax:w.rangeMax,waves:[w],routeVantageOrder:[0],routeLocations:[w.location],routeTitles:[name],routeVantages:[name],modeOrder:['sniper'],modes:['sniper']});
}
export function escapePath(c,exit){
 const {x,y,z}=c;
 if(street)return [{x,y,z},{x,y,z:z-2},{x,y,z:exit?-80:z-4}];
 return [{x,y,z},{x,y,z:z-2},{x:exit?Math.sign(x||1)*20:x-.6,y,z:z-3}];
}
export function buildWatch(scene){
 const parts=[],obj=new T.Object3D(),steel=0x334452,cream=0xe3dace,bronze=0xb98c56;
 const boxes=scene.userData.suiteBoxes=[];
 function box(x,y,z,w,h,d,color,solid=false){
  obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.updateMatrix();parts.push([obj.matrix.clone(),color]);
  if(solid)boxes.push({x,y:y-h/2,z,hw:w/2,h,hd:d/2});
 }
 function sign(text,x,y,z,w,h,c){
  const a=document.createElement('canvas');a.width=768;a.height=96;
  const g=a.getContext('2d');g.fillStyle=c;g.fillRect(0,0,768,96);
  g.fillStyle='#fff4dc';g.font='bold 58px sans-serif';g.textAlign='center';g.fillText(text,384,69,710);
  const map=new T.CanvasTexture(a);map.colorSpace=T.SRGBColorSpace;
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));mesh.position.set(x,y,z);scene.add(mesh);
 }
 function vehicle(x,z,i){
  const car=fleetVehicle({},[0x435862,0x933f36,0xd2b994,0x496378][i%4],i);
  car.position.set(x,.04,z);car.rotation.y=i%2?Math.PI:0;scene.add(car);
  box(x,.037,z,1.98,.015,4.53,0x373a3a);
  boxes.push({x,y:0,z,hw:.93,h:1.05,hd:2.2});
 }
 if(street){
  for(const s of [-1,1]){

   box(s*8.8,.11,-30,.22,.15,69,cream);
   for(let j=0;j<31;j++)box(s*8.8,.195,3-j*2.2,.23,.015,1.1,steel);
   for(const z of [-1,-16,-41,-59]){
    box(s*9.12,1.34,z,.09,2.55,.09,steel);
    box(s*9.12,2.48,z,.43,.93,.32,steel);
    for(let k=0;k<3;k++)box(s*9.12,2.75-k*.27,z+.17,.2,.19,.04,k===0?0xff4d36:0x152634);
   }
  }
  for(let i=-9;i<=9;i++)box(i*.86,.046,-12,.45,.015,3.3,0xf3eada);
  for(const [i,[x,,z]] of streetSpots.entries()){
   box(x,.47,z+1.03,2.3,.91,.54,0x797f65,true);
   for(let j=-2;j<=2;j++)box(x+j*.45,.48,z+1.31,.032,.88,.035,steel);
   box(x,.91,z+1.04,2.28,.08,.57,0xb0a383);
  }
  vehicle(-2,-15,0);vehicle(4,-35,1);vehicle(-6,-27,3);vehicle(1,-52,2);
  sign('ORCHARD ROAD   →',-10,3.2,-16,5,.7,'#156958');
 }else{
  // This volume fits the 40 x 8 m cut in the Lucky Plaza mesh.
  const glass=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshPhongMaterial({
   color:0x83b6c5,specular:0xcdefff,transparent:true,opacity:.17,depthWrite:false
  }),80);
  glass.name='Lucky Plaza glazing';scene.add(glass);
  const broken=new Set();
  scene.userData.windowHit=(origin,dir,limit=Infinity)=>{
   if(dir.z>=0)return;
   const t=(-10-origin.z)/dir.z;
   if(t<=0||t>=limit)return;
   const x=origin.x+t*dir.x,y=origin.y+t*dir.y;
   const i=Math.floor((x+19.2)/4.8),j=Math.floor((y-3.5)/4);
   if(i<0||i>=8||j<0||j>=5)return;
   const h=y-3.5-j*4,u=x-bay(i);
   if(h<=.9||h>=3.6||Math.abs(u)<=.055||Math.abs(u)>=2.30)return;
   const id=(j*8+i)*2+Number(u>0);
   if(broken.has(id))return;
   broken.add(id);glass.setMatrixAt(id,new T.Matrix4().makeScale(0,0,0));
   glass.instanceMatrix.needsUpdate=true;
  };
  box(0,13,-17.05,40,20.5,.46,steel,true);

  for(let j=0;j<5;j++){
   const y=3.5+4*j;
   box(0,y-.16,-13.2,40,.32,7.4,cream,true);
   // Stone spandrels conceal the cropped edges of the former window grid.
   box(0,y+.255,-9.34,38.5,1.18,.16,j%2?0xe2d5bb:0xc5bda9);
   box(0,y+.815,-9.28,38.55,.065,.33,bronze);
   for(let i=0;i<8;i++){
    const x=bay(i),shade=[0x38576b,0x95765e,0x4f776f,0x946152][(i+j)%4];
    for(const side of [-1,1]){
     obj.position.set(x+side*1.18,y+2.25,-10);obj.scale.set(2.25,2.7,1);obj.updateMatrix();
     glass.setMatrixAt((j*8+i)*2+Number(side>0),obj.matrix);
    }
    box(x,y+2.25,-10,.11,2.7,.14,steel,true);
    box(x,y+3.64,-10,4.8,.08,.19,bronze,true);
    if((i+j)%3===0){
     box(x+1.64,y+.37,-13.72,.8,.74,.82,bronze);
     for(let k=-1;k<=1;k++)box(x+1.64+k*.19,y+1.01,-13.72,.24,.6+.2*k,.45,0x55784e);
    }else{
     box(x+1.61,y+.57,-13.9,1.2,1.14,.52,0x664638);
     for(let k=0;k<3;k++)box(x+1.61,y+.2+k*.36,-13.61,1.07,.3,.08,cream);
    }
    // Recessed jambs bridge the native facade and inset glazing.
    for(const side of [-1,1])box(x+side*2.35,y+2.25,-9.71,.1,2.8,.67,bronze,true);
    for(const h of [.88,3.62])box(x,y+h,-9.71,4.8,.08,.67,steel,true);
    box(x,y+1.9,-16.6,4.76,3.8,.15,shade);
    box(x-2.39,y+1.9,-12, .17,3.8,4.5,steel,true);
    box(x,y+.42,-10,4.74,.84,.25,steel,true);
    box(x,y+.86,-10,4.76,.08,.3,bronze);
    box(x,y+3.56,-12,3.6,.07,.24,0xffefcf);
    const variant=(i*3+j*7+i*j)%5;
    const desk=x+(variant%2?1:-1)*1.52;
    box(desk,y+.84,-12.5,1.48,.09,.83,0x9c7753);
    for(const dx of [-.62,.62])box(desk+dx,y+.4,-12.5,.08,.8,.73,steel);
    if(variant<3){
    box(desk,y+.98,-12.5,.075,.22,.1,steel);
    box(desk,y+1.24,-12.5,.74,.49,.08,steel);
    box(desk,y+1.24,-12.45,.65,.41,.02,0x87ced7);
    }else{
     for(let k=0;k<6;k++)box(desk-.48+k*.15,y+1.08,-12.5,.13,.35+(k%3)*.06,.3,[cream,shade,steel][k%3]);
    }
    if(variant===1||variant===3){
     for(let k=0;k<5;k++){
      box(x,y+.5+k*.54,-16,3.7,.06,.48,0x664638);
      for(let h=0;h<11;h++)box(x-1.57+h*.31,y+.74+k*.54,-16,.25,.34+.05*((k+h)%3),.32,[shade,cream,bronze,steel][(k+h+i)%4]);
     }
    }else for(let k=0;k<3;k++){
     box(x+k-1,y+2.1,-16.4,.86,1.4,.09,cream);
     box(x+k-1,y+2.1,-16.32,.71,.52+(i+j+k)%3*.29,.1,k===1?bronze:shade);
    }
   }
  }
  box(19.2,13.38,-12,.17,20,4.5,steel,true);
  box(0,23.5,-13.4,40,.52,8,cream);
  sign('L U C K Y    P L A Z A',0,2,-9.31,16,1.6,'#273948');
  for(const x of [-16,-11,11,16])box(x,1.5,-9.47,.65,3,1,bronze);

 }
 const batches=new Map();
 for(const [matrix,color] of parts){
  const size=new T.Vector3().setFromMatrixScale(matrix);
  const kind=color===0xffefcf||color===0x87ced7?'light':
   color===steel||color===bronze?'steel':
   color===0x9c7753||color===0x664638?'wood':
   street&&size.z>60?'slab':street?'concrete':
   size.z>6&&size.y<1?'granite':'plaster';
  if(!batches.has(kind))batches.set(kind,[]);
  batches.get(kind).push([matrix,color]);
 }
 const geo=new T.BoxGeometry();
 for(const [kind,items] of batches){
  const mat=kind==='light'?new T.MeshBasicMaterial():fixture(0xffffff,['wood','steel'].includes(kind)?kind:'wall');
  if(['slab','concrete','granite','plaster'].includes(kind)){
   const map=new T.TextureLoader().load(new URL('./sg/scan/hi/'+kind+'.webp',import.meta.url).href);
   map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8;map.colorSpace=T.SRGBColorSpace;
   mat.map=map;mat.bumpMap=map;mat.bumpScale=.006;
   const fit=mat.onBeforeCompile;mat.onBeforeCompile=s=>{fit(s);s.vertexShader=s.vertexShader.replace('vMapUv=uv*metric/tileSize;','vMapUv=uv*metric/tileSize; vBumpMapUv=vMapUv;')};
  }
  const mesh=new T.InstancedMesh(geo,mat,items.length);
  mesh.name='Watch · '+kind;
  items.forEach(([matrix,color],i)=>{
   mesh.setMatrixAt(i,matrix);
   mesh.setColorAt(i,new T.Color(color).multiplyScalar(kind==='light'?1:1.4));
  });
  scene.add(mesh);
 }
 return {decor:[],updaters:[]};
}
