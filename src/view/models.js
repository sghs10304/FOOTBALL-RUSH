import {poseRunner} from './gait.js';
import {profiles,makeKit} from './kit.js';
import * as T from 'three';
const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.78,flatShading:true});
function part(parent,geo,material,x,y,z,sx,sy,sz){const m=new T.Mesh(geo,material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m;}
function pivot(parent,x,y,z){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;}
export function buildPlayer(scene,number=7,detail=false,identity,uniform){
 const root=new T.Group();scene.add(root);const body=pivot(root,0,0,0);
 const {legs,arms,spine,neck,head}=makeKit(body,number,identity?{...profiles[identity],number:profiles[number]?.number??number}:undefined,detail,uniform);
 const shadow=new T.Mesh(new T.CircleGeometry(.48,24),new T.MeshBasicMaterial({color:0x101c18,transparent:true,opacity:.26,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.032;scene.add(shadow);
 const ring=new T.Mesh(new T.RingGeometry(.50,.55,28),new T.MeshBasicMaterial({color:0xc5fa76,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.036;scene.add(ring);
 root.traverse(o=>{if(o.isMesh)o.castShadow=true;});
 for(const leg of legs){
  leg.hip.rotation.order='ZXY';
  for(const joint of [leg.hip,leg.knee,leg.ankle])joint.stanceLeg=leg;
 }
 const joints=[body,spine,neck,head,...legs.flatMap(l=>[l.hip,l.knee,l.ankle]),...arms.flatMap(a=>[a.shoulder,a.elbow,a.wrist])];
 return {root,body,legs,arms,spine,neck,head,shadow,ring,phase:0,joints,
  previous:joints.map(j=>j.quaternion.clone()),clock:0};
}
export function animatePlayer(model,p,dt,charge=0,ball=null,event=null){
 const {joints,previous,neck,head}=model;
 model.clock+=dt;
 // Rebuild the target pose independently so additive offsets cannot accumulate.
 for(const joint of joints)joint.rotation.set(0,0,0);
 model.root.position.set(p.x,0,p.z);
 model.root.rotation.y=p.yaw;
 poseRunner(model,p,dt);
 const speed=Math.hypot(p.vx,p.vz),breath=Math.sin(model.clock*3.2+p.id)*Math.max(0,1-speed/2);
 const look=ball?Math.atan2(ball.x-p.x,ball.z-p.z)-p.yaw:0;
 neck.rotation.y=.43*Math.sin(look);
 head.rotation.y=.18*Math.sin(look);
 head.rotation.x=ball?Math.max(-.32,Math.min(.24,(1.3-ball.y)*.17))-.45*model.spine.rotation.x:0;
 model.spine.rotation.x+=.017*breath;
 for(const arm of model.arms)arm.wrist.rotation.x=.09*breath+(p.mode==='hold'?-.45:0);
 if(p.jockey||p.wallPose){
  model.body.position.y-=.045;
  for(const [i,l] of model.legs.entries()){
   l.hip.rotation.z+=(i?1:-1)*.19;l.knee.rotation.x+=.23;l.hip.rotation.x-=.12;
   model.arms[i].shoulder.rotation.z+=(i?1:-1)*(p.wallPose?-.12:.39);
  }
 }
 if(p.jump){
  model.body.position.y+=p.jump;
  model.spine.rotation.x+=p.jump*.63;
  model.arms.forEach(({shoulder},i)=>shoulder.rotation.z+=(i?1:-1)*p.jump*1.45);
  model.legs.forEach(({knee})=>knee.rotation.x+=p.jump*.9);
 }
 if(charge>0&&!p.throwIn){
  const wind=Math.min(1,charge*3);
  model.spine.rotation.y-=wind*.28;
  const foot=p.strikeFoot===-1?0:1;
  model.arms[1-foot].shoulder.rotation.z+=(foot?-1:1)*wind*.49;
  const planted=wind*Math.max(0,1-Math.hypot(p.vx,p.vz)/2);
  model.legs[foot].hip.rotation.x+=planted*.36;
  model.legs[foot].knee.rotation.x+=planted*.68;
 }
 if(p.trick){
  const {time:t,name,side,start,exit}=p.trick;
  const wave=Math.sin(Math.PI*t),swing=Math.sin(2*Math.PI*t);
  const leg=model.legs[side===1?1:0];
  if(name==='roulette'){
   model.root.rotation.y=start+(exit-start)*t-side*Math.PI*2*t;
   leg.hip.rotation.x-=.8*wave;leg.knee.rotation.x+=.7*wave;
   model.arms[0].shoulder.rotation.z-=wave;
   model.arms[1].shoulder.rotation.z+=wave;
  }else if(name==='stepover'){
   leg.hip.rotation.x-=1.16*wave;
   leg.hip.rotation.z-=side*.75*swing;leg.knee.rotation.x+=.81*wave;
  }else{
   model.spine.rotation.z+=side*.48*swing;
   model.body.position.y-=wave*.088;
   leg.hip.rotation.z+=side*wave*.58;
  }
 }
 const challenge=p.challenge||(p.followTime>0&&!p.kick?p.followTackle:null);
 if(p.jockey||challenge){
  model.body.position.y-=.07;
  model.arms[0].shoulder.rotation.z-=.5;
  model.arms[1].shoulder.rotation.z+=.5;
  if(challenge==='slide'){
   model.body.position.y-=.53;model.spine.rotation.x=-.55;
   model.legs[1].hip.rotation.x=-1.46;model.legs[1].knee.rotation.x=.1;
   model.legs[0].hip.rotation.x=-1.58;model.legs[0].knee.rotation.x=1.2;
  }else if(challenge==='stand')model.legs[1].hip.rotation.x=-.91;
  else if(challenge==='shoulder')model.spine.rotation.z=.42;
 }
 if(p.throwIn||p.followThrow>0){
  const release=p.throwMotion||0,follow=p.followThrow>0?1-p.followThrow/.24:0;
  const swing=p.throwIn?release*release:1;
  model.spine.rotation.set(-.09-.08*charge+.22*swing+.11*follow,0,0);
  model.arms.forEach(({shoulder,elbow},i)=>{
   shoulder.rotation.x=-2.78+.51*swing+.82*follow;
   shoulder.rotation.z=(i?1:-1)*(-.086+.19*follow);
   elbow.rotation.x=-.82+.62*swing;
  });
 }
 if(p.id<=2){
  const reach=p.reach;
  model.body.rotation.z=-p.dive*reach*1.08;
  model.body.position.y+=.46*reach;
  model.arms.forEach(({shoulder},i)=>shoulder.rotation.z=(i?1:-1)*(.65+reach*(i===(p.dive>0?1:0)?2.23:.16)));
  model.spine.rotation.x=.24;
  if(p.high){
   model.body.position.y+=p.high*.18;
   for(const arm of model.arms)arm.shoulder.rotation.x-=p.high*2.9;
  }
 }
 if(p.mode==='hold'||p.mode==='catch'){
  model.spine.rotation.x=.08;
  for(const {shoulder,elbow} of model.arms){
   shoulder.rotation.set(-.48,0,0);
   elbow.rotation.x=-1.16;
  }
 }
 if(p.stagger>0)model.spine.rotation.z=.39*Math.sin(p.stagger*9);
 if(p.down>0){
  const fall=Math.min(1,p.down*3,(.86-p.down)*6);
  model.body.rotation.x=1.4*fall;model.body.position.y+=.13*fall;
 }
 if(p.scoop>0){
  const turn=Math.sin(Math.PI*p.scoop/.27);
  model.spine.rotation.y+=turn*.72;
  model.legs[1].hip.rotation.z+=turn*.56;
  model.legs[1].hip.rotation.x-=turn*.81;
 }
 if(p.kick>0&&p.strike!=='overhead')model.root.rotation.y+=Math.atan2(Math.sin(p.kickDir-p.yaw),Math.cos(p.kickDir-p.yaw))*Math.min(1,p.kick/.22);
 // Align the striking boot with the recorded contact rather than chasing the departing ball.
 if(event?.id===p.id&&p.kick>.255&&!event.header&&event.y<.6){
  const leg=model.legs[p.strikeFoot===-1?0:1];
  const distance=Math.hypot(event.x-p.x,event.z-p.z);
  const reach=Math.min(.94,Math.max(.05,distance-.19));
  const weight=Math.min(1,(p.kick-.255)/.07);
  leg.hip.rotation.x+=(-Math.asin(reach)-leg.hip.rotation.x)*weight;
  leg.knee.rotation.x+=(.12-leg.knee.rotation.x)*weight;
  leg.ankle.rotation.x=-leg.hip.rotation.x-leg.knee.rotation.x;
 }
 if(p.result){
  const win=p.result>0;
  model.spine.rotation.x=win?-.14:.33;neck.rotation.x=win?-.22:.46;
  for(const [i,a] of model.arms.entries()){
   a.shoulder.rotation.z=(i?1:-1)*(win?2.54+.28*Math.sin(model.clock*7+i):.28);
   a.elbow.rotation.x=win?-.75:-.2;
  }
 }
 const sharp=p.kick>0||p.jump||p.challenge||p.trick||p.dive;
 const alpha=1-Math.exp(-Math.max(0,dt)*(sharp?48:speed>4?36:21));
 for(let i=0;i<joints.length;i++){
  const q=joints[i].quaternion;
  if(model.posed&&!joints[i].stanceLeg?.fixed)q.slerp(previous[i],1-alpha);
  previous[i].copy(q);
 }
 model.posed=true;
 model.shadow.position.set(p.x,.032,p.z);model.ring.position.set(p.x,.036,p.z);
}
export function buildBall(scene,radius){const root=new T.Group();scene.add(root);
 part(root,new T.IcosahedronGeometry(radius,2),mat(0xf8fbef),0,0,0,1,1,1);
 const patches=new T.DodecahedronGeometry(1,0).attributes.position;
 const seen=new Set();for(let i=0;i<patches.count;i+=9){const a=new T.Vector3();for(let j=i;j<Math.min(i+9,patches.count);j++)a.add(new T.Vector3().fromBufferAttribute(patches,j));a.normalize();const key=[a.x,a.y,a.z].map(x=>Math.round(x*10)).join();if(seen.has(key))continue;seen.add(key);const patch=new T.Mesh(new T.CircleGeometry(radius*.27,5),mat(0x21323a));patch.position.copy(a.clone().multiplyScalar(radius*.986));patch.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),a);root.add(patch);}
 return root;
}
