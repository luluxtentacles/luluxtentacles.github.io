import * as THREE from 'three';
// Repeated structural details are batched by material (four draw calls per
// district rather than hundreds). Decorations sit against existing facades,
// outside the gameplay lanes and hit geometry.
const materials=[
 new THREE.MeshStandardMaterial({color:0x74736e,roughness:.85}),
 new THREE.MeshStandardMaterial({color:0x343b41,roughness:.55,metalness:.48}),
 new THREE.MeshStandardMaterial({color:0x687a84,roughness:.32,metalness:.54}),
 new THREE.MeshStandardMaterial({color:0xb6b1a0,roughness:.68,emissive:0xe2b77c,emissiveIntensity:.24}),
 new THREE.MeshStandardMaterial({color:0x5a5148,roughness:.9})
];
export function architecturalBatch(root){
 const parts=materials.map(()=>[]);
 const add=(m,x,y,z,w,h,d,ry=0,rz=0)=>parts[m].push([x,y,z,w,h,d,ry,rz]);
 function flush(){
   const obj=new THREE.Object3D(),geo=new THREE.BoxGeometry(1,1,1);
   parts.forEach((items,i)=>{
     if(!items.length)return;
     const mesh=new THREE.InstancedMesh(geo,materials[i],items.length);
     items.forEach(([x,y,z,w,h,d,ry,rz],j)=>{
       obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(0,ry,rz);obj.updateMatrix();mesh.setMatrixAt(j,obj.matrix);
     });mesh.computeBoundingBox();mesh.computeBoundingSphere();mesh.receiveShadow=true;root.add(mesh);
   });
 }
 return {add,flush};
}
function balcony(add,side,wall,y,z,width=2.5,depth=1.45,door=true){
 const x=wall-side*depth*.5,edge=wall-side*depth;
 add(0,x,y-.14,z,depth,.28,width);
 add(1,edge,y+.90,z,.065,.065,width);
 for(let q=-width/2+.12;q<=width/2;q+=.38)add(1,edge,y+.44,z+q,.045,.86,.045);
 for(const q of [-1,1]){
   add(1,x,y+.9,z+q*(width/2-.06),depth,.065,.065);
   add(1,wall-side*.38,y-.53,z+q*(width*.35),.16,.83,.14,0,side*.53);
 }
 if(door){
   add(1,wall-side*.035,y+1.06,z,.13,2.12,1.75);
   add(2,wall-side*.115,y+1.07,z,.10,1.91,1.53);
   add(1,wall-side*.18,y+1.07,z,.04,1.91,.045);
   add(3,wall-side*.25,y+2.25,z,.43,.12,.28);
 }
}
export function dressDistrict(root,id,spots=[]){
 const {add,flush}=architecturalBatch(root);
 if(id==='avenue'){
   // Entire street frontage: coherent apartment floor bands, shop columns,
   // balcony clusters above actual entrances and a supported skywalk.
   for(const side of [-1,1]){
     for(let b=0;b<26;b++){
       const z=150-b*11.6,h=[18,30,15,26,34,16,28,22][(b+(side>0?3:0))%8],face=side*11;
       for(const dz of [-5.2,5.2])add(0,face-side*.06,h/2,z+dz,.25,h,.30);
       add(0,face-side*.14,3.36,z,.45,.29,10.7);
       for(const dz of [-3.4,0,3.4])for(const edge of [-1,1])add(1,face-side*.23,1.55,z+dz+edge*1.43,.20,2.76,.12);
       for(let y=4.6;y<h-2.4;y+=4.2){
         add(0,face-side*.055,y-.15,z,.20,.18,10.5);
         if(z<-72||z>55)continue;
         for(const dz of [-3.25,3.25]){
           if(spots.some(s=>s.group==='balcony'&&Math.sign(s.x)===side&&Math.abs(s.y-y)<.4&&Math.abs(s.z-(z+dz))<2.8))continue;
           if((b+Math.round(y)+Math.round(dz))%3!==0)balcony(add,side,face,y,z+dz,2.7,1.12);
         }
       }
       add(0,side*10.6,0.12,z,.8,.22,10.7);
     }
     for(const z of [-29.55,-31.45])add(1,side*10.75,4.57,z,.46,9.1,.46);
     for(let z=-86;z<=46;z+=7.4){
       add(0,side*6.59,.10,z,.22,.19,7.25);
       add(1,side*6.84,.075,z+.3,.44,.025,.65);
       for(let i=0;i<4;i++)add(0,side*6.84,.09,z+.06+i*.15,.31,.035,.035);
     }
   }
   for(let x=-10.7;x<=10.7;x+=.71){
     if(Math.abs(x)<7.31||Math.abs(x)>9.04)add(1,x,9.64,-29.39,.048,.64,.055);
     add(1,x,9.64,-31.50,.048,.64,.055);
   }
   add(1,0,8.85,-30.5,21.9,.24,.28);
   add(1,0,11.51,-30.5,22,.21,.25);
   for(const sp of spots.filter(s=>s.group==='balcony'))balcony(add,Math.sign(sp.x),Math.sign(sp.x)*11,sp.y,sp.z,2.65,1.45,true);
 }else if(id==='bazaar'){
   for(const sp of spots.filter(s=>s.group==='balcony'))balcony(add,Math.sign(sp.x),sp.x+Math.sign(sp.x)*1.5,sp.y,sp.z,2.55,1.85);
   for(const side of [-1,1])for(let z=-32;z<=18;z+=5.5){
     add(0,side*11.3,3.28,z,.30,.2,5.2);add(1,side*11.32,1.55,z,.18,2.9,.18);
     add(0,side*11.38,6.25,z,.25,.16,5.1);
   }
 }else if(id==='metro'){
   for(const s of [-1,1])for(let z=-32;z<79;z+=4.4){
     add(0,s*13.74,1.04,z,.15,.15,4.25);
     add(1,s*13.62,4.2,z,.21,6.8,.18);
     add(1,s*12.3,10.1,z,.31,.21,4.25);
     add(3,s*12.3,9.94,z,.32,.095,1.5);
   }
   for(const s of [-1,1])for(let z=-11;z<8;z+=.58)add(1,s*11.2,-.09,z,2.25,.1,.18);
 }else if(id==='tower'){
   // Real atrium glass mullions, suspended luminaires, ceiling coffers and
   // recessed floor divisions, not independent glowing rectangles.
   for(let x=-13.2;x<=13.2;x+=3.3){
     add(1,x,5.95,-13.93,.17,11.7,.19);
     add(0,x,11.68,-2,.22,.27,23.8);
     add(3,x,11.47,-4.0,.32,.12,4.5);
   }
   for(const y of [2.3,6.3,10.3])add(1,0,y,-13.91,27.6,.12,.20);
   for(let x=-12;x<=12;x+=3.2)for(const y of [3.7,7.7]){
     add(1,x,y,-12,.18,.23,3.1);add(0,x,y-.25,-12,2.8,.16,2.8);add(3,x,y-.37,-11.6,1.65,.07,.25);
   }
 }else if(id==='rooftop'||id==='skyline'){
   if(id==='rooftop'){
     for(let x=-12.6;x<13;x+=2.8){
       add(1,x,5.4,-12.26,.14,10.5,.22);
       add(0,x,9.2,-12.12,2.62,.22,.42);
       add(0,x,.14,-12.05,2.62,.28,.18);
       add(1,x,.48,9.54,.065,.95,.06);
     }
     for(const y of [3.3,7.8])add(0,0,y,-12.03,26.3,.16,.37);
     // Hotel air chiller fans on the existing service building roof.
     for(const x of [-8.4,-5.8,6.7,9.8]){
       add(1,x,11.24,-12.8,1.38,.46,.74);
       for(let j=0;j<7;j++)add(2,x,11.24,-12.37+j*.015,.95,.034,.045);
     }
   }else{
     // Detailed rooftop plant access hatches, vents and supporting brackets.
     for(const [x,y,z,w,d] of [[-9.4,2.4,-1.6,3.4,5],[9,2.6,-3.4,4.2,5.4]]){
       add(1,x,y*.45,z+d/2+.065,1.0,y*.82,.11);
       add(2,x+.31,y*.50,z+d/2+.12,.08,.095,.075);
       for(const u of [-1,1]){
         add(0,x+u*w*.46,y*.50,z+d/2+.06,.13,y,.15);
         for(let j=0;j<9;j++)add(1,x+u*w*.30,y*.43+j*.096,z+d/2+.10,.66,.036,.08);
       }
     }
   }
   for(const s of [-1,1])for(let z=-10;z<=10;z+=3.5){
     add(1,s*13.3,-.06,z,.28,.24,3.3);add(0,s*13.4,-.39,z,.25,.14,3.2);
   }
 }else if(id==='docks'){
   // Container corrugations, locking rods, hinge plates and reinforced rails.
   for(const [x,y,z,along] of [[-10.8,0,-8.3,1],[-7.9,0,-8.3,1],[-9.35,2.6,-8.3,1],[7.9,0,-8.3,1],[10.8,0,-8.3,1],[9.35,2.6,-8.3,1],[-9.6,0,-1.2,0],[9.6,0,1,0]]){
     const w=along?2.5:6,d=along?6:2.5;
     for(const s of [-1,1]){
       for(let q=-d/2+.18;q<d/2-.1;q+=.29)add(1,x+s*(w/2+.018),y+1.3,z+q,.055,2.35,.065);
       add(1,x+s*(w/2+.035),y+1.32,z+d/2+.045,.10,2.45,.10);
     }
     for(const dx of [-.78,-.25,.25,.78]){
       add(2,x+dx*w/2,y+1.3,z+d/2+.06,.045,2.24,.06);
       add(2,x+dx*w/2,y+.67,z+d/2+.085,.22,.075,.08);
     }
     for(const yy of [.12,2.46])add(1,x,y+yy,z+d/2+.025,w,.14,.09);
   }
   for(const x of [-8,0,8]){
     add(1,x,3.30,-14.12,4.55,.22,.18);
     for(let y=.22;y<3.12;y+=.21)add(2,x,y,-14.16,4.05,.038,.07);
   }
   for(const s of [-1,1])for(let z=-16;z<=13;z+=3.1){
     add(1,s*13.8,-.25,z,.28,.2,3);add(0,s*13.9,.08,z,.35,.22,.32);
   }
 }else if(id==='bridge'){
   for(const s of [-1,1])for(let z=-36;z<106;z+=4.5){
     add(0,s*5.31,.53,z,.12,1.08,.19);
     add(1,s*5.31,1.09,z,.16,.12,.20);
     add(1,s*5.19,-.34,z,.18,.42,4.4);add(1,s*5.19,-.65,z,.27,.15,.28);
   }
 }
 flush();
}
