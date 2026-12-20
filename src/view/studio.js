import * as T from 'three';
import {buildPlayer} from './models.js';

export function studio(renderer,canvas){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(29,1,.01,20);
 scene.background=new T.Color(0x11212e);
 const key=new T.DirectionalLight(0xfff6ed,2);
 key.position.set(-3,4,4);
 const rim=new T.DirectionalLight(0x6cf5ff,3);
 rim.position.set(1,2,-4);
 scene.add(new T.HemisphereLight(0xffffff,0x8592a2,1.8),key,rim);
 const model=buildPlayer(scene,7);
 model.ring.visible=false;
 model.legs.forEach(({hip},i)=>hip.rotation.z=(i?1:-1)*.085);
 let angle=0,head=true,drag=null;
 const panel=document.getElementById('studio');
 panel.onpointerdown=e=>{
  if(e.target.closest('button'))return;
  drag=e.clientX;panel.setPointerCapture(e.pointerId);
 };
 panel.onpointermove=e=>{
  if(drag===null)return;
  angle+=(e.clientX-drag)*.012;drag=e.clientX;
 };
 panel.onlostpointercapture=()=>drag=null;
 panel.querySelectorAll('[data-angle]').forEach(el=>el.onclick=()=>angle=Number(el.dataset.angle)*Math.PI/180);
 document.getElementById('crop').onclick=e=>{
  head=!head;e.currentTarget.textContent=head?'전신':'얼굴';
 };
 return ()=>{
  camera.aspect=canvas.clientWidth/canvas.clientHeight;
  camera.updateProjectionMatrix();
  camera.position.set(0,head?1.651:.79,(head?.84:4.98)*Math.max(1,.76/camera.aspect));
  model.root.rotation.y=angle;
  renderer.render(scene,camera);
 };
}
