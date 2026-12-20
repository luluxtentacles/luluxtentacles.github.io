const clamp=(v,n)=>Math.max(2,Math.min(n-2,v));
// Screen-space aim must always cover all of the viewport when pointer lock is
// unavailable; scope zoom changes magnification, not the desktop cursor range.
export function desktopAim(pointer,event,rect,locked,zoom,defaultZoom,arcade){
 const sensitivity=arcade?1:Math.max(.70,Math.min(1.5,defaultZoom/Math.max(.1,zoom||defaultZoom)));
 const dx=Number.isFinite(event.movementX)?event.movementX:0,dy=Number.isFinite(event.movementY)?event.movementY:0;
 return {x:clamp(locked?pointer.x+dx*sensitivity:event.clientX-rect.left,rect.width),y:clamp(locked?pointer.y+dy*sensitivity:event.clientY-rect.top,rect.height)};
}
