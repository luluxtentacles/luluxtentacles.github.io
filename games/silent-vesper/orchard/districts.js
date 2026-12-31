// Coordinates in SGWorld metres. Keep each hold within the surveyed carriageway.
export const streets={
 quay:{name:'Clarke Quay',street:'River Valley Road',edge:2674,start:[-517,290.4],vector:[-109.59,-72.62],stride:16,width:10.75,
  stages:['River bend','Quayside','Valley exit'],sides:[0,.7,1,0,-.8,-.8,0,.8,0]},
 chinatown:{name:'Chinatown',street:'Mosque Street',edge:2130,start:[-772.5,1032.4],vector:[-118.33,-65.86],stride:14,width:7,
  stages:['Shopfronts','Narrow passage','West junction'],sides:[0,-.35,0,.35,.35,0,-.35,0,.35]},
 esplanade:{name:'Esplanade',street:'Esplanade Drive',edge:2423,start:[198.13,696.54],vector:[54.06,-283.14],stride:24,width:14.1,
  stages:['South ramp','Open span','North cordon'],sides:[0,1.4,2,1,-1,-1.8,-1,0,1]}
};
const q=new URLSearchParams(globalThis.location?.search);
export const street=q.get('section')==='bay'?streets[q.get('route')]:null;

// Coordinates of flat roof triangles in the SGWorld survey frame (-910,112,606).
// Both operations look east from the edge of the same native roof.
const origin=q.get('sweep')==='point'?[-891.2,178,731.8]:[-918,178,720];
function roof(title,h,points){
 const [ox,,oz]=origin;
 const spots=points.map(([x,z])=>[606+z-oz,h-66,ox+910-x]);
 const look=spots[1].slice();look[1]+=1.35;
 return {title,spots,look};
}
const north=[
 roof('Central · Upper deck',-22.48,[[262,-167],[268,-168],[274,-171]]),
 roof('Merchant · West',-73.44,[[98,0],[100,-3],[102,-5]]),
 roof('Havelock · East',-72.56,[[125,49],[131,53],[137,57]])
];
const south=[
 roof('Upper Pickering',-18.60,[[186,160],[188,164],[190,169]]),
 roof('Garden terraces',-20,[[247,184],[242,189],[237,195]]),
 roof('Chinatown Point',11.60,[[119,263],[124,261],[130,259]])
];
export const sweep=q.get('section')==='ion'&&q.get('roof')==='1'?
 ({river:{name:'River Watch',origin,stages:north},point:{name:'Chinatown Heights',origin,stages:south}}[q.get('sweep')]||null):null;
