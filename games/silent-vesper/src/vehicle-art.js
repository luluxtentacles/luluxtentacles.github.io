// Original modular urban vehicles, sized in metres. -Z is the front.
import * as THREE from 'three';
const mat=(c,r=.55,m=.2)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
const rubber=mat(0x141518,.95,.02), dark=mat(0x20252b,.82,.1), chrome=mat(0x939aa5,.29,.76), black=mat(0x090b0f,.75,.15), leather=mat(0x3f4147,.93,.02);
const glass=new THREE.MeshStandardMaterial({color:0x92b1c6,transparent:true,opacity:.17,depthWrite:false,roughness:.15,metalness:.22,side:THREE.DoubleSide});
const red=new THREE.MeshStandardMaterial({color:0x7e151a,emissive:0xff2626,emissiveIntensity:.85,roughness:.28}),white=new THREE.MeshStandardMaterial({color:0xeaf6ff,emissive:0xdaeaff,emissiveIntensity:.8,roughness:.25});
function box(g,w,h,d,x,y,z,m){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);g.add(o);return o;}
function panel(g,vs,m){const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vs.flat(),3));geo.setIndex([0,1,2,0,2,3]);geo.computeVertexNormals();const o=new THREE.Mesh(geo,m);g.add(o);return o;}
function beam(g,a,b,w,d,m){const v1=new THREE.Vector3(...a),v2=new THREE.Vector3(...b),o=box(g,w,v1.distanceTo(v2),d,0,0,0,m);o.position.copy(v1).lerp(v2,.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v2.sub(v1).normalize());return o;}
// A longitudinal eight-vertex section mesh gives rounded fenders and hood.
function hull(g,sections,m){
 const positions=[],indices=[];
 for(const [z,w,lo,hi] of sections){const b=Math.min(.10,(hi-lo)*.30);positions.push(-w*.79,lo,z,-w,lo+b,z,-w,hi-b,z,-w*.80,hi,z,w*.80,hi,z,w,hi-b,z,w,lo+b,z,w*.79,lo,z);}
 for(let i=0;i<sections.length-1;i++)for(let j=0;j<8;j++){const a=i*8+j,b=i*8+(j+1)%8;indices.push(a,b,a+8,b,b+8,a+8);}
 for(let j=1;j<7;j++){indices.push(0,j+1,j);const a=(sections.length-1)*8;indices.push(a,a+j,a+j+1);}
 for(let i=0;i<indices.length;i+=3){const a=indices[i+1];indices[i+1]=indices[i+2];indices[i+2]=a;}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setIndex(indices);geo.computeVertexNormals();const mesh=new THREE.Mesh(geo,m);g.add(mesh);return mesh;
}
export function createUrbanVehicle({color=0x45657a,variant=0,player=false}={}){
 const root=new THREE.Group(),paint=mat(color,.32,.64),trim=mat(0x343e4b,.49,.4);
 const cabHeight=variant%3===1?1.67:1.52, width=variant%3===1?.965:.91;
 root.userData.wheels=[];
 hull(root,[[-2.16,.68,.34,.77],[-1.93,width,.35,.85],[-1.25,width,.44,.91],[-.73,width,.43,.95],[.82,width,.43,.94],[1.45,width,.42,.89],[2.07,.77,.37,.78]],paint);
 // Lower bumper, doors, seam lines, grille and intake inserts.
 for(const z of [-2.15,2.09])box(root,1.57,.16,.10,0,.43,z,dark);
 box(root,.93,.235,.045,0,.65,-2.178,black);
 for(let i=0;i<6;i++)box(root,.88,.018,.012,0,.55+i*.038,-2.205,chrome);
 box(root,.36,.11,.035,0,.48,2.165,chrome);
 box(root,.33,.075,.042,0,.48,2.189,black);
 for(const s of [-1,1]){
   for(const z of [-.61,.5]){box(root,.028,.028,.25,s*(width+.013),.83,z,chrome);box(root,.028,.4,.013,s*(width+.014),.65,z-.37,black);}
   box(root,.055,.075,2.1,s*(width+.006),.50,0,trim);
   box(root,.18,.11,.26,s*1.005,1.02,-.64,paint);box(root,.035,.085,.21,s*1.10,1.02,-.64,chrome);
   box(root,.44,.105,.06,s*.59,.75,-2.105,white);box(root,.45,.115,.065,s*.59,.73,2.063,red);
   box(root,.045,.06,.2,s*.90,.63,1.86,red);
 }
 // Cabin: separate roof, four pillars and transparent front/rear glazing.
 const x=.73, roofX=.66, y=.92, h=cabHeight, front=-.98, back=1.35, rf=-.53, rb=.84;
 hull(root,[[rf-.04,roofX,.0+h-.105,h],[rb+.04,roofX,h-.105,h]],paint);
 for(const side of [-1,1]){
  beam(root,[side*x,y,front],[side*roofX,h-.04,rf],.095,.11,paint);
  beam(root,[side*x,y,back],[side*roofX,h-.04,rb],.115,.15,paint);
  beam(root,[side*x,y,0],[side*roofX,h-.04,0],.095,.085,dark);
  box(root,.095,.045,back-front,side*x,y+.015,(back+front)/2,trim);
  if(!player)panel(root,[[side*x,y+.04,front],[side*roofX,h-.10,rf],[side*roofX,h-.10,0],[side*x,y+.04,0]],glass);
 }
 panel(root,[[-x,y+.04,front],[x,y+.04,front],[roofX,h-.10,rf],[-roofX,h-.10,rf]],glass);
 if(!player)panel(root,[[x,y+.04,back],[-x,y+.04,back],[-roofX,h-.10,rb],[roofX,h-.10,rb]],glass);
 // Seats and door cards remain real geometry when the player leans out.
 box(root,1.55,.10,2.23,0,.52,.12,black);
 box(root,1.40,.16,.60,0,.69,.65,leather);
 const rear=box(root,1.4,.48,.18,0,.97,1.02,leather);rear.rotation.x=-.12;
 for(const s of [-1,1]){
  box(root,.61,.17,.58,s*.40,.70,-.42,leather);
  const backrest=box(root,.58,.54,.16,s*.40,.97,-.13,leather);backrest.rotation.x=-.16;
  box(root,.29,.18,.14,s*.40,1.29,-.10,leather);
  box(root,.10,.29,1.8,s*.75,.74,.22,leather);
  box(root,.075,.07,.55,s*.70,.91,.58,trim);
  box(root,.055,.04,.15,s*.69,.98,.38,chrome);
 }
 box(root,1.35,.24,.34,0,.95,-.91,dark);
 box(root,.30,.12,.045,-.39,1.06,-.71,black);
 const steering=new THREE.Mesh(new THREE.TorusGeometry(.145,.023,8,24),dark);steering.position.set(-.40,1.02,-.67);steering.rotation.x=-.30;root.add(steering);
 box(root,.34,.11,.37,0,.82,-.1,dark);
 // Independent steering pivots, spinning hubs, rubber tyres and spokes.
 for(const sx of [-1,1])for(const z of [-1.36,1.36]){
  const pivot=new THREE.Group();pivot.position.set(sx*width,.34,z);root.add(pivot);
  const spin=new THREE.Group();pivot.add(spin);
  const tyre=new THREE.Mesh(new THREE.CylinderGeometry(.345,.345,.22,28),rubber);tyre.rotation.z=Math.PI/2;spin.add(tyre);
  for(const sign of [-1,1]){
   const rim=new THREE.Mesh(new THREE.CylinderGeometry(.235,.235,.028,24),chrome);rim.rotation.z=Math.PI/2;rim.position.x=sign*.12;spin.add(rim);
   const hub=new THREE.Mesh(new THREE.CylinderGeometry(.171,.171,.033,20),black);hub.rotation.z=Math.PI/2;hub.position.x=sign*.14;spin.add(hub);
   for(let i=0;i<6;i++){const a=i*Math.PI/3,spoke=box(spin,.027,.155,.042,sign*.158,Math.cos(a)*.10,Math.sin(a)*.10,chrome);spoke.rotation.x=a;}
  }
  root.userData.wheels.push({pivot,spin,tyre,side:sx,front:z<0,damaged:false});
 }
 root.userData.driverSeat=new THREE.Vector3(-.39,1.36,-.48);
 root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
 return root;
}
