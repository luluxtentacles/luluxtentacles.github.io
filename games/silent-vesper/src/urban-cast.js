// Fitted V5 variations. All deformations use bind-space coordinates and preserve skin weights.
import * as T from 'three';
import {CAST} from './config.js?v=sv175';
import {ROLES} from './cast-looks.js?v=sv107';
const rows=[
 ['m_urban','buttonup','short02','sweep','black',0x251e22,'teal',0x398687,'plaid'],
 ['f_urban','blouse','long01','curl','brown',0x63382a,'mustard',0xd59e41,'petal'],
 ['m_heavy','tee','short03','crest','auburn',0x773523,'navy',0x284363,'band'],
 ['f_professional','suit','bob01','wedge','black',0x211b22,'wine',0x84384c,'chalk'],
 ['m_veteran','street','short01','quiff','grey',0xb7b5b3,'rust',0xa34d32,'tweed'],
 ['f_athletic','sports','ponytail01','high-tail','black',0x211d1e,'blue',0x3682b9,'chevron'],
 ['m_urban','suit','short04','fade','brown',0x502d1b,'slate',0x516278,'chalk'],
 ['f_urban','street','bob02','wedge','blonde',0xe6b76d,'coral',0xe07164,'band'],
 ['m_urban','worker','short03','sweep','black',0x1e1817,'ochre',0xb77932,'tweed'],
 ['f_professional','blouse','braid01','side-braid','auburn',0x91432c,'mint',0x76b4a5,'chevron'],
 ['m_heavy','buttonup','short01','crest','grey',0xa5a7a7,'blue',0x417db1,'plaid'],
 ['f_athletic','street','long01','curl','black',0x261f21,'lavender',0x9374b5,'petal'],
 ['m_urban','tee','short01','quiff','black',0x231f21,'sky blue',0x5c9cbd,'ringer'],
 ['f_urban','street','bob01','wedge','black',0x251e19,'cream',0xe7ddc9,'sailor'],
 ['m_heavy','tee','short02','sweep','brown',0x593326,'maroon',0x913b45,'campus'],
 ['f_professional','street','ponytail01','high-tail','brown',0x673a26,'teal',0x317876,'raglan'],
 ['m_urban','tee','short03','crest','sandy',0xc49459,'stone',0xb3a998,'pocket'],
 ['f_athletic','street','braid01','side-braid','black',0x241d19,'rose',0xbd626d,'ringer'],
 ['m_heavy','tee','short04','fade','black',0x221e23,'charcoal',0x474a52,'raglan'],
 ['f_urban','street','long01','curl','auburn',0x894129,'navy',0x374963,'campus']
];
const hex=v=>'#'+v.toString(16).padStart(6,'0');
export const additions=rows.map(([body,outfit,hair,hairShape,hairName,tint,jacket,dye,pattern],i)=>{
 const id='city'+i,base=CAST[[0,1,17,3,2,5,18,9,4,8,17,13,0,1,17,3,0,5,17,1][i]];
 const cast={...base,id,hair:hairName,hairHex:hex(tint),jacket,jacketHex:hex(dye),wardrobe:{body,outfit,hair,hairShape,pattern,face:id,tone:[.28,.51,.78,.19,.39,.71,.67,.12,.86,.33,.52,.91,.44,.18,.67,.39,.26,.86,.64,.31][i]}};
 if(!CAST.some(c=>c.id===id)){CAST.push(cast);ROLES.push({cast,role:'civilian'})}
 return cast
});
export const palettes=[
 ['Harbour navy',0x3e5a76,0x344b66,0x242d37],
 ['Concrete grey',0x89949a,0x545c64,0x343a40],
 ['Graphite',0x42474f,0x34363e,0x20232a],
 ['Sandstone',0xb2a184,0x82735d,0x4a433c],
 ['Steel blue',0x647988,0x4b6072,0x28323b],
 ['Dust olive',0x757963,0x504f45,0x37382e]
];
export function scheme(id){return (/^e\d+$/.test(id)?Number(id.slice(1))-1:id.endsWith('-f')?4:2)%palettes.length}
const hash=s=>Array.from(s).reduce((v,c)=>Math.imul(v^c.charCodeAt(0),16777619),2166136261)>>>0;
const fall=(v,a,b)=>T.MathUtils.smoothstep(v,a,b);
const wave=(v,c,w)=>Math.exp(-(((v-c)/w)**2));
const textures=new WeakMap();
function fabric(map,pattern){
 if(!map?.image)return map;
 if(!textures.has(map))textures.set(map,new Map());
 const bank=textures.get(map);
 if(bank.has(pattern))return bank.get(pattern);
 const cv=document.createElement('canvas');cv.width=cv.height=512;
 const g=cv.getContext('2d');g.drawImage(map.image,0,0,512,512);
 const px=g.getImageData(0,0,512,512),a=px.data;
 const line=(u,b)=>Math.abs(Math.round(u)-u)<b?1:0;
 const noise=(x,y)=>((Math.imul(x,3571)^Math.imul(y,1777)^Math.imul(x*y,673))>>>0)%113/113;
 for(let y=0,i=0;y<512;y++)for(let x=0;x<512;x++,i+=4){
  let u=x/36,v=y/36,k=1;
  if(pattern==='urban'){
   const n=noise(x>>4,y>>4)*.59+noise(x>>3,y>>3)*.3+noise(x>>2,y>>2)*.11;
   k=n<.25?.61:n<.45?.84:n<.71?1.03:1.22;
  }else if(pattern==='plaid')k=1-.23*(line(u,.14)+line(v,.14))+.1*line(u*2,.04);
  else if(pattern==='band')k=1-.28*line(v,.22)-.13*line(v+.32,.04);
  else if(pattern==='chevron')k=1-.24*line(v+Math.abs(Math.round(u)-u),.12);
  else if(pattern==='chalk')k=1+.28*line(u*2,.045);
  else if(pattern==='petal')k=1-.33*Math.max(0,Math.sin(u*6.28)*Math.cos(v*6.28));
  else if(pattern==='tweed')k=1-.18*line((u+v)*4,.21)-.12*line((u-v)*3,.12);
  k+=.055*(noise(x,y)-.5)+((x+y)%2?.016:-.016);
  for(let j=0;j<3;j++)a[i+j]*=k
 }
 g.putImageData(px,0,0);const t=map.clone();t.source=new T.Source(cv);t.needsUpdate=true;bank.set(pattern,t);return t
}
// Procedural knit in the undeformed garment coordinates. Dye the trouser
// section separately, without carrying a jacket lapel or buttons into tees.
function cotton(o,top,look,cast,seed){
 const styles=['ringer','sailor','campus','raglan','pocket','band'];
 const type=Math.max(0,styles.indexOf(cast.wardrobe?.pattern||({g:'pocket',r:'campus',b:'ringer',m:'sailor',n:'raglan'})[cast.id]||'band'));
 const m=new T.MeshStandardMaterial({color:0xffffff,roughness:.89,side:T.DoubleSide});
 const dye=new T.Color(look.clothingTint),pants=new T.Color([0x354865,0x4b4844,0x2c3544,0x485a69][seed%4]);
 const trim=new T.Color(dye.getHSL({}).l>.57?0x243950:0xf1e4c9);
 m.customProgramCacheKey=()=> 'jersey-v1';
 m.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,{dye:{value:dye},pants:{value:pants},trim:{value:trim},design:{value:type},heightM:{value:top}});
  sh.vertexShader='varying vec3 garment;uniform float heightM;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ngarment=position/heightM;');
  sh.fragmentShader='varying vec3 garment;uniform vec3 dye,pants,trim;uniform float design;\n'+sh.fragmentShader.replace('#include <color_fragment>',`
   vec3 q=garment;float u=abs(q.x),y=q.y;
   float neck=length(vec2(q.x,(y-.887)*.84));
   float front=step(.03,q.z);
   float sleeve=smoothstep(.092,.105,u);
   vec3 cloth=dye;
   if(design==0.)cloth=mix(cloth,trim,sleeve*(1.-smoothstep(.703,.714,y)));
   if(design==1.)cloth=mix(cloth,trim,.85*step(.63,fract(y*43.))*step(y,.804));
   if(design==2.||design==5.){
    float strip=step(abs(y-.747),.023)+step(abs(abs(y-.747)-.035),.004);
    cloth=mix(cloth,trim,.84*strip);
   }
   if(design==3.)cloth=mix(cloth,trim,step(.096-.64*(y-.77),u));
   if(design==4.){
    vec2 a=abs(vec2(q.x-.052,y-.732));
    if(a.x<.029&&a.y<.035&&front>.5)cloth*=a.x>.026||a.y>.031?.53:.81;
   }
   cloth*=1.-.18*step(y,.556);
   cloth=mix(cloth,design==0.?trim:dye*.55,1.-smoothstep(.059,.064,neck));
   vec3 denim=pants*(1.+.16*sin(45.*y+5.*sin(q.x*38.)));
   denim*=1.-.28*step(.493,y);
   float weave=fract(sin(dot(floor(garment.xy*925.),vec2(12.9898,78.233)))*43758.545);
   diffuseColor.rgb=mix(denim,cloth,smoothstep(.518,.523,y))*(.94+.12*weave);
  `);
 };
 o.material=m;
}
import source from './portrait-atlas.js';
let atlas;
export const portraits=new T.TextureLoader().loadAsync(source).then(tex=>{
 atlas=tex;atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4;
});
function identity(cast,look){
 const n=/^city\d+$/.test(cast.id)?Math.floor(+cast.id.slice(4)/2):hash(cast.id+'face')>>>8;
 return (look.body.startsWith('m_')?8:0)+(n%8)
}
export function portraitTone(cast,look){
 return [.16,.42,.64,.96,.08,.32,.38,.12,.35,.55,.77,.98,.16,.48,.52,.25][identity(cast,look)]
}
// A new face surface in millimetres per metre of rig height.
const faces=new Map();
function surface(body,slot){

 const male=slot>=8,variant=slot%8;
 const [depth,eye,width]={
 f_urban:[87,65,1],f_athletic:[82,64,.98],f_professional:[91,66,1.01],
 m_urban:[89,63,1],m_veteran:[86,63,1],m_heavy:[86,62,.97]
 }[body];
 const eyePixel=[117,118,116,117,112,109,112,112,100,101,99,101,102,99,99,102][slot];
 const lipPixel=[232,230,224,231,227,225,224,229,218,216,211,212,218,214,215,220][slot];
 const span=male?40:38;
 const jaw=[-.04,.03,-.02,.04,.05,-.03,.02,-.05][variant];
 const bridge=[.8,.93,1.04,.82,1.05,1.1,1,.85][variant];
 const size=v=>41*width*(1+(jaw-(male?.08:.15))*fall(v,22,57));
 // Lower jaw heights measured on the six bind poses. Curve the edge
 // upward at the sides, then round the underside back toward the throat.
 const bottom=({f_urban:135,f_athletic:130,f_professional:132,m_urban:134,m_heavy:131,m_veteran:137})[body]-eye;
 const edge=a=>bottom-23*a*a;
 const lift=(a,v)=>fall(v,span+1,bottom)*(male?3.6:4.1)*(1-.55*a*a);
 // Landmark coordinates are thousandths of bind height, measured from the pupil line.
 const pupil=[16.3,16.7,16.6,17.2,17,16.8,16.5,16.1][variant];
 const aperture=[2.5,2.9,3,2.8,2.9,3.1,2.8,2.4][variant]*(male?.83:1);
 const wing=[7,7.6,7.1,8.6,6.5,6.9,7.3,7.1][variant];
 const tip=male?21:20,lipWidth=[13,14,13.6,15,14,13.7,14,12.8][variant];
 const full=[1,.98,1.08,1.19,.89,1.12,.98,.95][variant];
 function sculpt(a,v){
  const x=a*size(v),u=Math.abs(x),b=(c,w)=>wave(v,c,w),l=(c,w)=>wave(u,c,w);
  const taper=Math.max(0,(v-edge(a)+16)/17);
  let z=depth+1.5-15*a*a-12*a**6-6*b(-36,11)-13*taper*taper;
  // Brow arch, outer orbital rim and zygomatic arch.
  const dx=u-pupil,arch=-9-2*l(pupil+4,7);
  z+=(male?3.6:2.7)*b(arch,5.7)*l(15,14)-5.6*b(0,8.2)*l(pupil,11);
  z+=4.1*b(12-.24*dx,10)*l(24,10)-1.7*b(31,12)*l(26,8);
  // A convex cornea sits inside two curved lid margins and an upper fold.
  const opening=Math.sqrt(Math.max(0,1-(dx/9.2)**2)),tilt=-.105*dx;
  const upper=tilt-aperture*opening,lower=tilt+.86*aperture*opening;
  const ends=1-fall(Math.abs(dx),7.3,10);
  z+=3.85*l(pupil,7.5)*b(tilt,5.1)+ends*(.89*b(upper,1.04)+.63*b(lower,1.2)-.78*b(upper-2,1.24));
  z+=1.15*b(lower+2,2.6)*l(pupil,9);
  // Nasal root, bridge, tip, alar wings and recessed nostrils.
  const ridge=fall(v,-9,tip)*(1-fall(v,tip,tip+7.5));
  z+=bridge*(2.3*b(-3,10)*l(0,6)+9.6*ridge*l(0,5.8)+4.5*b(tip,5.2)*l(0,5.6));
  z+=5.1*b(tip+2,3.7)*l(wing,3.5)-2.1*b(tip+4,1.15)*l(wing*.68,1.85);
  z+=2.3*b(tip+5,2)*l(0,2.2)-.95*b(tip+2,4)*l(wing+3.9,1.7);
  // Fold the profile back beneath the nose; the underside shares the tip vertices.
  let y=v-lift(a,v)+l(0,5)*(.52*b(tip,2.7)-.98*b(tip+4,1.65));
  const mouth=1-fall(u,lipWidth*.62,lipWidth+1.6);
  const line=span-.95*l(lipWidth,3)+.48*l(0,2.4);
  const bow=line-2.1-.91*l(3.4,2.1);
  z+=3.25*b(span-3,12)*l(0,18)+.65*b(span-7,4)*(l(2.1,1.2)-l(0,1.2));
  z+=mouth*(full*(1.75*b(bow,2.5)+1.95*b(line+2.6,2.6))-.74*b(line,.91));
  z-=.6*b(line,2.7)*l(lipWidth,2.2);
  z+=l(0,14)*(-1.1*b(span+8,3)+2.5*b(span+15,7.5));
  return {z,y}
 }
 // Underlying skin only needs a clearance envelope below the detailed features.
 const relief=(a,v)=>sculpt(a,v).z-1.25*wave(v,0,10)-3*wave(v,tip,8)-2*wave(v,span,6);
 return {eye,eyePixel,lipPixel,span,pupil,aperture,lipWidth,size,sculpt,relief,edge,lift,bottom}
}
function buildFace(body,slot,joint,top){
 const key=body+':'+slot+':'+joint+':'+top;
 if(faces.has(key))return faces.get(key);
 const {eye,eyePixel,lipPixel,span,pupil,aperture,lipWidth,size,sculpt,relief,edge,lift,bottom}=surface(body,slot);
 const g=new T.BufferGeometry(),pos=[],uv=[],rgba=[],indices=[],weights=[],tri=[],hit=[];
 // Closely spaced rings at eyelids, nose tip and lips; sparse forehead and jaw.
 const levels=[-36,-30,-24,-19,-15,-12,-10,-8,-6,-5,-4,-3,-2,-1,0,1,2,3,4,5,6,8,10,13,16,18,19,20,21,22,23,24,25,26,27,29,31,
  span-6,span-5,span-4,span-3,span-2,span-1,span,span+1,span+2,span+3,span+4,span+5,span+6,span+8,span+10,53,56,59,62,65,68,71,74];
 const cols=56,rows=levels.length-1;
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  const t=i/cols*2-1,a=t*(.77+.23*t*t),level=levels[j];
  // Align rows to the curved lid and lip margins. Keep the atlas registered
  // in the same coordinates as the surface at each sample.
  const d=Math.abs(a*size(0))-pupil;
  const lid=aperture*Math.sqrt(Math.max(0,1-(d/9.2)**2));
  const bend=(-.105*d+(lid-2.7)*Math.max(-1,Math.min(1,level/3)))*(1-fall(Math.abs(d),6,9.5));
  const v=level+bend*wave(level,0,5.5)+wave(level,span,4)*(.48*wave(a*size(span),0,2.4)-.95*wave(Math.abs(a*size(span)),lipWidth,3));
  const x=a*size(v),{z,y}=sculpt(a,v),b=(c,w)=>wave(v,c,w),l=(c,w)=>wave(Math.abs(x),c,w);
  pos.push(x/1000,1-(eye+y)/1000,z/1000);
  const taper=fall(v,span+3,bottom),limit=94-14*fall(v,22,52)-38*taper;
  const px=157+x*3.02/Math.pow(1+Math.pow(x*3.02/limit,8),.125);
  const py=eyePixel+Math.min(v,span)*(lipPixel-eyePixel)/span+Math.max(0,v-span)*(292-lipPixel)/(bottom-span-2);
  uv.push((slot%4+T.MathUtils.clamp(px,55,258)/313.5)/4,1-(Math.floor(slot/4)+T.MathUtils.clamp(py,5,289)/313.5)/4);
  const fade=fall(v,-34,-19)*(1-fall(v,edge(a)-7,edge(a)+1))*(1-fall(Math.abs(a),.63-.13*taper+.133*b(0,8),.90-.17*taper+.05*b(0,8)));
  rgba.push(1.12,1.10,1.08,fade);
  indices.push(joint,0,0,0);weights.push(1,0,0,0);
  hit.push(.0016*a*b(span,6),.0019*b(span,6)*l(0,15)-.002*b(-9,6)*l(12,12),0);
  const n=j*(cols+1)+i;
  if(i&&j)tri.push(n-cols-2,n-1,n,n-cols-2,n,n-cols-1)
 }
 for(const [attr,data,size] of [['position',pos,3],['uv',uv,2],['color',rgba,4],['skinWeight',weights,4]])g.setAttribute(attr,new T.Float32BufferAttribute(data,size));
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4));g.setIndex(tri);g.computeVertexNormals();
 const delta=new T.Float32BufferAttribute(hit,3);delta.name='HitGrimace';g.morphTargetsRelative=true;g.morphAttributes.position=[delta];
 g.scale(top,top,top);faces.set(key,g);return g;
}
function attachFace(mesh,cast,look,top){
 const joint=mesh.skeleton.bones.findIndex(b=>b.name==='head');
 if(joint<0)throw Error('Missing head joint '+look.body);
 const geo=buildFace(look.body,identity(cast,look),joint,top);
 const m=new T.MeshStandardMaterial({map:atlas,roughness:.81,vertexColors:true,transparent:true,alphaTest:.01});
 const panel=new T.SkinnedMesh(geo,m);panel.name='Portrait';panel.frustumCulled=false;
 panel.bind(mesh.skeleton,mesh.bindMatrix.clone());mesh.add(panel);
}
export function detail(person,cast,look){
 const seed=hash(cast.id+'-vesper'),val=n=>((seed>>>n)&31)/15.5-1;
 let top=0;
 person.root.traverse(o=>{if(o.name.startsWith('SkinBody')){o.geometry.computeBoundingBox();top=Math.max(top,o.geometry.boundingBox.max.y)}});
 const tint=new T.Color(look.hairTint);
 const patch=surface(look.body,identity(cast,look));
 const male=look.body.startsWith('m_');
 const style=look.hairShape||(['sweep','crest','quiff','fade','curl','wedge'][seed%6]);
 person.root.traverse(o=>{
  if(!o.isSkinnedMesh)return;
  if(o.name.startsWith('Outfit_')&&(look.outfit==='tee'||(!male&&look.outfit==='street'))){
   cotton(o,top,look,cast,seed);return;
  }
  if(o.name.startsWith('Outfit_')&&cast.wardrobe?.pattern){
   // Some fitted sets share a single atlas for shirt and trousers.
   // Assign a second dye below the waist in bind space, before animation.
   const shape=o.geometry=o.geometry.clone(),pos=shape.attributes.position;
   const color=new T.Color(look.clothingTint),lower=new T.Color([0x333c49,0x5d504c,0x3e5068,0x3d3640][seed%4]);
   const dyes=new Float32Array(pos.count*3);
   for(let j=0;j<pos.count;j++){
    const mix=fall(pos.getY(j)/top,.505,.531);
    dyes[j*3]=lower.r*(1-mix)+color.r*mix;
    dyes[j*3+1]=lower.g*(1-mix)+color.g*mix;
    dyes[j*3+2]=lower.b*(1-mix)+color.b*mix
   }
   shape.setAttribute('color',new T.BufferAttribute(dyes,3));
   for(const m of [o.material].flat()){m.color.set(0xffffff);m.vertexColors=true;m.map=fabric(m.map,cast.wardrobe.pattern);m.needsUpdate=true}
  }
  const hair=o.name.startsWith('Hair_'),skin=o.name.startsWith('SkinBody');
  if(!top||!(skin||hair||/^(Eyes_|Eyebrows_|Eyelashes_)/.test(o.name)))return;
  if(!skin&&!hair){o.visible=false;return}
  if(hair&&look.hair.includes('cap'))return;
  const geo=o.geometry=o.geometry.clone(),p=geo.attributes.position,colors=skin?new Float32Array(p.count*3).fill(1):null;
  for(let i=0;i<p.count;i++){
   let x=p.getX(i),y=p.getY(i),z=p.getZ(i),h=(top-y)/top;
   if(hair){
    const crown=fall(y/top,.932,1.006),tip=fall(h,.045,.17),front=fall(z,.04,.145);
    if(style==='sweep'){x+=.013*crown*front;y+=.02*crown*fall(x,-.06,.06)}
    if(style==='quiff'){y+=.032*crown*front;z-=.009*crown*front}
    if(style==='crest'){y+=.028*crown*wave(x,0,.045);x*=1-.055*crown}
    if(style==='fade')y+=.002*crown;
    if(style==='curl'){x+=.014*Math.sin(52*y+14*z)*tip;z+=.012*Math.sin(49*y)*tip}
    if(style==='wedge'){y+=.38*x*tip;x*=1+.13*tip}
    if(style==='high-tail'){y+=.062*tip*(1-front);z-=.046*tip*(1-front)}
    if(style==='side-braid')x+=.085*tip*(1-front)
    // Lift the crown and push temples away from the skin, leaving loose ends alone.
    const cap=fall(y/top,.90,.963);
    x*=1+.048*cap;z=(z-.033*top)*(1+.046*cap)+.033*top;
    y+=.0048*top*crown;
   }else if(h<.15){
    if(skin){
     const shade=1,blush=0;
     // Recess the original surface under the new relief, keeping the jaw seam.
     const v=h*1000-patch.eye,a=Math.abs(x/top)*1000/patch.size(v);
     const mask=fall(v,-33,-18)*(1-fall(v,patch.edge(a)-1,patch.edge(a)+6))*(1-fall(a,.69-.1*wave(v,0,9),.98-.1*wave(v,0,9)))*fall(z/top,.045,.068);
     const target=mask>0?top*(patch.relief(a,v)-2.9)/1000:z;
     y+=top*.001*patch.lift(a,v)*fall(z/top,.032,.064)*(1-fall(a,.72,1.05));
     z+=mask*(target-z);
     // A short undercut on the actual scalp closes alpha gaps through turns.
     const hairline=.026+.052*(1-fall(z/top,-.008,.065))+.012*fall(Math.abs(x/top),.028,.045);
     const cap=look.hair==='bald'||look.hair.includes('cap')?0:1-fall(h,hairline-.006,hairline+.004);

     colors.set([shade*(1-cap)+cap*(.024+tint.r), (shade-blush)*(1-cap)+cap*(.022+tint.g),(shade-blush*.87)*(1-cap)+cap*(.021+tint.b)],i*3)
    }
   }
   p.setXYZ(i,x,y,z)
  }
  if(skin){
   geo.setAttribute('color',new T.BufferAttribute(colors,3));
   for(const m of [o.material].flat()){m.vertexColors=true;m.needsUpdate=true}
  }
  if(skin)attachFace(o,cast,look,top);
  geo.computeBoundingBox();geo.computeBoundingSphere()
 })
}
const kits=new Map();
export function uniform(root,id,tier,lib){
 const i=scheme(id),[label,shirt,pants,vest]=palettes[i];
 root.userData.uniform=label;
 root.traverse(o=>{
  if(!o.isSkinnedMesh||! /^(Outfit_|Armor_|Footwear_)/.test(o.name))return;
  const lower=/pants|trouser|cargo|jeans/i.test(o.name),plate=o.name.startsWith('Armor_'),boot=o.name.startsWith('Footwear_');
  const color=boot?0x332e2b:plate?vest:lower?pants:shirt;
  const pattern=plate?'tweed':boot?'plain':i===1||i===4?'urban':'tweed';
  const paint=m=>{
   const key=[m.map?.uuid,color,pattern,tier,m.name].join('/');
   if(kits.has(key))return kits.get(key);
   const n=m.clone();n.color.setHex(color);
   const base=lib.neutralTintMap(m.map);
   n.map=pattern==='plain'?base:fabric(base,pattern);
   n.roughness=.84;if(plate&&tier==='heavy')n.color.multiplyScalar(.73);
   kits.set(key,n);return n
  };
  o.material=Array.isArray(o.material)?o.material.map(paint):paint(o.material)
 })
}
// Fit the shell in the model's bind pose before animation starts.
// The head joint then carries it through crouch, recoil and fall clips.
const helmets=new Map();
export function helmet(model,bones,id){
 const head=bones.head,body=model.getObjectByName('SkinBody');
 if(!head||!body)return;
 model.updateWorldMatrix(true,true);
 const key=scheme(id);
 if(!helmets.has(key)){
  const kit=new T.Group(),base=new T.MeshStandardMaterial({color:palettes[key][2],roughness:.72});
  const trim=new T.MeshStandardMaterial({color:0x171e25,roughness:.8}),shell=new T.MeshStandardMaterial({color:palettes[key][1],roughness:.8});
  const put=(g,m,x,y,z,a,b,c)=>{const o=new T.Mesh(g,m);o.scale.set(a,b,c);o.position.set(x,y,z);kit.add(o);return o};
  const box=new T.BoxGeometry();
  put(new T.SphereGeometry(1,16,8,0,Math.PI*2,0,1.59),shell,0,-.044,.032,.062,.068,.078);
  put(new T.CylinderGeometry(.99,1,1,16),trim,0,-.044,.032,.064,.008,.079);
  put(box,base,0,-.031,.109,.023,.023,.005);
  put(box,trim,0,-.031,.113,.011,.012,.004);
  for(const q of [-1,1]){
   put(box,base,.052*q,-.053,.022,.016,.039,.075);
   put(new T.SphereGeometry(1,10,8),trim,.054*q,-.076,.026,.014,.026,.019);
   put(box,shell,.063*q,-.052,.026,.006,.009,.055);
  }
  helmets.set(key,kit)
 }
 const gear=helmets.get(key).clone();gear.name='UrbanHelmet';
 body.geometry.computeBoundingBox();const top=body.geometry.boundingBox.max.y;
 gear.position.set(0,top,0);gear.scale.setScalar(top);gear.updateMatrix();
 gear.applyMatrix4(body.matrixWorld);gear.applyMatrix4(head.matrixWorld.clone().invert());
 head.add(gear);
 model.traverse(o=>{if(o.name.startsWith('Hair_'))o.visible=false});
}
