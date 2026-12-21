import {poseRunner} from './gait.js';
import {profiles,makeKit} from './kit.js';
import * as T from 'three';
const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.78,flatShading:true});
function part(parent,geo,material,x,y,z,sx,sy,sz){const m=new T.Mesh(geo,material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m;}
function pivot(parent,x,y,z){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;}
export function buildPlayer(scene,number=7,detail=false,identity){
 const root=new T.Group();scene.add(root);const body=pivot(root,0,0,0);
 const {legs,arms,spine}=makeKit(body,number,identity?{...profiles[identity],number:profiles[number]?.number??number}:undefined,detail);
 const shadow=new T.Mesh(new T.CircleGeometry(.48,24),new T.MeshBasicMaterial({color:0x101c18,transparent:true,opacity:.26,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.032;scene.add(shadow);
 const ring=new T.Mesh(new T.RingGeometry(.50,.55,28),new T.MeshBasicMaterial({color:0xc5fa76,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.036;scene.add(ring);
 return {root,body,legs,arms,spine,shadow,ring,phase:0};
}
export function animatePlayer(model,p,dt,charge=0){
 model.root.position.set(p.x,0,p.z);
 model.root.rotation.y=p.yaw;
 poseRunner(model,p,dt);
 if(p.jump){
  model.body.position.y+=p.jump;
  model.spine.rotation.x+=p.jump*.63;
  model.arms.forEach(({shoulder},i)=>shoulder.rotation.z+=(i?1:-1)*p.jump*1.45);
  model.legs.forEach(({knee})=>knee.rotation.x+=p.jump*.9);
 }
 if(charge>0&&!p.throwIn){
  const wind=Math.min(1,charge*3);
  model.spine.rotation.y-=wind*.28;
  model.arms[0].shoulder.rotation.z-=wind*.49;
  const planted=wind*Math.max(0,1-Math.hypot(p.vx,p.vz)/2);
  model.legs[1].hip.rotation.x+=planted*.36;
  model.legs[1].knee.rotation.x+=planted*.68;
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
  if(p.id<=2&&p.hold>0){
  model.arms.forEach(({shoulder,elbow},i)=>{shoulder.rotation.x=-.62;shoulder.rotation.z=(i?1:-1)*.12;elbow.rotation.x=-1.25;});
 }else if(p.id<=2){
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
 if(p.scoop>0){
  const turn=Math.sin(Math.PI*p.scoop/.27);
  model.spine.rotation.y+=turn*.72;
  model.legs[1].hip.rotation.z+=turn*.56;
  model.legs[1].hip.rotation.x-=turn*.81;
 }
 if(p.kick>0)model.root.rotation.y+=Math.atan2(Math.sin(p.kickDir-p.yaw),Math.cos(p.kickDir-p.yaw))*Math.min(1,p.kick/.22);
 model.shadow.position.set(p.x,.032,p.z);model.ring.position.set(p.x,.036,p.z);
}
export function disposePlayer(scene,{root,shadow,ring}){
 for(const object of [root,shadow,ring]){
  scene.remove(object);
  object.traverse(m=>{
   m.geometry?.dispose();
   // Kit meshes share one material. Face, shadow and ring materials are per player.
   if(m.material&&!m.material.vertexColors){m.material.map?.dispose();m.material.dispose();}
  });
 }
}
export function buildBall(scene,radius){const root=new T.Group();scene.add(root);
 part(root,new T.IcosahedronGeometry(radius,2),mat(0xf8fbef),0,0,0,1,1,1);
 const patches=new T.DodecahedronGeometry(1,0).attributes.position;
 const seen=new Set(),spots=[];for(let i=0;i<patches.count;i+=9){const a=new T.Vector3();for(let j=i;j<Math.min(i+9,patches.count);j++)a.add(new T.Vector3().fromBufferAttribute(patches,j));a.normalize();const key=[a.x,a.y,a.z].map(x=>Math.round(x*10)).join();if(seen.has(key))continue;seen.add(key);const spot=new T.CircleGeometry(radius*.27,5).toNonIndexed();spot.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),a));const at=a.clone().multiplyScalar(radius*.986);spot.translate(at.x,at.y,at.z);spots.push(spot);}
 // All patches share one draw call.
 const merged=new T.BufferGeometry();
 for(const name of ['position','normal'])merged.setAttribute(name,new T.Float32BufferAttribute(spots.flatMap(g=>[...g.attributes[name].array]),3));
 spots.forEach(g=>g.dispose());root.add(new T.Mesh(merged,mat(0x21323a)));
 return root;
}
