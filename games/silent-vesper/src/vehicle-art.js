// Original modular urban vehicles, sized in metres. -Z is the front.
import * as THREE from 'three';
import {tileMaterial} from './scene-art.js?v=sv107';
import {vehicleMesh} from './asset-models.js?v=sv107';
import {facadeTexture} from './art-images.js?v=sv152';
const mat=(c,r=.55,m=.2)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
const rawRubber=mat(0x141518,.95,.02), rawDark=mat(0x20252b,.82,.1), rawChrome=mat(0x939aa5,.29,.76), rawBlack=mat(0x090b0f,.75,.15), rawLeather=mat(0x3f4147,.93,.02);
const rawGlass=new THREE.MeshStandardMaterial({color:0x92b1c6,transparent:true,opacity:.17,depthWrite:false,roughness:.15,metalness:.22,side:THREE.DoubleSide});
const red=new THREE.MeshStandardMaterial({color:0x7e151a,emissive:0xff2626,emissiveIntensity:.85,roughness:.28}),white=new THREE.MeshStandardMaterial({color:0xeaf6ff,emissive:0xdaeaff,emissiveIntensity:.8,roughness:.25});
function box(g,w,h,d,x,y,z,m){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);g.add(o);return o;}
function panel(g,vs,m){const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vs.flat(),3));geo.setIndex([0,1,2,0,2,3]);geo.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,0,1,1,1,1,0],2));geo.computeVertexNormals();const o=new THREE.Mesh(geo,m);g.add(o);return o;}
function beam(g,a,b,w,d,m){const v1=new THREE.Vector3(...a),v2=new THREE.Vector3(...b),o=box(g,w,v1.distanceTo(v2),d,0,0,0,m);o.position.copy(v1).lerp(v2,.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v2.sub(v1).normalize());return o;}
// A longitudinal eight-vertex section mesh gives rounded fenders and hood.
function hull(g,sections,m){
 const positions=[],indices=[],uv=[];
 for(const [z,w,lo,hi] of sections){const b=Math.min(.10,(hi-lo)*.30);positions.push(-w*.79,lo,z,-w,lo+b,z,-w,hi-b,z,-w*.80,hi,z,w*.80,hi,z,w,hi-b,z,w,lo+b,z,w*.79,lo,z);for(let j=0;j<8;j++)uv.push(j/7,(z-sections[0][0])/Math.max(.01,sections.at(-1)[0]-sections[0][0]));}
 for(let i=0;i<sections.length-1;i++)for(let j=0;j<8;j++){const a=i*8+j,b=i*8+(j+1)%8;indices.push(a,b,a+8,b,b+8,a+8);}
 for(let j=1;j<7;j++){indices.push(0,j+1,j);const a=(sections.length-1)*8;indices.push(a,a+j,a+j+1);}
 for(let i=0;i<indices.length;i+=3){const a=indices[i+1];indices[i+1]=indices[i+2];indices[i+2]=a;}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setIndex(indices);geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.computeVertexNormals();const mesh=new THREE.Mesh(geo,m);g.add(mesh);return mesh;
}
// Distinct profiles use actual size and roof/cabin proportions. Military
// utilities are fictional, not copies of a real brand or vehicle.
export const VEHICLE_PROFILES=[
 {kind:'sedan',length:4.69,width:.90,height:1.43,radius:.32,track:.775,wheelbase:2.74,belt:.88,clearance:.22},
 {kind:'suv',length:4.60,width:.925,height:1.68,radius:.355,track:.79,wheelbase:2.70,belt:1.02,clearance:.25},
 {kind:'military-jeep',length:4.42,width:.965,height:1.94,radius:.39,track:.84,wheelbase:2.66,belt:1.15,clearance:.32},
 {kind:'hatchback',length:4.22,width:.875,height:1.52,radius:.315,track:.75,wheelbase:2.57,belt:.91,clearance:.22},
 {kind:'pickup',length:4.77,width:.945,height:1.78,radius:.36,track:.80,wheelbase:2.90,belt:1.08,clearance:.29}
];
const rawFabric=mat(0x60666c,.89,.02),rawTrim=mat(0x3a4149,.49,.40),rawDash=mat(0x43484f,.86,.05);
const detailedMats=new Map();
function imagePanel(kind,baseColor=0xffffff){
 if(detailedMats.has(kind))return detailedMats.get(kind);
 const map=facadeTexture(kind),m=new THREE.MeshStandardMaterial({map:map||null,color:map?0xffffff:baseColor,roughness:.71,metalness:.13,side:THREE.DoubleSide});
 detailedMats.set(kind,m);return m;
}
export function createUrbanVehicle({color=0x45657a,variant=0,player=false,kind,frontOpen=false,openSide=0}={}){
 const profile=player?{...VEHICLE_PROFILES[0],height:1.55,belt:.97,width:.954,track:.799}:(VEHICLE_PROFILES.find(p=>p.kind===kind)||VEHICLE_PROFILES[((variant%5)+5)%5]);
 // The imported taxi is an exterior shell: it has no usable cabin or back
 // seats. The player therefore keeps the authored procedural interior, which
 // has the rear bench, front-seat backs, door cards and the open side doorway.
 const loaded=!player&&profile.kind==='sedan'&&vehicleMesh('city-taxi',color,true);
 if(loaded){
  // The taxi is rotated 180 degrees during import. The wheel is at
  // (+.37,.92,-.147) and the front backrest starts at z=.55.
  loaded.userData.driverHip=new THREE.Vector3(.37,.805,.405);
  loaded.userData.driverSeat.set(.37,1.27,.35);
  const wheel=loaded.getObjectByName('steering_wheel');
  if(wheel){wheel.position.z-=.17;wheel.position.y+=.06;}
  loaded.userData.kind=profile.kind;loaded.userData.profile={...profile,height:1.5};loaded.userData.bounds={hw:.86,hd:2.35,lo:.22,hi:.99,cabin:{hw:.76,z0:-.85,z1:1.45,lo:.92,hi:1.54}};
  if(frontOpen||player)for(const name of ['glass_front_L','glass_front_R']){const o=loaded.getObjectByName(name);if(o)o.visible=false;}
  return loaded;
 }
 const {length,width,height:cabHeight,radius,track,wheelbase:wb,belt,clearance}=profile;
 const doorOpenSide=player&&Math.abs(Number(openSide))>.5?Math.sign(Number(openSide)):0;
 const doorZ0=.18,doorZ1=1.08;
 const military=profile.kind==='military-jeep',pickup=profile.kind==='pickup',suv=military||profile.kind==='suv'||profile.kind==='hatchback';
 const root=new THREE.Group(),paint=tileMaterial(mat(military?0x475344:color,military?.77:.38,military?.20:.48),military?'painted':'carpaint',1);
 const trim=tileMaterial(rawTrim,'steel',1),rubber=tileMaterial(rawRubber,'rubber',2),dark=tileMaterial(rawDark,'plastic',2),chrome=tileMaterial(rawChrome,'steel',1),black=tileMaterial(rawBlack,'plastic',1),leather=tileMaterial(rawLeather,'leather',1),fabric=tileMaterial(rawFabric,'fabric',2),dashMat=tileMaterial(rawDash,'plastic',1);
 const glass=rawGlass;
 const nose=-length/2,tail=length/2,axle=wb*.5;
 root.userData.kind=profile.kind;root.userData.profile=profile;
 root.userData.openSide=doorOpenSide;
 root.userData.wheels=[];
 root.userData.bounds={hw:width,hd:length*.5,lo:clearance,hi:belt};
 // A narrower chassis between the wheels, hood/trunk and rounded shoulder.
 hull(root,[[nose+.06,width*(military?.91:.78),clearance+.08,belt-(military?.08:.16)],[nose+.25,width*.94,clearance+.06,belt-.05],[-axle,width,.70,belt-.025],[-.90,width,.57,belt]],paint);
 hull(root,[[1.29,width,.57,belt],[axle+.01,width,.70,belt-.04],[tail-.24,width*.93,.28,belt-.05],[tail-.06,width*.80,.30,belt-.13]],paint);
 // Keep the passenger compartment hollow, with separate outer door panels.
 box(root,width*1.68,.12,2.2,0,.51,.2,dark);
 box(root,1.13,.22,length-.55,0,.38,0,dark);
 // Side panels with real curved openings instead of tyres intersecting a slab.
 for(const side of [-1,1]){
   const samples=[];for(let z=nose+.16;z<tail-.15;z+=.065)samples.push(z);samples.push(tail-.16);
   const stripPos=[],stripIndex=[],stripUV=[];
   for(let i=0;i<samples.length-1;i++){
     const a=samples[i],b=samples[i+1];
     const lower=z=>{const d=Math.min(Math.abs(z-axle),Math.abs(z+axle)),r=radius+.07;return d<r?radius+Math.sqrt(r*r-d*d):clearance+.08;};
     const xx=z=>side*(width-.09*Math.pow(Math.abs(z)/(length*.5),5));
     const mid=(a+b)*.5;
     if(side===doorOpenSide&&mid>doorZ0&&mid<doorZ1)continue;
     const v=[[xx(a),lower(a),a],[xx(b),lower(b),b],[xx(b),belt-.085,b],[xx(a),belt-.085,a]];
     if(side>0)v.reverse();const off=stripPos.length/3;stripPos.push(...v.flat());for(const q of v)stripUV.push((q[2]-nose)/length,(q[1]-clearance)/(belt-clearance));stripIndex.push(off,off+1,off+2,off,off+2,off+3);
   }
   const strip=new THREE.BufferGeometry();strip.setAttribute('position',new THREE.Float32BufferAttribute(stripPos,3));strip.setIndex(stripIndex);strip.setAttribute('uv',new THREE.Float32BufferAttribute(stripUV,2));strip.computeVertexNormals();root.add(new THREE.Mesh(strip,paint));
   for(const z of [-.62,.50]){
     box(root,.025,.027,.18,side*(width+.013),belt-.12,z,chrome);
     box(root,.018,.39,.014,side*(width+.008),belt-.30,z-.36,dark);
   }
   box(root,.055,.068,1.81,side*(width+.005),.31,0,trim);
   box(root,.19,.12,.23,side*(width+.09),belt+.15,-.65,paint);
   box(root,.027,.08,.18,side*(width+.18),belt+.15,-.65,chrome);
   box(root,.44,.13,.075,side*.57,belt-.14,nose+.05,white);
   if(!player)box(root,.46,.13,.07,side*.56,belt-.13,tail-.06,red);
   if(!player)box(root,.035,.09,.24,side*(width-.045),belt-.16,tail-.20,red);
 }
 if(doorOpenSide){
   // Rear side door swung outward at the rear passenger seat. The lower body
   // strip is cut away above so the doorway is real geometry, not a decal.
   const dSide=doorOpenSide,dLen=doorZ1-doorZ0,dY0=clearance+.08,dY1=belt-.085,dH=dY1-dY0;
   const dg=new THREE.Group();dg.name='open-side-door';
   dg.position.set(dSide*(width-.02),0,doorZ0);dg.rotation.y=dSide*1.12;
   box(dg,.055,dH+.02,dLen,0,(dY0+dY1)/2,dLen/2,paint);
   box(dg,.07,.045,dLen,0,dY1+.02,dLen/2,trim);
   box(dg,.065,.06,dLen*.9,0,dY0+.08,dLen/2,dark);
   box(dg,.035,.05,.2,0,dY1-.08,dLen*.72,chrome);
   box(dg,.018,.3,dLen*.55,-dSide*.038,dY0+.22,dLen*.5,leather);
   const topY=cabHeight-.085,fh=Math.max(.08,topY-dY1-.06);
   box(dg,.055,fh,.06,0,dY1+.04+fh/2,.045,paint);
   box(dg,.055,fh,.06,0,dY1+.04+fh/2,dLen-.045,paint);
   box(dg,.06,.055,dLen,0,topY,dLen/2,paint);
   root.add(dg);root.userData.openDoor=dg;
 }
 for(const z of [nose+.01,tail-.01])box(root,1.48,.15,.10,0,.38,z,dark);
 box(root,.86,.20,.045,0,belt-.28,nose-.015,black);
 for(let i=0;i<5;i++)box(root,.81,.014,.012,0,belt-.36+i*.034,nose-.043,chrome);
 box(root,.37,.115,.035,0,.52,tail+.015,chrome);
 box(root,.31,.072,.04,0,.52,tail+.036,black);
 // Sloped glazing, substantial pillars and four doors; rear side windows
 // remain open for the player's back-seat viewpoint.
 const x=width*(military?.89:.83),roofX=width*(military?.85:.74),y=belt,h=cabHeight,front=military?-.86:-.91,back=pickup?.85:suv?tail-.32:1.39,rf=military?-.69:-.44,rb=pickup?.62:military?back-.18:suv?back-.28:.80;
 root.userData.bounds.cabin={hw:x,z0:front,z1:back,lo:belt-.03,hi:cabHeight};
 hull(root,[[rf-.05,roofX,h-.085,h-.025],[rf+.19,roofX,h-.07,h],[rb-.18,roofX,h-.07,h],[rb+.05,roofX,h-.085,h-.025]],paint);
 for(const side of [-1,1]){
  beam(root,[side*x,y,front],[side*roofX,h-.04,rf],.075,.09,paint);
  beam(root,[side*x,y,back],[side*roofX,h-.04,rb],.13,.16,paint);
  beam(root,[side*x,y,.10],[side*roofX,h-.04,.10],.085,.075,dark);
  box(root,.075,.044,back-front,side*x,y+.018,(back+front)/2,trim);
  if(!player&&!(frontOpen&&side===1))panel(root,[[side*x,y+.04,front],[side*roofX,h-.09,rf],[side*roofX,h-.09,.04],[side*x,y+.04,.04]],glass);
  // Rear passenger windows are open for the pursuit crew.

 }
 panel(root,[[-x,y+.04,front],[x,y+.04,front],[roofX,h-.09,rf],[-roofX,h-.09,rf]],glass);
 if(player){
  const smoked=rawGlass.clone();smoked.color.setHex(0x173447);smoked.opacity=.38;
  panel(root,[[x,y,back],[-x,y,back],[-roofX,h-.062,rb],[roofX,h-.062,rb]],smoked);
  upholstery(root,1.73,.44,.29,0,.60,tail-.131,paint,0,.115);
  upholstery(root,1.79,.17,.29,0,.382,tail-.112,dark);
  upholstery(root,1.64,.135,.12,0,.742,tail-.031,black);
  box(root,1.44,.013,.012,0,.832,tail-.051,chrome);
  for(const side of [-1,1]){
   for(const j of [0,1])box(root,.47,.021,.015,side*.537,.72+j*.05,tail+.032,red);
   upholstery(root,.112,.055,.15,side*.64,.306,tail-.023,chrome);
   beam(root,[side*roofX,h-.052,rf],[side*roofX,h-.052,rb],.08,.08,paint);
   beam(root,[side*roofX,h-.097,rf],[side*roofX,h-.097,rb],.026,.046,chrome);
   for(const [a,b] of (side===doorOpenSide?[[front,doorZ0]]:[[front,back]])){
    hull(root,[[a,.095,y-.109,y+.01],[b,.095,y-.109,y+.01]],paint).position.x=side*(width-.095);
    box(root,.021,.023,b-a,side*(width-.014),y+.007,(a+b)/2,chrome);
   }
   panel(root,[[side*x,y,front],[side*roofX,h-.09,rf],[side*roofX,h-.09,.04],[side*x,y,.04]],smoked);
  }
 }else panel(root,[[x,y+.04,back],[-x,y+.04,back],[-roofX,h-.09,rb],[roofX,h-.09,rb]],glass);
 if(military){
  // Flat protective bumper, substantial wheel arches and rear spare tyre.
  box(root,1.95,.19,.22,0,.50,nose-.04,dark);
  box(root,1.95,.19,.22,0,.50,tail+.04,dark);
  for(const side of [-1,1]){
   for(const z of [-axle,axle]){box(root,.23,.10,.89,side*(width-.02),radius*2+.10,z,dark);}
   box(root,.16,.12,1.95,side*width,.41,0,dark);
   box(root,.12,.13,.31,side*.71,.89,nose-.015,white);
   box(root,.09,.23,.18,side*.77,1.03,tail-.04,red);
  }
  for(let j=-3;j<=3;j++)box(root,.07,.26,.05,j*.12,belt-.29,nose-.04,black);
  const spare=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,.23,24),rubber);
  spare.rotation.x=Math.PI/2;spare.position.set(.31,.95,tail+.12);root.add(spare);
  const cap=new THREE.Mesh(new THREE.CylinderGeometry(radius*.56,radius*.56,.035,20),trim);cap.rotation.x=Math.PI/2;cap.position.set(.31,.95,tail+.25);root.add(cap);
  box(root,.63,.42,.03,-.40,.88,tail+.012,imagePanel('utilitytail',0x48534b));
 }
 if(pickup){
  const bedLen=tail-back-.22;
  box(root,width*1.62,.12,bedLen,0,belt-.11,back+bedLen*.5,dark);
  for(const s of [-1,1])box(root,.11,.32,bedLen,s*(width-.08),belt+.08,back+bedLen*.5,paint);
  box(root,width*1.8,.32,.16,0,belt+.08,tail-.11,paint);
  for(let i=0;i<5;i++)box(root,.045,.022,bedLen,i*.26-.52,belt-.034,back+bedLen*.5,trim);
 }
 const cabinStart=root.children.length;
 // Seats and door cards remain real geometry when the player leans out.
 box(root,1.55,.10,2.23,0,.52,.12,black);
 const rearCushion=(player?upholstery:box)(root,1.40,.16,.60,0,.69,.65,leather);rearCushion.name='rear-bench-cushion';
 box(root,1.12,.022,.48,0,.782,.63,fabric);
 const rear=(player?upholstery:box)(root,1.4,.48,.18,0,.97,1.02,leather);rear.name='rear-bench-back';rear.rotation.x=-.12;
 root.userData.rearSeat={cushion:rearCushion,backrest:rear};
 for(const s of [-1,1]){
  if(!player){
  box(root,.61,.17,.58,s*.40,.70,-.42,leather);box(root,.42,.024,.43,s*.40,.795,-.44,fabric);
  const backrest=box(root,.58,.54,.16,s*.40,.97,-.13,leather);backrest.rotation.x=-.16;
  const insert=box(root,.41,.43,.026,s*.40,.97,-.218,fabric);insert.rotation.x=-.16;
  box(root,.29,.18,.14,s*.40,Math.min(1.29,cabHeight-.20),-.10,leather);
  }
  if(s===doorOpenSide)box(root,.10,.29,.8,s*.75,.74,-.42,leather);
  else box(root,.10,.29,1.8,s*.75,.74,.22,leather);
  // Genuine artwork on each inward-facing door card; physical handle,
  // pocket, brushed trim and speaker remain separate geometry.
  for(const zz of [-.41,.63]){
   if(s===doorOpenSide&&zz>0)continue;
   const xx=s*.694;
   panel(root,[[xx,.60,zz-.40],[xx,.90,zz-.40],[xx,.90,zz+.40],[xx,.60,zz+.40]],imagePanel('doortrim',0x45494d));
   box(root,.068,.045,.22,s*.675,.873,zz+.12,chrome);
   box(root,.065,.075,.45,s*.67,.70,zz,leather);
   box(root,.045,.14,.19,s*.69,.63,zz-.21,dark);
  }
  if(s===doorOpenSide)continue;
  box(root,.05,.033,.92,s*.68,belt-.025,.61,chrome);
  box(root,.075,.07,.55,s*.70,.91,.58,trim);
  box(root,.055,.04,.15,s*.69,.98,.38,chrome);
 }
 box(root,1.35,.24,.34,0,.95,-.91,dashMat);
 panel(root,[[-.66,.86,-.728],[-.66,1.05,-.728],[.66,1.05,-.728],[.66,.86,-.728]],imagePanel('dash',0x424950));
 box(root,.30,.12,.045,-.39,1.06,-.71,black);
 const steering=new THREE.Mesh(new THREE.TorusGeometry(.145,.023,8,24),dark);steering.position.set(-.40,1.02,-.67);steering.rotation.x=-.30;root.add(steering);
 box(root,.34,.11,.37,0,.82,-.1,dark);
 box(root,.24,.12,.23,0,.71,.27,leather);
 // Headlining, B-pillars, floor mats and rear seatbelts.
 box(root,width*1.32,.038,Math.max(.8,rb-rf),0,cabHeight-.10,(rf+rb)*.5,fabric);
 for(const s of [-1,1]){
   box(root,.47,.025,.55,s*.40,.59,.22,black);
   beam(root,[s*.70,belt+.18,.05],[s*.35,.75,.86],.047,.026,black);
   box(root,.075,.04,.075,s*.33,.80,.78,red);
 }
 if(!player&&belt>.95){const dy=belt-.88;for(const obj of root.children.slice(cabinStart)){if(obj.position.y<cabHeight-.18)obj.position.y+=dy;}}
 if(player)touringCabin(root,leather,chrome,dark,trim);
 // Independent steering pivots, spinning hubs, rubber tyres and spokes.
 for(const sx of [-1,1])for(const z of [-axle,axle]){
  const pivot=new THREE.Group();pivot.position.set(sx*track,radius,z);root.add(pivot);
  const spin=new THREE.Group();pivot.add(spin);
  const tyre=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,.22,24),rubber);tyre.rotation.z=Math.PI/2;spin.add(tyre);
  for(const sign of [-1,1]){
   const rim=new THREE.Mesh(new THREE.CylinderGeometry(radius*.69,radius*.69,.028,22),chrome);rim.rotation.z=Math.PI/2;rim.position.x=sign*.12;spin.add(rim);
   const hub=new THREE.Mesh(new THREE.CylinderGeometry(radius*.50,radius*.50,.033,18),black);hub.rotation.z=Math.PI/2;hub.position.x=sign*.14;spin.add(hub);
   for(let i=0;i<6;i++){const a=i*Math.PI/3,spoke=box(spin,.027,.155,.042,sign*.158,Math.cos(a)*.10,Math.sin(a)*.10,chrome);spoke.rotation.x=a;}
  }
  root.userData.wheels.push({pivot,spin,tyre,side:sx,front:z<0,damaged:false,radius});
 }
 const raise=!player&&belt>.95?belt-.88:0;
 root.userData.driverHip=new THREE.Vector3(-.4,.88+raise,-.365);
 root.userData.driverSeat=new THREE.Vector3(-.39,cabHeight-.15,-.48);
 root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
 return root;
}

// Fictional rotating arcade turret, attached to the utility truck bed.
export function mountConvoyGun(vehicle){
 const mount=new THREE.Group(),metal=mat(0x363d42,.64,.5),grip=mat(0x181c22,.8,.2);
 mount.position.set(0,2.10,1.73);vehicle.add(mount);
 box(mount,.34,1.05,.34,0,-.53,0,metal);
 box(mount,.31,.25,.66,0,0,.04,metal);
 box(mount,.31,.24,.32,-.27,-.02,.05,grip);
 box(mount,.095,.095,.85,0,.035,.73,metal);
 box(mount,.16,.16,.18,0,.035,1.10,grip);
 for(const s of [-1,1])box(mount,.14,.09,.18,s*.22,-.055,-.19,grip);
 const muzzle=new THREE.Object3D();muzzle.position.set(0,.035,1.22);mount.add(muzzle);
 return {mount,muzzle};
}
// Cut-and-sewn upholstery. Keep all dimensions in cabin metres so that the
// same seat anchors can be used at the car park and during pursuit.
function upholstery(root,w,h,d,x,y,z,material,angle=0,r=.052){
 const geo=new THREE.BoxGeometry(w,h,d,8,8,6),attr=geo.attributes.position;
 const radius=Math.min(w*.45,h*.45,d*.45,r),q=new THREE.Vector3(),p=new THREE.Vector3();
 const hi=new THREE.Vector3(w/2-radius,h/2-radius,d/2-radius),lo=hi.clone().negate();
 for(let i=0;i<attr.count;i++){
  p.fromBufferAttribute(attr,i);q.copy(p).clamp(lo,hi);
  p.sub(q).normalize().multiplyScalar(radius).add(q);
  attr.setXYZ(i,p.x,p.y,p.z);
 }
 geo.computeVertexNormals();
 const o=new THREE.Mesh(geo,material);o.position.set(x,y,z);o.rotation.x=angle;root.add(o);return o;
}
function touringCabin(root,leather,chrome,dark,trim){
 const cv=document.createElement('canvas');cv.width=cv.height=256;
 const c=cv.getContext('2d');
 c.fillStyle='#43464c';c.fillRect(0,0,256,256);
 for(let j=0;j<256;j+=5)for(let i=0;i<256;i+=5){
  c.fillStyle='#595e64';c.fillRect(i,j+1,2,2);c.fillStyle='#161b20';c.fillRect(i,j,2,2);
 }
 c.strokeStyle='#baa791';c.setLineDash([4,3]);c.lineWidth=1.5;
 for(let x of [7,12,244,249]){c.beginPath();c.moveTo(x,0);c.lineTo(x,256);c.stroke()}
 const map=new THREE.CanvasTexture(cv);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
 const cloth=new THREE.MeshStandardMaterial({map,roughness:.85});
 const saddle=mat(0x754c39,.65,.025);
 for(const sign of [-1,1]){
  const x=sign*.4;
  upholstery(root,.56,.16,.56,x,.70,-.42,leather);
  upholstery(root,.39,.055,.49,x,.78,-.43,cloth);
  upholstery(root,.54,.55,.14,x,.975,-.13,leather,-.15);
  upholstery(root,.39,.44,.075,x,.981,-.072,cloth,-.15);
  upholstery(root,.35,.27,.043,x,.917,-.029,leather,-.16);
  for(const s of [-1,1]){
   upholstery(root,.094,.48,.217,x+.228*s,.974,-.164,saddle,-.15);
   box(root,.019,.13,.019,x+s*.084,1.256,-.083,chrome);
  }
  upholstery(root,.284,.158,.158,x,1.334,-.095,cloth,-.12);
  upholstery(root,.265,.137,.135,x,1.275,1.04,cloth,-.16);
  for(const k of [-1,1])upholstery(root,.059,.07,.42,x+k*.185,.79,-.4,saddle);
 }
 upholstery(root,.236,.105,.41,0,.822,.03,leather);
 for(const s of [-1,1]){
  box(root,.095,.081,.025,s*.054,.737,.244,trim);
  for(let j=0;j<4;j++)box(root,.082,.008,.012,s*.054,.708+j*.018,.262,dark);
 }
 const plate=document.createElement('canvas');plate.width=512;plate.height=112;
 const ctx=plate.getContext('2d');ctx.fillStyle='#e8be5b';ctx.fillRect(0,0,512,112);
 ctx.fillStyle='#151a20';ctx.font='bold 90px monospace';ctx.textAlign='center';ctx.fillText('SV  0190',256,88);
 const tag=new THREE.CanvasTexture(plate);tag.colorSpace=THREE.SRGBColorSpace;
 const m=new THREE.Mesh(new THREE.PlaneGeometry(.476,.11),new THREE.MeshBasicMaterial({map:tag}));
 m.position.set(0,.52,root.userData.bounds.hd+.046);root.add(m);
}
