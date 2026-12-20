// Every damaging follow-up still goes through the normal aim-slot grant.
export const rivals=[
 {name:'Switchback',weapon:'rifle_field',style:'flank',tell:'Feints, changes lanes and fires from the next cover'},
 {name:'Double Six',weapon:'pistol_service',style:'pair',tell:'Fires twice before ducking'},
 {name:'Ironwall',weapon:'rifle_tactical',style:'guard',tell:'Break the chest plate or aim above it'}
];
export function rivalAction(c){
 const n=c.salvos||0, stage=c.bossPhaseIndex||0;
 if(c.rival==='pair')return n%2?'follow':'duck';
 if(c.rival==='guard')return n%3===0?'shift':stage>0&&n%3===1?'follow':'hold';
 return stage===2&&n%3===1?'follow':'shift';
}
export function warningRGB(seconds,span,rocket){
 if(rocket)return '48,255,121';
 const k=Math.max(0,Math.min(1,(seconds-.5)/Math.max(.01,span-.5)));
 return '255,'+Math.round(35+178*k)+','+Math.round(54+13*k);
}
