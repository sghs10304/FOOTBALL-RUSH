import * as T from 'three';
import {FIELD} from '../core/config.js';
const material=(color)=>new T.MeshLambertMaterial({color});
const basic=(color)=>new T.MeshBasicMaterial({color});
const boxGeo=new T.BoxGeometry(1,1,1);
function box(parent,mat,x,y,z,w,h,d){const m=new T.Mesh(boxGeo,mat);m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;}
function lines(parent,coords,color=0xf4f9ef){const geometry=new T.BufferGeometry().setFromPoints(coords.map(([x,z])=>new T.Vector3(x,.027,z)));const line=new T.Line(geometry,new T.LineBasicMaterial({color}));parent.add(line);}
function rect(parent,x1,z1,x2,z2){lines(parent,[[x1,z1],[x2,z1],[x2,z2],[x1,z2],[x1,z1]]);}
function circle(parent,x,z,r){const c=[];for(let i=0;i<=64;i++){const a=i/64*Math.PI*2;c.push([x+Math.sin(a)*r,z+Math.cos(a)*r]);}lines(parent,c);}
export function buildArena(scene){
 night(scene);const w=FIELD.width,l=FIELD.length,hw=w/2,hl=l/2,stadium=new T.Group();scene.add(stadium);
 const nets=[],mapGrass=grass();const ground=material(0x142b2c),wall=material(0x0a1330),trim=material(0x46616a),seat=material(0x222750),neon=basic(0x42faff);
 box(stadium,ground,0,-.22,0,w+14,.4,l+14);
 const pitch=new T.Mesh(new T.PlaneGeometry(w,l),new T.MeshLambertMaterial({map:mapGrass}));
 pitch.rotation.x=-Math.PI/2;pitch.receiveShadow=true;stadium.add(pitch);
 const fans=terraces(stadium),full=fans.count;
 rect(stadium,-hw,-hl,hw,hl);lines(stadium,[[-hw,0],[hw,0]]);circle(stadium,0,0,5);circle(stadium,0,0,.11);
 for(const s of [-1,1]){
  rect(stadium,-10,s*hl,10,s*(hl-11));rect(stadium,-5,s*hl,5,s*(hl-4));circle(stadium,0,s*(hl-7),.11);
  const z=s*hl,back=z+s*FIELD.goalDepth,goalMat=material(0xf5fff6);
  for(const x of [-FIELD.goalWidth/2,FIELD.goalWidth/2]){box(stadium,goalMat,x,FIELD.goalHeight/2,z,.12,FIELD.goalHeight,.12);box(stadium,goalMat,x,.06,(z+back)/2,.10,.12,FIELD.goalDepth);box(stadium,goalMat,x,FIELD.goalHeight/2,back,.07,FIELD.goalHeight,.07);}
  box(stadium,goalMat,0,FIELD.goalHeight,z,FIELD.goalWidth,.12,.12);box(stadium,goalMat,0,FIELD.goalHeight,back,FIELD.goalWidth,.08,.08);
  const net=[];for(let i=0;i<=18;i++){let x=-FIELD.goalWidth/2+i*FIELD.goalWidth/18;net.push(x,0,back,x,FIELD.goalHeight,back,x,FIELD.goalHeight,back,x,FIELD.goalHeight,z);}for(let i=0;i<=7;i++){let y=i*FIELD.goalHeight/7;net.push(-FIELD.goalWidth/2,y,back,FIELD.goalWidth/2,y,back);for(const x of [-FIELD.goalWidth/2,FIELD.goalWidth/2])net.push(x,y,z,x,y,back);}
  const ng=new T.BufferGeometry();ng.setAttribute('position',new T.Float32BufferAttribute(net,3));nets.push({s,back,attr:ng.attributes.position});stadium.add(new T.LineSegments(ng,new T.LineBasicMaterial({color:0xe4f3fa,transparent:true,opacity:.65})));
  box(stadium,wall,0,.8,s*(hl+5),w+12,1.6,.5);
  for(let row=0;row<5;row++)box(stadium,row%2?seat:wall,0,.5+row*.54,s*(hl+5.8+row*.70),w+12,1+row*1.08,.68);
  box(stadium,neon,0,1.67,s*(hl+4.72),w+12,.07,.05);
 }
 for(const side of [-1]){
  box(stadium,wall,side*(hw+2.1),.75,0,.6,1.5,l+8);
  box(stadium,neon,side*(hw+1.77),1.54,0,.07,.06,l+8);
  for(let row=0;row<6;row++)box(stadium,row%2?seat:wall,side*(hw+3.3+row*.83),.5+row*.45,0,.8,1+row*.9,l+9);
  for(const z of [-hl*.75,0,hl*.75]){
   box(stadium,trim,side*(hw+8.2),4.7,z,.28,9.4,.28);
   box(stadium,wall,side*(hw+8.2),9.4,z,1.2,.65,3.3);
   box(stadium,basic(0xd9f7e5),side*(hw+7.56),9.4,z,.09,.38,2.9);
  }
 }
 const sign=document.createElement('canvas');sign.width=2048;sign.height=64;
 const c=sign.getContext('2d');
 c.fillStyle='#091432';c.fillRect(0,0,2048,64);
 c.font='italic 900 43px sans-serif';c.textAlign='center';
 for(let i=0;i<8;i++){
  c.fillStyle=i%2?'#42faff':'#cbff65';
  c.fillText(i%2?'NIGHT LEAGUE':'FOOTBALL RUSH',128+i*256,48,210);
 }
 const map=new T.CanvasTexture(sign);map.colorSpace=T.SRGBColorSpace;
 const ribbon=new T.Mesh(new T.PlaneGeometry(l+8,1.3),new T.MeshBasicMaterial({map}));
 ribbon.position.set(-hw-1.78,.77,0);ribbon.rotation.y=Math.PI/2;stadium.add(ribbon);
 // Stands, turf and goal bars never move. Submit each material in one batch.
 const batches=new Map();
 for(const part of stadium.children){
  if(part.geometry!==boxGeo)continue;
  if(!batches.has(part.material))batches.set(part.material,[]);
  batches.get(part.material).push(part);
 }
 for(const [mat,parts] of batches){
  if(parts.length<2)continue;
  const group=new T.InstancedMesh(boxGeo,mat,parts.length);
  parts.forEach((part,i)=>{part.updateMatrix();group.setMatrixAt(i,part.matrix);stadium.remove(part);});
  group.castShadow=mat.color.getHex()===0xf5fff6;stadium.add(group);
 }
 let shaking=false;
 return (s,mode)=>{
  const goal=s.match?.phase==='goal';
  fans.count=mode==='low'?Math.floor(full*.5):full;
  fans.position.y=goal ? .23+.2*Math.sin(s.tick*.42):mode==='low'?0:.035*Math.sin(s.tick*.09);
  if(!goal&&!shaking)return;
  for(const {s:side,back,attr} of nets){
   const hit=goal&&side===Math.sign(s.ball.z);
   const t=(s.tick-(s.match?.goalLog.at(-1)?.tick??s.tick))/60;
   const push=hit?side*.46*Math.sin(t*19)*Math.exp(-3*t):0;
   for(let i=0;i<attr.count;i++)if(Math.abs(attr.getZ(i))>hl+1)
    attr.setZ(i,back+push*Math.cos(attr.getX(i)*.42));
   attr.needsUpdate=true;
  }
  shaking=goal;
 };
}

// Bake the skyline once. Hundreds of lit windows cost three wall draws.
function night(scene){
 const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=512;
 const c=canvas.getContext('2d'),sky=c.createLinearGradient(0,0,0,512);
 sky.addColorStop(0,'#0a1439');sky.addColorStop(.58,'#343384');sky.addColorStop(1,'#fd578d');
 c.fillStyle=sky;c.fillRect(0,0,2048,512);
 let seed=27;
 const random=()=>((seed=seed*16807%2147483647)/2147483647);
 for(let layer=0;layer<2;layer++){
  for(let x=0;x<2048;){
   const w=24+Math.floor(random()*59),y=Math.round(140+random()*191+layer*80);
   const neon=['#ff54ac','#23deff','#9d88ff','#ffcb80'][Math.floor(random()*4)];
   c.fillStyle=layer?'#0a1635':'#1c275b';c.fillRect(x,y,w,512-y);
   if(random()<.45){c.fillRect(x+w*.28,y-13,w*.42,14);c.fillRect(x+w*.5,y-44,2,44);}
   c.fillStyle=neon;c.fillRect(x,y,w,2);
   if(random()<.32)c.fillRect(x+1,y,3,512-y);
   for(let j=y+8;j<512;j+=9)for(let i=x+7;i<x+w-5;i+=8){
    if(random()<.55)continue;
    c.fillStyle=random()<.28?neon:'#87b9ef';c.globalAlpha=random()*.65+.3;c.fillRect(i,j,4,4);
   }
   c.globalAlpha=1;x+=w+Math.floor(random()*6);
  }
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 const mat=new T.MeshBasicMaterial({map,side:T.DoubleSide}),geo=new T.PlaneGeometry(112,17);
 for(const [x,z,angle] of [[-33,0,Math.PI/2],[0,40,0],[0,-40,0]]){
  const m=new T.Mesh(geo,mat);m.rotation.y=angle;m.position.set(x,8.4,z);scene.add(m);
 }
 const glow=document.createElement('canvas');glow.width=glow.height=128;
 const ctx=glow.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64);
 g.addColorStop(0,'#fff');g.addColorStop(.26,'#8bdaff66');g.addColorStop(1,'#448aff00');
 ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
 const light=new T.SpriteMaterial({map:new T.CanvasTexture(glow),blending:T.AdditiveBlending,depthWrite:false});
 for(const z of [-21,0,21]){
  const halo=new T.Sprite(light);halo.position.set(-24.4,9.4,z);halo.scale.set(10,6,1);scene.add(halo);
 }
}

// Bake grass grain, edge falloff and the fixed goal shadows into one surface.
function grass(){
 const tile=document.createElement('canvas');tile.width=1024;tile.height=1536;
 const c=tile.getContext('2d');
 for(let row=0;row<12;row++){
  c.fillStyle=row%2?'#26794c':'#206d46';c.fillRect(0,row*128,1024,128);
 }
 const data=c.getImageData(0,0,1024,1536);
 for(let i=0;i<data.data.length;i+=4){
  const grain=(Math.random()-.5)*23;
  for(let j=0;j<3;j++)data.data[i+j]+=grain;
 }
 c.putImageData(data,0,0);
 const g=c.createRadialGradient(512,768,110,512,768,900);
 g.addColorStop(0,'#daffad0c');g.addColorStop(1,'#001a26a0');c.fillStyle=g;c.fillRect(0,0,1024,1536);
 for(const y of [0,1536]){
  c.strokeStyle='#0b241f80';c.lineWidth=4;c.beginPath();
  c.moveTo(402,y);c.lineTo(452,y+48);c.lineTo(672,y+48);c.lineTo(622,y);c.stroke();
 }
 const map=new T.CanvasTexture(tile);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 return map;
}
function terraces(stadium){
 // One cutout per fan, two triangles, no transparent sorting.
 const atlas=document.createElement('canvas');atlas.width=48;atlas.height=80;
 const c=atlas.getContext('2d'),shade=c.createLinearGradient(0,28,0,80);
 shade.addColorStop(0,'#ffffff');shade.addColorStop(1,'#242739');
 c.fillStyle='#e0cab9';c.beginPath();c.ellipse(24,16,11,14,0,0,7);c.fill();
 c.fillStyle='#41394a';c.beginPath();c.arc(24,13,12,Math.PI,2*Math.PI);c.fill();
 c.fillStyle=shade;c.beginPath();c.roundRect(2,28,44,62,12);c.fill();
 const map=new T.CanvasTexture(atlas);map.colorSpace=T.SRGBColorSpace;
 const mesh=new T.InstancedMesh(new T.PlaneGeometry(.53,.92),new T.MeshBasicMaterial({map,alphaTest:.36,side:T.DoubleSide}),2200);
 const dummy=new T.Object3D(),color=new T.Color();
 let n=0;
 for(let row=0;row<6;row++)for(let i=-55;i<56;i++){
  if(Math.abs(i)%26<2)continue;
  for(const end of [0,-1,1]){
   if(end&&(row===5||Math.abs(i)>38))continue;
   const x=i*.57+(row%2)*.24;
   dummy.position.set(end?x:-20.3-row*.83,1.39+row*(end?1.08:.9)+Math.random()*.22,end?end*(33.8+row*.7):x);
   dummy.rotation.y=end?0:Math.PI/2;dummy.scale.y=.9+Math.random()*.21;dummy.updateMatrix();
   mesh.setMatrixAt(n,dummy.matrix);
   mesh.setColorAt(n++,color.setHex([0x28324b,0x51629c,0x176a71,0x97adbc,0x9b415a,0x222541][Math.floor(Math.random()*6)]));
  }
 }
 mesh.count=n;stadium.add(mesh);
 return mesh;
}
