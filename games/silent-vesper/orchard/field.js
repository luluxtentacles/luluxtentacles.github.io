import * as T from 'three';
const cube=new T.BoxGeometry();
const bag=new T.SphereGeometry(1,20,12);
const pos=bag.attributes.position;
for(let i=0;i<pos.count;i++){
 const round=x=>Math.sign(x)*Math.abs(x)**.43;
 const x=round(pos.getX(i)),y=round(pos.getY(i)),z=round(pos.getZ(i));
 pos.setXYZ(i,x,y*(1-.19*x*x)+.045*Math.sin(13*x),z*(1-.08*Math.cos(8*x)));
}
bag.computeVertexNormals();
function skin(type){
 const c=document.createElement('canvas');c.width=512;c.height=256;
 const g=c.getContext('2d');let seed=317;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 g.fillStyle={bag:'#b2a080',grid:'#95836a',case:'#495343',stone:'#b0a999'}[type];g.fillRect(0,0,512,256);
 for(let i=0;i<56000;i++){
  g.fillStyle=rand()<.5?'#221e1844':'#fff6cb36';g.fillRect(rand()*512,rand()*256,type==='case'?3:2,1);
 }
 if(type==='grid'||type==='bag'){
  for(let x=0;x<512;x+=4){g.fillStyle='#38251632';g.fillRect(x,0,1,256)}
  if(type==='grid')for(let j=0;j<512;j+=32){
   for(const [a,b,col] of [[2,4,'#342b2290'],[0,3,'#424440'],[0,1,'#c6c8bd']]){
    g.fillStyle=col;g.fillRect(j+a,0,b,256);g.fillRect(0,j+a,512,b);
   }
  }
 }else if(type==='case'){
  g.fillStyle='#d3c798';g.font='bold 24px monospace';g.fillText('SV  /  SUPPLY',140,121);g.font='17px monospace';g.fillText('LOT  08-24    ↑↑',145,150);
  for(let j=0;j<6;j++){g.strokeStyle='#242a24';g.strokeRect(6+j,6+j,500-2*j,244-2*j)}
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;
}
const maps=Object.fromEntries(['grid','case','bag','stone'].map(k=>[k,skin(k)]));
const granite=new T.TextureLoader().load(new URL('./sg/scan/hi/granite.webp',import.meta.url).href);
granite.colorSpace=T.SRGBColorSpace;granite.anisotropy=8;
export function fieldCover(type,w=2,h=6.5){
 const group=new T.Group(),parts=new Map(),o=new T.Object3D();
 function add(k,x,y,z,a,b,c,r=0){
  o.position.set(x,y,z);o.rotation.y=r;o.scale.set(a,b,c);o.updateMatrix();
  if(!parts.has(k))parts.set(k,[]);parts.get(k).push(o.matrix.clone());
 }
 const steel=0x383e3c;
 if(type==='roadblock'){
  add('stone',0,.13,0,w,.26,.62);
  add('stone',0,.34,0,w,.18,.45);
  add('stone',0,.65,0,w,.5,.25);
  for(const side of [-1,1]){
   for(let i=0;i<8;i++)add(i%2?0xee5426:0xfff4d5,(i-3.5)*w/8,.71,side*.133,w/8,.28,.022);
   add(steel,side*w*.32,.925,0,.105,.05,.08);
  }
 }else if(type==='column'){
  add('stone',0,h/2,0,1.06,h,1.06);
  for(const y of [.12,h-.12])add(0x645446,0,y,0,1.14,.24,1.14);
  for(const y of [.28,1.12,h-.29])add(0xb69861,0,y,0,1.09,.045,1.09);
 }else if(type==='bags'){
  for(let j=0;j<5;j++){
   const n=(w<1.6?2:3)+j%2;
   for(let i=0;i<n;i++)add('bag',w*((i+.5)/n-.5),.1+.182*j,.023*Math.sin(5*i+j),.515*w/n,.114,.315,.06*Math.sin(3*i+j));
  }
 }else if(type==='hesco'){
  for(const s of [-1,1])add('grid',s*w/4,.48,0,w/2-.01,.96,.68);
  for(const x of [-w/2,0,w/2])for(const z of [-.34,.34])add(steel,x,.48,z,.026,.98,.026);
  for(const y of [.03,.94])add(steel,0,y,0,w+.03,.026,.72);
 }else{
  for(let i=0;i<2;i++)for(let j=0;j<3;j++){
   const x=(i-.5)*w/2,y=.16+.32*j;
   add('case',x,y,0,w/2-.02,.31,.59);
   add(steel,x,y+.115,0,w/2-.005,.052,.61);
   for(const s of [-1,1])add(0x777668,x+s*w*.17,y+.065,0,.045,.14,.62);
  }
 }
 for(const [k,list] of parts){
  const mat=new T.MeshStandardMaterial(typeof k==='number'?{color:k,metalness:.27,roughness:.62}:{map:k==='stone'?granite:maps[k],roughness:.88});
  const m=new T.InstancedMesh(k==='bag'?bag:cube,mat,list.length);list.forEach((a,i)=>m.setMatrixAt(i,a));group.add(m);
 }
 // Keep vision and shot tests independent of decorative mesh count.
 const proxy=new T.Mesh(cube,new T.MeshBasicMaterial({colorWrite:false,depthWrite:false}));
 proxy.scale.set(type==='column'?1.06:w,type==='column'?h:.91,.55);proxy.position.y=proxy.scale.y/2;group.add(proxy);
 return group;
}
