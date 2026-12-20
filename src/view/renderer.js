import {courseMarkers} from './course.js';
import * as T from 'three';
import {buildArena} from './arena.js';import {buildPlayer,animatePlayer,buildBall} from './models.js';import {BALL} from '../core/config.js';
import {activePlayer} from '../core/simulation.js';
export function createRenderer(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.35));renderer.setClearColor(0x8fa9b1);renderer.outputColorSpace=T.SRGBColorSpace;
 const scene=new T.Scene();scene.background=new T.Color(0x91b0b4);scene.fog=new T.Fog(0x91b0b4,65,130);
 scene.add(new T.HemisphereLight(0xe6f5ff,0x4c6552,2.1));const light=new T.DirectionalLight(0xfff1cb,2.1);light.position.set(-18,25,18);scene.add(light);
 buildArena(scene);const drawCourse=courseMarkers(scene);const players=new Map(),ball=buildBall(scene,BALL.radius);const camera=new T.PerspectiveCamera(49,1,.1,200);
 const target=new T.Vector3(),desired=new T.Vector3(),previousBall=new T.Vector3(0,BALL.radius,9);let first=true,tracking=0;
 const ballShadow=new T.Mesh(new T.CircleGeometry(.26,16),new T.MeshBasicMaterial({color:0x101c18,transparent:true,opacity:.28,depthWrite:false}));ballShadow.rotation.x=-Math.PI/2;scene.add(ballShadow);
 function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
 window.addEventListener('resize',resize);resize();
 return {quality(mode){renderer.setPixelRatio(Math.min(devicePixelRatio,mode==='low'?1:mode==='high'?1.75:1.35));resize();},render(s,yaw,dt,closeView=false){drawCourse(s.course);for(const p of s.players){if(!players.has(p.id))players.set(p.id,buildPlayer(scene,p.id));const model=players.get(p.id);animatePlayer(model,p,dt);model.ring.visible=p.id===s.activeId;}const b=s.ball;ball.position.set(b.x,b.y,b.z);const dx=b.x-previousBall.x,dz=b.z-previousBall.z;if(Math.hypot(dx,dz)<3){ball.rotation.x+=dz/BALL.radius;ball.rotation.z-=dx/BALL.radius;}previousBall.copy(ball.position);ballShadow.position.set(b.x,.033,b.z);
  const p=activePlayer(s),focusZ=Math.max(-20,Math.min(20,p.z*.58+b.z*.42)),focusX=Math.max(-5,Math.min(5,(p.x+b.x)*.15));const zoom=camera.aspect<1.2?1.42:1;desired.set(focusX+36*zoom,29*zoom,focusZ);target.set(focusX-2,0,focusZ);
  tracking+=(Number(closeView)-tracking)*(1-Math.exp(-dt*8));
  const x=p.x+Math.max(-3,Math.min(3,(b.x-p.x)*.38));
  const z=p.z+Math.max(-5,Math.min(5,(b.z-p.z)*.48))+p.vz*.13;
  const tight=zoom*(1+.08*Math.min(1,Math.hypot(p.vx,p.vz)/9));
  desired.x+=(x+10*tight-desired.x)*tracking;
  desired.y+=(4.8*tight-desired.y)*tracking;
  desired.z+=(z-desired.z)*tracking;
  target.x+=(x-target.x)*tracking;
  target.y=.85*tracking;
  target.z+=(z-target.z)*tracking;
  if(first){camera.position.copy(desired);first=false;}else camera.position.lerp(desired,1-Math.exp(-dt*13));camera.lookAt(target);renderer.render(scene,camera);},stats(){return {calls:renderer.info.render.calls,triangles:renderer.info.render.triangles};}};
}
