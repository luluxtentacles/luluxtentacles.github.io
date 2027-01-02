import * as T from 'three';
import {streetView} from './sky.js?v=sv177';
import {interior,roofTrim,displayCounter} from './facade.js?v=sv201';
import {fieldCover} from './field.js?v=sv204';

export function* buildDistrict(scene,L){
 scene.background=new T.Color(0xbfdce9);
 scene.fog=new T.FogExp2(0xc7dce4,.003);
 const data=scene.userData;
 data.fronts=L.fronts;data.renderOrchard=streetView(...L.street.points[0]);
 data.renderBay=()=>{};data.sharedCounters=[];data.upperPosts=[];
 scene.add(new T.HemisphereLight(0xfff9ee,0xc2dae9,1.7));
 const sun=new T.DirectionalLight(0xffe6be,1.9);sun.position.set(-70,90,35);scene.add(sun);
 const kinds=['bags','cases','hesco','roadblock'];
 data.fieldStart=(i,cfg)=>{
  if(L.scenes[i].exitOnly)return new T.Group();
  if(L.scenes[i].column){
   cfg.label='arcade column';cfg.cameraKind='pillar';return new T.Group();
  }
  const deck=L.crossing&&L.scenes[i].floor>0;
  const g=new T.Group(),m=fieldCover(kinds[i%4],deck?1:1.72,11.9);
  if(deck)m.position.x=-.69;
  m.position.z=2.15;g.add(m);cfg.label=['sandbags','supply cases','HESCO','roadblock'][i%4];cfg.cameraKind='barricade';return g;
 };
 data.impactCovers=L.fronts.map(h=>interior(scene,h.p,h.w,!h.y,h.scene,h.h,h.balcony));
 for(const [i,sc] of L.scenes.entries()){
  const u=sc.upper;if(!u)continue;
  data.upperPosts[i]={lanes:[new T.Vector3(u.x,u.y,u.z)],boxes:[],style:0,side:u.side};
  if(sc.partner){
   const p=sc.partner;
   data.upperPosts[i].partner={lanes:[new T.Vector3(p.x,p.y,p.z)],boxes:[],style:0,side:p.side};
  }
  if(u.roof){
   const m=roofTrim({width:1.8,height:.85});
   m.rotation.y=u.yaw;m.position.set(u.x+.43*Math.sin(u.yaw),u.y-.23,u.z+.43*Math.cos(u.yaw));scene.add(m);data.impactCovers.push(m);
  }
 }
 const shadow=new T.MeshBasicMaterial({color:0x172120,transparent:true,opacity:.21,depthWrite:false});
 for(const c of L.covers){
  if(c.natural)continue;
  const w=L.crossing&&c.y>5?1:c.shop?2.2:c.stack?1.06:1.46;
  const m=c.shop?displayCounter(w,c.scene):fieldCover(kinds[(c.slot+c.scene)%4],w,11.9);
  if(c.stack){const tier=m.clone();tier.position.y=.95;m.add(tier);m.scale.y=1.1}
  m.name="cover-"+c.scene+"-"+c.slot;
  m.position.set(c.x,c.y,c.z);m.rotation.y=c.rot;scene.add(m);data.impactCovers.push(m);
  const base=new T.Mesh(new T.PlaneGeometry(w+.17,1),shadow);
  base.rotation.x=-Math.PI/2;base.position.y=.035;m.add(base);
  if(c.shared){m.userData.sharedCounter=true;data.sharedCounters[c.scene]=m;yield;}
 }
 return {decor:[],updaters:[]};
}
