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
 const root=new THREE.Group(),paint=mat(color,.38,.48),trim=mat(0x343e4b,.49,.4);
 // Original compact crossover and midsize sedan, realistic proportions.
 const suv=variant%3===1&&!player, length=suv?4.60:4.69,width=suv?.925:.90;
 const cabHeight=suv?1.68:1.43, radius=suv?.355:.32,track=suv?.79:.775,wb=suv?2.70:2.74;
 const nose=-length/2,tail=length/2, belt=suv?1.02:.88, axle=wb*.5;
 root.userData.wheels=[];
 root.userData.bounds={hw:width,hd:length*.5,lo:.22,hi:belt};
 // A narrower chassis between the wheels, hood/trunk and rounded shoulder.
 hull(root,[[nose+.06,width*.78,.30,belt-.16],[nose+.25,width*.94,.28,belt-.05],[-axle,width,.70,belt-.025],[-.72,width,.70,belt],[.76,width,.70,belt],[axle,width,.70,belt-.04],[tail-.24,width*.93,.28,belt-.05],[tail-.06,width*.80,.30,belt-.13]],paint);
 box(root,1.13,.22,length-.55,0,.38,0,dark);
 // Side panels with real curved openings instead of tyres intersecting a slab.
 for(const side of [-1,1]){
   const samples=[];for(let z=nose+.16;z<tail-.15;z+=.065)samples.push(z);samples.push(tail-.16);
   const stripPos=[],stripIndex=[];
   for(let i=0;i<samples.length-1;i++){
     const a=samples[i],b=samples[i+1];
     const lower=z=>{const d=Math.min(Math.abs(z-axle),Math.abs(z+axle)),r=radius+.07;return d<r?radius+Math.sqrt(r*r-d*d):.30;};
     const xx=z=>side*(width-.09*Math.pow(Math.abs(z)/(length*.5),5));
     const v=[[xx(a),lower(a),a],[xx(b),lower(b),b],[xx(b),belt-.085,b],[xx(a),belt-.085,a]];
     if(side>0)v.reverse();const off=stripPos.length/3;stripPos.push(...v.flat());stripIndex.push(off,off+1,off+2,off,off+2,off+3);
   }
   const strip=new THREE.BufferGeometry();strip.setAttribute('position',new THREE.Float32BufferAttribute(stripPos,3));strip.setIndex(stripIndex);strip.computeVertexNormals();root.add(new THREE.Mesh(strip,paint));
   for(const z of [-.62,.50]){
     box(root,.025,.027,.18,side*(width+.013),belt-.12,z,chrome);
     box(root,.018,.39,.014,side*(width+.008),belt-.30,z-.36,dark);
   }
   box(root,.055,.068,1.81,side*(width+.005),.31,0,trim);
   box(root,.19,.12,.23,side*(width+.09),belt+.15,-.65,paint);
   box(root,.027,.08,.18,side*(width+.18),belt+.15,-.65,chrome);
   box(root,.44,.13,.075,side*.57,belt-.14,nose+.05,white);
   box(root,.46,.13,.07,side*.56,belt-.13,tail-.06,red);
   box(root,.035,.09,.24,side*(width-.045),belt-.16,tail-.20,red);
 }
 for(const z of [nose+.01,tail-.01])box(root,1.48,.15,.10,0,.38,z,dark);
 box(root,.86,.20,.045,0,belt-.28,nose-.015,black);
 for(let i=0;i<5;i++)box(root,.81,.014,.012,0,belt-.36+i*.034,nose-.043,chrome);
 box(root,.37,.115,.035,0,.52,tail+.015,chrome);
 box(root,.31,.072,.04,0,.52,tail+.036,black);
 // Sloped glazing, substantial pillars and four doors; rear side windows
 // remain open for the player's back-seat viewpoint.
 const x=width*.83,roofX=width*.74,y=belt,h=cabHeight,front=-.91,back=suv?1.83:1.39,rf=-.44,rb=suv?1.48:.80;
 hull(root,[[rf-.05,roofX,h-.085,h-.025],[rf+.19,roofX,h-.07,h],[rb-.18,roofX,h-.07,h],[rb+.05,roofX,h-.085,h-.025]],paint);
 for(const side of [-1,1]){
  beam(root,[side*x,y,front],[side*roofX,h-.04,rf],.075,.09,paint);
  beam(root,[side*x,y,back],[side*roofX,h-.04,rb],.13,.16,paint);
  beam(root,[side*x,y,.10],[side*roofX,h-.04,.10],.085,.075,dark);
  box(root,.075,.044,back-front,side*x,y+.018,(back+front)/2,trim);
  if(!player)panel(root,[[side*x,y+.04,front],[side*roofX,h-.09,rf],[side*roofX,h-.09,.04],[side*x,y+.04,.04]],glass);
  if(!player)panel(root,[[side*x,y+.04,.16],[side*roofX,h-.09,.16],[side*roofX,h-.09,rb],[side*x,y+.04,back]],glass);
 }
 panel(root,[[-x,y+.04,front],[x,y+.04,front],[roofX,h-.09,rf],[-roofX,h-.09,rf]],glass);
 if(!player)panel(root,[[x,y+.04,back],[-x,y+.04,back],[-roofX,h-.09,rb],[roofX,h-.09,rb]],glass);
 // Seats and door cards remain real geometry when the player leans out.
 box(root,1.55,.10,2.23,0,.52,.12,black);
 box(root,1.40,.16,.60,0,.69,.65,leather);
 const rear=box(root,1.4,.48,.18,0,.97,1.02,leather);rear.rotation.x=-.12;
 for(const s of [-1,1]){
  box(root,.61,.17,.58,s*.40,.70,-.42,leather);
  const backrest=box(root,.58,.54,.16,s*.40,.97,-.13,leather);backrest.rotation.x=-.16;
  box(root,.29,.18,.14,s*.40,Math.min(1.29,cabHeight-.20),-.10,leather);
  box(root,.10,.29,1.8,s*.75,.74,.22,leather);
  box(root,.075,.07,.55,s*.70,.91,.58,trim);
  box(root,.055,.04,.15,s*.69,.98,.38,chrome);
 }
 box(root,1.35,.24,.34,0,.95,-.91,dark);
 box(root,.30,.12,.045,-.39,1.06,-.71,black);
 const steering=new THREE.Mesh(new THREE.TorusGeometry(.145,.023,8,24),dark);steering.position.set(-.40,1.02,-.67);steering.rotation.x=-.30;root.add(steering);
 box(root,.34,.11,.37,0,.82,-.1,dark);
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
 root.userData.driverSeat=new THREE.Vector3(-.39,cabHeight-.15,-.48);
 root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
 return root;
}
