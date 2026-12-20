// Original image-authored material sheets; loaded once, tiled locally and
// cached. Procedural maps remain available if the optional artwork fails.
import * as THREE from 'three';
const atlases={}, canvases=new Map(), maps=new Map();
const surfaceCells={concrete:0,masonry:1,asphalt:2,pavers:3,painted:4,shutter:5,panel:6,plaster:7,leather:8,fabric:9,steel:10,plastic:11,carpaint:12,glass:13,garage:14,cargo:15,wood:7,rubber:11};
const facadeCells={apartment:0,brickwindow:1,officewindow:2,towerwindow:3,service:4,balcony:5,shutter:6,server:7,retail:8,closedshop:9,cafe:10,ticket:11,vent:12,dash:13,doortrim:14,utilitytail:15};
let loading;
export function loadEnvironmentArt(){
 if(loading)return loading;
 if(typeof Image==='undefined'||typeof document==='undefined')return Promise.resolve(false);
 const load=(kind,file)=>new Promise(resolve=>{
   const img=new Image();let finished=false;const end=ok=>{if(finished)return;finished=true;clearTimeout(timer);if(ok)atlases[kind]=img;resolve(ok);};
   const timer=setTimeout(()=>end(false),4500);
   img.onload=()=>end(true);img.onerror=()=>end(false);
   img.src=new URL('../assets/environment/'+file+'?v=sv107',import.meta.url).href;
 });
 loading=Promise.all([load('surface','surface-atlas.jpg'),load('facade','facade-atlas.jpg'),load('sky','city-sky.jpg'),load('metal','painted-metal.jpg'),load('normal','painted-metal-normal.jpg')]);return loading;
}
function crop(sheet,index){
 const img=atlases[sheet];if(!img||index===undefined)return null;
 const key=sheet+index;if(canvases.has(key))return canvases.get(key);
 const c=document.createElement('canvas');c.width=c.height=256;
 const g=c.getContext('2d',{willReadFrequently:true}),step=img.width/4;
 // Avoid the few pixels of neighbouring material at atlas cell boundaries.
 g.drawImage(img,(index%4)*step+3,Math.floor(index/4)*step+3,step-6,step-6,0,0,256,256);
 canvases.set(key,c);return c;
}
export function facadeArt(kind){return crop('facade',facadeCells[kind]);}
function texture(canvas,srgb=true){
 const m=new THREE.CanvasTexture(canvas);m.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;
 m.wrapS=m.wrapT=THREE.RepeatWrapping;m.anisotropy=4;return m;
}
export function facadeTexture(kind){
 const key='f:'+kind;if(maps.has(key))return maps.get(key);
 const c=facadeArt(kind);if(!c)return null;
 const t=texture(c);t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;maps.set(key,t);return t;
}
export function artSurface(kind){
 const key='s:'+kind;if(maps.has(key))return maps.get(key);
 const c=crop('surface',surfaceCells[kind]);if(!c)return null;
 const base=document.createElement('canvas'),bump=document.createElement('canvas');base.width=base.height=bump.width=bump.height=256;
 const bg=base.getContext('2d',{willReadFrequently:true}),hg=bump.getContext('2d',{willReadFrequently:true});
 bg.drawImage(c,0,0);const a=bg.getImageData(0,0,256,256),h=hg.createImageData(256,256),d=a.data;
 // Retain the artist's fine contrast and stains while adjusting the mean for
 // the game's tinted materials. A separate luminance-derived bump preserves
 // the brick joints, leather grain and concrete pores under changing lights.
 let mean=0;for(let i=0;i<d.length;i+=4)mean+=(.2126*d[i]+.7152*d[i+1]+.0722*d[i+2]);
 mean/=d.length/4;const neutral=['carpaint','leather','fabric','plastic','steel','rubber'].includes(kind);
 for(let i=0;i<d.length;i+=4){
   const lum=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2],v=Math.max(60,Math.min(255,205+(lum-mean)*1.15));
   for(let j=0;j<3;j++){d[i+j]=neutral?v:Math.max(0,Math.min(255,v+(d[i+j]-lum)*.75));h.data[i+j]=Math.max(0,Math.min(255,128+(lum-mean)*1.8));}
   h.data[i+3]=255;
 }
 bg.putImageData(a,0,0);hg.putImageData(h,0,0);
 const out={map:texture(base),bump:texture(bump,false)};maps.set(key,out);return out;
}

export function photoTexture(kind){
 const key='photo:'+kind;
 if(maps.has(key))return maps.get(key);
 if(!atlases[kind])return null;
 const t=new THREE.Texture(atlases[kind]);t.colorSpace=kind==='normal'?THREE.NoColorSpace:THREE.SRGBColorSpace;
 t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;t.needsUpdate=true;
 if(kind==='sky'){t.mapping=THREE.EquirectangularReflectionMapping;t.wrapT=THREE.ClampToEdgeWrapping;}
 maps.set(key,t);return t;
}
export function applyPhotoSky(scene){
 const sky=photoTexture('sky');if(!sky)return false;
 scene.background=sky;scene.backgroundIntensity=.72;
 // Share a lower-resolution reflection map across the two camera renderers.
 if(!maps.has('city-light')){
   const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
   canvas.getContext('2d').drawImage(atlases.sky,0,0,512,256);
   const env=new THREE.CanvasTexture(canvas);env.colorSpace=THREE.SRGBColorSpace;
   env.mapping=THREE.EquirectangularReflectionMapping;maps.set('city-light',env);
 }
 scene.environment=maps.get('city-light');scene.environmentIntensity=.36;
 scene.traverse(o=>{if(o.name==='360-degree-background'||(o.geometry?.type==='PlaneGeometry'&&o.geometry.parameters.width>100&&o.geometry.parameters.height>50&&o.material?.fog===false&&o.material?.depthWrite===false))o.visible=false;});
 return true;
}
