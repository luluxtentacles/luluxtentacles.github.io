// Original woven fabric patterns on the fitted outfit's existing UV atlas.
// The alpha and seam shading are preserved; the cast's actual colour remains
// the material tint, so the contract description still matches the character.
import * as THREE from 'three';
const cache=new WeakMap();
export function fabricPattern(kind,u,v){
 const x=u*22,y=v*22,t=(n)=>Math.sin(n*Math.PI*2),stripe=(n,w=.16)=>Math.abs(n-Math.round(n))<w?1:0;
 const fine=.025*t(x*13)*t(y*13);
 let a=0;
 switch(kind){
  case 'check':a=-.17*(stripe(x,.18)+stripe(y,.18));break;
  case 'pinstripe':a=-.24*stripe(x*1.5,.10);break;
  case 'twill':a=-.13*stripe(x*4+y*4,.15);break;
  case 'herringbone':a=-.19*stripe(y*2+(Math.floor(x)%2?1:-1)*(x%1)*2,.15);break;
  case 'basket':a=-.12*((Math.floor(x*2)+Math.floor(y*2))%2)-.06*stripe(x*5,.12);break;
  case 'ribbed':a=-.17*stripe(x*3,.21);break;
  case 'floral':a=-.24*Math.max(0,t(x*.7)*t(y*.7))+.05*t((x+y)*1.4);break;
  case 'windowpane':a=-.18*(stripe(x*.54,.045)+stripe(y*.54,.045));break;
  case 'microdot':a=-.23*(Math.hypot(x-Math.round(x),y-Math.round(y))<.19?1:0);break;
  case 'sport':a=-.2*stripe(y*.42,.095)-.055*stripe(x*4,.12);break;
  default:a=0;
 }
 return Math.max(.58,Math.min(1.07,1+a+fine));
}
export function applyCivilianTextile(root,kind){
 if(!kind)return;
 root.traverse(o=>{
  if(!o.isMesh||!o.name.startsWith('Outfit_'))return;
  for(const m of Array.isArray(o.material)?o.material:[o.material]){
   const src=m.map;if(!src?.image)continue;
   let variants=cache.get(src);if(!variants){variants=new Map();cache.set(src,variants);}
   if(!variants.has(kind)){
    const img=src.image,w=img.width||img.naturalWidth,h=img.height||img.naturalHeight;
    if(!w||!h)continue;
    const cv=document.createElement('canvas');cv.width=Math.min(w,512);cv.height=Math.min(h,512);
    const ctx=cv.getContext('2d',{willReadFrequently:true});if(!ctx)continue;
    try{
     ctx.drawImage(img,0,0,cv.width,cv.height);
     const pixels=ctx.getImageData(0,0,cv.width,cv.height),d=pixels.data;
     for(let y=0,i=0;y<cv.height;y++)for(let x=0;x<cv.width;x++,i+=4){
      const fac=fabricPattern(kind,x/cv.width,y/cv.height);
      for(let c=0;c<3;c++)d[i+c]*=fac;
     }
     ctx.putImageData(pixels,0,0);const tex=src.clone();tex.source=new THREE.Source(cv);tex.needsUpdate=true;variants.set(kind,tex);
    }catch(e){console.warn('Textile unavailable',kind,e);continue;}
   }
   m.map=variants.get(kind);m.needsUpdate=true;
  }
 });
}
