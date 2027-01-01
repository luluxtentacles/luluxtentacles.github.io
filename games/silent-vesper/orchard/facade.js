// Cut only the surveyed facade patch. Preserve SGWorld's packed vertex streams.
export function openFront(mesh,holes){
 const g=mesh.geometry,p=g?.attributes.position;
 if(!g?.index||!g.attributes.aDim||g.userData.frontsCut)return;
 g.userData.frontsCut=true;
 for(const h of holes){
  if(h.x<mesh.position.x-80||h.z<mesh.position.z-80||h.x>mesh.position.x+480||h.z>mesh.position.z+480)continue;
  cut(mesh,g,p,h);
 }
}
function cut(mesh,g,p,h){
 const attrs=Object.values(g.attributes),extra=attrs.map(()=>[]),out=[];
 function point(i){
  const x=p.getX(i)+mesh.position.x-h.x,z=p.getZ(i)+mesh.position.z-h.z;
  return {x:x*h.nz-z*h.nx,y:p.getY(i)-h.y,z:x*h.nx+z*h.nz,i};
 }
 function cross(a,b,t){
  const i=p.count+extra[0].length/attrs[0].itemSize;
  attrs.forEach((attr,n)=>{
   const read=(id,k)=>id<p.count?attr.array[id*attr.itemSize+k]:extra[n][(id-p.count)*attr.itemSize+k];
   for(let k=0;k<attr.itemSize;k++)extra[n].push((1-t)*read(a.i,k)+t*read(b.i,k));
  });
  return {i,y:a.y+(b.y-a.y)*t,x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t};
 }
 const planes=[v=>v.x+h.w/2,v=>h.w/2-v.x,v=>v.y,v=>h.h-v.y,v=>v.z+.52,v=>.52-v.z];
 const index=g.index.array;
 for(let j=0;j<index.length;j+=3){
  const a=index[j],b=index[j+1],c=index[j+2];
  if(Math.max(p.getY(a),p.getY(b),p.getY(c))<=h.y||Math.min(p.getY(a),p.getY(b),p.getY(c))>=h.y+h.h){out.push(a,b,c);continue}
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
 g.setIndex(out);
}

import * as T from 'three';
import {fixture} from './finishes.js?v=stone1';
const mats=new Map(),cube=new T.BoxGeometry();
function box(g,k,c,x,y,z,w,h,d){
 const key=k+c;
 if(!mats.has(key))mats.set(key,k==='lamp'?new T.MeshBasicMaterial({color:c}):fixture(c,k));
 const mesh=new T.Mesh(cube,mats.get(key));mesh.position.set(x,y,z);mesh.scale.set(w,h,d);g.add(mesh);return mesh;
}
export function interior(scene,p,w,shop=false,variant=0,height,balcony=false){
 const g=new T.Group();g.position.set(p.x,p.y,p.z);g.rotation.y=p.yaw;g.name="room-"+variant+"-"+p.y;scene.add(g);
 const h=height??(shop?3.05:3.65),trim=0x43494a,wood=variant%2?0x825434:0x72533d;
 const wall=[0xab9883,0x93a39b,0x92969e][variant%3];
 box(g,'wall',wall,0,h/2,-3.3,w+.18,h,.14);
 box(g,'wood',wood,0,-.05,-1.62,w+.12,.1,3.32);
 box(g,'ceiling',0xadaba3,0,h+.05,-1.56,w+.1,.1,3.4);
 box(g,'lamp',0xffebbe,0,h-.04,-1.55,w*.68,.04,.38);
 for(const s of [-1,1]){
  box(g,'wall',wall,s*(w/2+.05),h/2,-1.55,.12,h,3.44);
  box(g,'steel',trim,s*w/2,h/2,0,.1,h,.21);
 }
 box(g,'steel',trim,0,h,0,w+.12,.13,.23);
 if(!shop){
  if(balcony){
   box(g,'wall',wall,0,-.1,.62,w+.18,.2,1.55);
   box(g,'wall',wall,0,.33,1.31,w,.66,.14);
   box(g,'steel',trim,0,.85,1.31,w,.075,.1);
   for(let i=-5;i<=5;i++)box(g,'steel',trim,i*w/10,.74,1.31,.045,.21,.05);
   for(const s of [-1,1]){
    box(g,'steel',trim,s*w/2,.85,.66,.07,.07,1.32);
    box(g,'steel',trim,s*w/2,.45,1.31,.08,.91,.08);
   }
  }else{
  box(g,'wall',0x878983,0,.56,0,w,1.12,.16);
  box(g,'steel',trim,0,1.12,0,w,.08,.26);
  }
  box(g,'wood',wood,0,.76,-2.59,w*.87,.08,.7);
  box(g,'steel',trim,.32,1.1,-2.67,.72,.49,.11);
  box(g,'lamp',0x80acbd,.32,1.1,-2.6,.65,.4,.02);
 }
 for(let j=0;j<(shop?4:2);j++){
  const y=(shop?.42:1.78)+.44*j;
  box(g,'wood',wood,0,y,-3,w-.12,.065,.36);
  for(let k=0;k<9;k++)if((k+j+variant)%5)box(g,'wall',[0xb49261,0xa95340,0x627c74,0xe5d5a8][(k+variant+j)%4],(k-4)*w*.095,y+.18,-2.96,w*.082,.29,.21);
 }
 return g;
}
export function roofTrim(p){
 const g=new T.Group(),w=p.width,h=p.height;
 // A coping, expansion joints and flashing tie each section into the roof.
 box(g,'wall',0x9b9c96,0,h/2,0,w,h,.23);
 box(g,'steel',0x727e80,0,h-.035,0,w+.055,.08,.32);
 box(g,'rubber',0x444c4e,0,.073,0,w,.15,.29);
 for(const s of [-1,1])box(g,'steel',0x737a78,s*(w/2-.05),h/2,0,.045,h,.27);
 if(p.tall)for(let j=0;j<13;j++)box(g,'steel',0x4a5558,0,.47+j*.112,.126,w-.16,.076,.04);
 return g;
}

// Shopfront display with recessed panels and a metal kick plate.
export function displayCounter(w,variant){
 const g=new T.Group(),wood=variant%2?0x75503a:0x463c36;
 box(g,'steel',0x363e41,0,.08,0,w-.06,.16,.56);
 box(g,'wood',wood,0,.53,0,w,.8,.54);
 for(let j=-5;j<=5;j++)box(g,'wood',0x9b7252,j*w/11,.53,.28,.036,.76,.04);
 box(g,'steel',0xc6bfad,0,.96,0,w+.08,.09,.64);
 return g;
}
