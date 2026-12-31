import * as T from 'three';
import {buildCar,SPECS,paintAtlas} from './sg-fleet.js?v=drive1';
let atlas;
const sources=new Map();
export function fleetVehicle(ch,color,variant){
 const boss=!!ch.bossVehicle,heavy=boss||variant%2===0;
 const kind=heavy?'suv':'sedan',sp=SPECS[kind],belt=heavy?1.075:.94;
 atlas??=paintAtlas();
 if(!sources.has(kind))sources.set(kind,buildCar(sp,atlas,true));
 const src=sources.get(kind),{position:p,normal:n,aPiv:v,aMat:m,aCol:c,aUv:uv}=src.attributes;
 const root=new T.Group(),wheels=[],parts=new Map();
 const paint=new T.Color(boss?0x444e54:color),rgb=new T.Color();
 const map=new T.CanvasTexture(atlas.cv);map.flipY=false;map.colorSpace=T.SRGBColorSpace;
 const body=new T.MeshStandardMaterial({map,vertexColors:true,metalness:.31,roughness:.39});
 body.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',
 'vec4 decal=texture2D(map,vMapUv); diffuseColor.rgb=mix(diffuseColor.rgb,decal.rgb,decal.a);')};
 const glass=new T.MeshPhongMaterial({color:0x7697ad,transparent:true,opacity:.24,depthWrite:false,side:T.DoubleSide});
 // Convert the fleet shader's pivot stream into independently hittable wheels.
 for(let j=0;j<src.index.count;j+=3){
  const a=src.index.getX(j),wheel=v.getW(a)>0;
  const x=-v.getX(a),y=v.getY(a),z=-v.getZ(a);
  const key=wheel?x+','+z:m.getZ(a)===20?'glass':'body';
  const ids=[a,src.index.getX(j+1),src.index.getX(j+2)];
  if(boss&&ids.every(i=>p.getY(i)>1.51)&&ids.some(i=>p.getZ(i)<-.61&&Math.abs(p.getX(i))<.48))continue;
  if(!parts.has(key))parts.set(key,{x,y,z,pos:[],nor:[],col:[],tex:[]});
  const o=parts.get(key);
  for(const i of ids){
   o.pos.push(-p.getX(i)-x,p.getY(i)-y,-p.getZ(i)-z);
   o.nor.push(-n.getX(i),n.getY(i),-n.getZ(i));
   rgb.setRGB(c.getX(i),c.getY(i),c.getZ(i),T.SRGBColorSpace);
   if(c.getW(i))rgb.multiply(paint);
   rgb.multiplyScalar(.5+m.getW(i)/510);o.col.push(rgb.r,rgb.g,rgb.b);
   o.tex.push(uv.getX(i),uv.getY(i));
  }
 }
 for(const [key,o] of parts){
  const geo=new T.BufferGeometry();
  for(const [k,data,size] of [['position',o.pos,3],['normal',o.nor,3],['color',o.col,3],['uv',o.tex,2]])geo.setAttribute(k,new T.Float32BufferAttribute(data,size));
  const mesh=new T.Mesh(geo,key==='glass'?glass:body);
  mesh.name="SGWorld "+key;
  if(!o.y){root.add(mesh);continue}
  const pivot=new T.Group(),spin=new T.Group();
  pivot.position.set(o.x,o.y,o.z);root.add(pivot);pivot.add(spin);spin.add(mesh);
  wheels.push({pivot,spin,tyre:mesh,side:Math.sign(o.x),front:o.z<0,damaged:false,radius:sp.R});
 }
 const steel=new T.MeshStandardMaterial({color:0x303a40,roughness:.52,metalness:.48});
 const trim=new T.MeshStandardMaterial({color:0x626b6c,metalness:.62});
 const red=new T.MeshBasicMaterial({color:0xff4231});
 function panel(x,y,z,w,h,d,mat=steel){
  const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),mat);mesh.position.set(x,y,z);root.add(mesh);return mesh;
 }
 // The native chassis has a downward-facing skin but no cabin-facing cap.
 // Leave the moving player door and its existing carpeted floor intact.
 if(!ch.player){
  const liner=new T.MeshStandardMaterial({color:0x24282b,roughness:.93});
  const pan=panel(0,sp.sill+.101,0,sp.W-.15,.095,sp.wb-.56,liner);
  pan.name='Cabin floor';
  panel(0,sp.sill+.10,0,sp.W-.61,.085,sp.L-.66,liner);
  for(const end of [-1,1])panel(0,(belt+sp.sill)/2,end*(sp.wb-.63)/2,sp.W-.15,belt-sp.sill-.12,.075,liner);
 }
 for(const side of [-1,1]){
  if(!ch.player)panel(.39*side,belt-.045,.04,.48,.51,.13).rotation.x=.13;
  if(!ch.player)panel(.39*side,belt+.26,.09,.25,.19,.12);
  if(!heavy)continue;
  panel(.92*side,.79,0,.07,.43,1.8);
  panel(.95*side,.43,0,.13,.1,1.92,trim);
  panel(.65*side,.54,2.23,.34,.24,.12);
  panel(.62*side,.61,-2.25,.09,.71,.12);
  if(boss){
   panel(.51*side,1.73,1.14,.12,.32,1.12);
   panel(.51*side,1.91,1.14,.14,.05,1.15,trim);
   panel(.65*side,1.15,2.01,.29,.09,.07,red);
  }
 }
 if(heavy){
  panel(0,.52,2.28,1.82,.14,.12,trim);
  for(const h of [.43,.81])panel(0,h,-2.32,1.69,.075,.09,trim);
  if(boss)panel(0,1.62,.26,1.12,.09,.62);
 }
 root.userData={sgFleet:true,wheels,kind,profile:{kind,width:sp.W/2,height:sp.H,belt},driverSeat:new T.Vector3(-.39,sp.H-.15,-.48),driverHip:new T.Vector3(-.39,belt-.24,-.365),
 bounds:{hw:sp.W/2,hd:sp.L/2,lo:sp.sill,hi:belt,cabin:{hw:sp.hwB,z0:-sp.cowl,z1:-sp.rbase,lo:belt-.03,hi:sp.H}}};
 return root;
}

// The shield turns with the gun. Keep the sight channel and muzzle clear.
export function armourMount({mount}){
 const steel=new T.MeshStandardMaterial({color:0x424b50,metalness:.45,roughness:.48});
 for(const side of [-1,1]){
  const plate=new T.Mesh(new T.BoxGeometry(.35,.38,.045),steel);
  plate.position.set(side*.29,-.025,.4);plate.rotation.y=side*.27;plate.rotation.x=-.15;mount.add(plate);
 }
 const caseMesh=new T.Mesh(new T.BoxGeometry(.25,.29,.42),new T.MeshStandardMaterial({color:0x64634a}));
 caseMesh.position.set(-.36,-.14,.03);mount.add(caseMesh);
}

// Slice the actual sedan skin at the rear door seams. Interpolate atlas UV,
// colour and normal at every intersection, keeping both halves of the panel.
export function playerShell(color,side){
 const root=fleetVehicle({player:true},color,1);
 root.name='SGWorld sedan · player';
 const glass=root.getObjectByName('SGWorld glass'),body=root.getObjectByName('SGWorld body');
 const attrs=['position','normal','color','uv'];
 function data(mesh,i){
  return attrs.flatMap(k=>{
   const a=mesh.geometry.attributes[k];
   return Array.from(a.array.subarray(i*a.itemSize,(i+1)*a.itemSize));
  });
 }
 function geo(rows){
  const g=new T.BufferGeometry();
  let off=0;
  for(const k of attrs){
   const stride=k==='uv'?2:3;
   g.setAttribute(k,new T.Float32BufferAttribute(rows.flatMap(r=>r.slice(off,off+stride)),stride));
   off+=stride;
  }
  return g;
 }
 // Roll down rear side windows, leaving the windscreen and rear glass intact.
 const keep=[];
 for(let i=0;i<glass.geometry.attributes.position.count;i+=3){
  const tri=[0,1,2].map(j=>data(glass,i+j));
  if(!tri.every(v=>Math.abs(v[0])>.57&&v[2]>.21&&v[2]<1.13))keep.push(...tri);
 }
 glass.geometry.dispose();glass.geometry=geo(keep);
 glass.material.opacity=.13;
 body.material.side=T.DoubleSide;
 const pivot=new T.Group();pivot.position.set(side*.846,0,.20);
 pivot.name='Rear passenger door';root.add(pivot);
 const fixed=[],door=[];
 const fan=(list,poly)=>{for(let i=2;i<poly.length;i++)list.push(poly[0],poly[i-1],poly[i])};
 const planes=[p=>side*p[0]-.59,p=>p[1]-.29,p=>1.365-p[1],p=>p[2]-.2,p=>1.06-p[2]];
 for(let i=0;i<body.geometry.attributes.position.count;i+=3){
  let poly=[0,1,2].map(j=>data(body,i+j));
  for(const f of planes){
   if(!poly.length)break;
   const outside=[],inside=[];
   let u=poly.at(-1);
   for(const v of poly){
    if((f(u)>=0)!==(f(v)>=0)){
     const t=f(u)/(f(u)-f(v)),cut=u.map((x,k)=>x+t*(v[k]-x));
     inside.push(cut);outside.push(cut);
    }
    (f(v)>=0?inside:outside).push(v);u=v;
   }
   fan(fixed,outside);poly=inside;
  }
  fan(door,poly);
 }
 body.geometry.dispose();body.geometry=geo(fixed);
 const skin=new T.Mesh(geo(door),body.material);
 skin.position.copy(pivot.position).negate();pivot.add(skin);
 root.userData.openDoor=pivot;
 return root;
}
