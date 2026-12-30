import * as T from 'three';

// Original, metre-scaled finishes. Wrap highlights and aggregate across seams.
export function stationMap(kind){
 const c=document.createElement('canvas');c.width=c.height=512;
 const g=c.getContext('2d'),tile=kind==='porcelain',dark=kind==='granite',glass=kind==='smoke';
 let seed=36291;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 g.fillStyle=tile?'#908d87':dark?'#34393c':glass?'#17232d':'#e9951f';g.fillRect(0,0,512,512);
 if(tile)for(let x=0;x<512;x+=128)for(let y=0;y<512;y+=64){
  g.fillStyle='#fff8ec';g.fillRect(x+1,y+1,126,62);
  g.fillStyle=['#d9d6cf','#dfdcd7','#dcdad5','#dfddd6'][Math.floor(rnd()*4)];g.fillRect(x+2,y+2,125,61);
 }
 if(!tile)for(let i=0;i<512;i++){
  const a=i*Math.PI/256;
  g.fillStyle='rgba(196,222,239,'+((glass?.19:.1)*Math.pow(.5+.5*Math.cos(a*3+Math.sin(a)),10)+.05*(1+Math.sin(a)))+')';
  g.fillRect(i,0,1,512);
 }
 if(glass)for(let j=0;j<6;j++){
  g.fillStyle='#b5e1fa18';g.fillRect(0,44+j*3,512,1);
  g.fillStyle='#bfdfff0a';g.fillRect(40+j*83,0,4,512);
 }
 for(let i=0;i<(dark?56000:24000);i++){
  g.fillStyle=rnd()<.5?dark?'#ffedd535':'#ffffff0e':dark?'#05060862':'#3122120b';
  const r=dark?rnd()*2.6:1;g.fillRect(rnd()*512,rnd()*512,r,r*.72);
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.wrapS=t.wrapT=T.RepeatWrapping;return t;
}
export function columns(root,newton){
 const map=stationMap(newton?'enamel':'granite');
 map.repeat.set(1,2);
 const clad=new T.MeshStandardMaterial({map,roughness:.23,metalness:.13,bumpMap:map,bumpScale:newton?.0003:.002});
 const band=new T.MeshStandardMaterial({map:stationMap('smoke'),metalness:.36,roughness:.32});
 const points=[];
 return {add:(x,y,z)=>points.push([x,y,z]),build(){
  if(!points.length)return;
  for(const [h,r,dy,m] of [[4.2,.48,2.1,clad],[.19,.49,.095,band],[.068,.49,4.15,band],[.015,.483,3.36,band]]){
   const batch=new T.InstancedMesh(new T.CylinderGeometry(r,r,h,32,1,true),m,points.length);
   points.forEach(([x,y,z],i)=>batch.setMatrixAt(i,new T.Matrix4().makeTranslation(x,y+dy,z)));
   root.add(batch);
  }
 }};
}
