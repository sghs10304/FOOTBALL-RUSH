import * as T from 'three';
const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.78,flatShading:true});
const box=new T.BoxGeometry(1,1,1),sphere=new T.SphereGeometry(1,12,8),cylinder=new T.CylinderGeometry(.5,.5,1,10);
function part(parent,geo,material,x,y,z,sx,sy,sz){const m=new T.Mesh(geo,material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m;}
function pivot(parent,x,y,z){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;}
function jerseyNumber(number){const c=document.createElement('canvas');c.width=64;c.height=64;const ctx=c.getContext('2d');ctx.fillStyle='#15bca2';ctx.fillRect(0,0,64,64);ctx.fillStyle='#effff5';ctx.font='bold 49px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(number),32,34);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;}
export function buildPlayer(scene,number=7){
 const root=new T.Group();scene.add(root);const body=pivot(root,0,0,0);
 const skin=mat(0xc99267),shirt=mat(0x14b9a1),dark=mat(0x142b38),accent=mat(0xd3fc8a),hair=mat(0x252329),boot=mat(0xf2f6e7);
 const torso=part(body,new T.CylinderGeometry(.32,.24,.60,8),shirt,0,1.18,0,1,.98,.76);
 part(body,box,dark,0,.84,0,.48,.23,.31);part(body,cylinder,skin,0,1.52,0,.16,.14,.16);
 part(body,sphere,skin,0,1.72,0,.20,.245,.20);part(body,sphere,hair,0,1.82,-.025,.205,.155,.205);
 part(body,box,accent,0,1.43,0,.35,.05,.24);
 const plaque=new T.Mesh(new T.PlaneGeometry(.35,.35),new T.MeshBasicMaterial({map:jerseyNumber(number)}));plaque.position.set(0,1.24,-.226);plaque.rotation.y=Math.PI;body.add(plaque);
 const legs=[],arms=[];
 for(const side of [-1,1]){
  const hip=pivot(body,side*.135,.78,0),knee=pivot(hip,0,-.36,0);
  part(hip,cylinder,dark,0,-.15,0,.23,.32,.24);
  part(knee,cylinder,skin,0,-.095,0,.15,.19,.15);part(knee,cylinder,accent,0,-.235,0,.17,.16,.17);part(knee,box,boot,0,-.33,.07,.18,.115,.32);
  legs.push({hip,knee});
  const shoulder=pivot(body,side*.33,1.40,0),elbow=pivot(shoulder,0,-.24,0);
  part(shoulder,cylinder,shirt,0,-.10,0,.22,.24,.22);part(elbow,cylinder,skin,0,-.13,0,.15,.26,.15);part(elbow,sphere,skin,0,-.28,0,.085,.09,.085);
  shoulder.rotation.z=side*.1;arms.push({shoulder,elbow});
 }
 const shadow=new T.Mesh(new T.CircleGeometry(.48,24),new T.MeshBasicMaterial({color:0x101c18,transparent:true,opacity:.26,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.032;scene.add(shadow);
 const ring=new T.Mesh(new T.RingGeometry(.50,.55,28),new T.MeshBasicMaterial({color:0xc5fa76,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.036;scene.add(ring);
 return {root,body,legs,arms,shadow,ring,phase:0};
}
export function animatePlayer(model,p,dt){const speed=Math.hypot(p.vx,p.vz),weight=Math.min(speed/4,1);model.phase+=dt*(4+speed*.7);const wave=Math.sin(model.phase)*weight;
 model.root.position.set(p.x,0,p.z);const angle=Math.atan2(Math.sin(p.yaw-model.root.rotation.y),Math.cos(p.yaw-model.root.rotation.y));model.root.rotation.y+=angle*Math.min(1,dt*18);
 model.body.position.y=Math.abs(Math.cos(model.phase))*.035*weight;model.body.rotation.x=-.10*weight;
 for(let i=0;i<2;i++){const v=wave*(i?1:-1);model.legs[i].hip.rotation.x=v*.65;model.legs[i].knee.rotation.x=Math.max(0,-v)*.65;model.arms[i].shoulder.rotation.x=-v*.52;model.arms[i].elbow.rotation.x=-.22;}
 if(p.kick>0){const k=Math.sin(Math.min(1,p.kick/.32)*Math.PI);model.legs[1].hip.rotation.x=-1.15*k;model.legs[1].knee.rotation.x=.45*k;}
 model.shadow.position.set(p.x,.032,p.z);model.ring.position.set(p.x,.036,p.z);
}
export function buildBall(scene,radius){const root=new T.Group();scene.add(root);
 part(root,new T.IcosahedronGeometry(radius,2),mat(0xf8fbef),0,0,0,1,1,1);
 const patches=new T.DodecahedronGeometry(1,0).attributes.position;
 const seen=new Set();for(let i=0;i<patches.count;i+=9){const a=new T.Vector3();for(let j=i;j<Math.min(i+9,patches.count);j++)a.add(new T.Vector3().fromBufferAttribute(patches,j));a.normalize();const key=[a.x,a.y,a.z].map(x=>Math.round(x*10)).join();if(seen.has(key))continue;seen.add(key);const patch=new T.Mesh(new T.CircleGeometry(radius*.27,5),mat(0x21323a));patch.position.copy(a.clone().multiplyScalar(radius*.986));patch.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),a);root.add(patch);}
 return root;
}
