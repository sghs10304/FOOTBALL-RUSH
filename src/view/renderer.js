import {uniformFor,releaseModel} from '../teams.js';
import {createShow} from './show.js';
import {stagePlayer} from './stoppage.js';
import {overlay} from './overlay.js';
import {celebration} from './celebrate.js';
import {studio} from './studio.js';
import {buildAim} from './aim.js';
import {courseMarkers} from './course.js';
import * as T from 'three';
import {buildArena} from './arena.js';import {buildPlayer,animatePlayer,buildBall} from './models.js';import {BALL,FIELD,clamp} from '../core/config.js';
import {activePlayer} from '../core/simulation.js';
export function createRenderer(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.35));renderer.setClearColor(0x8fa9b1);renderer.outputColorSpace=T.SRGBColorSpace;
 const scene=new T.Scene();scene.background=new T.Color(0x0a1439);scene.fog=new T.Fog(0x0a1439,60,125);
 scene.add(new T.HemisphereLight(0xe6f5ff,0x647292,2.35));const light=new T.DirectionalLight(0xe3faff,2.3);light.position.set(-18,25,18);scene.add(light);
 const arena=buildArena(scene),field=new T.Group();scene.add(field);
 light.position.set(-24,35,24);
 Object.assign(light.shadow.camera,{left:-35,right:35,top:36,bottom:-36,near:1,far:105});
 light.shadow.camera.updateProjectionMatrix();
 light.shadow.mapSize.set(2048,2048);light.shadow.normalBias=.025;
 renderer.shadowMap.type=T.PCFShadowMap;
 let home,goalie,teams;
 const show=createShow(renderer,canvas);
 function clearModels(){
  cut.clear();for(const m of players.values())releaseModel(m);
  players.clear();releaseModel(home);releaseModel(goalie);home=goalie=null;teams=null;first=true;
 }
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const drawAim=buildAim(scene,canvas);const drawCourse=courseMarkers(scene);const players=new Map(),ball=buildBall(field,BALL.radius);const camera=new T.PerspectiveCamera(49,1,.1,200);
 const cut=celebration(scene,camera);
 const followPosition=new T.Vector3(),target=new T.Vector3(),desired=new T.Vector3(),previousBall=new T.Vector3(0,BALL.radius,9);const look=new T.Vector3();let first=true,tracking=0,powerZoom=0;
 const ballShadow=new T.Mesh(new T.CircleGeometry(.26,16),new T.MeshBasicMaterial({color:0x101c18,transparent:true,opacity:.28,depthWrite:false}));ballShadow.rotation.x=-Math.PI/2;scene.add(ballShadow);
 function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
 window.addEventListener('resize',resize);
 if(globalThis.ResizeObserver)new ResizeObserver(resize).observe(canvas);
 resize();
 let preview,wide=0;
 let slow=0,selected='medium',autoLow=false;
 return {show,resize,clearModels,preview(id){preview??=studio(renderer,canvas);preview(id);},quality(mode){selected=mode;
 light.intensity=mode==='low'?2:mode==='high'?2.58:2.32;
 light.castShadow=renderer.shadowMap.enabled=mode==='high';
 renderer.shadowMap.needsUpdate=true;autoLow=false;slow=0;renderer.setPixelRatio(Math.min(devicePixelRatio,mode==='low'?.75:mode==='high'?1.75:1.35));resize();},render(s,yaw,dt,closeView=false){
  if(selected==='medium'&&!autoLow){
   slow=Math.max(0,slow+(dt>.034?dt:-dt*.7));
   if(slow>1.6){slow=0;autoLow=true;renderer.setPixelRatio(.65);resize();}
  }else if(autoLow){
   slow=dt<.020?slow+dt:0;
   if(slow>5){autoLow=false;slow=0;renderer.setPixelRatio(Math.min(devicePixelRatio,1.35));resize();}
  }
  if(teams!==s.clubs||!goalie){
   clearModels();teams=s.clubs;
   const firstGK=(s.guest?s.keeper:s.homeKeeper)||{id:2};
   const secondGK=(s.guest?s.homeKeeper:s.keeper)||{id:1};
   home=buildPlayer(field,2,false,firstGK.identity,uniformFor(teams,firstGK));
   goalie=buildPlayer(field,1,false,secondGK.identity,uniformFor(teams,secondGK));
  }
  arena(s,selected);drawCourse(s.course);
  goalie.root.visible=goalie.shadow.visible=!!s.keeper&&!s.course;
  if(goalie.root.visible)animatePlayer(goalie,stagePlayer(goalie,s.guest?s.homeKeeper:s.keeper,s,dt,motion.matches),dt,0,s.ball);
  home.root.visible=home.shadow.visible=!!s.homeKeeper;
  if(s.homeKeeper)animatePlayer(home,stagePlayer(home,s.guest?s.keeper:s.homeKeeper,s,dt,motion.matches),dt,0,s.ball);
  for(const m of players.values())m.root.visible=m.shadow.visible=m.ring.visible=false;
  for(const p of (s.course?s.players:s.players.concat(s.rivals))){const key=p.id+':'+(p.identity||p.id);if(!players.has(key))players.set(key,buildPlayer(field,p.id,false,p.identity,uniformFor(s.clubs,p)));const model=players.get(key);model.root.visible=model.shadow.visible=true;animatePlayer(model,stagePlayer(model,p,s,dt,motion.matches),dt,p.id===s.activeId?s.charge:0,s.ball,s.kickEvent);model.ring.visible=!s.replay&&(!s.hold||s.counter)&&p.id===s.activeId&&!(s.match?.restart?.kind==="goalKick"&&!s.counter);}const b=s.ball;ball.position.set(b.x,b.y,b.z);const dx=b.x-previousBall.x,dz=b.z-previousBall.z;if(Math.hypot(dx,dz)<3){ball.rotation.x+=dz/BALL.radius;ball.rotation.z-=dx/BALL.radius;}previousBall.copy(ball.position);ballShadow.position.set(b.x+.19*b.y,.033,b.z-.19*b.y);
  if(s.match?.restart?.kind==='throw'){
   const model=players.get(s.match.restart.taker+':'+(s.players.concat(s.rivals).find(q=>q.id===s.match.restart.taker)?.identity||s.match.restart.taker));
   const palm=arm=>arm.elbow.localToWorld(new T.Vector3(0,-.307,0));
   ball.position.copy(palm(model.arms[0])).lerp(palm(model.arms[1]),.5);
  }
  home.ring.visible=(s.hold?.id===2||s.match?.restart?.taker===2)&&!s.counter;
  goalie.ring.visible=(s.hold?.id===1||s.match?.restart?.taker===1)&&!s.counter;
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
  desired.set(focusX+20*zoomScale,12*zoomScale,focusZ);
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
  if(!motion.matches&&s.goalTimer&&!s.course&&!s.match){
   const side=s.status==='conceded'?-1:1;
   const t=Math.min(1,(2.1-s.goalTimer)*1.65, s.goalTimer*2.6);
   desired.lerp(new T.Vector3(8,3.2,-20*side),t);
   target.lerp(new T.Vector3(0,1,-28*side),t);
  }
  if(s.setKick&&!s.counter&&b.z<-7&&b.ownerId===p.id){
   desired.set(b.x*1.12,4.7,b.z+8.8*zoom);target.set(b.x*.36,1,-27.4);
  }
  if(s.match?.phase==='break'||s.match?.phase==='finished'){
   desired.set(23,14,3);target.set(0,1,0);
  }
  if(s.replay){
   const dir=s.endSign||1,shooter=s.kickEvent;
   if(Math.abs(b.z)>21&&dir*b.z>0)desired.set(5.7,3.8,dir*31.6);
   else if(shooter&&!shooter.pass)desired.set(shooter.x+7,4,shooter.z-6*dir);
   else desired.set(14+b.x*.45,7.2,b.z-5*dir);
   target.set(b.x,.5+b.y*.55,b.z);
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
  field.visible=!cut(s,motion.matches);
  ballShadow.visible=field.visible;
  camera.updateMatrixWorld();
  overlay(s,camera);
  drawAim(s,p,camera);
  renderer.render(scene,camera);
 },stats(){return {pixelRatio:renderer.getPixelRatio(),...renderer.info.memory,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles};}};
}
