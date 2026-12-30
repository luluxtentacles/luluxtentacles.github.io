const clamp=(v,n)=>Math.max(2,Math.min(n-2,v));
export const zoomGain=(zoom,base,arcade)=>arcade?1:Math.min(1.5,base/(zoom||base));
export function dragAim(pointer,raw,previous,rect,gain){
 const axis=(k,n)=>{
  if(!previous||gain===1)return clamp(raw[k],n);
  const delta=raw[k]-previous[k];
  // Progressively recover full travel at screen edges without snapping on click.
  const remaining=delta>0?n-2-previous[k]:previous[k]-2;
  const edge=delta>0?n-2:2;
  const t=Math.max(0,1-remaining/(n*.12));
  const step=delta*gain;
  return clamp(pointer[k]+step+(edge-pointer[k]-step)*t*Math.min(1,Math.abs(delta)/Math.max(1,remaining)),n);
 };
 return {x:axis('x',rect.width),y:axis('y',rect.height)};
}
export function desktopAim(pointer,event,rect,locked,zoom,defaultZoom,arcade,previous){
 const gain=zoomGain(zoom,defaultZoom,arcade);
 if(!locked)return dragAim(pointer,{x:event.clientX-rect.left,y:event.clientY-rect.top},previous,rect,gain);
 return {x:clamp(pointer.x+(event.movementX||0)*gain,rect.width),y:clamp(pointer.y+(event.movementY||0)*gain,rect.height)};
}
