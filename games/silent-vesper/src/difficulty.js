// Difficulty is the only modifier of the aiming budget and enemy population.
export const DIFFICULTIES = Object.freeze({
  easy: Object.freeze({maxAim:2, extraGuards:0, extraPerRoom:0, extraCars:0, coverMinimum:6}),
  normal: Object.freeze({maxAim:3, extraGuards:0, extraPerRoom:0, extraCars:0, coverMinimum:6}),
  hard: Object.freeze({maxAim:4, extraGuards:2, extraPerRoom:1, extraCars:1, coverMinimum:7}),
  insane: Object.freeze({maxAim:5, extraGuards:4, extraPerRoom:2, extraCars:2, coverMinimum:8}),
});
export const normalizeDifficulty = value => Object.hasOwn(DIFFICULTIES,value) ? value : 'normal';
export const difficultyRules = value => DIFFICULTIES[normalizeDifficulty(value)];
export const ENTRY_ROUTES = Object.freeze(['intercept','escape','overwatch','sweep']);
export const entryMode = route => route==='intercept'||route==='escape'?'chase':route==='overwatch'?'sniper':route==='sweep'?'vcop':null;
export function reorderForEntry(waves,route){
  const mode=entryMode(route);
  const i=waves.findIndex(w=>w.mode===mode&&!w.bossBattle);
  if(i>0)waves.unshift(...waves.splice(i,1));
  waves.forEach((w,i)=>w.stageAreaLabel='area '+(i+1));
  return waves;
}
