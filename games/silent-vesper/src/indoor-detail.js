import * as T from 'three';

const cache=new Map();
function image(key,w,h,draw){
 if(!cache.has(key)){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  draw(c.getContext('2d'),w,h);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
  t.wrapS=t.wrapT=T.RepeatWrapping;cache.set(key,t);
 }
 return cache.get(key);
}

// 2.4 m square tiles. Vary the direction of the carpet pile in adjacent
// squares, with a separate flecked safety vinyl finish on rolling stock.
export function roomFloor(w,d,train){
 const texture=image(train?'vinyl':'weave',768,768,(g,n)=>{
  let seed=1468;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const a=g.createImageData(n,n);
  for(let j=0;j<n*n;j++){
   const x=j%n,y=Math.floor(j/n),i=x>>7,k=y>>7;
   const line=(i+k)%2?x:y;
   const pile=6*Math.sin(line*1.12)+5*Math.sin(line*.25)+4*Math.cos(i*41+k*13);
   const edge=x%128<1||y%128<1;
   const v=train?138+18*rnd():88+26*rnd()+pile-(edge?23:0);
   a.data.set([v-14,v-2,v+6,255],j*4);
  }
  g.putImageData(a,0,0);
  if(train)for(let i=0;i<34000;i++){
   g.fillStyle=rnd()<.45?'#46576895':'#e4e7df96';g.fillRect(rnd()*n,rnd()*n,rnd()*3+.5,rnd()*2+.6);
  }
 }).clone();
 texture.repeat.set(w/2.4,d/2.4);texture.needsUpdate=true;
 const m=new T.MeshStandardMaterial({map:texture,bumpMap:texture,bumpScale:.002,roughness:train?.52:.92});
 m.onBeforeCompile=s=>{
  s.uniforms.deckSize={value:new T.Vector2(w,d)};
  s.vertexShader='varying vec2 deckUV;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\ndeckUV=uv;');
  s.fragmentShader='uniform vec2 deckSize;varying vec2 deckUV;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec2 pt=(deckUV-.5)*deckSize;
   float rim=smoothstep(0.,1.15,deckSize.x*.5-abs(pt.x));
   vec2 lightDist=fract(pt/vec2(3.3,3.5)+.5)-.5;
   diffuseColor.rgb*=(.55+.45*rim)*(.78+.32*exp(-dot(lightDist,lightDist)*10.));
  `);
 };
 m.customProgramCacheKey=()=> 'deck-light-185';
 return m;
}

function screenMap(){
 return image('terminal',512,288,(g,w,h)=>{
  g.fillStyle='#172731';g.fillRect(0,0,w,h);g.fillStyle='#22545f';g.fillRect(0,0,w,40);
  g.fillStyle='#e0fbff';g.font='bold 19px monospace';g.fillText('ORCHARD   /   BUILDING SERVICES',16,27);
  for(let i=0;i<10;i++){
   g.fillStyle=i===7?'#ffb163':'#94d9bd';g.fillRect(16,57+i*21,8,8);
   g.fillStyle='#618195';g.fillRect(34,57+i*21,62+i*9,7);
   for(let j=0;j<4;j++)g.fillRect(170+j*81,57+i*21,35+((i+2*j)*13)%35,6);
  }
 });
}

// Assemble repeated fittings in material batches. Leave the centreline and
// the full service door recess clear in each rotated room.
export function officeDetail(g,room,H){
 const y=room.floorY||0,r=room.walkHalfW||room.halfW,d=room.halfD;
 const batches=new Map(),dummy=new T.Object3D();
 const wood=image('ash',512,256,(ctx,w,h)=>{
  ctx.fillStyle='#b79170';ctx.fillRect(0,0,w,h);
  for(let k=0;k<450;k++){
   ctx.strokeStyle=k%2?'#6c453318':'#f8dca522';ctx.beginPath();
   for(let x=0;x<=w;x+=8)ctx.lineTo(x,k*.57+Math.sin(x*Math.PI/128+k*.04)*2.1);
   ctx.stroke();
  }
 });
 const mats={
  timber:new T.MeshStandardMaterial({map:wood,roughness:.54}),
  metal:new T.MeshStandardMaterial({roughness:.43,metalness:.28}),
  display:new T.MeshBasicMaterial({map:screenMap()}),
  led:new T.MeshBasicMaterial()
 };
 function part(kind,col,x,h,z,w,a,b,rot=0){
  const items=batches.get(kind)||[];batches.set(kind,items);
  dummy.position.set(x,y+h,z);dummy.scale.set(w,a,b);dummy.rotation.y=rot;dummy.updateMatrix();
  items.push([dummy.matrix.clone(),new T.Color(col)]);
 }
 for(const s of [-1,1]){
  for(let z=-d+1.4;z<d-.5;z+=3.5){
   part('metal',0x475560,s*1.66,H-.045,z,.58,.068,.82);
   for(let k=-4;k<=4;k++)part('metal',0xacb4b4,s*1.66,H-.09,z+k*.083,.5,.032,.032);
  }
  for(const z of [-d*.59,d*.59]){
   const x=s*(r-.94);
   part('timber',0xffffff,x,.755,z,.79,.065,3.1);
   for(const e of [-1,1]){
    part('metal',0x343c43,x,.365,z+e*1.42,.62,.73,.066);
    part('metal',0x46505a,x,.88,z+e*.73,.08,.23,.06);
    part('metal',0x18222c,x,1.18,z+e*.73,.075,.48,.83);
    part('display',0xffffff,x-.041*s,1.18,z+e*.73,.76,.416,.012,-s*Math.PI/2);
    part('metal',0x1e282c,x-.23*s,.805,z+e*.73,.16,.025,.45);
    for(let j=0;j<5;j++)part('metal',0x7c8589,x-s*(.17+j*.028),.821,z+e*.73,.015,.008,.4);
   }
   for(let j=0;j<5;j++)part('metal',[0xb16247,0x354d60,0xc3b494][j%3],x,.96,z-.16+j*.071,.23,.31+j*.016,.062);
   part('metal',0x293a45,s*(r-.7),2.31,z,.38,.12,3.3);
   part('led',0xffedc9,s*(r-.76),2.24,z,.13,.026,3.1);
   for(const e of [-1,1])for(let j=0;j<5;j++)part('timber',0x98775e,s*(r-.39),1.76,z+e*(1.66+j*.086),.09,3.35,.045);
  }
 }
 const geo=new T.BoxGeometry();
 for(const [kind,items] of batches){
  const batch=new T.InstancedMesh(geo,mats[kind],items.length);
  items.forEach(([matrix,color],i)=>{batch.setMatrixAt(i,matrix);batch.setColorAt(i,color)});
  batch.name='Office fittings · '+kind;g.add(batch);
 }
}

function fixture(color,kind){
 const m=new T.MeshStandardMaterial({color,metalness:kind==='steel'?.45:.04,roughness:kind==='steel'?.32:.72});
 const map=image('panels-'+kind,256,256,(g,n)=>{
  g.fillStyle='#e5e6e6';g.fillRect(0,0,n,n);
  for(let i=0;i<256;i++){
   g.fillStyle=i%3?'#ffffff23':'#696c7028';g.fillRect(0,i,n,1);
  }
 });
 m.map=m.bumpMap=map;m.bumpScale=.00065;
 return m;
}

function routeBoard(){
 const map=image('NSL',1024,144,(g,w,h)=>{
  g.fillStyle='#edf0e9';g.fillRect(0,0,w,h);g.fillStyle='#bc1834';g.fillRect(0,47,w,9);
  for(const [i,name] of ['Novena','Newton','Orchard','Somerset','Dhoby Ghaut'].entries()){
   const x=100+i*202;
   g.fillStyle='#c61a3c';g.fillRect(x-42,32,84,37);
   g.fillStyle='white';g.font='bold 23px sans-serif';g.textAlign='center';g.fillText('NS'+(20+i),x,59);
   g.fillStyle='#182635';g.font='bold 25px sans-serif';g.fillText(name,x,105);
  }
  g.fillStyle='#219568';g.beginPath();g.moveTo(490,5);g.lineTo(518,5);g.lineTo(504,27);g.fill();
 });
 return new T.MeshBasicMaterial({map});
}

export function detailCar(car,room){
 const route=routeBoard(),plane=new T.PlaneGeometry();

 const steel=fixture(0xbcc8cf,'steel'),rubber=fixture(0x283544,'rubber');
 const lamp=new T.MeshBasicMaterial({color:0xe6faff});
 const trim=fixture(0xb7c6ca,'wall');
 const seat=new T.MeshStandardMaterial({color:0x3076ab,roughness:.32});
 const priority=seat.clone();priority.color.set(0xad5562);
 const cube=new T.BoxGeometry(),pole=new T.CylinderGeometry(.022,.022,1,12);
 const strap=new T.TorusGeometry(.082,.015,7,18);
 const profile=new T.Shape();
 profile.moveTo(0,.46);profile.quadraticCurveTo(.01,.51,.12,.47);
 profile.lineTo(.37,.44);profile.quadraticCurveTo(.47,.45,.46,.56);
 profile.lineTo(.51,.96);profile.quadraticCurveTo(.54,1.04,.57,.98);
 profile.lineTo(.54,.43);profile.lineTo(.04,.40);profile.closePath();
 const mould=new T.ExtrudeGeometry(profile,{depth:.54,bevelSize:.012,bevelThickness:.012,bevelSegments:3,curveSegments:5});
 mould.translate(0,0,-.27);
 const groups=new Map(),o=new T.Object3D();
 function part(geo,m,x,y,z,w=1,h=1,d=1,ry=0,rz=0){
  const key=geo.uuid+m.uuid;
  if(!groups.has(key))groups.set(key,{geo,m,items:[]});
  o.position.set(x,y,z);o.rotation.set(0,ry,rz);o.scale.set(w,h,d);o.updateMatrix();
  groups.get(key).items.push(o.matrix.clone());
 }
 for(const s of [-1,1]){
  for(let j=0;j<=7;j++){
   const theta=(j+.5)*Math.PI/16;
   part(cube,trim,s*(2.14+.54*Math.sin(theta)),2.32+.54*Math.cos(theta),0,.109,.042,20.6,0,-s*theta);
  }
  for(const z of [-5.2,0,5.2])if(s!==room.portal.side||Math.abs(z-room.portal.threshold.z+room.center.z)>2.55)
   part(cube,steel,2.62*s,.072,z,.09,.14,3.14);
  for(let i=-6;i<=6;i++){
   if(s===1)part(cube,steel,0,2.89,i*1.56,4.2,.03,.026);
   part(cube,lamp,s*1.88,2.825,i*1.56,.18,.04,1.44);
   for(let j=0;j<5;j++)part(cube,rubber,s*(.23+j*.055),2.874,i*1.56,.022,.02,1.38);
  }
  for(const z of [-5.2,0,5.2]){
   if(s===room.portal.side&&Math.abs(z-room.portal.threshold.z+room.center.z)<2.55)continue;
   for(let k=-2;k<=2;k++){
    part(mould,k===-2?priority:seat,s*2.08,0,z+k*.6,1,1,1,s<0?Math.PI:0);
    part(strap,steel,s*1.48,2.04,z+k*.6);
    part(cube,rubber,s*1.48,2.19,z+k*.6,.038,.15,.03);
   }
   for(const e of [-1,1]){
    part(pole,steel,s*2.02,1.43,z+e*1.52,1,2.86,1);
    part(cube,steel,s*2.36,.79,z+e*1.53,.6,.048,.046);
   }
  }
  for(const z of [-7.8,-2.6,2.6,7.8]){
   if(s===room.portal.side&&Math.abs(z-room.portal.threshold.z+room.center.z)<2)continue;
   part(plane,route,s*2.46,2.51,z,2.12,.30,1,-s*Math.PI/2);
   part(cube,rubber,s*2.54,1.11,z,.048,2.22,.034);
   part(cube,steel,s*2.49,.018,z,.36,.035,1.94);
   for(const e of [-1,1]){
    part(cube,rubber,s*2.5,1.12,z+e*.96,.1,2.24,.06);
    part(cube,lamp,s*2.48,2.27,z+e*.52,.055,.036,.75);
   }
  }
 }
 for(const {geo,m,items} of groups.values()){
  const batch=new T.InstancedMesh(geo,m,items.length);
  items.forEach((x,i)=>batch.setMatrixAt(i,x));car.add(batch);
 }
}
