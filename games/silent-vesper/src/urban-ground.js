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
 root.userData.spacing=spacing;root.userData.coast=depth!==extent;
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
