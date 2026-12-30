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

export function ammoCover(length=2.2){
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
