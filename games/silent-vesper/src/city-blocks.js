// Original city parcels. A fixed camera needs only a neighbourhood. The
// highway uses the same architecture with a moving ring of street addresses.
import * as THREE from 'three';
import {facadeArt} from './art-images.js?v=sv152';
export const STOREY=3.3;
// Level numbers are one-based above street grade. A closed shell only
// needs metadata; active frontages also build their floors and walls.
export function addressAt(parcel,height){
 const floor=Math.floor((height-(parcel.base||0))/parcel.storey);
 return floor<0?'B'+(-floor):floor<parcel.floors?'L'+(floor+1):'ROOF';
}
export function frontage(style,width,height){
 if(typeof document==="undefined")return new THREE.MeshBasicMaterial({color:0x536472});
 const skin=elevation(style).clone();
 skin.map=skin.map.clone();skin.map.repeat.set(width/14,height/(8*STOREY));skin.map.needsUpdate=true;
 return skin;
}
const hash=(x,z,k=0)=>{
 let h=Math.imul(x+33,73856093)^Math.imul(z-71,19349663)^Math.imul(k+1,83492791);
 h=Math.imul(h^(h>>>16),0x45d9f3b);return (h^(h>>>16))>>>0;
};
const sheets=[];
export function elevation(kind){
 if(sheets[kind])return sheets[kind];
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=1024;
 const g=canvas.getContext('2d'),rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
 const wall=['#46505c','#714e43','#344553','#585955'][kind];
 rect(0,0,512,1024,wall);
 const detail=facadeArt(['officewindow','brickwindow','towerwindow','apartment'][kind]);
 if(detail){g.globalAlpha=.38;for(let y=0;y<1024;y+=128)for(let x=0;x<512;x+=128)g.drawImage(detail,x,y,128,128);g.globalAlpha=1;}
 for(let level=0;level<8;level++){
   const y=level*128;
   rect(0,y,512,5,'#202932');rect(0,y+5,512,2,'#808382');
   for(let bay=0;bay<6;bay++){
     const r=hash(bay,level,kind),x=bay*512/6+(kind%2?13:3),w=kind%2?59:79,h=kind===2?108:85;
     const lit=r%10<(kind===2?3:2);
     rect(x-3,y+9,w+6,h+9,'#161e28');
     const glass=g.createLinearGradient(x,y+12,x,y+12+h);
     glass.addColorStop(0,lit?(r%3?'#ffe1a7':'#bde3ee'):'#516575');
     glass.addColorStop(.32,lit?(r%3?'#c79356':'#789eae'):'#2c414f');
     glass.addColorStop(1,lit?'#594440':'#121e2b');
     rect(x,y+12,w,h,glass);
     if(r%3===0)for(let k=0;k<12+(r>>5&31);k+=4)rect(x,y+12+k,w,2,'#29364588');
     rect(x+w*.52,y+12,3,h,'#25303a');rect(x,y+33,w,3,'#24313b');
     rect(x-3,y+14+h,w+6,3,'#848788');
     if(kind===3){rect(x-9,y+80,w+18,4,'#161f28');for(let i=0;i<w+18;i+=9)rect(x-9+i,y+81,2,32,'#212932');rect(x-10,y+113,w+20,8,'#899091');}
   }
 }
 for(let i=0;i<3100;i++)rect(hash(i,5)%512,hash(i,2)%1024,1,hash(i,8)%33,'#09131a12');
 const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
 map.wrapS=map.wrapT=THREE.RepeatWrapping;map.anisotropy=4;
 const mat=new THREE.MeshBasicMaterial({map});
 // Preserve storey height on all four sides, regardless of building size.
 mat.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`
 #include <uv_vertex>
 #ifdef USE_INSTANCING
 vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
 vMapUv=uv*vec2(max(1.,floor((abs(normal.x)>.5?size.z:size.x)/2.4))/6.,size.y/26.4);
 vMapUv.y+=floor(abs(instanceMatrix[3].x)*3.)/8.;
 #endif`);};
 return sheets[kind]=mat;
}
let solid;
const plain=()=>solid??=new THREE.MeshBasicMaterial({color:0xffffff});
function batch(parent){
 const buckets=new Map();
 function put(x,y,z,w,h,d,color,style=-1){
   if(!buckets.has(style))buckets.set(style,[]);
   buckets.get(style).push([x,y+h/2,z,w,h,d,color]);
 }
 function finish(){
   const matrix=new THREE.Matrix4(),color=new THREE.Color();
   for(const [style,items] of buckets){
     const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(),style<0?plain():elevation(style),items.length);
     items.forEach(([x,y,z,w,h,d,tint],i)=>{
       matrix.makeScale(w,h,d);matrix.setPosition(x,y,z);mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color.setHex(tint));
     });
     mesh.computeBoundingSphere();mesh.computeBoundingBox();parent.add(mesh);
   }
 }
 return {put,finish};
}
function block(put,x,z,key,near,limit=150){
 const shape=key%4,style=0,w=11+(key>>>5)%6,d=11+(key>>>10)%6;
 const floors=Math.min(Math.floor((limit-4)/3.3),3+(key>>>15)%(shape%2?7:24));
 if(floors<1)return;
 const h=floors*STOREY,setback=floors>10&&key%3===0,base=setback?13.2:0;
 if(setback)put(x,0,z,w+2,base,d+2,0xc4c9cc,1);
 put(x,base,z,w,h-base,d,[0xfafaff,0xc9cbd7,0xe8e5de,0xc2d4d9][key>>>22&3],style);
 put(x,h,z,w+.4,.32,d+.4,0x303b46);
 const parcel={x,z,w,d,floors,storey:STOREY,entrance:{x,z:z+d/2+(setback?1:0)}};
 if(!near)return parcel;
 put(x+1,h+.32,z-1,w*.5,2.15,d*.38,0x515e68);
 for(let i=-1;i<=1;i++)put(x+i*1.6,h+.32,z+3,1.25,.78,1.4,0x79868b);
 const accent=[0x87cacf,0xe4ae75,0x9aaddf,0xd89773][style];
 put(x,3.15,z,w+.64,.24,d+.64,0x252d37);
 put(x,3.38,z,w+.51,.09,d+.51,accent);
 if(shape===2){put(x,h+.32,z,.13,3,.13,0x828f98);put(x,h+3.32,z,.22,.25,.22,0xff634e);}
 return parcel;
}
// Reserve the entire line of sight, including lateral NPC movement.
export function cityLimits(loc,rooms=[]){
 const bounds=rooms.filter(r=>r.center).map(r=>({x:r.center.x,z:r.center.z,r:Math.hypot(r.halfD||12,r.geoHalfW||r.halfW||10)+15}));
 return (x,z)=>{
   if(bounds.some(b=>Math.hypot(x-b.x,z-b.z)<b.r))return 0;
   for(const v of loc?.vantages||[]){
     const a=v.cam,b=v.look,dx=b.x-a.x,dz=b.z-a.z;
     const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));
     if(Math.hypot(x-a.x-t*dx,z-a.z-t*dz)<17+23*t)return 0;
   }
   return 155;
 };
}
export function fillDistrict(ground,loc,rooms,id){
 const work=fillDistrictSteps(ground,loc,rooms,id);while(!work.next().done){}
}
export function* fillDistrictSteps(ground,loc,rooms,id){
 const {spacing:s,coast}=ground.userData;
 const city=new THREE.Group();city.name='Vesper district';ground.add(city);
 const {put,finish}=batch(city),limit=cityLimits(loc,rooms);
 const seed=[...id].reduce((a,b)=>a*31+b.charCodeAt(0)|0,0);
 const parcels=city.userData.parcels=[];let count=0;
 for(let i=-19;i<19;i++)for(let j=-19;j<19;j++){
   if(j===-19)yield;
   const x=(i+.5)*s,z=(j+.5)*s,X=x+ground.position.x,Z=z+ground.position.z;
   const distance=Math.hypot(X,Z),key=hash(i,j,seed);
   if(ground.userData.exclude&&ground.userData.exclude.some(r=>X>r.x0&&X<r.x1&&Z>r.z0&&Z<r.z1))continue;
   if(distance>510||coast&&Z>-60||Math.abs(X)<(id==='concourse'?55:33)&&Z>-52&&Z<105)continue;
   if(loc&&Math.abs(X)<106&&Math.abs(Z-39)<22)continue;
   if(id==='canal'&&Math.abs(X)<48&&Z>-54&&Z<104)continue;
   const top=limit(X,Z);if(!top)continue;
   if(distance<150&&key%11===0){
     put(x,.2,z,16,.12,16,0x355049);
     for(let b=-1;b<=1;b++)for(const side of [-1,1]){
       put(x+side*5,.32,z+b*5,.22,2.8,.22,0x53453c);
       put(x+side*5,2,z+b*5,3.8,3.5,3.6,0x304b43);
     }
     continue;
   }
   parcels.push(block(put,x,z,key,distance<180,top));count++;
 }
 city.userData.buildings=count;yield;finish();
}

// Roadside blocks retain a fixed pool of GPU buffers. Only the addresses
// crossing the fog boundary get new buildings.
export function highwayDistrict(scene,pose,forward){
 const rows=Array.from({length:15},()=>{
   const row=new THREE.Group();row.name='City cross street';scene.add(row);return row;
 });
 const matrix=new THREE.Matrix4(),color=new THREE.Color();
 function rebuild(row,address){
   row.userData.address=address;
   const counts=[0,0];
   if(!row.children.length)for(let i=0;i<2;i++){
     const m=new THREE.InstancedMesh(new THREE.BoxGeometry(),i===1?plain():elevation(0),i===1?112:16);
     m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);row.add(m);
   }
   function put(x,y,z,w,h,d,tint,style=4){
     const slot=style===4?1:0,m=row.children[slot],i=counts[slot]++;
     matrix.makeScale(w,h,d);matrix.setPosition(x,y+h/2,z);m.setMatrixAt(i,matrix);m.setColorAt(i,color.setHex(tint));
   }
   for(const side of [-1,1]){
     const key=hash(address,side);
     put(54*side,-.42,0,83,.27,30,0x303c48);
     put(54*side,-.14,0,82,.2,21,0x566271);
     for(let j=0;j<4;j++){
       const x=side*(23+20*j);
       block(put,x,0,hash(address,side,j),j<2,j===0?28:104);
     }
     for(let i=0;i<5;i++)put(side*14,.002,11.8+i*.84,2.2,.02,.4,0xb2b7ac);
     put(side*14.1,.07,0,1.1,2.55,6,0x26333f);
     put(side*13.52,.46,0,.09,1.86,5.5,key%2?0xc79462:0x698e99);
     for(let k=-2;k<=2;k++)put(side*13.45,.44,k,.08,2,.08,0x202834);
   }
   row.children.forEach((m,i)=>{m.count=counts[i];m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;m.computeBoundingSphere();});
 }
 return clock=>{
   const travel=clock*27.5*(forward?1:-1);
   rows.forEach((row,i)=>{
     const cycle=Math.floor((i*30+travel)/450),address=i-cycle*15;
     if(row.userData.address!==address)rebuild(row,address);
     const p=pose(address*30+travel-255,clock,0,forward);
     row.position.set(p.x,0,p.z);row.rotation.y=p.yaw;
   });
 };
}
