import {buildAim} from './aim.js';
import {courseMarkers} from './course.js';
import * as T from 'three';
import {buildArena} from './arena.js';import {buildPlayer,animatePlayer,buildBall} from './models.js';import {BALL,FIELD,clamp} from '../core/config.js';
import {activePlayer} from '../core/simulation.js';
export function createRenderer(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.35));renderer.setClearColor(0x8fa9b1);renderer.outputColorSpace=T.SRGBColorSpace;
 const scene=new T.Scene();scene.background=new T.Color(0x91b0b4);scene.fog=new T.Fog(0x91b0b4,65,130);
 scene.add(new T.HemisphereLight(0xe6f5ff,0x4c6552,2.1));const light=new T.DirectionalLight(0xfff1cb,2.1);light.position.set(-18,25,18);scene.add(light);
 buildArena(scene);const drawAim=buildAim(scene,canvas);const drawCourse=courseMarkers(scene);const players=new Map(),ball=buildBall(scene,BALL.radius);const camera=new T.PerspectiveCamera(49,1,.1,200);
 const target=new T.Vector3(),desired=new T.Vector3(),previousBall=new T.Vector3(0,BALL.radius,9);const look=new T.Vector3();let first=true,tracking=0,powerZoom=0;
 const ballShadow=new T.Mesh(new T.CircleGeometry(.26,16),new T.MeshBasicMaterial({color:0x101c18,transparent:true,opacity:.28,depthWrite:false}));ballShadow.rotation.x=-Math.PI/2;scene.add(ballShadow);
 function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
 window.addEventListener('resize',resize);resize();
 return {quality(mode){renderer.setPixelRatio(Math.min(devicePixelRatio,mode==='low'?1:mode==='high'?1.75:1.35));resize();},render(s,yaw,dt,closeView=false){drawCourse(s.course);for(const p of s.players){if(!players.has(p.id))players.set(p.id,buildPlayer(scene,p.id));const model=players.get(p.id);animatePlayer(model,p,dt,p.id===s.activeId?s.charge:0);model.ring.visible=p.id===s.activeId;}const b=s.ball;ball.position.set(b.x,b.y,b.z);const dx=b.x-previousBall.x,dz=b.z-previousBall.z;if(Math.hypot(dx,dz)<3){ball.rotation.x+=dz/BALL.radius;ball.rotation.z-=dx/BALL.radius;}previousBall.copy(ball.position);ballShadow.position.set(b.x,.033,b.z);
  const p=activePlayer(s);
  ballShadow.material.opacity=.32/(1+b.y*.42);
  ballShadow.scale.setScalar(.76+Math.min(.35,b.y*.09));
  const flight=s.status==='shot'||s.status==='out'||s.status==='goal';
  const zoom=clamp(1.47/camera.aspect,1,1.55);
  const focusX=clamp((flight?b.x:p.x*.57+b.x*.43)*.78,-12,12);
  const focusZ=clamp(flight?b.z:p.z*.45+b.z*.55+p.vz*.17-1.7,-FIELD.length/2+5,FIELD.length/2-5);
  powerZoom+=((s.action==='shoot'?s.charge:0)-powerZoom)*(1-Math.exp(-dt*6));
  const zoomScale=zoom*(1-.065*powerZoom);
  desired.set(focusX+20*zoomScale,15*zoomScale,focusZ);
  target.set(focusX-.75,.44+Math.min(3,b.y*.38),focusZ);
  tracking+=(Number(closeView)-tracking)*(1-Math.exp(-dt*8));
  const x=flight?clamp(b.x,-14,14):p.x+Math.max(-3,Math.min(3,(b.x-p.x)*.38));
  const z=flight?clamp(b.z,-27,27):p.z+Math.max(-5,Math.min(5,(b.z-p.z)*.48))+p.vz*.13;
  const tight=zoom*(1+.08*Math.min(1,Math.hypot(p.vx,p.vz)/9));
  desired.x+=(x+10*tight-desired.x)*tracking;
  desired.y+=(4.8*tight-desired.y)*tracking;
  desired.z+=(z-desired.z)*tracking;
  target.x+=(x-target.x)*tracking;
  target.y+=(.85+Math.min(4,b.y*.46)-target.y)*tracking;
  target.z+=(z-target.z)*tracking;
  if(first){camera.position.copy(desired);look.copy(target);first=false;}
  const follow=1-Math.exp(-dt*(flight?10:7));
  camera.position.lerp(desired,follow);look.lerp(target,follow);
  camera.lookAt(look);
  if(s.kickEvent){
   const age=(s.tick-s.kickEvent.tick)/60;
   const punch=Math.sin(Math.PI*Math.min(1,age/.14))*(s.kickEvent.pass?.002:.009)*s.kickEvent.power;
   camera.rotateX(punch);
  }
  camera.updateMatrixWorld();
  drawAim(s,p,camera);
  renderer.render(scene,camera);
 },stats(){return {calls:renderer.info.render.calls,triangles:renderer.info.render.triangles};}};
}
