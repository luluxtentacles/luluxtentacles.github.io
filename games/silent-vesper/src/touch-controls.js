// Absolute two-finger aim: primary owns the reticle; every other new finger
// is a trigger press and cannot change the aim. IDs also support touch fallback.
export const TOUCH_OFFSET_DEFAULT=5;
export function touchOffset(value) {
  if(value==null||value==='')return TOUCH_OFFSET_DEFAULT;
  const n=Number(value);
  return Number.isFinite(n)?Math.max(0,Math.min(10,Math.round(n*2)/2)):TOUCH_OFFSET_DEFAULT;
}
export function touchAimPoint(x, y, rect, em, offset=TOUCH_OFFSET_DEFAULT) {
  const cap = (v, max) => Math.max(2, Math.min(v, Math.max(2, max - 2)));
  return { x: cap(x-rect.left,rect.width), y: cap(y-rect.top-em*touchOffset(offset),rect.height) };
}
export function touchPress(state,id) {
  if (state.primaryId == null) {state.primaryId=id;return 'aim';}
  return state.primaryId === id ? 'ignore' : 'fire';
}
export function touchRelease(state,id) {
  if(state.primaryId!==id) return false;
  state.primaryId=null;return true;
}
