// Fitted V5 variations. All deformations use bind-space coordinates and preserve skin weights.
import * as T from 'three';
import {CAST} from './config.js?v=sv176';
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
import {faceSettings,registerFace} from './features.js';
import hm08 from './hm08-face.js';
// Per-portrait MakeHuman target weights, in hm08-face column order.
// Depth, width, tip, septum, zygoma, cheek, chin depth/width/height, mouth, bow, lips.
const fits=[
 [-.18,-.18,.06,.12,.16,.14,.1,-.22,-.1,.06,.12,.15,.12],
 [-.14,.13,.08,.2,.05,.17,.01,-.1,-.05,.23,.08,.18,.2],
 [.08,-.16,-.05,.01,.11,-.04,.08,-.14,-.09,.17,.22,.21,.13],
 [-.21,.35,.31,.15,.18,.15,.17,.02,-.05,.38,.08,.39,.35],
 [-.32,-.14,.15,.23,.04,.19,.13,-.12,-.15,.22,.16,.19,.06],
 [.03,-.23,-.12,.02,.09,.07,.09,-.21,-.1,.14,.23,.18,.24],
 [-.11,.04,.09,.19,.21,.01,.05,-.07,-.08,.24,.15,.25,.11],
 [-.24,-.19,.01,.18,.04,.24,.06,-.19,-.13,.07,.2,.08,.17],
 [-.09,.05,.11,.07,.18,-.04,.19,.14,-.01,.14,.09,.06,.04],
 [-.11,.21,.07,.04,.06,.1,.12,.21,-.05,.18,.04,.17,.09],
 [.12,-.01,-.12,-.04,.14,-.13,.21,.04,.02,.21,.07,.05,.18],
 [-.16,.42,.23,.03,.12,.13,.23,.13,-.01,.4,.02,.3,.26],
 [.09,-.1,.02,-.03,.11,-.09,.25,.16,.02,.24,.02,-.06,.01],
 [.16,.13,.04,-.1,.06,-.07,.19,.18,.03,.14,.11,.07,.07],
 [-.04,.08,.01,.11,.21,-.03,.15,.09,-.06,.26,.05,.17,.11],
 [-.13,-.12,.04,.14,.13,.06,.12,-.12,-.06,.1,.1,.09,.12]
];
// V5 outfits have independently reduced topology. Transfer deltas through the
// retained UVs instead of assuming equal vertex indices across different GLBs.
const buckets=new Map();
for(const row of hm08){
 const key=Math.floor(row[0]/360)*512+Math.floor(row[1]/360);
 if(!buckets.has(key))buckets.set(key,[]);
 buckets.get(key).push(row)
}
// Eye line, mouth seam, chin and nasal base in thousandths of bind height.
// These landmarks stay in the original UV frame when the mesh moves.
const landmarks={
 f_urban:[66,108,134,95],f_athletic:[65,101.5,129,91.9],f_professional:[66,105,133,93],
 m_urban:[63,103.5,134,91.5],m_veteran:[63,109,137,96.3],m_heavy:[63,101.5,131,91.9]
};
function orbitFit(geo,eye,top,skin,slot){
 const p=geo.attributes.position;
 const rise=[.052,.059,.042,.045,.068,.05,.044,.05,.04,.034,.052,.03,.064,.05,.043,.046][slot];
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),u=Math.abs(x/top)*1000,v=(1-y/top)*1000-eye;
  const w=skin?(1-fall(Math.abs(v),5,15))*(1-fall(Math.abs(u-17),9,16))*fall(p.getZ(i)/top,.044,.07):1;
  if(!w)continue;
  const dx=u-17;
  p.setXY(i,x+w*top*.001*Math.sign(x)*dx*.055,y+top*.001*w*(dx*rise-v*(slot<8?.069:.047)));
 }
}
function shape(geo,slot,body,top,settings){
 const {position:p,uv}=geo.attributes,paint=new Float32Array(3*p.count);
 const [eye,lip,chin,noseBase]=landmarks[body];
 const iris=[117,118,116,117,112,109,112,112,100,101,99,101,102,99,99,102][slot];
 const seam=[232,230,224,231,227,225,224,229,218,216,211,212,218,214,215,220][slot];
 const deltas=[];
 // Base portrait tuning, independent of the editor offsets. Mouth corner
 // elevation, jaw taper and lower-face compression in bind space.
 const [lift,taper,shorten]=[
  [3.7,.14,4.8],[3.2,.12,4.2],[3.8,.082,3.1],[3.3,.11,3.8],
  [4.1,.15,4.6],[3.8,.085,3.6],[3.7,.12,4.2],[3.5,.125,4.3],
  [3.5,.042,2.7],[3,.05,2.4],[3.6,.055,2.7],[3.1,.04,2.1],
  [3.2,.064,3.1],[3.3,.058,2.8],[3.4,.045,2.6],[3.5,.065,3.4]
 ][slot];
 // Use the lower third as a soft guide. Retain individual variation.
 const [mouthRaise,baseRaise]={
  f_urban:[1.34,0],f_athletic:[-1.13,1.04],f_professional:[-.59,.58],
  m_urban:[-.62,.61],m_heavy:[-.84,.76],m_veteran:[.23,.14]
 }[body];
 // Profile correction in bind units. Keep the mouth closed by moving
 // the upper and lower lip rings together, including the inner seam.
 const projection={f_athletic:-2.35,f_professional:-.85,f_urban:-1.1,m_urban:-.45,m_veteran:-.72,m_heavy:-.85}[body];
 const zone=new Float32Array(p.count*3);
 for(let i=0;i<p.count;i++){
  const x=1000*p.getX(i)/top,h=1000*(1-p.getY(i)/top),z=1000*p.getZ(i)/top,u=Math.abs(x);
  if(h<21||h>149||z<30||u>53)continue;
  const front=fall(z,31,68),jawFront=fall(z,30,56);
  const smile=fall(u,2,15)*(1-fall(u,16,25))*wave(h,lip,9)*front;
  const lower=fall(h,lip+2,chin-4)*(1-fall(h,chin+1,149))*jawFront;
  const nasal=wave(h,noseBase-2,7)*wave(u,0,13)*front;
  const mouth=wave(h,lip,9)*(1-fall(u,16,26))*front;
  const mass=wave(h,lip-7,14)*wave(u,24,12)*front;
  const jawLine=wave(h,lip+6,18)*jawFront*fall(u,6,24);
  const cupid=wave(h,lip-3,4)*wave(u,3.5,2.5)*front;
  const mid=wave(h,lip,10)*front;
  const noseTip=wave(h,eye+21,7)*wave(u,0,8)*front;
  const w=top*.001;
  p.setXYZ(i,p.getX(i)*(1-.3*taper*jawLine+.04*mass-.021*wave(h,eye+14,11)*fall(u,21,36)*front+.012*mid*wave(u,10,11)),
    p.getY(i)+w*(.54*lift*smile+.78*shorten*lower+.31*cupid+mouthRaise*mouth+baseRaise*nasal),
    p.getZ(i)+w*(2.55*mass+projection*wave(h,lip,10)*wave(u,0,15)*front-.46*smile+.42*cupid+.40*noseTip+.78*wave(h,chin-11,8)*wave(u,0,12)*front));
  const lipsArea=(1-fall(Math.abs(h-lip),4.7,8))*(1-fall(u,12,17))*front;
  const cheek=wave(u,22,12)*wave(h,eye+16,11)*front;
  const orbit=wave(u,16,11)*wave(h,eye+4,6)*front;
  zone.set([lipsArea,cheek,orbit],3*i);
  const s=uv.getX(i)*1e5,t=uv.getY(i)*1e5;
  const key=Math.floor(s/360)*512+Math.floor(t/360);
  let total=0;const delta=new Float32Array(39);
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
   const near=buckets.get(key+a*512+b);if(!near)continue;
   for(const r of near){
    const d=(s-r[0])**2+(t-r[1])**2;
    if(d>=360**2)continue;
    const w=(1-d/129600)**2/(d+1200);
    total+=w;
    for(let k=2;k<r.length;k+=4){
     const j=r[k]*3;delta[j]+=w*r[k+1];delta[j+1]+=w*r[k+2];delta[j+2]+=w*r[k+3]
    }
   }
  }
  if(total){
   for(let k=0;k<39;k++)if(delta[k])deltas.push(i*3+k%3,Math.floor(k/3),.0001*delta[k]/total)
  }
  const jaw=fall(h,lip,chin),limit=95-45*jaw;
  const px=157+x*3.06/Math.pow(1+(x*3.06/limit)**8,.125);
  const py=h<eye?iris+(h-eye)*[3.26,3.19,3.34,3.41,3.25,3.16,3.2,3.42,3.64,3.51,3.66,3.52,3.37,3.28,3.48,3.61][slot]:h<=lip?iris+(h-eye)*(seam-iris)/(lip-eye):seam+(h-lip)*(291-seam)/(chin-lip);
  const socket=wave(u,17,12)*wave(h,eye,4.6);
  // Only the native UVs carry the lip seam; never draw a second mouth from the portrait.
  const lips=(1-fall(Math.abs(h-lip),6.8,12.5))*(1-fall(u,13.5,20));
  // Exclude the full bridge, nostrils and philtrum from frontal portrait projection.
  const nose=fall(h,eye-10,eye+2)*(1-fall(h,noseBase+2,noseBase+7))*(1-fall(u,10,16));
  const mix=(1-nose)*(1-lips)*fall(z,47,73)*fall(h,31,48)*(1-fall(h,chin-9,chin))*(1-fall(u,24-10*jaw,37-12*jaw))*(1-fall(socket,.14,.4));
  paint.set([(slot%4+px/313.5)/4,1-(Math.floor(slot/4)+T.MathUtils.clamp(py,5,290)/313.5)/4,mix],i*3)
 }
 geo.setAttribute('skinZone',new T.BufferAttribute(zone,3));
 geo.setAttribute('portraitUV',new T.BufferAttribute(paint,3));
 orbitFit(geo,eye,top,true,slot);
 const sparse=Float32Array.from(deltas);
 registerFace(geo,top,eye,true,settings,v=>{
  const offsets=[v[3]*.0036,v[4]*.005,v[5]*.002,v[5]*.004,v[10]*.0036,v[10]*.0014,v[12]*.003,v[11]*.003,v[13]*.0016,v[8]*.0068,0,v[9]*.0056,v[9]*.0045];
  const weights=fits[slot].map((n,i)=>n+offsets[i]);
  for(let j=0;j<sparse.length;j+=3)p.array[sparse[j]]+=weights[sparse[j+1]]*sparse[j+2]
 });
}
function paintSkin(m,slot){
 m.roughness=.74;
 m.onBeforeCompile=shader=>{
  const colour=[
   [.84,.65,.72],[.83,.7,.75],[.89,.72,.77],[.98,.83,.88],
   [.85,.65,.74],[.87,.69,.76],[.88,.72,.74],[.85,.66,.75],
   [.76,.78,.83],[.8,.81,.86],[.83,.84,.88],[.94,.92,.95],
   [.76,.74,.79],[.8,.79,.83],[.81,.81,.83],[.77,.74,.77]
  ][slot];
  shader.uniforms.lipTone={value:new T.Vector3(...colour)};
  shader.uniforms.portraitMap={value:atlas};
  shader.vertexShader='attribute vec3 skinZone; varying vec3 toneZone; attribute vec3 portraitUV; varying vec3 portrait;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nportrait=portraitUV;toneZone=skinZone;');
  shader.fragmentShader='uniform vec3 lipTone; varying vec3 toneZone; uniform sampler2D portraitMap; varying vec3 portrait;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   vec3 detail=texture2D(portraitMap,portrait.xy).rgb;
   vec3 skin=texture2D(map,vMapUv,1.2).rgb;
   diffuseColor.rgb=mix(diffuseColor.rgb,skin,.25*toneZone.y);
   diffuseColor.rgb=mix(diffuseColor.rgb,detail*1.10,portrait.z*.82);
   float lip= smoothstep(.16,.42,(diffuseColor.r-diffuseColor.g)/max(diffuseColor.r,.001));
   diffuseColor.rgb*=mix(vec3(1.),lipTone,toneZone.x*lip);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.33,.44,.23))),toneZone.x*.21);
   diffuseColor.rgb*=vec3(1.07,.96,.98)*toneZone.y+vec3(1.-toneZone.y);
   diffuseColor.rgb*=1.+.21*toneZone.z;`);
 };
 m.needsUpdate=true
}
function fitEyes(m,slot,colour){
 const iris=new T.Color([0x48342a,0x513b30,0x402f26,0x362721,0x526975,0x5c4830,0x65553b,0x473329,
   0x45332b,0x493125,0x322620,0x34241e,0x536975,0x59432b,0x514131,0x41302b][slot]);
 if(colour)iris.set(colour);
 m.roughness=.29;
 m.onBeforeCompile=shader=>{
  shader.uniforms.irisTint={value:iris};
  shader.fragmentShader='uniform vec3 irisTint;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    // V5 low-poly eye atlas has two circular iris islands. Preserve the radial fibres.
    vec2 q=(vMapUv-(vMapUv.x>.5?vec2(.706,.299):vec2(.289,.709)))/.116;
    float r=length(q);
    vec3 fibre=irisTint*(.51+4.1*diffuseColor.r);
    fibre*=.36+.64*(1.-smoothstep(.64,.84,r));
    fibre=mix(vec3(.006,.005,.005),fibre,smoothstep(.36,.46,r));
    diffuseColor.rgb=mix(fibre,diffuseColor.rgb, smoothstep(.91,1.02,r))*(.58+.42*smoothstep(-.75,.15,q.y));
  `).replace('#include <opaque_fragment>',`
    vec2 lightDelta=q-vec2(-.34,-.36);
    outgoingLight+=vec3(.63,.68,.71)*exp(-dot(lightDelta,lightDelta)*39.);
    #include <opaque_fragment>`);
 };
 m.needsUpdate=true
}
// Coiled locks in the hair module's bind space. All vertices follow the head joint.
function knotHair(host,top,style,tint){
 const joint=host.skeleton.bones.findIndex(b=>b.name==='head');
 if(joint<0)return;
 const pos=[],rgb=[],indices=[],weights=[],tri=[];
 const twin=style==='twins',half=style==='half';
 for(const side of twin?[-1,1]:[0]){
  const cx=side*.039,cy=half?.996:twin?.997:1.012,cz=half?-.006:twin?.014:.021;
  const rx=twin?.022:half?.024:.027,ry=twin?.021:half?.019:.024;
  const seg=48,bands=22;
  for(let j=0;j<=bands;j++)for(let i=0;i<=seg;i++){
   const v=j*Math.PI/bands,u=i*2*Math.PI/seg;
   const twist=9*u+v*3.6,swirl=Math.sin(v)*(.985+.042*Math.sin(twist)+.015*Math.sin(twist*2));
   const x=cx+rx*swirl*Math.cos(u),y=cy+ry*Math.cos(v)-.004*Math.exp(-v*v*11);
   const z=cz+rx*swirl*Math.sin(u)-.003*Math.cos(v);
   const n=pos.length/3;
   pos.push(x*top,y*top,z*top);
   const shade=.72+.17*Math.sin(twist)+.055*Math.sin(17*u+v*5);
   rgb.push(shade,shade,shade);indices.push(joint,0,0,0);weights.push(1,0,0,0);
   if(i&&j)tri.push(n-seg-2,n-seg-1,n,n-seg-2,n,n-1)
  }
 }
 const g=new T.BufferGeometry();
 for(const [name,attr,size] of [['position',pos,3],['color',rgb,3],['skinWeight',weights,4]])g.setAttribute(name,new T.Float32BufferAttribute(attr,size));
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4));g.setIndex(tri);g.computeVertexNormals();
 const bun=new T.SkinnedMesh(g,new T.MeshStandardMaterial({color:tint,roughness:.8,vertexColors:true}));
 bun.name='Hair_Knot';bun.bind(host.skeleton,host.bindMatrix.clone());host.add(bun)
}
export function detail(person,cast,look){
 let knotHost;
 const seed=hash(cast.id+'-vesper'),val=n=>((seed>>>n)&31)/15.5-1;
 let top=0;
 person.root.traverse(o=>{if(o.name.startsWith('SkinBody')){o.geometry.computeBoundingBox();top=Math.max(top,o.geometry.boundingBox.max.y)}});
 const tint=new T.Color(look.hairTint);
 const slot=identity(cast,look),settings=faceSettings(cast.id);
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
  if(!skin&&!hair){
   if(o.name.startsWith('Eyebrows_')){o.visible=false;return}
   o.geometry=o.geometry.clone();
   orbitFit(o.geometry,landmarks[look.body][0],top,false,slot);
   registerFace(o.geometry,top,male?63:look.body==='f_athletic'?65:66,false,settings);
   for(const m of [o.material].flat()){
    if(o.name.startsWith('Eyelashes_')){m.transparent=true;m.alphaTest=.06;m.opacity=.89;m.depthWrite=false}
    if(o.name.startsWith('Eyes_')){fitEyes(m,slot,look.iris)}
   }
   return
  }
  if(hair&&look.hair.includes('cap'))return;
  if(hair&&!knotHost)knotHost=o;
  const geo=o.geometry=o.geometry.clone(),p=geo.attributes.position,colors=skin?new Float32Array(p.count*3).fill(1):null;
  for(let i=0;i<p.count;i++){
   let x=p.getX(i),y=p.getY(i),z=p.getZ(i),h=(top-y)/top;
   if(hair){
    const crown=fall(y/top,.932,1.006),tip=fall(h,.045,.17),front=fall(z,.04,.145);
    const ends=fall(h,.088,.198);
    if(style==='brush'){y+=.018*front*crown;z-=.019*front*crown}
    if(style==='slant'){y+=.32*x*tip;x*=1+.08*tip}
    if(style==='shoulder'){y+=Math.max(0,h-.112)*top*.59;x*=1+.08*ends}
    if(style==='flare'){x*=1+.27*ends;z+=.026*ends;y+=Math.max(0,h-.135)*top*.31}
    if(style==='sidepony'){x-=.11*tip*(1-front);z+=.03*ends}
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

     // A short undercut on the actual scalp closes alpha gaps through turns.
     const hairline=.026+.052*(1-fall(z/top,-.008,.065))+.012*fall(Math.abs(x/top),.028,.045);
     const cap=look.hair==='bald'||look.hair.includes('cap')?0:1-fall(h,hairline-.006,hairline+.004);

     colors.set([shade*(1-cap)+cap*(.024+tint.r), (shade-blush)*(1-cap)+cap*(.022+tint.g),(shade-blush*.87)*(1-cap)+cap*(.021+tint.b)],i*3)
    }
   }
   p.setXYZ(i,x,y,z)
  }
  if(skin){
   shape(geo,slot,look.body,top,settings);
   geo.setAttribute('color',new T.BufferAttribute(colors,3));
   for(const m of [o.material].flat()){m.vertexColors=true;paintSkin(m,slot)}
  }
  geo.computeBoundingBox();geo.computeBoundingSphere()
 })
 if(knotHost&&['knot','twins','half'].includes(style))knotHair(knotHost,top,style,tint);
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
