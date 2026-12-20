// Four additional original locations, with separate scenario pools and
// traversable ground approaches. The world builder uses the same coordinates.
export const EXPANSION_SPECS={
  concourse:{title:'Meridian Crossing',label:'the rain garden',gallery:'the retail mezzanine',color:0xb4afa2,accent:0x7ce8cf,theme:'mall',indoorLabel:'Meridian shopping arcade'},
  canal:{title:'Aster Canal',label:'canal-side esplanade',gallery:'floodgate walkway',color:0x6e7777,accent:0x38e2cc,theme:'canal'},
  foundry:{title:'Ironwake Foundry',label:'turbine yard',gallery:'maintenance catwalk',color:0x79736b,accent:0xffbc65,theme:'foundry'},
  datahub:{title:'Glasswire Exchange',label:'exchange courtyard',gallery:'server gallery',color:0x76838c,accent:0x7c8fff,theme:'datahub'},
  terminal:{title:'Northline Terminal',label:'transit interchange',gallery:'upper ticket gallery',color:0x858679,accent:0x6ce6f5,theme:'terminal'},
  skyport:{title:'Cinder Skyport',label:'airport cargo apron',gallery:'departure observation deck',color:0x87939e,accent:0xffc067,theme:'skyport',indoorLabel:'airport baggage hall',span:1.23,galleryY:3.5},
  glassgarden:{title:'Verdant Arcology',label:'botanical conservatory',gallery:'glasshouse service gallery',color:0x6f8581,accent:0x91e5a5,theme:'glassgarden',indoorLabel:'hydroponic research wing',span:.94,galleryY:3.5},
  archive:{title:'Marrow Civic Archive',label:'civic museum forecourt',gallery:'upper reading gallery',color:0x9c8c7a,accent:0xe9bb89,theme:'archive',indoorLabel:'public reading and archive hall',span:1.08,galleryY:3.5},
  estate:{title:'Lantern Heights',label:'residential terrace',gallery:'apartment promenade',color:0x93877d,accent:0xe7a2c8,theme:'estate',indoorLabel:'residential lobby and service wing',span:1.10,galleryY:3.5}
};
export const NEW_LOCATIONS={},NEW_GROUP_LABELS={},NEW_STAGES=[];
for(const [id,s] of Object.entries(EXPANSION_SPECS)){
 const spots=[],span=s.span||1,gy=s.galleryY||3.5;
 for(let i=0;i<3;i++)for(let j=0;j<5;j++)spots.push({id:id+'-g'+i+j,group:i===0?'front':i===1?'floor':'rear',place:'floor',x:((j-2)*4.1+(i%2?.65:0))*span,y:0,z:8-i*7.2,faceY:(2-j)*.16});
 for(let i=0;i<5;i++)spots.push({id:id+'-upper'+i,group:'gallery',place:'elevated',x:(i-2)*4.3*span,y:gy,z:-13.6,faceY:(2-i)*.16});
 const pairs=[[-5.3,3.9],[4.9,-1.8],[0,-8.7]].map(([x,z],i)=>({id:id+'-pair'+i,group:'floor',x:x*span,y:0,z,faceY:0}));
 const routes=[11,4.9,-2.3,-8.8].map((z,i)=>({id:id+'-route'+i,axis:'x',z,min:-8.5*span,max:8.5*span}));
 const vantages=[-7,0,7].map((x,i)=>({name:['the west overlook','the central overlook','the east overlook'][i],cam:{x:x*span,y:15.5,z:79},look:{x:-x*.12,y:1.35,z:-4},spots:spots.map(p=>p.id),pairs:pairs.map(p=>p.id),routes:routes.map(p=>p.id)}));
 if(id==='concourse')for(const [i,v] of vantages.entries())v.name=['west parking deck','parking deck overlook','east parking deck'][i];
 NEW_LOCATIONS[id]={title:s.title,cam:{...vantages[1].cam},look:{...vantages[1].look},spots,pairs,routes,vantages};
 NEW_GROUP_LABELS[id]={front:s.label,floor:s.label,rear:'the service entrance',gallery:s.gallery,walk:'on the move'};
 NEW_STAGES.push({id:'expansion-'+id,location:id,tag:'FIELD OP',title:s.label,place:s.title,
  storyIn:'Reports place the syndicate at '+s.title+'. Keep the bystanders safe as you clear the district.',
  storyOut:'The district is secure. Follow the next lead across the city.',
  note:'Clear '+s.label+' and the '+s.gallery+'.',weathers:['clear','rain','drizzle'],
  waves:[{gunmen:4,civilians:20,contract:true,time:98,scenario:'contract'},
   {gunmen:5,civilians:16,hostage:true,captors:2,time:108,scenario:'rescue'},
   {gunmen:4,boss:true,civilians:14,time:116,scenario:'boss'}]});
}
