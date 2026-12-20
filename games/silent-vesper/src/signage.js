// Diegetic identity system. Original storefronts have logos, type hierarchy,
// color fields, and supporting copy rather than identical glowing labels.
const identities={
 ARCADE:['PIXEL//9','GAME LOUNGE'],HOTEL:['SABLE HOUSE','HOTEL & RESIDENCES'],RAMEN:['MISO RUSH','NOODLE BAR'], '24H':['LUMEN MART','OPEN ALL HOURS'],
 PAWN:['SECOND SHIFT','TRADE • REPAIR'],CLUB:['AFTERIMAGE','MUSIC & COCKTAILS'],NEON:['KITE SYSTEMS','ELECTRONICS'],TAXI:['ORBIT','CITY TRANSPORT'],
 NIGHT:['NIGHT JAR','ESPRESSO BAR'],VESPER:['VESPER WORKS','COMMERCIAL SERVICES'],OFFICE:['MERIDIAN','BUSINESS CENTRE'],
 MALL:['HALCYON GALLERIA','SHOPS • DINING'],GALLERY:['SAITO','ART & DESIGN'],RECEPTION:['MERIDIAN','RECEPTION / VISITORS'],DIRECTORY:['FLOOR GUIDE','01 / 02 / 03'],
 'GUEST ROOMS':['SABLE HOUSE','GUEST SUITES'],SUITE:['SABLE HOUSE','PRIVATE SUITES'],SERVICE:['ACCESS','AUTHORIZED PERSONNEL'],
 'STAIR ACCESS':['EXIT ↘','STAIRWELL'], 'ROOF ACCESS':['ACCESS ↑','ROOF / PLANT'], 'P  B1':['P  B1','PARKING / GARAGE'],
};
export function signIdentity(text){
 const word=String(text).toUpperCase();
 if(identities[word])return identities[word];
 if(/MALL|ATRIUM|SHOP/.test(word))return identities.MALL;
 if(/OFFICE|NETWORK|SERVER/.test(word))return identities.OFFICE;
 if(/STAIR|CORRIDOR|ACCESS|DOOR/.test(word))return ['↗  '+word.slice(0,18),'WAYFINDING'];
 if(/PARK/.test(word))return identities['P  B1'];
 if(/SUBWAY|LINE|PLATFORM/.test(word))return ['M  CENTRAL','LINE 02 / METRO'];
 return [word.slice(0,22),'VESPER DISTRICT'];
}
export function paintSign(g,w,h,text,color='#80cbd6'){
 const [name,detail]=signIdentity(text),seed=[...name].reduce((n,c)=>n+c.charCodeAt(0),0),style=seed%3;
 g.clearRect(0,0,w,h);
 const bg=style===0?'#11252d':style===1?'#25202b':'#e3dcd0',light=style!==2;
 g.fillStyle=bg;g.fillRect(0,0,w,h);
 g.fillStyle=color;g.fillRect(0,0,w*.025,h);g.fillRect(w*.025,h*.94,w*.975,h*.06);
 const x=w*.13,y=h*.5,r=h*.26;
 g.save();g.translate(x,y);g.strokeStyle=color;g.fillStyle=color;g.lineWidth=h*.055;
 if(style===0){g.rotate(Math.PI/4);g.strokeRect(-r*.61,-r*.61,r*1.22,r*1.22);g.fillRect(-r*.3,-r*.3,r*.6,r*.6);}
 else if(style===1){g.beginPath();g.arc(0,0,r*.85,0,2*Math.PI);g.stroke();g.beginPath();g.moveTo(-r,r*.4);g.lineTo(0,-r*.85);g.lineTo(r,r*.4);g.stroke();}
 else{for(let i=0;i<3;i++)g.fillRect(-r*.8+i*r*.6,-r*.77,r*.36,r*1.54);}
 g.restore();
 g.fillStyle=light?'#f5f4ef':'#1b2a30';g.textAlign='left';g.textBaseline='middle';g.font='800 '+Math.round(h*.36)+'px Arial, sans-serif';g.fillText(name,w*.235,h*.40,w*.735);
 g.fillStyle=light?color:'#41575d';g.font='600 '+Math.round(h*.17)+'px Arial, sans-serif';g.fillText(detail,w*.24,h*.76,w*.70);
}
