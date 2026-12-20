import {newRun,checkCourse} from './course.js';
import {move,contact,pushBall} from './movement.js';
import {passPlan,shotPlan} from './kicks.js';
import {FIELD,BALL,PLAYER,STEP,clamp} from './config.js';
const START=[{id:7,x:0,z:10},{id:10,x:-8,z:1},{id:11,x:8,z:0}];
const makePlayer=({id,x,z})=>({id,x,z,vx:0,vz:0,yaw:Math.PI,stamina:100,kick:0,touch:0,burst:0,pushCooldown:0,pushPose:0,pushBuffer:0,turn:0,brake:0,sprinting:false,close:false});
export function activePlayer(s){return s.players.find(p=>p.id===s.activeId)||s.players[0];}
export function createState(){return {tick:0,elapsed:0,players:START.map(makePlayer),activeId:7,ball:{x:0,y:BALL.radius,z:9,vx:0,vy:0,vz:0,controlled:false,ownerId:null,spin:0},score:0,attempts:0,passes:0,charge:0,action:null,modifier:null,goalTimer:0,status:'ready',lastShot:0,controlLock:0,passTarget:null,meet:null,lastSwitch:false};}
export function resetPositions(s){const f=createState();if(s.course)s.course=newRun();for(const k of ['players','activeId','ball','charge','action','modifier','goalTimer','status','controlLock','passTarget','meet','lastSwitch'])s[k]=f[k];}
function dist(a,b){return Math.hypot(a.x-b.x,a.z-b.z);}
function nearest(s,exclude){return s.players.filter(p=>p.id!==exclude).sort((a,b)=>dist(a,s.ball)-dist(b,s.ball))[0];}
function passReceiver(s,p,aim,through){const fx=Math.sin(aim),fz=Math.cos(aim);return s.players.filter(q=>q.id!==p.id).sort((a,b)=>rank(b)-rank(a))[0];
 function rank(q){const d=Math.max(.1,dist(p,q)),dot=((q.x-p.x)*fx+(q.z-p.z)*fz)/d;return dot*5-d*.045+(through&&q.z<p.z?1:0);}}
function release(s,p,input){const b=s.ball,action=s.action,charge=s.charge,mod=s.modifier;
 if(b.ownerId!==p.id&&dist(b,p)>1.38)return;
 if(b.y>.7)return;
 const direction=Number.isFinite(input.aim)?input.aim:p.yaw;
 const pass=action!=='shoot';
 let plan;
 if(pass){
   const receiver=passReceiver(s,p,direction,action==='through');
   if(!receiver)return;
   plan=passPlan(b,receiver,action,mod,charge);
   s.passes++;s.passTarget=receiver.id;s.activeId=receiver.id;
   s.meet={x:plan.x,z:plan.z,until:s.tick+150};
 }else{
   plan=shotPlan(b,direction,mod,charge);
   s.attempts++;s.lastShot=plan.speed;s.passTarget=null;s.meet=null;
 }
 const {aim,speed,loft,spin}=plan;
 // The kick only changes velocity. Never relocate the ball to an arbitrary point.
 b.vx=Math.sin(aim)*speed;b.vz=Math.cos(aim)*speed;b.vy=loft;b.spin=spin;b.ownerId=null;b.controlled=false;
 s.controlLock=pass ? .23 : .38;p.kick=.34;s.status=pass?'pass':'shot';
}
function touchBall(s,p,input){const b=s.ball;if(s.controlLock>0||b.y>.48||p.touch>0)return;
 const distance=dist(p,b),speed=Math.hypot(p.vx,p.vz),ballSpeed=Math.hypot(b.vx,b.vz);
 if(distance>PLAYER.controlRadius||ballSpeed>20)return;
 if(s.passTarget===p.id && s.meet && dist(b,s.meet)>1.25)return;
 const settle=s.passTarget===p.id && !input.x && !input.z;
 contact(p,b,settle);
 b.ownerId=p.id;b.controlled=true;s.passTarget=null;s.meet=null;
}
function simulateBall(s,dt){const b=s.ball,wasZ=b.z,ground=b.y<=BALL.radius+.001&&b.vy<=0;
 const drag=Math.exp(-(ground?(b.controlled?b.touchDrag:BALL.rollingDrag):BALL.drag)*dt);
 if(Math.abs(b.spin)>.01){const angle=b.spin*dt*.42,c=Math.cos(angle),sn=Math.sin(angle),vx=b.vx;b.vx=vx*c-b.vz*sn;b.vz=vx*sn+b.vz*c;b.spin*=Math.exp(-dt*1.0);}
 b.vx*=drag;b.vz*=drag;if(!ground)b.vy-=BALL.gravity*dt;b.x+=b.vx*dt;b.z+=b.vz*dt;b.y+=b.vy*dt;
 if(b.y<BALL.radius){b.y=BALL.radius;b.vy=Math.abs(b.vy)>.8?-b.vy*BALL.bounce:0;}
 const line=FIELD.length/2,goal=Math.abs(b.x)<FIELD.goalWidth/2-BALL.radius&&b.y<FIELD.goalHeight-BALL.radius;
 if(wasZ>=-line&&b.z<-line&&goal){s.score++;s.goalTimer=1.55;s.status='goal';b.vx=0;b.vz=0;b.vy=0;b.ownerId=null;b.controlled=false;return;}
 if(Math.abs(b.x)>FIELD.width/2-BALL.radius){b.x=clamp(b.x,-FIELD.width/2+BALL.radius,FIELD.width/2-BALL.radius);b.vx*=-.65;}
 if(Math.abs(b.z)>line-BALL.radius&&!(goal&&b.z<0)){b.z=clamp(b.z,-line+BALL.radius,line-BALL.radius);b.vz*=-.65;}
 if(b.z<-line-FIELD.goalDepth){b.z=-line-FIELD.goalDepth;b.vz*=-.5;}
}
export function step(s,input={},dt=STEP){
 s.tick++;s.elapsed+=dt;
 if(input.course){s.course=s.course?null:newRun();resetPositions(s);return;}
 if(input.reset){resetPositions(s);return;}
 if(s.course?.finished)return;
 if(s.goalTimer>0){s.goalTimer=Math.max(0,s.goalTimer-dt);if(!s.goalTimer)resetPositions(s);return;}
 s.controlLock=Math.max(0,s.controlLock-dt);
 if(input.switch&&!s.lastSwitch&&!s.action){const next=nearest(s,s.activeId);if(next){s.activeId=next.id;s.passTarget=null;s.meet=null;}}
 s.lastSwitch=!!input.switch;
 let p=activePlayer(s),mx=clamp(input.x||0,-1,1),mz=clamp(input.z||0,-1,1);
 // Receiver meets the incoming pass if the user hasn't given movement input.
 if(s.meet && s.tick>s.meet.until){s.meet=null;s.passTarget=null;}
 if(s.meet && s.passTarget===p.id && !mx && !mz){
   const d=dist(p,s.meet);
   if(d>.28){
     mx=(s.meet.x-p.x)/Math.max(1,d);
     mz=(s.meet.z-p.z)/Math.max(1,d);
   }
 }
 move(p,mx,mz,input.sprint,dt,input.close);
 // Other players offer predictable passing lanes, with bounded positional support.
 for(const q of s.players){if(q.id===p.id)continue;const anchor=START.find(a=>a.id===q.id),targetX=clamp(anchor.x+(p.x*.25),-FIELD.width/2+2,FIELD.width/2-2),targetZ=clamp(p.z+(anchor.z-5),-FIELD.length/2+3,FIELD.length/2-3),dx=targetX-q.x,dz=targetZ-q.z,d=Math.hypot(dx,dz);move(q,d>2?dx/d*.58:0,d>2?dz/d*.58:0,false,dt);}
 // Possession is a proximity indicator, not a parent-child constraint.
 const b=s.ball,owner=s.players.find(q=>q.id===b.ownerId);
 if(owner&&(dist(owner,b)>1.9||b.y>.65)){b.ownerId=null;b.controlled=false;}
 if(s.controlLock===0){const candidate=s.players.filter(q=>dist(q,b)<PLAYER.controlRadius).sort((a,b2)=>dist(a,b)-dist(b2,b))[0];if(candidate){const previousOwner=b.ownerId,wasPass=s.passTarget!==null;touchBall(s,candidate,candidate.id===p.id?input:{});if(b.ownerId===candidate.id&&previousOwner!==candidate.id&&candidate.id!==s.activeId&&wasPass&&!s.action)s.activeId=candidate.id;}}
 p=activePlayer(s);
 if(input.push&&!s.lastPush&&!s.action&&!input.action)p.pushBuffer=.16;
 s.lastPush=!!input.push;
 pushBall(s,p,input);
 const button=input.action||(input.charge?'shoot':null);
 if(button&&s.controlLock===0){if(!s.action){if(b.ownerId===p.id||dist(p,b)<1.25){s.action=button;s.modifier=input.modifier||null;s.charge=0;}}if(s.action===button){s.modifier=input.modifier||s.modifier;s.charge=clamp(s.charge+dt*(button==='shoot'?1.35:2.15),0,1);}}
 else if(s.action){release(s,p,input);s.charge=0;s.action=null;s.modifier=null;}
 const oldZ=b.z;
 simulateBall(s,dt);
 checkCourse(s,p,oldZ,dt);
 if(s.status!=='goal'){if(s.controlLock===0)s.status=b.controlled?'dribble':'ready';}
}
export function snapshot(s){const round=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,typeof v==='number'?Math.round(v*1000)/1000:v]));return {coordinateSystem:'x down on screen, y up, negative z screen-right attack',activeId:s.activeId,course:s.course,players:s.players.map(round),player:round(activePlayer(s)),ball:round(s.ball),score:s.score,attempts:s.attempts,passes:s.passes,charge:s.charge,status:s.status,tick:s.tick,goalTimer:s.goalTimer};}
