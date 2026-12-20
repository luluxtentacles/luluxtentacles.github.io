// Coherent city floor beneath high-angle and rooftop views. A continuous
// slab, street grid, sidewalk plazas and lit road markings share one datum.
import * as THREE from 'three';
export function addUrbanGround(parent,{y=-3,extent=600,depth=extent,detailExtent=Math.min(extent,depth,480),spacing=28,centerX=0,centerZ=0}={}){
 const root=new THREE.Group();root.name='urban-ground';root.userData.keepBackdrop=true;root.position.set(centerX,y,centerZ);parent.add(root);
 const mat=(color)=>new THREE.MeshStandardMaterial({color,roughness:.89,metalness:.07});
 const asphalt=mat(0x414b54),paving=mat(0x697477),kerb=mat(0x8b9290),mark=new THREE.MeshBasicMaterial({color:0xcbbda0});
 const batches=new Map();const box=(w,h,d,x,y,z,m)=>{const a=batches.get(m)||[];a.push([w,h,d,x,y,z]);batches.set(m,a);};
 // The base is an ordinary mesh, not one member of an instanced batch:
 // it has a correct world-space bounding box even on WebGL/mobile renderers.
 const base=new THREE.Mesh(new THREE.BoxGeometry(Math.max(3000,extent),.6,Math.max(3000,depth)),asphalt);
 base.userData.surfaceKind="asphalt";base.name='continuous-city-foundation';base.position.y=-.3;base.frustumCulled=false;base.receiveShadow=true;root.add(base);
 // A second scale of parcels carries the eye beyond the playable blocks.
 // Keep coastal water clear on maps with a deliberately short shoreline.
 if(depth===extent){
   const roof=mat(0x39424a),facades=[mat(0x485862),mat(0x5b6266),mat(0x4b5059)];
   for(let i=-18;i<=18;i++)for(let j=-18;j<=18;j++){
     const x=(i+.5)*spacing,z=(j+.5)*spacing,r=Math.hypot(x,z);
     if(Math.max(Math.abs(x),Math.abs(z))<detailExtent*.5||r>510)continue;
     const key=Math.abs(Math.imul(i,7919)^Math.imul(j,104729)),w=10+key%8,d=11+(key>>5)%7;
     const h=5+(key>>3)%23+((key%13===0)?24:0);
     box(spacing-8,.15,spacing-8,x,.075,z,paving);
     if(key%7===0)continue;
     box(w,h,d,x,h/2,z,facades[key%3]);box(w+.24,.36,d+.24,x,h+.15,z,roof);
     box(w*.45,1.5+key%4,d*.42,x+1,h+.9+(key%4)/2,z-1,facades[(key+1)%3]);
   }
 }
 const n=Math.max(0,Math.floor(detailExtent/(spacing*2))-1);
 for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){
   const x=i*spacing,z=j*spacing,w=spacing-9.6;
   box(w,.19,w,x+spacing/2,.095,z+spacing/2,paving);
   box(w+.16,.08,w+.16,x+spacing/2,.03,z+spacing/2,kerb);
 }
 for(let i=-n;i<=n+1;i++){
   const cross=i*spacing;
   for(let j=-n;j<=n;j++){
     const along=j*spacing+spacing/2;
     for(const k of [-1,0,1]){
       box(.11,.014,2.15,cross,.013,along+k*4.3,mark);
       box(2.15,.014,.11,along+k*4.3,.019,cross,mark);
     }
     // Zebra crossings, deliberately above the asphalt rather than coplanar.
     for(let k=-2;k<=2;k++)box(.55,.014,2.35,cross+k*.87,.021,j*spacing+4.2,mark);
   }
 }
 for(const [m,boxes] of batches){const group=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),m,boxes.length);const matrix=new THREE.Matrix4();boxes.forEach(([w,h,d,x,y,z],i)=>{matrix.makeScale(w,h,d);matrix.setPosition(x,y,z);group.setMatrixAt(i,matrix);});group.instanceMatrix.needsUpdate=true;group.computeBoundingBox();group.computeBoundingSphere();root.add(group);}
 // A broad, low-contrast city base remains visible below the detailed blocks.
 root.userData.groundDatum=y;return root;
}
