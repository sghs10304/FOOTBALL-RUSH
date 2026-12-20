import {makeKit} from './kit.js';
import * as T from 'three';
const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.78,flatShading:true});
function part(parent,geo,material,x,y,z,sx,sy,sz){const m=new T.Mesh(geo,material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m;}
function pivot(parent,x,y,z){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;}
export function buildPlayer(scene,number=7){
 const root=new T.Group();scene.add(root);const body=pivot(root,0,0,0);
 const {legs,arms}=makeKit(body,number);
 const shadow=new T.Mesh(new T.CircleGeometry(.48,24),new T.MeshBasicMaterial({color:0x101c18,transparent:true,opacity:.26,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.032;scene.add(shadow);
 const ring=new T.Mesh(new T.RingGeometry(.50,.55,28),new T.MeshBasicMaterial({color:0xc5fa76,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.036;scene.add(ring);
 return {root,body,legs,arms,shadow,ring,phase:0};
}
export function animatePlayer(model,p,dt){const speed=Math.hypot(p.vx,p.vz),weight=Math.min(speed/4,1);const brake=p.brake||0;
 model.phase+=dt*speed*(p.close?2.55:1.95);
 if(p.stride&&p.touch>0&&speed>.5&&p.touch<=p.stride&&p.kick<=0){
  const phase=(1-p.touch/p.stride)*Math.PI*p.steps-p.foot*Math.PI/2;
  const error=phase-model.phase;
  model.phase+=Math.atan2(Math.sin(error),Math.cos(error))*Math.min(1,dt*21);
 }
 const wave=Math.sin(model.phase)*weight*(1-.55*brake);
 model.root.position.set(p.x,0,p.z);
 model.root.rotation.y=p.yaw;
 const blend=1-Math.exp(-dt*15);
 model.body.position.y=(Math.abs(Math.cos(model.phase))*.025*weight-.034*brake);
 model.body.rotation.x+=((.08*weight-.17*brake)-model.body.rotation.x)*blend;
 model.body.rotation.z+=(-.55*(p.turn||0)*weight-model.body.rotation.z)*blend;
 for(let i=0;i<2;i++){
  const v=wave*(i?1:-1),bend=.55*brake;
  model.legs[i].hip.rotation.x=v*.65-bend*.5;
  model.legs[i].knee.rotation.x=Math.max(0,-v)*.65+bend;
  model.arms[i].shoulder.rotation.x=-v*.52;
  model.arms[i].elbow.rotation.x=-.22-.64*weight;
 }
 if(p.kick>0){const k=Math.sin(Math.min(1,p.kick/.32)*Math.PI);model.legs[1].hip.rotation.x=-1.15*k;model.legs[1].knee.rotation.x=.45*k;}
 model.shadow.position.set(p.x,.032,p.z);model.ring.position.set(p.x,.036,p.z);
}
export function buildBall(scene,radius){const root=new T.Group();scene.add(root);
 part(root,new T.IcosahedronGeometry(radius,2),mat(0xf8fbef),0,0,0,1,1,1);
 const patches=new T.DodecahedronGeometry(1,0).attributes.position;
 const seen=new Set();for(let i=0;i<patches.count;i+=9){const a=new T.Vector3();for(let j=i;j<Math.min(i+9,patches.count);j++)a.add(new T.Vector3().fromBufferAttribute(patches,j));a.normalize();const key=[a.x,a.y,a.z].map(x=>Math.round(x*10)).join();if(seen.has(key))continue;seen.add(key);const patch=new T.Mesh(new T.CircleGeometry(radius*.27,5),mat(0x21323a));patch.position.copy(a.clone().multiplyScalar(radius*.986));patch.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),a);root.add(patch);}
 return root;
}
