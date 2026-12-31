// Orchard 333, SGWorld 4_4, feature 41890074. Cut only the flat 90 m roof.
// Split intersecting triangles against each stair wall in turn. Interpolate
// the original UVs and packed SGWorld attributes on every newly cut edge.
export function cutAccess(mesh){
 const g=mesh.geometry,p=g?.attributes.position;
 if(!g?.index||!g.attributes.aDim||g.userData.accessCut||
  Math.abs(mesh.position.x+2128.25)>.02||Math.abs(mesh.position.z+1330.21)>.02)return;
 const attrs=Object.values(g.attributes),extra=attrs.map(()=>[]),out=[];
 const cos=Math.cos(1.07),sin=Math.sin(1.07);
 function point(i){
  const x=p.getX(i)+mesh.position.x+1762,z=p.getZ(i)+mesh.position.z+1005;
  return {x:x*cos-z*sin,z:x*sin+z*cos,i};
 }
 function cross(a,b,t){
  const i=p.count+extra[0].length/attrs[0].itemSize;
  attrs.forEach((attr,n)=>{
   const read=(id,k)=>id<p.count?attr.array[id*attr.itemSize+k]:extra[n][(id-p.count)*attr.itemSize+k];
   for(let k=0;k<attr.itemSize;k++)extra[n].push((1-t)*read(a.i,k)+t*read(b.i,k));
  });
  return {i,x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t};
 }
 const planes=[v=>v.x+2.23,v=>2.23-v.x,v=>v.z+20.93,v=>-9.39-v.z];
 const index=g.index.array;
 for(let j=0;j<index.length;j+=3){
  const a=index[j],b=index[j+1],c=index[j+2];
  if(Math.abs(p.getY(a)-90)>.01||Math.abs(p.getY(b)-90)>.01||Math.abs(p.getY(c)-90)>.01){out.push(a,b,c);continue}
  let poly=[point(a),point(b),point(c)];
  if(planes.some(f=>poly.every(v=>f(v)<=0))){out.push(a,b,c);continue}
  for(const f of planes){
   if(!poly.length)break;
   const inside=[],outside=[];
   let u=poly.at(-1);
   for(const v of poly){
    if((f(u)>0)!==(f(v)>0)){
     const edge=cross(u,v,f(u)/(f(u)-f(v)));inside.push(edge);outside.push(edge);
    }
    (f(v)>0?inside:outside).push(v);u=v;
   }
   for(let k=2;k<outside.length;k++)out.push(outside[0].i,outside[k-1].i,outside[k].i);
   poly=inside;
  }
 }
 if(out.length===index.length&&!extra[0].length)return;
 // Crosswalk may already have uploaded this block. Release the old GPU
 // buffers before growing the attributes for the new roof edges.
 g.dispose?.();
 attrs.forEach((attr,n)=>{
  const next=new attr.array.constructor(attr.array.length+extra[n].length);
  next.set(attr.array);next.set(extra[n],attr.array.length);
  attr.array=next;attr.count=next.length/attr.itemSize;attr.needsUpdate=true;
 });
 g.setIndex(out);g.userData.accessCut=true;
}
