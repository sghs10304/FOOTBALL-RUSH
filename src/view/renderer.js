import {studio} from './studio.js';
import {drawTags} from './hud.js';
import {buildAim} from './aim.js';
import {courseMarkers} from './course.js';
import * as T from 'three';
import {buildArena} from './arena.js';import {buildPlayer,animatePlayer,buildBall,disposePlayer} from './models.js';import {BALL,FIELD,clamp} from '../core/config.js';
import {activePlayer} from '../core/simulation.js';
export function createRenderer(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.35));renderer.setClearColor(0x8fa9b1);renderer.outputColorSpace=T.SRGBColorSpace;
 const scene=new T.Scene();scene.background=new T.Color(0x0a1439);scene.fog=new T.Fog(0x0a1439,60,125);
 scene.add(new T.HemisphereLight(0xe6f5ff,0x647292,2.35));const light=new T.DirectionalLight(0xe3faff,2.3);light.position.set(-18,25,18);scene.add(light);
 buildArena(scene);
 const home=buildPlayer(scene,2),goalie=buildPlayer(scene,1),motion=matchMedia('(prefers-reduced-motion: reduce)');
 home.ring.visible=goalie.ring.visible=false;const drawAim=buildAim(scene,canvas);const drawCourse=courseMarkers(scene);const players=new Map(),ball=buildBall(scene,BALL.radius);const camera=new T.PerspectiveCamera(49,1,.1,200);
 const followPosition=new T.Vector3(),target=new T.Vector3(),desired=new T.Vector3(),previousBall=new T.Vector3(0,BALL.radius,9);const look=new T.Vector3(),tagPoint=new T.Vector3();let first=true,tracking=0,powerZoom=0;
 const ballShadow=new T.Mesh(new T.CircleGeometry(.26,16),new T.MeshBasicMaterial({color:0x101c18,transparent:true,opacity:.28,depthWrite:false}));ballShadow.rotation.x=-Math.PI/2;scene.add(ballShadow);
 function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
 window.addEventListener('resize',resize);resize();
 let preview,wide=0;
 let slow=0,selected='medium',level=0;
 return {preview(){preview??=studio(renderer,canvas);preview();},quality(mode){selected=mode;level=0;slow=0;renderer.setPixelRatio(Math.min(devicePixelRatio,mode==='low'?.75:mode==='high'?1.75:1.35));resize();},render(s,yaw,dt,closeView=false){
  // Medium steps the resolution down when frames stay slow. Geometry and animation stay.
  if(selected==='medium'&&level<2){
   slow=Math.max(0,slow+(dt>.022?dt:-dt*.7));
   if(slow>1.6){slow=0;renderer.setPixelRatio(Math.min(devicePixelRatio,[1,.8][level++]));resize();}
  }
  drawCourse(s.course);
  goalie.root.visible=goalie.shadow.visible=!!s.keeper&&!s.course;
  if(goalie.root.visible)animatePlayer(goalie,s.guest?s.homeKeeper:s.keeper,dt);
  home.root.visible=home.shadow.visible=!!s.homeKeeper;
  if(s.homeKeeper)animatePlayer(home,s.guest?s.keeper:s.homeKeeper,dt);
  for(const m of players.values())m.root.visible=m.shadow.visible=m.ring.visible=false;
  for(const p of (s.course?s.players:s.players.concat(s.rivals))){const key=p.id+':'+(p.identity||p.id);if(!players.has(key)){
   // A substitution replaces this shirt's model, so release the old one.
   for(const [old,m] of players)if(old.startsWith(p.id+':')){disposePlayer(scene,m);players.delete(old);}
   players.set(key,buildPlayer(scene,p.id,false,p.identity));
  }const model=players.get(key);model.root.visible=model.shadow.visible=true;animatePlayer(model,p,dt,p.id===s.activeId?s.charge:0);model.ring.visible=p.id===s.activeId&&!(s.match?.restart?.kind==="goalKick"&&!s.counter);}const b=s.ball;ball.position.set(b.x,b.y,b.z);const dx=b.x-previousBall.x,dz=b.z-previousBall.z;if(Math.hypot(dx,dz)<3){ball.rotation.x+=dz/BALL.radius;ball.rotation.z-=dx/BALL.radius;}previousBall.copy(ball.position);ballShadow.position.set(b.x,.033,b.z);
  if(s.match?.restart?.kind==='throw'){
   const model=players.get(s.match.restart.taker+':'+(s.players.concat(s.rivals).find(q=>q.id===s.match.restart.taker)?.identity||s.match.restart.taker));
   const palm=arm=>arm.elbow.localToWorld(new T.Vector3(0,-.307,0));
   ball.position.copy(palm(model.arms[0])).lerp(palm(model.arms[1]),.5);
  }
  home.ring.visible=s.match?.restart?.taker===2&&!s.counter;
  goalie.ring.visible=s.match?.restart?.taker===1&&!s.counter;
  const p=activePlayer(s);
  ballShadow.material.opacity=.32/(1+b.y*.42);
  ballShadow.scale.setScalar(.76+Math.min(.35,b.y*.09));
  const flight=s.status==='restart'||s.counter||s.status==='shot'||s.status==='out'||s.status==='goal';
  const zoom=clamp(1.47/camera.aspect,1,1.55);
  const corner=s.match?.restart?.target;
  const focusX=corner?b.x*.55:clamp((flight?b.x:p.x*.57+b.x*.43)*.78,-12,s.match?.restart?.kind==="throw"?14:12);
  const focusZ=corner?Math.sign(b.z)*22:clamp(flight?b.z:p.z*.45+b.z*.55+p.vz*.17-1.7,-FIELD.length/2+5,FIELD.length/2-5);
  powerZoom+=((s.action==='shoot'?s.charge:0)-powerZoom)*(1-Math.exp(-dt*6));
  const resting=['break','finished','restart'].includes(s.match?.phase);
  wide+=((resting?1:0)-wide)*(1-Math.exp(-dt*3.8));
  const zoomScale=zoom*(corner?1.28:1)*(1+(motion.matches?0:wide*.16))*(1-.065*powerZoom);
  // Closer than the old 20/12 offset so distant players read clearly.
  desired.set(focusX+17.4*zoomScale,10.5*zoomScale,focusZ);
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
  if(corner&&!s.counter){
   desired.set(Math.sign(b.x)*(17+11*zoom),12*zoom,Math.sign(b.z)*(28+4*zoom));
   target.set(Math.sign(b.x)*11.4,.35,Math.sign(b.z)*23.5);
  }
  if(!motion.matches&&s.goalTimer&&!s.course){
   const side=s.status==='conceded'?-1:1;
   const t=Math.min(1,(2.1-s.goalTimer)*1.65, s.goalTimer*2.6);
   desired.lerp(new T.Vector3(8,3.2,-20*side),t);
   target.lerp(new T.Vector3(0,1,-28*side),t);
  }
  if(first){followPosition.copy(desired);look.copy(target);first=false;}
  const follow=1-Math.exp(-dt*(flight?10:7));
  followPosition.lerp(desired,follow);camera.position.copy(followPosition);look.lerp(target,follow);
  camera.lookAt(look);
  if(!motion.matches&&s.kickEvent){
   const age=(s.tick-s.kickEvent.tick)/60;
   const punch=Math.sin(Math.PI*Math.min(1,age/.14))*(s.kickEvent.pass?.001:.004)*s.kickEvent.power;
   camera.rotateX(punch);
   if(!s.kickEvent.pass){
    const t=Math.min(1,age/.21);
    camera.translateZ(-(s.kickEvent.perfect?.48:.24)*Math.sin(Math.PI*t)*(1-t));
   }
  }
  camera.updateMatrixWorld();
  drawAim(s,p,camera);drawTags(s,camera,canvas,tagPoint);
  renderer.render(scene,camera);
 },stats(){return {calls:renderer.info.render.calls,triangles:renderer.info.render.triangles};}};
}
