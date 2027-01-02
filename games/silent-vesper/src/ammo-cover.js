import * as T from 'three';

// Shared worn paint and stencilled lid artwork. Each stack has independent
// materials for the peek fade but shares its maps with the other stacks.
let maps;
function paint(){
 if(maps)return maps;
 let seed=871;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const c=document.createElement('canvas');c.width=1024;c.height=512;
 const g=c.getContext('2d'),pixels=g.createImageData(c.width,c.height);
 for(let i=0;i<pixels.data.length;i+=4){
  const x=(i/4)%1024,y=Math.floor(i/4096);
  const v=rand()*21+5*Math.sin(x*.03+y*.05)+6*Math.sin(y*.09)-Math.max(0,40-Math.min(x,1023-x,y,511-y));
  pixels.data.set([76+v,87+v,66+v,255],i);
 }
 g.putImageData(pixels,0,0);
 for(let i=0;i<3100;i++){
  g.fillStyle=rand()<.55?'#b7b29863':'#1e231e77';
  g.fillRect(rand()*1024,rand()*512,rand()**6*24+1,rand()*2+.25);
 }
 const tex=()=>{
  const b=document.createElement('canvas');b.width=1024;b.height=512;b.getContext('2d').drawImage(c,0,0);
  const t=new T.CanvasTexture(b);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;
 };
 const blank=tex();
 g.fillStyle='#e9da9d';g.font='bold 55px monospace';g.fillText('AMMUNITION',265,258);
 g.font='bold 32px monospace';g.fillText('LOT  025-17   /   M2',268,312);
 g.strokeStyle='#f3c466';g.lineWidth=9;g.strokeRect(685,200,89,104);
 g.font='bold 62px monospace';g.fillText('↑',710,274);
 for(let i=0;i<1600;i++)g.fillRect(rand()*140+680,330,1,rand()*30);
 for(let i=0;i<4500;i++){g.fillStyle='#505a4366';g.fillRect(rand()*1024,rand()*512,rand()*6,rand()*4)}
 return maps={blank,front:tex()};
}

function cases(length){
 const root=new T.Group();root.name='stacked ammunition cases';
 const {blank,front}=paint();
 const body=new T.MeshStandardMaterial({map:blank,roughness:.67,metalness:.23,bumpMap:blank,bumpScale:.001});
 const face=body.clone();face.map=front;
 const steel=body.clone();steel.metalness=.53;steel.roughness=.45;
 const buckets=[[],[],[]],o=new T.Object3D();
 function part(i,x,y,z,w,h,d,col=0xffffff,reverse=false){
  o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.y=reverse?Math.PI:0;o.updateMatrix();
  buckets[i].push([o.matrix.clone(),new T.Color(col)]);
 }
 const count=Math.max(1,Math.round(length/1.04)),w=length/count-.018;
 for(let i=0;i<count;i++)for(let j=0;j<2;j++){
  const x=(i-(count-1)/2)*(w+.018),y=j*.46;
  const tint=(i+j)%2?0xe2e3da:0xffffff;
  part(0,x,y+.216,0,w,.408,.5,tint);
  part(2,x,y+.425,0,w+.01,.06,.53,0xbfc1ba);
  part(2,x,y+.382,0,w+.004,.014,.51,0x333e3d);
  for(const s of [-1,1]){
   part(1,x,y+.206,s*.251,w,.364,1,tint,s<0);
   part(2,x+s*w*.385,y+.21,0,.052,.42,.527,0xd1d5c8);
   for(const e of [-1,1]){
    part(2,x+s*w*.326,y+.358,e*.273,.072,.118,.034,0x565e5e);
    part(2,x+s*w*.326,y+.362,e*.294,.049,.068,.015,0xdce1da);
   }
   part(2,x+s*w*.36,y+.015,0,.17,.03,.54,0x393935);
  }
 }
 const box=new T.BoxGeometry(),panel=new T.PlaneGeometry();
 [body,face,steel].forEach((m,i)=>{
  const batch=new T.InstancedMesh(i===1?panel:box,m,buckets[i].length);
  buckets[i].forEach(([matrix,color],j)=>{batch.setMatrixAt(j,matrix);batch.setColorAt(j,color)});
  root.add(batch);
 });
 return root;
}

// All variants fit the original 0.92 m high cover envelope.
let textiles;
function weave(){
 if(textiles)return textiles;
 textiles=['#b7a27c','#a38964','#897760'].map((color,i)=>{
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
  const g=canvas.getContext('2d');g.fillStyle=color;g.fillRect(0,0,256,256);
  for(let n=0;n<256;n+=3){
   g.fillStyle='#fff7cf33';g.fillRect(n,0,1,256);
   g.fillStyle='#281d1540';g.fillRect(0,n,256,1);
  }
  for(let j=0;j<9000;j++){
   g.fillStyle=j%2?'#38251425':'#ffffea22';
   g.fillRect(Math.random()*256,Math.random()*256,2,2);
  }
  if(i===0){
   g.setLineDash([6,3]);g.strokeStyle='#5f503c';g.lineWidth=2;
   g.strokeRect(6,7,244,242);
  }
  if(i===1)for(let n=0;n<=256;n+=32){
   for(const [d,c] of [[0,'#312e2bea'],[1,'#c6c4ae']]){
    g.fillStyle=c;g.fillRect(n+d,0,2-d,256);g.fillRect(0,n+d,256,2-d);
   }
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
 });
 return textiles;
}
export function ammoCover(length=2.2,kind=Math.floor(Math.random()*3)){
 if(!kind)return cases(length);
 const group=new T.Group(),bag=kind===1;
 group.name=bag?'sandbag wall':'HESCO gabions';
 const mats=weave().map(map=>new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.003,roughness:.94}));
 mats.push(new T.MeshStandardMaterial({color:0x797766,roughness:.37,metalness:.52}));
 const o=new T.Object3D(),rows=[[],[],[],[]];
 function add(i,x,y,z,w,h,d){
  o.position.set(x,y,z);o.scale.set(w,h,d);
  o.rotation.set(0,i===0?(Math.random()-.5)*.09:0,i===0?(Math.random()-.5)*.04:0);
  o.updateMatrix();rows[i].push(o.matrix.clone());
 }
 const n=Math.max(2,Math.round(length/(bag?.72:.88))),w=length/n;
 if(bag){
  for(let j=0;j<5;j++)for(let k=0;k<n+j%2;k++){
   const a=Math.max(0,k-j%2*.5),b=Math.min(n,k+1-j%2*.5);
   add(0,(a+b)*w/2-length/2,.102+j*.177,0,(b-a)*w+.014,.214,.56-j*.017);
  }
 }else for(let i=0;i<n;i++){
  const x=(i-(n-1)/2)*w;
  add(1,x,.451,0,w-.009,.902,.54);
  add(2,x,.904,0,w-.035,.022,.512);
  for(const s of [-1,1]){
   add(1,x+s*(w/2-.014),.456,0,.026,.912,.56);
   add(3,x,.902,s*.266,w,.023,.025);
   // A raised cage casts a silhouette at glancing angles. The woven liner
   // and smaller wire pattern stay on the shared fabric atlas.
   for(let j=0;j<=4;j++)add(3,x+(j/4-.5)*(w-.025),.453,s*.279,.012,.904,.012);
   for(let j=0;j<5;j++)add(3,x,.04+j*.175,s*.285,w-.008,.011,.011);
  }
 }
 rows.forEach((row,i)=>{
  if(!row.length)return;
  const geo=i?new T.BoxGeometry():new T.BoxGeometry(1,1,1,12,6,8);
  if(!i){
   const p=geo.attributes.position;
   for(let j=0;j<p.count;j++){
    const x=p.getX(j),y=p.getY(j),z=p.getZ(j);
    p.setXYZ(j,x*(1-.28*(y*y+z*z)),y*(1-.83*(x*x+z*z))+.025*Math.cos(x*13),z*(1-.52*(x*x+y*y)));
   }
   geo.computeVertexNormals();
  }
  const batch=new T.InstancedMesh(geo,mats[i],row.length);
  row.forEach((m,j)=>{batch.setMatrixAt(j,m);batch.setColorAt(j,new T.Color().setScalar(.79+Math.random()*.21))});
  group.add(batch);
 });
 return group;
}

export function fieldBarrier(post,kind){
      const tier=ammoCover(post.width,kind);
      const wall=new T.Group();wall.add(tier);
      if(post.tall){
        const upper=tier.clone(),box=new T.Box3().setFromObject(tier);
        upper.position.y=box.max.y-box.min.y-.018;wall.add(upper);
      }
      const bounds=new T.Box3().setFromObject(wall);
      wall.scale.y=post.height/(bounds.max.y-bounds.min.y);
      wall.position.y=-bounds.min.y*wall.scale.y;
      return wall;
}
