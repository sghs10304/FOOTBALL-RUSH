import {releaseModel} from '../teams.js';
import {roster} from '../core/roster.js';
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
 const ids=[7,10,31,32,33,34,11,4,...Object.keys(roster).map(Number).filter(id=>id>=35)];
 let i=0,angle=0,head=true,drag=null;
 function select(id){
  const m=buildPlayer(scene,id,true);
  m.root.visible=true;m.shadow.visible=m.ring.visible=false;
  m.legs.forEach(({hip},j)=>hip.rotation.z=(j?1:-1)*.085);
  return m;
 }
 let model;
 const panel=document.getElementById('studio');
 new MutationObserver(()=>{
  if(panel.hidden){releaseModel(model);model=undefined;drag=null;}
 }).observe(panel,{attributes:true,attributeFilter:['hidden']});
 panel.querySelector('#swap-model').onclick=e=>{
  releaseModel(model);
  i=(i+1)%ids.length;model=select(ids[i]);
  const [name,short,role,cm]=roster[ids[i]];
  panel.querySelector('.bio small').textContent=role+'　/　'+name;
  panel.querySelector('.bio strong').textContent=short;
  panel.querySelector('.bio span').textContent=cm+' cm';
  e.currentTarget.textContent=roster[ids[(i+1)%ids.length]][0]+' 보기 →';
 };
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
 return id=>{
  if(ids.includes(id)&&ids[i]!==id){i=(ids.indexOf(id)+ids.length-1)%ids.length;angle=0;panel.querySelector("#swap-model").click();}
  model??=select(ids[i]);
  camera.aspect=canvas.clientWidth/canvas.clientHeight;
  camera.updateProjectionMatrix();
  camera.position.set(0,head?roster[ids[i]][3]*.00927:.94,(head?.84:4.98)*Math.max(1,.76/camera.aspect));
  model.root.rotation.y=angle;
  renderer.render(scene,camera);
 };
}
