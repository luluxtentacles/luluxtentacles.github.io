// Native SGWorld block 4_4, Lucky Plaza 172518492, edge 15→16.
export const frontage={x:-2017.66,z:-1236.48,yaw:-Math.atan2(50.86,95.98),lip:-9.4};
const done=new WeakSet();
const cos=Math.cos(frontage.yaw),sin=Math.sin(frontage.yaw);
// Cut the indexed shell and its near-detail layer. Interpolate the original
// packed attributes at each new edge so the building atlas remains continuous.
export function cutPlaza(mesh){
 const g=mesh.geometry;
 if(!g?.index||done.has(g))return;
 done.add(g);
 const a=g.attributes;
 if(!a.aDim&&!a.aX)return;
 const ox=mesh.position.x-frontage.x,oz=mesh.position.z-frontage.z;
 if(Math.abs(ox+110.59)>.05||Math.abs(oz+93.73)>.05)return;
 const attrs=Object.values(a),extra=attrs.map(()=>[]),idx=g.index.array,out=[];
 const pos=a.position.array,n=a.position.count;
 const points=new Map();
 function point(i){
  if(points.has(i))return points.get(i);
  const x=pos[3*i]+ox,z=pos[3*i+2]+oz;
  const p=[cos*x-sin*z,pos[3*i+1],sin*x+cos*z,i];points.set(i,p);return p;
 }
 function split(p,q,t){
  const id=n+extra[0].length/3;
  attrs.forEach(({array,itemSize:s},j)=>{
   const get=(i,k)=>i<n?array[i*s+k]:extra[j][(i-n)*s+k];
   for(let k=0;k<s;k++){
    const v=get(p[3],k)*(1-t)+get(q[3],k)*t;
    extra[j].push(array instanceof Float32Array?v:Math.round(v));
   }
  });
  return [0,1,2].map(i=>p[i]+t*(q[i]-p[i])).concat(id);
 }
 function emit(poly){
  for(let i=2;i<poly.length;i++)out.push(poly[0][3],poly[i-1][3],poly[i][3]);
 }
 function subtract(poly,planes){
  const kept=[];
  for(const [axis,bound,sign] of planes){
   if(!poly.length)break;
   const inside=[],outside=[];
   let prev=poly.at(-1),d=(prev[axis]-bound)*sign;
   for(const p of poly){
    const e=(p[axis]-bound)*sign;
    if((d<0)!==(e<0)){
     const v=split(prev,p,d/(d-e));inside.push(v);outside.push(v);
    }
    (e<0?outside:inside).push(p);prev=p;d=e;
   }
   if(outside.length>=3)kept.push(outside);
   poly=inside;
  }
  return kept;
 }
 let cuts=0;
 for(let j=0;j<idx.length;j+=3){
  const i=idx[j],k=idx[j+1],l=idx[j+2];
  const face=[point(i),point(k),point(l)];
  if(face.every(v=>v[2]<-1.6)||face.every(v=>v[2]>2)||face.every(v=>v[0]<-19.2)||face.every(v=>v[0]>19.2)||face.every(v=>v[1]>23.2)||face.every(v=>v[1]<4.35)){
   out.push(i,k,l);continue;
  }
  let polys=[face];
  for(let y=4.35;y<23;y+=4){
   polys=polys.flatMap(p=>p.every(v=>v[1]<y)||p.every(v=>v[1]>y+2.8)?[p]:subtract(p,[[0,-19.2,1],[0,19.2,-1],[1,y,1],[1,y+2.8,-1],[2,-1.6,1],[2,2,-1]]));
  }
  polys.forEach(emit);cuts++;
 }
 if(!cuts)return;
 attrs.forEach((attr,j)=>{
  const buf=new attr.array.constructor(attr.array.length+extra[j].length);
  buf.set(attr.array);buf.set(extra[j],attr.array.length);
  attr.array=buf;attr.count=buf.length/attr.itemSize;attr.needsUpdate=true;
 });
 g.setIndex(out);mesh.userData.plazaCuts=cuts;
}
