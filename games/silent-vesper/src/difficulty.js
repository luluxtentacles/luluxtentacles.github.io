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
  const first=mode || waves.find(w=>!w.bossBattle)?.mode;
  const cycle=['chase','vcop','sniper'];
  const offset=cycle.indexOf(first);
  if(offset>=0){
    const opening=cycle.map((_,i)=>cycle[(i+offset)%cycle.length]);
    waves.sort((a,b)=>(a.bossBattle?3:opening.indexOf(a.mode))-(b.bossBattle?3:opening.indexOf(b.mode)));
  }
  waves.forEach((w,i)=>w.stageAreaLabel='area '+(i+1));
  return waves;
}

// Offer two different encounter types, favoring the physical continuation
// of the previous mission and rotating the alternative across stages.
export function routeChoices(seed, stage, previousMode) {
  const chase = ((seed ^ (stage * 2654435761)) >>> 0) % 2 ? 'intercept' : 'escape';
  const pairs = previousMode === 'chase' ? ['sweep','overwatch']
    : previousMode === 'sniper' ? ['escape','sweep']
    : ['overwatch',chase];
  return pairs;
}
