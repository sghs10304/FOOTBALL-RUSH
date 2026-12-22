import * as T from 'three';
import {crestURL} from '../editor.js';

// One seamless UV shell, shared across players. Shape differences come from
// the same spine and body scale as the original coloured kit.
const shells=new Map(),shirts=new Map();
const sections=[
 [974,172,115],[1000,174,116],[1021,162,110],[1045,169,113],[1120,153,104],
 [1210,160,108],[1325,202,127],[1390,214,128],[1450,207,104],[1480,173,88],
 [1492,128,96],[1511,102,91],[1518,83,82]
];
function shell(detail){
 if(shells.has(detail))return shells.get(detail);
 const pos=[],uv=[],faces=[],n=detail?36:16;
 for(const [r,[h,w,d]] of sections.entries())for(let i=0;i<=n;i++){
  const theta=Math.PI*2*i/n-Math.PI/2;
  pos.push(w*Math.sin(theta)*.001,h*.001,d*Math.cos(theta)*.001);
  uv.push(i/n,(h-974)/544);
  if(i&&r){
   const k=r*(n+1)+i;
   faces.push(k-n-2,k-n-1,k,k-n-2,k,k-1);
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.setIndex(faces);geo.computeVertexNormals();geo.userData.shared=true;
 shells.set(detail,geo);
 return geo;
}

export function renderPattern(ctx,kit,size=256){
 ctx.save();
 ctx.scale(size/256,size/256);
 ctx.beginPath();ctx.rect(0,0,256,256);ctx.clip();
 ctx.fillStyle=kit.shirt;ctx.fillRect(0,0,256,256);
 ctx.fillStyle=ctx.strokeStyle=kit.accent;
 const box=(...args)=>ctx.fillRect(...args);
 const path=(...xy)=>{
  ctx.beginPath();
  for(let i=0;i<xy.length;i+=2)ctx.lineTo(xy[i],xy[i+1]);
  ctx.fill();
 };
 switch(kit.pattern){
  case 1:for(let x=15;x<256;x+=50)box(x,0,26,256);break;
  case 2:for(let y=20;y<256;y+=53)box(0,y,256,24);break;
  case 3:box(128,0,128,256);break;
  case 4:path(15,0,65,0,246,256,196,256);break;
  case 5:for(let x=0;x<8;x++)for(let y=x%2;y<8;y+=2)box(x*32,y*32,32,32);break;
  case 6:path(0,0,128,80,256,0,256,48,128,128,0,48);break;
  case 7:box(97,0,62,256);box(90,0,3,256);box(163,0,3,256);break;
  case 8:path(0,0,256,0,256,110,190,38,66,38,0,110);break;
  case 9:for(let x=7;x<256;x+=15)box(x,0,2,256);break;
  case 10:{
   const grad=ctx.createLinearGradient(0,36,0,227);
   grad.addColorStop(0,kit.shirt);grad.addColorStop(1,kit.accent);
   ctx.fillStyle=grad;box(0,0,256,256);break;
  }
  case 11:
   for(let x=0;x<=256;x+=32)for(let y=0;y<=288;y+=48)path(x-16,y,x,y-24,x+16,y,x,y+24);
   break;
  case 12:
   ctx.lineWidth=10;
   for(let y=0;y<=270;y+=26){
    ctx.beginPath();for(let x=0;x<=256;x+=2)ctx.lineTo(x,y+11*Math.sin((x+y*.32)/28));ctx.stroke();
   }
   break;
  case 13:box(143,0,32,256);box(0,86,256,29);break;
  case 14:
   ctx.lineWidth=13;
   for(let y=-32;y<270;y+=32){
    ctx.beginPath();for(let i=0;i<=8;i++)ctx.lineTo(i*32,y+17*(i%2));ctx.stroke();
   }break;
  case 15:
   for(let j=0;j<18;j++)for(let i=0;i<16;i++){
    ctx.beginPath();ctx.arc(16*i+(j%2?8:0),16*j,j*.32+.5,0,Math.PI*2);ctx.fill();
   }break;
 }
 ctx.restore();
}

function shirtMaterial(uniform){
 const {kit,crest,number,name}=uniform;
 const key=JSON.stringify([kit,crest,number,name]);
 if(shirts.has(key)){
  const hit=shirts.get(key);shirts.delete(key);shirts.set(key,hit);return hit;
 }
 const atlas=document.createElement('canvas');atlas.width=512;atlas.height=256;
 const ctx=atlas.getContext('2d');
 renderPattern(ctx,kit);
 ctx.save();ctx.translate(256,0);renderPattern(ctx,kit);ctx.restore();
 ctx.fillStyle=kit.collar;ctx.fillRect(0,0,512,13);
 ctx.fillStyle=kit.accent;ctx.fillRect(0,13,512,3);
 ctx.fillRect(0,237,512,3);
 ctx.fillStyle=kit.collar;ctx.fillRect(0,242,512,14);
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
 function print(text,x,y,color,size,width){
  ctx.font='900 '+size+'px Arial,sans-serif';
  ctx.lineWidth=Math.max(2,size*.055);
  ctx.strokeStyle=new T.Color(color).getHSL({}).l>.53?'#07142d':'#f6fffd';
  ctx.fillStyle=color;ctx.strokeText(text,x,y,width);ctx.fillText(text,x,y,width);
 }
 if(kit.sponsor)print(kit.sponsor,128,124,kit.number,24,126);
 print(String(name||'RUSH').toUpperCase(),384,48,kit.name,20,119);
 print(String(number??10),384,130,kit.number,139,124);
 ctx.fillStyle=kit.number;
 for(let i=0;i<3;i++)ctx.fillRect(87+6*i,68-3*i,4,6+3*i);
 const map=new T.CanvasTexture(atlas);
 map.colorSpace=T.SRGBColorSpace;
 const mat=new T.MeshLambertMaterial({map});
 mat.userData.shared=true;
 if(crest){
  const badge=new Image();
  badge.onload=()=>{
   ctx.drawImage(badge,143,51,36,38);map.needsUpdate=true;
   mat.dispatchEvent({type:'badge'});
  };
  badge.src=crestURL(crest);
 }
 shirts.set(key,mat);
 if(shirts.size>24){
  const [old,asset]=shirts.entries().next().value;
  shirts.delete(old);asset.map.dispose();asset.dispose();
 }
 return mat;
}
export function dress(chest,detail,uniform){
 const mesh=new T.Mesh(shell(detail),shirtMaterial(uniform));
 mesh.userData.jersey=true;
 chest.add(mesh);
}

// Preview edits recolour only the affected attributes. Preserve the rig,
// orbit angle and WebGL context throughout the editing session.
export function previewKit(container,kit,crest){
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
 const canvas=renderer.domElement;
 canvas.style.cssText='display:block;width:100%;height:100%;cursor:grab;touch-action:none;background:radial-gradient(ellipse at 50% 91%,#48d6c530,transparent 45%)';
 canvas.tabIndex=0;canvas.setAttribute("aria-busy","true");canvas.setAttribute('aria-label','유니폼 360도 미리보기 · 좌우 방향키로 회전');
 container.append(canvas);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(29,1,.01,20);
 const key=new T.DirectionalLight(0xfff9e9,2.14),rim=new T.DirectionalLight(0x67efe4,2);
 key.position.set(3,5,5);rim.position.set(-2,3,-4);
 scene.add(new T.HemisphereLight(0xffffff,0x888caa,1.92),key,rim);
 let angle=-.15,origin,lastW,lastH,frame=0,gone=false,model,garment;
 const uniform={kit,crest,name:'MBAPPÉ',number:10};
 function draw(){
  frame=0;
  if(!model||gone)return;
  const w=container.clientWidth,h=container.clientHeight;
  if(!w||!h)return;
  if(w!==lastW||h!==lastH){renderer.setSize(w,h,false);lastW=w;lastH=h;}
  camera.aspect=w/h;camera.position.set(0,.93,3.96*Math.max(1,.57/camera.aspect));camera.updateProjectionMatrix();
  model.root.rotation.y=angle;renderer.render(scene,camera);
  if(canvas.hasAttribute("aria-busy"))canvas.removeAttribute("aria-busy");
 }
 function request(){if(!frame&&!gone)frame=requestAnimationFrame(draw);}
 const size=new ResizeObserver(request);size.observe(container);
 function update(next,badge){
  uniform.kit=next;uniform.crest=badge;
  if(!model||gone)return;
  garment?.removeEventListener('badge',request);
  garment=shirtMaterial(uniform);garment.addEventListener('badge',request);
  model.body.traverse(node=>{
   if(node.userData.jersey)node.material=garment;
   const tint=node.geometry?.userData.kitDyes;
   if(!tint)return;
   const color=node.geometry.attributes.color;
   for(const {role,first,count} of tint){
    const c=new T.Color(next[role]);
    for(let i=first;i<first+count;i++)color.setXYZ(i,c.r,c.g,c.b);
   }
   color.needsUpdate=true;
  });
  request();
 }
 import('./models.js').then(({buildPlayer})=>{
  if(gone)return;
  model=buildPlayer(scene,7,true,7,uniform);
  model.ring.visible=false;
  model.legs.forEach(({hip},i)=>hip.rotation.z=(i?1:-1)*.09);
  model.arms.forEach(({shoulder,elbow},i)=>{
   shoulder.rotation.z=(i?1:-1)*.27;elbow.rotation.x=-.21;
  });
  update(uniform.kit,uniform.crest);
 }).catch(err=>{
  if(gone)return;
  console.error(err);dispose();container.textContent='선수 모델을 불러오지 못했어요. 연결을 확인해 주세요.';
 });
 canvas.onpointerdown=e=>{
  origin=e.clientX;canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing';
 };
 canvas.onpointermove=e=>{
  if(origin==null)return;
  angle+=(e.clientX-origin)*.018;origin=e.clientX;request();
 };
 canvas.onlostpointercapture=()=>{origin=null;canvas.style.cursor='grab';};
 canvas.ondblclick=()=>{angle+=Math.PI;request();};
 canvas.onkeydown=e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   e.preventDefault();e.stopPropagation();angle+=e.key==='ArrowLeft'?-.35:.35;request();
  }
 };
 function dispose(){
  gone=true;size.disconnect();cancelAnimationFrame(frame);
  garment?.removeEventListener('badge',request);
  scene.traverse(node=>{
   node.userData.freeHead?.();
   if(node.geometry&&!node.geometry.userData.shared)node.geometry.dispose();
   if(node.material&&!node.material.userData.shared&&!node.material.map)node.material.dispose();
  });
  renderer.dispose();renderer.forceContextLoss();canvas.remove();
 }
 dispose.update=update;
 return dispose;
}
