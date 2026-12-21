import * as THREE from 'three';
import {tileMaterial,finishEnvironment,cargoCrate,ventilationUnit} from './scene-art.js?v=sv107';
import {makeCityKit} from './city-kit.js?v=sv107';
import {addUrbanGround} from './urban-ground.js?v=sv107';
import {photoTexture} from './art-images.js?v=sv107';
import {vehicleMesh} from './asset-models.js?v=sv124';
import {machinePose} from './mechanical-encounters.js?v=sv108';
const standard=(color,r=.67,m=.34)=>new THREE.MeshStandardMaterial({color,roughness:r,metalness:m});
const dark=standard(0x242d34,.82,.15),steel=tileMaterial(standard(0x78858a,.51,.55),'steel',2);
const rubber=tileMaterial(standard(0x1d2428,.91,.07),'fabric',2);
const glass=standard(0x254454,.19,.55),amber=new THREE.MeshBasicMaterial({color:0xe5b65c}),red=new THREE.MeshBasicMaterial({color:0xf44944});
const paintCache=new Map();
// Hand-authored, original digital paint atlas: panels, recessed seams,
// fasteners, edge chipping, two-tone shapes and streaked weathering.
export function machinePaint(kind){
 if(paintCache.has(kind))return paintCache.get(kind);
 const n=256,data=new Uint8Array(n*n*4),tones={ifv:[105,115,88],heli:[83,106,123]}[kind]||[97,112,121];
 function rand(x,y){let z=Math.imul(x+37,73856093)^Math.imul(y+31,19349663);return ((z^(z>>>13))>>>0)%997/997;}
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const cellX=x%64,cellY=y%64,edge=Math.min(cellX,63-cellX,cellY,63-cellY);
   const seam=edge<2,bolt=(cellX<8||cellX>55)&&(cellY<8||cellY>55)&&Math.hypot(cellX<32?cellX-5:cellX-58,cellY<32?cellY-5:cellY-58)<2.0;
   const stripe=0;
   const patch=Math.sin(x*.05+y*.018)+Math.sin(y*.042-x*.013)>1?-.12:0;
   const noise=(rand(x,y)-.5)*18+(rand(x>>2,y>>4)-.5)*14;
   for(let k=0;k<3;k++)data[(y*n+x)*4+k]=Math.max(0,Math.min(255,tones[k]*(1+patch)+(seam?-28:edge===2?18:0)+(bolt?50:0)+stripe+noise));
   data[(y*n+x)*4+3]=255;
 }
 const tex=new THREE.DataTexture(data,n,n);tex.colorSpace=THREE.SRGBColorSpace;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.magFilter=THREE.LinearFilter;tex.minFilter=THREE.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;
 const photo=photoTexture('metal'),normal=photoTexture('normal');const mat=new THREE.MeshStandardMaterial({color:photo?new THREE.Color(...tones.map(c=>c/255)):0xffffff,map:photo||tex,roughness:.64,metalness:.43,bumpMap:photo?null:tex,bumpScale:.022,normalMap:normal||null,normalScale:new THREE.Vector2(.55,.55)});paintCache.set(kind,mat);return mat;
}
function box(g,w,h,d,x,y,z,mat){
 const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=true;g.add(m);return m;
}
function tube(g,r1,r2,len,a,b,mat,segments=12){
 const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,len||A.distanceTo(B),segments),mat);
 m.position.copy(A).lerp(B,.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),B.sub(A).normalize());g.add(m);return m;
}
function faceted(g,sections,mat){
 const v=[],uv=[],idx=[];
 for(const [z,w,lo,hi] of sections){const b=Math.min((hi-lo)*.26,w*.37);v.push(-w*.78,lo,z,-w,lo+b,z,-w,hi-b,z,-w*.68,hi,z,w*.68,hi,z,w,hi-b,z,w,lo+b,z,w*.78,lo,z);for(let i=0;i<8;i++)uv.push(i/7,(z-sections[0][0])/(sections.at(-1)[0]-sections[0][0]));}
 for(let i=0;i<sections.length-1;i++)for(let j=0;j<8;j++){const a=i*8+j,b=i*8+(j+1)%8;idx.push(a,a+8,b,b,a+8,b+8);}
 for(let i=1;i<7;i++){const a=(sections.length-1)*8;idx.push(0,i,i+1,a,a+i+1,a+i);}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();const m=new THREE.Mesh(geo,mat);g.add(m);return m;
}
function sensor(g,x,y,z,w,h,d){
 const ring=box(g,w+.16,h+.16,d+.08,x,y,z,steel);
 const core=box(g,w,h,d,x,y,z+d*.35,new THREE.MeshStandardMaterial({color:0x49cfd4,emissive:0x55dfff,emissiveIntensity:1.15,roughness:.33}));core.name='machine-sensor';return core;
}
function volume(root,mesh,weak=false,partId=null){root.userData.volumes.push({mesh,weak,partId});return mesh;}
function group(g,x,y,z){const o=new THREE.Group();o.position.set(x,y,z);g.add(o);return o;}
function barrel(g,x,y,z,length=.96){
 const m=group(g,x,y,z);tube(m,.11,.15,length,[0,0,0],[0,0,length],dark);tube(m,.17,.17,.23,[0,0,length-.12],[0,0,length+.11],steel);box(m,.31,.26,.32,0,0,.12,steel);return m;
}
function launcher(root,parent,id,x,y,z,paint){
 const g=group(parent,x,y,z),part={id,hp:4,maxHp:4,group:g};root.userData.launchers.push(part);
 const pod=faceted(g,[[-.62,.41,-.32,.32],[.48,.44,-.34,.34],[.68,.36,-.28,.28]],paint);
 volume(root,pod,false,id);
 for(const sx of [-.19,.19])for(const sy of [-.15,.15]){
  const m=tube(g,.14,.14,.23,[sx,sy,.48],[sx,sy,.71],steel);
  volume(root,m,false,id);tube(g,.102,.102,.025,[sx,sy,.716],[sx,sy,.741],dark);
 }
 const core=box(g,.36,.08,.035,0,.31,.69,red);volume(root,core,false,id);
 part.muzzle=group(g,0,0,.85);return part;
}
export function buildMachine(kind){
 const root=new THREE.Group();root.name='mechanical-'+kind;root.userData.volumes=[];root.userData.launchers=[];const paint=machinePaint(kind);
 root.scale.setScalar(kind==='ifv'?1.16:1.48);
 const hit=(m,weak=false)=>volume(root,m,weak);
 if(kind==='ifv'){
  hit(faceted(root,[[-3.0,1.43,.48,1.79],[-2.45,1.62,.51,1.83],[.95,1.59,.58,1.84],[2.22,1.45,.62,1.29],[3.22,1.27,.82,1.03]],paint));
  for(const side of [-1,1]){
   hit(box(root,.72,.92,5.66,side*1.38,.55,0,rubber));
   for(let i=0;i<6;i++){const z=-2.25+i*.89;tube(root,.41,.41,.19,[side*1.68,.54,z],[side*1.87,.54,z],steel);}
   for(let i=0;i<24;i++)box(root,.77,.09,.075,side*1.38,1.03,-2.7+i*.235,steel);
   box(root,.13,.60,4.9,side*1.82,1.31,0,paint);
   for(let i=0;i<5;i++)box(root,.06,.29,.71,side*1.9,1.27,-1.8+i*.81,steel);
   box(root,.38,.18,.08,side*.89,1.27,2.91,amber);
  }
  for(const x of [-.72,.72]){box(root,1.13,1.04,.16,x,1.12,-3.02,paint);box(root,.18,.12,.11,x+.36,1.24,-3.13,steel);}
  for(let i=0;i<4;i++)box(root,.56,.035,.72,.69,1.86,-1.93+i*.68,dark);
  const turret=group(root,0,1.80,.30);hit(faceted(turret,[[-.93,.59,0,.53],[-.36,1.01,0,.75],[.38,.90,0,.66],[.81,.43,.10,.49]],paint));hit(sensor(turret,0,.78,.91,.76,.31,.10),true);
  for(const side of [-1,1]){
    box(turret,.65,.19,.58,side*.99,.24,.1,steel);
    launcher(root,turret,'turret'+side,side*1.31,.52,.16,paint);
  }
  for(const side of [-1,1]){
    const port=group(root,side*.87,1.13,3.18);
    const module=hit(sensor(port,0,0,0,.56,.31,.11),true);
    module.userData.stage=side<0?1:2;
  }
  const cannon=barrel(turret,0,.43,.79,2.55);root.userData.muzzle=cannon;root.userData.turret=turret;
  for(const x of [-.64,.64])box(turret,.40,.07,.54,x,.83,-.39,steel);
  box(turret,.035,.92,.035,.89,1.12,-.60,steel);
 }else{
  const heli=vehicleMesh('light-helicopter',0x4e6371,false);
  if(heli){
   // Imported model faces -Z; the boss faces +Z. Geometry and collision agree.
   heli.rotation.y=Math.PI;root.add(heli);
   heli.traverse(o=>{if(o.isMesh&&!/rotor|blade/i.test(o.name))hit(o);});
   root.userData.rotor=heli.userData.rotor;root.userData.tailRotor=heli.userData.tailRotor;
   hit(sensor(root,0,1.17,2.55,.60,.28,.15),true);
   for(const side of [-1,1]){box(root,.88,.14,.86,side*1.1,1.06,.30,paint);launcher(root,root,'wing'+side,side*1.49,1.16,.25,paint);const gun=barrel(root,side*1.32,.84,.52,.77);if(side===1)root.userData.muzzle=gun;}
   return root;
  }
  // Compact faceted fuselage, sloped canopy, two tail stabilisers, animated
  // rotor assemblies, separate nacelles, open-looking intakes and skids.
  hit(faceted(root,[[-3.3,.45,.84,1.83],[-2.0,1.14,.57,2.35],[.8,1.19,.54,2.35],[2.0,.88,.60,2.12],[2.82,.40,.87,1.63]],paint));
  hit(faceted(root,[[1.2,.94,1.50,2.35],[2.15,.79,1.26,2.04],[2.73,.40,1.03,1.62]],glass));
  hit(sensor(root,0,1.07,2.86,.57,.31,.13),true);
  box(root,.08,.68,.08,0,1.79,2.22,steel);
  const tail=faceted(root,[[-6.7,.18,1.53,1.82],[-4.0,.32,1.31,1.87],[-2.10,.70,1.13,2.02]],paint);hit(tail);
  box(root,.16,1.18,.91,0,2.14,-6.02,paint);box(root,2.58,.13,.69,0,1.69,-5.55,paint);
  const rotor=group(root,0,2.84,-.16);tube(root,.16,.27,.56,[0,2.28,-.16],[0,2.84,-.16],steel);
  for(let i=0;i<4;i++){const b=group(rotor,0,0,0);b.rotation.y=i*Math.PI/2;box(b,3.8,.045,.29,2.06,0,0,dark);box(b,.34,.046,.3,3.78,0,0,amber);}
  const tailRotor=group(root,.17,2.02,-6.15);for(let i=0;i<3;i++){const q=group(tailRotor,0,0,0);q.rotation.x=i*Math.PI*2/3;box(q,.07,.70,.13,0,.36,0,dark);}
  root.userData.rotor=rotor;root.userData.tailRotor=tailRotor;
  for(const s of [-1,1]){
   hit(box(root,.69,.65,1.58,s*1.14,1.93,-.64,paint));box(root,.72,.35,.07,s*1.14,1.99,.19,dark);for(let i=0;i<5;i++)box(root,.66,.035,.08,s*1.14,1.86+i*.055,.23,steel);
   for(const z of [-1.2,1.22])tube(root,.09,.09,.69,[s*.60,.65,z],[s*1.22,.12,z],steel);
   tube(root,.10,.10,4.2,[s*1.22,.12,-2.1],[s*1.22,.12,2.1],dark);
   box(root,.81,.16,1.02,s*1.55,.91,.24,paint);const gun=barrel(root,s*1.53,.75,.69,1.17);if(s===1)root.userData.muzzle=gun;
   box(root,.12,.10,.12,s*1.67,1.00,.38,s===1?red:amber);launcher(root,root,'wing'+s,s*1.60,1.20,.24,paint);
   hit(box(root,.09,.90,1.55,s*1.20,1.52,-.55,paint));box(root,.08,.36,1.12,s*1.258,1.68,-.55,glass);
  }
 }
 return root;
}
// Transform the exact rendered part bounds to world space. OBBs follow the
// articulated limbs/turret/airframe; the collision snapshot is independent of
// later animation. AABB bounds also work for the sloped fuselage geometry.
export function updateMachine(c,wave,t,dt,player){
 const root=c.machineMesh;if(!root)return;
 if(c.down){c.wreckT=(c.wreckT||0)+dt;root.rotation.z=Math.min(1.10,c.wreckT*.52);if(c.machineKind==='heli'){root.position.y=Math.max(-3,root.position.y-dt*(4+c.wreckT*3));root.rotation.x=-Math.min(.8,c.wreckT*.48);}if(c.wreckT>3.3)root.visible=false;return;}
 c.phaseBlend=(c.phaseBlend||0)+((c.battleStage||0)-(c.phaseBlend||0))*(1-Math.exp(-dt*1.7));
 const p=machinePose(c,t,wave);c.x=p.x;c.y=p.y;c.z=p.z;c.faceY=p.yaw;
 root.position.set(p.x,p.y,p.z);root.rotation.set(0,p.yaw,p.roll,'YXZ');
 if(root.userData.rotor){root.userData.rotor.rotation.y+=dt*39;if(root.userData.tailRotor)root.userData.tailRotor.rotation.x+=dt*54;}
 for(const {mesh} of root.userData.volumes)if(mesh.userData.stage)mesh.parent.visible=mesh.userData.stage<=(c.battleStage||0);
 root.updateMatrixWorld(true);

 c.machineParts=root.userData.volumes.filter(({partId,mesh})=>mesh.parent.visible&&(!partId||root.userData.launchers.some(p=>p.id===partId&&p.hp>0))).map(({mesh,weak,partId})=>{if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();const b=mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld);return {min:b.min.toArray(),max:b.max.toArray(),localMin:mesh.geometry.boundingBox.min.toArray(),localMax:mesh.geometry.boundingBox.max.toArray(),inverse:mesh.matrixWorld.clone().invert().toArray(),weak,partId};});
 c.mountedMuzzle=root.userData.muzzle?.localToWorld(new THREE.Vector3(0,0,c.machineKind==='ifv'?2.1:1.1))||root.position.clone();
}
export function buildMachineArena(scene,kind){
 scene.background=new THREE.Color(0x25384b);scene.fog=new THREE.Fog(0x25384b,72,310);
 scene.add(new THREE.HemisphereLight(0xdbe9f4,0x73665c,1.85));const sun=new THREE.DirectionalLight(0xffdfbe,2.0);sun.position.set(-28,80,48);scene.add(sun);
 const kit=makeCityKit(18371,'tower'),pursuit=kind==='pursuit',base=0;
 addUrbanGround(scene,{y:-.48,extent:1050,detailExtent:490,spacing:30});
 // Full surrounding block, distant silhouette and realistic skyline even in the
 // ground arenas; no empty horizon beyond the combat plaza.
 if(!pursuit)for(let i=0;i<24;i++)for(const radius of [63,106,162]){
   const a=i/24*Math.PI*2+radius*.001,x=Math.sin(a)*radius,z=Math.cos(a)*radius,h=13+(i*37+radius)%38,w=9+i%4*2;
   box(scene,w,h,w+4,x,h/2,z,kit.facade(kit.pickFacade(((i*37+radius)%100)/100),w,h));
 }
 const sky=new THREE.Mesh(new THREE.SphereGeometry(850,24,16),new THREE.MeshBasicMaterial({color:0x25384b,side:THREE.BackSide,fog:false,depthWrite:false}));
 sky.name='360-degree-background';sky.renderOrder=-1000;scene.add(sky);

 const asphalt=tileMaterial(standard(0x646d72,.88,.05),'asphalt',7),floor=tileMaterial(standard(0x868e8c,.89,.04),'concrete',5);
 if(!pursuit){
  box(scene,48,.50,102,0,base-.25,3,asphalt);if(base>0)box(scene,48,base,102,0,base*.5-.26,3,kit.facade(1,48,base));
  box(scene,4,.20,102,-24,base-.10,3,floor);box(scene,4,.20,102,24,base-.10,3,floor);
  for(const side of [-1,1])for(let z=-43;z<=37;z+=13){
   const h=14+(Math.abs(z*13)%22),x=side*34;
   box(scene,13,h,11.5,x,h/2,z,kit.facade(kit.pickFacade(((z+43)*17%100)/100),13,h));
   box(scene,1.2,.16,6,x-side*7.2,base+3.4,z,steel);
   box(scene,.13,3,.13,side*22.5,base+1.5,z,steel);box(scene,.66,.12,.37,side*22.3,base+3,z,amber);
  }
  // Foreground props communicate where this encounter takes place rather
  // than leaving every boss standing on an identical empty asphalt plane.
  for(const side of [-1,1]){
   for(let j=0;j<(kind==='ifv'?4:0);j++){
    const x=side*(10+j%2*2.9),z=-5-j*6.4;
    if(kind==='ifv'){
      const crate=cargoCrate(j%2?0x57656b:0x78694c,2.8,2.2,3.7);crate.position.set(x,base,z);scene.add(crate);
      box(scene,.18,3.8,.18,x+side*2,base+1.9,z,steel);
      box(scene,.24,.21,3,x,base+3.65,z,steel);
    }else{const vent=ventilationUnit(2.1,1.2,1.4);vent.position.set(x,base,z);scene.add(vent);}
   }
   for(let z=-36;z<40;z+=8)box(scene,.13,.018,3,side*3.3,base+.018,z,steel);
   if(kind==='ifv'){box(scene,2.4,2.6,3.5,side*10,base+1.3,6,paintCache.get('ifv')||machinePaint('ifv'));box(scene,2.1,.85,.035,side*10,base+1.75,7.78,glass);}
  }
  if(kind!=='ifv')for(let z=-40;z<40;z+=6.4)box(scene,.15,.015,2.4,0,base+.012,z,amber);
 }else{
  // Continuous skyline around the aircraft's circular flight corridor. No
  // recycled sky cards and no floating towers. Keep the center flight clear.
  for(let i=0;i<18;i++)for(let ring of [42,75,155,193]){
   const a=i/18*Math.PI*2, x=Math.sin(a)*ring,z=Math.cos(a)*ring;
   const h=11+((i*31+ring*7)%25),w=8+(i%4)*2;
   box(scene,w,h,w+4,x,h/2,z,kit.facade(kit.pickFacade(((i*17+ring)%100)/100),w,h));
   box(scene,w+.18,.20,w+4.18,x,h+.10,z,steel);
  }
 }
 district(scene,kind);
 finishEnvironment(scene);return {decor:[],updaters:[],rain:null};
}
export function buildDoorGun(){
 const g=new THREE.Group(),mount=group(g,0,0,0);box(g,.16,.91,.19,0,-.39,0,steel);
 const m=barrel(mount,0,.11,.06,1.28);box(m,.44,.34,.38,-.25,.02,.14,paintCache.get('heli')||machinePaint('heli'));
 for(const x of [-.18,.18])box(m,.095,.16,.31,x,.10,-.24,dark);
 g.userData.pivot=mount;return g;
}
// Batch the repeated structural members by finish. Keep the central firing
// corridor clear through the entire dolly, including the low helicopter pass.
function district(scene,kind){
 const batches=new Map(),rust=standard(0x9f502e),stone=standard(0xa5a39a),teal=standard(0x25525d);
 const strip=new THREE.MeshBasicMaterial({color:0xbdfaff}),o=new THREE.Object3D();
 function beam(m,x,y,z,w,h,d,angle=0){
   o.position.set(x,y,z);o.rotation.z=angle;o.scale.set(w,h,d);o.updateMatrix();
   if(!batches.has(m))batches.set(m,[]);
   batches.get(m).push(o.matrix.clone());
 }
 function bridge(z,y,width,mat){
   beam(dark,0,y,z,width,.62,4);
   for(const s of [-1,1]){
     beam(mat,0,y+2,z+s*2,width,.24,.24);
     beam(mat,0,y,z+s*2,width,.36,.28);
     for(let j=0;j<width/2;j++)beam(mat,1-width/2+j*2,y+1,z+s*2,.15,2.89,.15,(j%2?1:-1)*Math.PI/4);
     beam(stone,s*(width/2-2),y/2,z,1.1,y,3.8);
   }
 }
 if(kind==='ifv'){
   // Twin loading tracks lead into a sunken train shed under a gantry crane.
   bridge(-13,7.6,32,rust);
   beam(rust,-5,6.8,-12,3.8,1.2,2.8);
   for(const x of [-6,-4])beam(dark,x,5,-12,.06,3,.06);
   beam(amber,-5,3.5,-12,2.6,.32,.4);
   for(const side of [-1,1]){
     const x=side*5.8;
     beam(teal,x,2,-24,3.5,3,12);
     beam(steel,x,3.6,-24,3.7,.24,12.3);
     beam(glass,x,2.7,-17.91,3.2,1.04,.19);
     beam(rust,x,1.73,-17.91,3.45,.32,.19);
     for(const d of [-1,1]){
       beam(strip,x+d,1.14,-17.85,.42,.26,.32);
       beam(dark,x+d,.57,-24,.32,1.12,11);
     }
     for(let k=0;k<5;k++)beam(glass,x-side*1.76,2.7,-19-k*2,.11,.95,1.45);
   }
   for(const side of [-1,1]){
     const x=side*5.8;
     for(const off of [-.8,.8])beam(steel,x+off,.035,-14,.13,.07,62);
     for(let j=0;j<56;j++)beam(dark,x,.013,16-j*1.07,2.4,.026,.27);
     for(let i=0;i<7;i++){
       const z=9-i*7;
       beam(steel,side*16,4,z,.55,8,.55);
       beam(rust,side*18,7,z,4,.29,.22,side*.46);
       beam(steel,side*20,8,z,9,.4,7);
       beam(strip,side*16,7.73,z,.13,.1,4);
       beam(teal,side*22,3.9,z,1,7.8,7);
     }
   }
   for(let i=-1;i<=1;i++){
     const x=i*12;
     beam(dark,x,5,-37,11.9,10,1);
     for(const side of [-1,1]){
       beam(stone,x+side*5.6,5,-33,.8,10,9);
       beam(steel,x+side*3,10,-33,6.6,.32,10,-side*.32);
     }
     beam(strip,x,7.8,-29,6,.12,.28);
     for(let j=0;j<6;j++)beam(steel,x,8.8-.21*j,-29,10.5,.18,.32);
   }
 }else if(kind==='heliv'){
   // Concave stepped transit hall with recessed galleries and return stairs.
   bridge(-30,6,36,teal);
   for(const side of [-1,1]){
     for(let i=0;i<6;i++){
       const x=side*(2.4+2.2*i);
       beam(stone,x,2.5,-25,.28,5,.48);
       beam(glass,x+side,2,-25,1.86,4,.12);
       beam(amber,x+side,4.3,-24.9,1.85,.2,.2);
     }
     for(let i=0;i<8;i++)beam(steel,side*10,.025,10-i*4,3,.04,.22);
   }
   for(let i=-4;i<=4;i++){
     const x=i*5,z=-45+.58*i*i;
     beam(glass,x,12,z,5,24,5);
     for(let floor=0;floor<6;floor++)for(let bay=0;bay<3;bay++){
       const u=x+(bay-1)*1.56,v=floor*4+1.95;
       beam((floor*7+i*3+bay+15)%5===0?amber:teal,u,v,z+2.55,1.38,2.65,.08);
       beam(steel,u,v+.32,z+2.61,1.52,.09,.08);
     }
     for(let j=0;j<6;j++){
       beam(stone,x,4*j+.22,z+1,5,.44,9);
       beam(strip,x,4*j+.19,z+5.55,4.7,.08,.08);
       beam(steel,x,4*j+1.35,z+5,5,.08,.08);
       for(const d of [-2,0,2])beam(teal,x+d,4*j+2,z+4.9,.16,4,.16);
     }
   }
   for(const side of [-1,1]){
     for(let j=0;j<18;j++)beam(stone,side*14,j*.105,-j*.48,5,.22+j*.21,.48);
     for(let i=0;i<7;i++){
       const z=9-i*7;
       beam(steel,side*19,5,z,.55,11,.55,side*.28);
       beam(teal,side*21,10.2,z,10,.32,7);
       beam(strip,side*16,10,z,.12,.22,6.75);
       beam(glass,side*24,5,z,1,10,6.9);
     }
   }
 }else{
   // Elevated radial rail lines and paired catenary supports below the orbit.
   for(let x=-150;x<=150;x+=15){
     beam(stone,x,7,-16,1.8,14,4);
     beam(steel,x,14,-16,15,1.1,6);
     for(const z of [-18,-14]){
       beam(amber,x,14.6,z,15,.15,.18);
       beam(steel,x,16.3,z,.16,3.4,.16);
       beam(dark,x,18,z,15,.06,.06);
     }
   }
 }
 for(const [mat,rows] of batches){
   const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(),mat,rows.length);
   rows.forEach((m,i)=>mesh.setMatrixAt(i,m));
   mesh.name='district-'+kind;mesh.computeBoundingSphere();scene.add(mesh);
 }
}
