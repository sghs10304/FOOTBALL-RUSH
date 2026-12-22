import {releaseWall,holdWall,wallHit} from './wall.js';
import {advantage} from './rules.js';
import {keeperTurn} from './possession.js';
import {footFor,precision,stat} from './ratings.js';
import {hitFrame,advanceFlight,intercept,prepareHeaders,header} from './aerial.js';
import {distribution} from './restarts.js';
import {reverseField,humanDefense,selectByDirection} from './duel.js';
import {initMatch,trackPass,touch,clock,boundary,afterGoal} from './match.js';
import {tactics} from './tactics.js';
import {contest,cover,defendInput,defending,strayPass,toBall} from './opposition.js';
import {keeper,defend} from './keeper.js';
import {sendRunner,runForward,scoop,receive,skillMove} from './skills.js';
import {newRun,checkCourse} from './course.js';
import {move,contact,pushBall} from './movement.js';
import {passReceiver,passPlan,shotPlan,chargeTime,perfect} from './kicks.js';
import {FIELD,BALL,PLAYER,STEP,clamp} from './config.js';
const START=[{id:7,x:0,z:10},{id:10,x:-6,z:1},{id:11,x:6,z:0}];
const makePlayer=({id,x,z})=>({id,x,z,skillStars:3,vx:0,vz:0,yaw:Math.PI,stamina:100,kick:0,touch:0,burst:0,pushCooldown:0,pushPose:0,pushBuffer:0,turn:0,brake:0,sprinting:false,close:false});
export function activePlayer(s){if((s.hold||s.match?.restart?.kind==="goalKick")&&!s.counter)return s.homeKeeper;return s.players.find(p=>p.id===s.activeId)||s.players[0];}
export function createState({goalkeeper=true,opposition=false,match=false}={}){const s={
 rivals:opposition?[{id:17,x:-3,z:-4},{id:21,x:4,z:-11}].map(q=>({...makePlayer(q),yaw:0})):[],
 counter:false,awayScore:0,challengeUntil:0,helper:null,keeper:goalkeeper?keeper():null,saves:0,cancelHeld:false,passHeld:false,tick:0,elapsed:0,players:START.map(makePlayer),activeId:7,ball:{x:0,y:BALL.radius,z:9,vx:0,vy:0,vz:0,controlled:false,ownerId:null,spin:0},score:0,attempts:0,passes:0,kickAim:Math.PI,kickEvent:null,missTimer:0,charge:0,action:null,modifier:null,goalTimer:0,status:'ready',lastShot:0,controlLock:0,passTarget:null,meet:null,lastSwitch:false};if(match)initMatch(s,makePlayer);return s;}
export function resetPositions(s){const f=createState({goalkeeper:!!s.keeper,opposition:!!s.rivals.length});f.players.forEach((p,i)=>p.identity=s.players[i]?.identity);if(s.course)s.course=newRun();for(const k of ['rivals','counter','challengeUntil','helper','keeper','cancelHeld','passHeld','players','activeId','ball','kickAim','kickEvent','missTimer','charge','action','modifier','goalTimer','status','controlLock','passTarget','meet','lastSwitch'])s[k]=f[k];}
function dist(a,b){return Math.hypot(a.x-b.x,a.z-b.z);}
function nearest(s,exclude){return s.players.filter(p=>p.id!==exclude).sort((a,b)=>dist(a,s.ball)-dist(b,s.ball))[0];}
export function aimedKick(s,p=activePlayer(s)){
 if(s.match?.restart?.manual)return distribution(s);
 if(s.action==='shoot'){
  const plan=shotPlan(s.ball,s.kickAim,s.modifier,s.charge);
  if(s.match){
   const key=s.setKick==='penalty'?'penalty':s.setKick==='freeKick'?'freeKick':s.modifier==='curve'?'curve':s.ball.z>-11?'longShot':'finishing';
   plan.speed*=1+(stat(p,'power')-85)*.0035;
   plan.aim+=Math.sin((s.tick+p.id)*.29)*precision(p,s.ball,key)*(.108+(p.sprinting?.05:0));
  }
  return plan;
 }
 const q=s.charge<1?passReceiver(s,p,s.kickAim,s.charge):null;
 return {...passPlan(s.ball,q,s.action,s.modifier,s.charge,s.kickAim,s,p),receiver:q?.id};
}
export function finishType(s,p,plan){
 if(s.modifier)return s.modifier;
 if(p.stagger>0||p.brake>.7&&Math.abs(p.turn)>.12)return 'offBalance';
 if(s.tick-(s.ball.bounceAt??-100)<10&&s.ball.y<.62)return 'halfVolley';
 if(p.receive>0)return 'first';
 if(s.charge<.29&&s.ball.z< -13)return 'low';
 if(Math.abs(Math.sin(p.yaw-plan.aim))>.8)return 'outside';
 return Math.hypot(p.vx,p.vz)>4?'running':'shot';
}
function release(s,p){
 const b=s.ball,pass=s.action!=='shoot',plan=aimedKick(s,p);
 if((b.ownerId!==p.id&&dist(b,p)>1.38)||b.y>.7)return;
 p.strikeFoot=footFor(p,b);
 p.strike=pass?plan.kind||s.action:finishType(s,p,plan);
 if(p.strike==='low')plan.loft*=.45;
 if(p.strike==='offBalance'){plan.speed*=.9;plan.aim+=Math.sin(s.tick+p.id)*.068;}
 releaseWall(s,!pass);s.setKick=null;
 s.passTarget=plan.receiver??null;s.meet=null;
 if(s.match){
  if(pass)trackPass(s,p,s.players.find(q=>q.id===plan.receiver));
  else{s.match.stats[p.id].shots++;s.match.shotAt=s.tick;s.match.last=p.id;s.match.pass=null;}
 }
 if(pass){
  s.passes++;
  if(plan.receiver){
   s.activeId=plan.receiver;
   s.meet={x:plan.x,z:plan.z,until:s.tick+150,held:s.kickAim,air:plan.loft>2,kind:plan.kind};
  }
 }else{s.attempts++;s.lastShot=plan.speed;}
 s.kickEvent={tick:s.tick,pass,perfect:!pass&&s.modifier!=='chip'&&perfect(s.charge),power:s.charge,id:p.id,x:b.x,y:b.y,z:b.z};p.kickDir=plan.aim;
 const {aim,speed,loft,spin}=plan;
 // The kick only changes velocity. Never relocate the ball to an arbitrary point.
 b.vx=Math.sin(aim)*speed;b.vz=Math.cos(aim)*speed;b.vy=loft;b.spin=spin;b.ownerId=null;b.controlled=false;
 s.controlLock=pass ? .23 : .38;p.kick=.34;s.status=pass?'pass':'shot';
}
function touchBall(s,p,input){const b=s.ball;
 const air=s.passTarget===p.id&&s.meet?.air;
 if(s.controlLock>0||b.y>(air&&b.vy<=0?.78:.48)||p.touch>0)return;
 const distance=dist(p,b),speed=Math.hypot(p.vx,p.vz),ballSpeed=Math.hypot(b.vx,b.vz);
 if(distance>PLAYER.controlRadius||ballSpeed>(air?29:20))return;
 if(!air&&s.passTarget===p.id && s.meet && (dist(b,s.meet)>1.25||(distance>.88&&(b.x-p.x)*b.vx+(b.z-p.z)*b.vz<0)))return;
 const settle=s.passTarget===p.id && ((!input.x && !input.z)||s.meet?.held!=null);
 if(air){
  receive(p,b,{...input,close:true},false);
  b.vy=0;b.y=Math.min(b.y,.47);p.touch=.09;
  s.challengeUntil=Math.max(s.challengeUntil,s.tick+8);
 }else if(b.ownerId===null&&s.kickEvent?.pass)receive(p,b,input,s.meet?.held!=null);
 else contact(p,b,settle);
 touch(s,p);b.ownerId=p.id;b.controlled=true;s.passTarget=null;s.meet=null;
}
function simulateBall(s,dt){const b=s.ball,wasZ=b.z,oldY=b.y,oldX=b.x,ground=b.y<=BALL.radius+.001&&b.vy<=0;
 advanceFlight(b,dt,ground);
 if(b.y<BALL.radius){if(b.vy< -1.9)b.bounceAt=s.tick;b.y=BALL.radius;b.vy=Math.abs(b.vy)>.8?-b.vy*BALL.bounce:0;}
 if(s.match){if(wallHit(s,{x:oldX,y:oldY,z:wasZ}))return;if(!hitFrame(b,{x:oldX,z:wasZ,y:oldY}))boundary(s,oldX,wasZ);return;}
 const line=FIELD.length/2,goal=Math.abs(b.x)<FIELD.goalWidth/2-BALL.radius&&b.y<FIELD.goalHeight-BALL.radius;
 if(s.counter&&wasZ<=line&&b.z>line&&goal){
  s.awayScore++;s.goalTimer=1.65;s.status='conceded';b.vx=b.vz=b.vy=0;b.ownerId=null;b.controlled=false;return;
 }
 if(wasZ>=-line&&b.z<-line&&goal){s.score++;s.goalTimer=2.1;s.status='goal';b.vx*=.28;b.vz*=.6;b.vy=Math.min(1,b.vy);b.ownerId=null;b.controlled=false;return;}
 if(b.y>FIELD.goalHeight-BALL.radius&&(Math.abs(b.z)>line-BALL.radius||Math.abs(b.x)>FIELD.width/2-BALL.radius)){
  s.missTimer=.78;s.status='out';return;
 }
 if(Math.abs(b.x)>FIELD.width/2-BALL.radius){b.x=clamp(b.x,-FIELD.width/2+BALL.radius,FIELD.width/2-BALL.radius);b.vx*=-.65;}
 if(Math.abs(b.z)>line-BALL.radius&&!(goal&&(b.z<0||s.counter))){b.z=clamp(b.z,-line+BALL.radius,line-BALL.radius);b.vz*=-.65;}
 if(b.z<-line-FIELD.goalDepth){b.z=-line-FIELD.goalDepth;b.vz*=-.5;}
}
function goalFollowThrough(s,dt){
 const b=s.ball,sign=s.status==='conceded'?-1:1;
 b.z*=sign;b.vz*=sign;
 const back=-FIELD.length/2-FIELD.goalDepth+BALL.radius;
 const side=FIELD.goalWidth/2-BALL.radius;
 b.vy-=BALL.gravity*dt;
 b.y=clamp(b.y+b.vy*dt,BALL.radius,FIELD.goalHeight-BALL.radius);
 if(b.y===BALL.radius)b.vy=Math.abs(b.vy)>.8?-b.vy*.32:0;
 b.z+=b.vz*dt;
 if(b.z<back){b.z=back;b.vz=Math.min(2,-b.vz*.14);}
 b.x=clamp(b.x+b.vx*dt,-side,side);
 if(Math.abs(b.x)===side)b.vx*=-.15;
 b.vx*=Math.exp(-dt*3);
 if(b.vz>0)b.vz*=Math.exp(-dt*3);
 b.z*=sign;b.vz*=sign;
 for(const p of [...s.players,...s.rivals])move(p,0,0,false,dt);
 for(const k of [s.keeper,s.homeKeeper]){
  if(!k)continue;
  k.vx=0;k.recovery=Math.max(0,k.recovery-dt);
  k.reach=Math.min(k.reach,k.recovery*2.4);
  if(!k.recovery)k.dive=0;
 }
}
export function step(s,input={},dt=STEP,guest={}){
 if(s.match&&(input.reset||input.course||input.toggleAI)){
  const fresh=createState({match:!!input.reset});
  if(input.course)fresh.course=newRun();
  const best=s.courseBest;
  for(const key of Object.keys(s))delete s[key];
  Object.assign(s,fresh,{courseBest:best});return;
 }
 if(s.match&&s.match.phase==='finished')return;
 s.tick++;
 if(s.match){
  if(s.setKick&&s.ball.ownerId!==s.match.last)s.setKick=null;
  advantage(s);
  for(const team of [s.players,s.rivals])for(const q of team){
   if(q.challenge&&s.tick>=q.until)q.challenge=null;
   q.stagger=Math.max(0,(q.stagger||0)-dt);q.down=Math.max(0,(q.down||0)-dt);
  }
 }
 if(s.match&&clock(s,dt,input,guest))return;
 s.elapsed+=dt;
 if(input.toggleAI&&!s.course){
  s.rivals=createState({opposition:!s.rivals.length}).rivals;resetPositions(s);return;
 }
 if(input.course){s.course=s.course?null:newRun();resetPositions(s);return;}
 if(input.reset){resetPositions(s);return;}
 if(s.course?.finished)return;
 if(s.missTimer>0){
  s.missTimer=Math.max(0,s.missTimer-dt);
  const b=s.ball;
  b.x+=b.vx*dt;b.z+=b.vz*dt;b.vy-=BALL.gravity*dt;b.y=Math.max(BALL.radius,b.y+b.vy*dt);
  if(!s.missTimer)resetPositions(s);
  return;
 }
 if(s.goalTimer>0){
  goalFollowThrough(s,dt);s.goalTimer=Math.max(0,s.goalTimer-dt);
  if(!s.goalTimer){if(s.match)afterGoal(s);else resetPositions(s);}
  return;
 }
 if(s.hold){keeperTurn(s,input,guest,dt);return;}
 s.rushHome=!!(s.counter&&input.rush);
 s.rushAway=!!(s.duel&&!s.counter&&guest.rush);
 s.controlLock=Math.max(0,s.controlLock-dt);
 if(prepareHeaders(s,input,guest)){
  input={...input,tackle:false};guest={...guest,tackle:false};
 }
 const flip=s.duel&&s.counter;
 if(flip){reverseField(s);[input,guest]=[guest,input];}
 const defense=defending(s);
 if(defense&&input.manualSwitch)s.activeId=selectByDirection(s.players,s.activeId,input.x,input.z);
 if(input.gesture&&(s.action||s.ball.ownerId!==s.activeId))input={...input,skill:null};
 if(defense)input={...input,passDown:input.passDown||input.action==='pass',action:null,charge:false,push:false,run:false,skill:null,close:false};
 else if(input.gesture&&!input.action&&!s.action&&s.ball.ownerId===s.activeId){
  const runner=activePlayer(s),speed=Math.hypot(runner.vx,runner.vz);
  input={...input,x:speed>.4?Math.sin(runner.yaw):0,z:speed>.4?Math.cos(runner.yaw):0};
 }
 const passDown=input.passDown||input.action==='pass';
 const pressed=(passDown&&!s.passHeld)||input.passTap;
 s.passHeld=!!passDown;
 if(s.cancelHeld){
  if(!input.action&&!passDown&&!input.press&&!input.jockey&&!input.duel){s.cancelHeld=false;input={...input,run:false};}
  else input={...input,action:null,charge:false,push:false,run:false,close:false};
 }
 let p=activePlayer(s),mx=clamp(input.x||0,-1,1),mz=clamp(input.z||0,-1,1);
 const hasBall=!defense&&(s.ball.ownerId===p.id||(!s.controlLock&&s.ball.ownerId==null&&dist(p,s.ball)<1.25&&s.ball.y<.48));
 if(pressed&&s.action==='shoot'){
  scoop(s,p,input);input={...input,action:null,charge:false,push:false};
 }else if(!hasBall&&!s.action&&(pressed||(input.switch&&!s.lastSwitch))){
  const next=nearest(s,s.activeId);
  if(next){s.activeId=next.id;p=next;s.passTarget=null;s.meet=null;}
  s.cancelHeld=true;input={...input,action:null};
 }
 s.lastSwitch=!!input.switch;
 if(input.run&&hasBall&&!s.action)sendRunner(s,p,mx,mz);
 p.run=null;
 // Receiver meets the incoming pass if the user hasn't given movement input.
 if(s.meet && s.tick>s.meet.until){s.meet=null;s.passTarget=null;}
 if(s.meet&&s.meet.held!=null){
  if((mx||mz)&&Math.abs(Math.atan2(mx,mz)-s.meet.held)<.01)mx=mz=0;
  else s.meet.held=null;
 }
 // A missed pass must not leave the receiver waiting at the old meeting point.
 if(s.meet&&!s.meet.air&&strayPass(s)){s.meet=null;s.passTarget=null;}
 // Keep meeting the pass when the next direction is entered just before impact.
 const arriving=s.meet&&dist(s.ball,p)<Math.max(2.1,Math.hypot(s.ball.vx,s.ball.vz)*.19);
 if(s.meet?.kind==='through'||s.meet?.kind==='lob')input={...input,sprint:true};
 if(s.meet?.air&&s.passTarget===p.id){
   // Stay on the landing line. Keep the original input for the first touch.
   const point=intercept(s.ball,p.headUntil>=s.tick?2.08:BALL.radius);
   const flight=point.time,dx=point.x-p.x,dz=point.z-p.z;
   const scale=Math.max(s.meet.kind?.includes("ross")?2.4:1.22,Math.hypot(dx,dz));
   mx=dx/scale;mz=dz/scale;
   if(flight<.15){mx+=.12*(input.x||0);mz+=.12*(input.z||0);}
 }else if(s.meet && s.passTarget===p.id && ((!mx&&!mz)||arriving)){
   const d=dist(p,s.meet);
   if(d>.28){
     mx=(s.meet.x-p.x)/Math.max(1,d);
     mz=(s.meet.z-p.z)/Math.max(1,d);
   }
 }
 const button=input.action||(input.charge?'shoot':null);
 const winding=s.action||(button&&!s.controlLock&&(s.ball.ownerId===p.id||dist(p,s.ball)<1.25)&&s.ball.y<.7);
 // Keep the existing heading throughout the wind-up and release tick.
 if(winding){
  if(mx||mz)s.kickAim=Math.atan2(mx,mz);
  else if(!s.action)s.kickAim=p.yaw;
  else if(!button&&Number.isFinite(input.aim)&&!input.stickyAim)s.kickAim=input.aim;
 }
 s.helper=defense&&input.press?nearest(s,p.id)?.id:null;
 for(const q of s.players)q.onBall=q===p&&hasBall;
 const skill=skillMove(s,p,input,dt,move);
 // Without movement input the player goes after the ball. Aim and buttons stay untouched.
 const idle=!mx&&!mz&&!input.x&&!input.z&&!winding&&!input.jockey&&!input.contain&&!input.slide&&!input.tackle&&!input.duel;
 const auto=idle?toBall(s,p):null;
 if(auto){mx=auto.x;mz=auto.z;input={...input,sprint:input.sprint||auto.sprint};}
 if(defense)defendInput(s,p,auto?{...input,x:mx,z:mz}:input,dt);
 else{p.jockey=false;p.challenge=null;}
 if(!defense){
 if(p.scoop>0){
  p.scoop=Math.max(0,p.scoop-dt);
  move(p,Math.sin(p.scoopAngle),Math.cos(p.scoopAngle),false,dt,true);
 }else if(!skill)move(p,mx,mz,input.sprint,dt,input.close,!!winding);
 }
 // Other players offer predictable passing lanes, with bounded positional support.
 if(!s.match)for(const q of s.players){
  if(q.id===p.id)continue;
  if(defense){cover(s,q,dt);continue;}
  if(runForward(q,s.tick,dt,move))continue;
  const anchor=START.find(a=>a.id===q.id);
  const targetX=clamp(anchor.x+p.x*.25,-FIELD.width/2+2,FIELD.width/2-2);
  const targetZ=clamp(p.z+anchor.z-5+Math.min(0,p.vz)*.32,-FIELD.length/2+3,FIELD.length/2-3);
  const dx=targetX-q.x,dz=targetZ-q.z,d=Math.hypot(dx,dz);
  const chase=d>3&&dz<0;
  const pace=d>1.4?Math.min(1,d*.26):0;
  move(q,d?dx/d*pace:0,d?dz/d*pace:0,chase,dt);
 }
 // Possession is a proximity indicator, not a parent-child constraint.
 const b=s.ball,owner=s.players.find(q=>q.id===b.ownerId);
 if(owner&&(dist(owner,b)>1.9||b.y>.65)){b.ownerId=null;b.controlled=false;}
 if(!defense&&s.controlLock===0){
  const candidate=s.players.filter(q=>(b.ownerId===null||q.id===b.ownerId)&&dist(q,b)<PLAYER.controlRadius)
    .sort((a,c)=>dist(a,b)-dist(c,b)+(s.meet?.air?2*((c.id===s.passTarget)-(a.id===s.passTarget)):0))[0];
  if(candidate){
   const receiving=s.passTarget!==null||s.kickEvent?.pass&&b.ownerId===null;
   touchBall(s,candidate,candidate.id===p.id?input:{});
   if((receiving||s.match)&&b.ownerId===candidate.id&&!s.action)s.activeId=candidate.id;
  }
 }
 p=activePlayer(s);
 if(s.tick>=(p.scoopReady||0)&&!skill&&input.push&&!s.lastPush&&!s.action&&!input.action)p.pushBuffer=.16;
 s.lastPush=!!input.push;
 pushBall(s,p,input);
 if(button&&s.controlLock===0){
  if(!s.action&&b.y<.7&&(b.ownerId===p.id||dist(p,b)<1.25)){
   if(!winding)s.kickAim=(mx||mz)?Math.atan2(mx,mz):p.yaw;
   p.strikeFoot=footFor(p,b);s.action=button;s.modifier=input.modifier||null;s.charge=0;
  }
  if(s.action===button){
   s.lowCross=button==="cross"&&!!input.curve;
   s.modifier=input.modifier||s.modifier;
   s.charge=clamp(s.charge+dt/chargeTime,0,1);
   if(s.charge>1-1e-9)s.charge=1;
  }
 }else if(s.action){
  release(s,p);s.charge=0;s.action=null;s.modifier=null;
 }
 if(s.duel){
  const defender=humanDefense(s,guest,dt);
  tactics(s,p,dt,defender);
  if(flip)reverseField(s);
 }else if(s.match)tactics(s,p,dt);else contest(s,p,input,dt);
 if(s.match&&s.match.phase!=='live')return;
 if(s.match?.wall)holdWall(s);
 header(s);
 defend(s,dt);if(s.hold||s.match?.restart)return;
 const oldZ=b.z;
 simulateBall(s,dt);
 if(s.match&&s.match.phase!=='live')return;
 checkCourse(s,p,oldZ,dt);
 if((s.duel||!s.counter)&&s.status!=='goal'&&!s.missTimer){if(s.controlLock===0){
   if(b.controlled)s.status='dribble';
   else if(s.status!=='shot'||Math.hypot(b.vx,b.vz)<4||s.tick-s.kickEvent.tick>135)s.status='ready';
  }}
}
export function snapshot(s){const round=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,typeof v==='number'?Math.round(v*1000)/1000:v]));return {coordinateSystem:'x down on screen, y up, negative z screen-right attack',match:s.match,homeKeeper:s.homeKeeper,rivals:s.rivals.map(round),counter:s.counter,awayScore:s.awayScore,helper:s.helper,keeper:s.keeper,saves:s.saves,activeId:s.activeId,course:s.course,players:s.players.map(round),player:round(activePlayer(s)),ball:round(s.ball),score:s.score,attempts:s.attempts,passes:s.passes,charge:s.charge,kickAim:s.kickAim,action:s.action,status:s.status,tick:s.tick,goalTimer:s.goalTimer};}
