const $=id=>document.getElementById(id);
const query=new URLSearchParams(location.search);
const stations=[['09048','Orchard Road'],['09023','ION Orchard'],['40181','Newton MRT'],['03501','Marina Bay Sands'],['03031','Raffles Place'],['05049','Chinatown'],['14141','HarbourFront'],['40019','Little India'],['01541','Bugis'],['04167','City Hall'],['03011','Fullerton']];
const places=$('places'),quality=$('quality'),view=$('view'),travel=$('travel');
for(const [code,label] of stations)places.add(new Option(label,code));
let previous;
try{previous=sessionStorage.getItem('vesper-district')}catch{}
places.value=[query.get('stop'),previous,'09048'].find(v=>stations.some(([key])=>v===key));
window.vesperStop=places.value;
quality.value=query.get('q')||'';
quality.onchange=()=>{
 const url=new URL(location.href);
 if(quality.value)url.searchParams.set('q',quality.value);else url.searchParams.delete('q');
 url.searchParams.set('stop',places.value);location.assign(url);
};
$('fold').onclick=()=>{
 const closed=document.body.classList.toggle('compact');
 $('fold').textContent=closed?'+':'−';$('fold').setAttribute('aria-expanded',String(!closed));
};
document.addEventListener('pointerlockchange',()=>document.body.classList.toggle('locked',!!document.pointerLockElement));
function fail(){
 if($('boot'))$('boot').innerHTML='<b>Singapore unavailable</b><a href="../classic.html">Open Orchard 40</a>';
}
window.addEventListener('unhandledrejection',()=>{if(!window.__ready)fail()});
import('./assets/open-DUDOBUkd.js?v=sg2').catch(fail);
let focus,deadline=performance.now()+90000;
function jump(){
 const {world,fly,stream}=window.__open;
 const stop=world.stops.find(s=>s.code===places.value);
 if(!stop)return;
 const {bx:x,bz:z,heading:h}=stop;
 fly.place(x,world.groundY(x,z,0)+18,z,h+Math.PI,-.23);
 stream.ask(x,z,h);focus={x,z};deadline=performance.now()+20000;
 travel.textContent='Loading '+places.selectedOptions[0].text+'…';travel.hidden=false;
 try{sessionStorage.setItem('vesper-district',places.value)}catch{}
 const url=new URL(location.href);url.searchParams.set('stop',places.value);history.replaceState(null,'',url);
 places.blur();
}
places.onchange=jump;
$('street').onclick=()=>{
 const {world,camera}=window.__open,p=camera.position;
 const y=world.groundY(p.x,p.z,0);
 p.y=y+(p.y-y>4?1.75:25);
};
let ready=false,near=null;
const gate=document.createElement('a');
gate.style.cssText='position:fixed;bottom:16%;left:50%;transform:translateX(-50%);background:#96e0cc;color:#092f30;font-weight:650;padding:11px 16px;border-radius:7px;white-space:nowrap';
gate.hidden=true;
document.body.append(gate);
setInterval(()=>{
 if(!window.__ready){if(performance.now()>deadline)fail();return}
 const {camera,stream,quality:q,world}=window.__open,p=camera.position;
 if(!ready){ready=true;places.disabled=$('street').disabled=false}
 if(focus&&(stream.ready(focus.x,focus.z,220)||performance.now()>deadline)){travel.hidden=true;focus=null}
 $('street').textContent=p.y-world.groundY(p.x,p.z,0)>4?'Street':'Aerial';
 const stats=window.__stats||stream.stats;
 near=world.places.find(t=>t.kind==='mrt'&&['Newton','Orchard'].includes(t.name)&&Math.hypot(t.x-p.x,t.z-p.z)<95);
 const bay=Math.hypot(p.x-976,p.z-830)<105;
 gate.hidden=!(near||bay)||!!focus;
 if(bay){
  gate.href='../mission.html?section=bay';
  gate.textContent='Marina Bay · Outdoor VCOP ↵';
 }else if(near){
  gate.href='../mission.html?section='+(near.name==='Newton'?'ion':'station');
  gate.textContent='Enter '+near.name+' MRT ↵';
 }
 $('metrics').textContent=q.tier.toUpperCase()+'  ·  '+stats.ground+' ground chunks  ·  '+stats.detail+' detail tiles';
},250);
addEventListener('keydown',e=>{
 if(e.code==='Enter'&&!gate.hidden&&!e.repeat&&(document.pointerLockElement||e.target===document.body))gate.click();
});
for(const button of document.querySelectorAll('[data-key]')){
 const press=type=>window.dispatchEvent(new KeyboardEvent(type,{code:button.dataset.key}));
 button.onpointerdown=e=>{button.setPointerCapture(e.pointerId);press('keydown')};
 button.onlostpointercapture=()=>press('keyup');
}
let drag;
view.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){view.setPointerCapture(e.pointerId);drag=e}});
view.addEventListener('pointermove',e=>{
 if(!drag||drag.pointerId!==e.pointerId||!window.__ready)return;
 const {fly,camera}=window.__open,p=camera.position;
 fly.place(p.x,p.y,p.z,camera.rotation.y+(drag.clientX-e.clientX)*.005,Math.max(-1.5,Math.min(1.5,camera.rotation.x+(drag.clientY-e.clientY)*.005)));
 drag=e;
});
view.onlostpointercapture=()=>drag=null;
