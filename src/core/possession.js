import {BALL,clamp} from './config.js';
import {passPlan,shotPlan} from './kicks.js';
import {stat} from './ratings.js';
import {restart,trackPass} from './match.js';
import {chase,possess} from './opposition.js';

export const insideBox=(x,z,away)=>Math.abs(x)<=10&&z*(away?-1:1)>=17&&Math.abs(z)<=28;
export function canHandle(s,k){
 const m=s.match;
 return insideBox(s.ball.x,s.ball.z,k.away)&&insideBox(k.x,k.z,k.away)&&
  !(m.backpass!=null&&m.last===m.backpass&&m.stats[m.last]?.away===k.away)&&
  !(m.noHands===k.id&&m.last===k.id)&&!(m.pass&&m.stats[m.pass.from]?.away===k.away&&m.pass.from!==k.id);
}
export function collect(s,k,hands=true){
 const m=s.match,b=s.ball;
 if(hands&&!canHandle(s,k)){
  // The automatic keeper uses his feet. Penalise only an actual illegal hand contact.
  if(insideBox(b.x,b.z,k.away)&&Math.hypot(b.x-k.x,b.z-k.z)<1.3)
   restart(s,'indirect',!k.away,b.x,clamp(b.z,-24,24));
  return false;
 }
 s.setKick=null;m.backpass=null;
 if(m.stats[m.last]?.away!==k.away&&s.status!=='dribble'&&hands)m.stats[k.id].saves++;
 m.last=k.id;m.assist=m.pass=null;
 s.hold={id:k.id,hands,time:0,armed:false};
 k.mode=hands?'catch':'feet';k.recovery=k.dive=k.reach=k.vx=k.vz=0;
 Object.assign(s,{counter:k.away,action:null,charge:0,status:'keeper',meet:null,passTarget:null,controlLock:0});
 Object.assign(b,{controlled:true,ownerId:k.id,vx:0,vy:0,vz:0,spin:0});
 follow(k,b,hands);return true;
}
function follow(k,b,hands){
 const d=hands?.31:.52;
 b.x=k.x+Math.sin(k.yaw)*d;b.z=k.z+Math.cos(k.yaw)*d;b.y=hands?1.1:BALL.radius;
}
export function keeperTurn(s,home,guest,dt){
 const h=s.hold,k=h.id===1?s.keeper:s.homeKeeper,b=s.ball;
 const team=k.away?s.rivals:s.players,enemy=k.away?s.players:s.rivals,side=k.away?-1:1;
 const ai=k.away&&!s.duel,keys=k.away?guest:home;
 h.time+=dt;
 if(h.hands&&h.time>=8-1e-7){restart(s,'corner',!k.away,k.x,k.z);return;}
 if(!keys.action)h.armed=true;
 const dx=side*(keys.x||0),dz=side*(keys.z||0),speed=h.hands?3.3:keys.close?3.6:keys.sprint?7.2:5.2;
 const len=Math.max(1,Math.hypot(dx,dz));
 k.vx=dx*speed/len;k.vz=dz*speed/len;
 k.x=clamp(k.x+k.vx*dt,h.hands?-9.6:-16,h.hands?9.6:16);
 k.z=side*clamp(side*(k.z+k.vz*dt),h.hands?17.4:-27,27.35);
 if(dx||dz)k.yaw=Math.atan2(dx,dz);
 else if(h.time<=dt)k.yaw=k.away?0:Math.PI;
 k.mode=h.hands?'hold':'feet';follow(k,b,h.hands);
 for(const [i,q] of team.entries())chase(q,q.baseX||[-6,-11,11,5][i],side*([0,9,9,17][i]),dt);
 const nearest=enemy.reduce((a,q)=>Math.hypot(q.x-k.x,q.z-k.z)<Math.hypot(a.x-k.x,a.z-k.z)?q:a);
 for(const q of enemy){
  const other=k.away?home:guest;
  if((s.duel||k.away)&&q.id===(k.away?s.activeId:s.remoteId))chase(q,q.x-side*(other.x||0)*3,q.z-side*(other.z||0)*3,dt,other.sprint);
  else if(!h.hands&&q===nearest)chase(q,k.x,k.z,dt,true);
  else chase(q,q.x,side*Math.min(15,side*q.z),dt);
 }
 if(!h.hands&&Math.hypot(nearest.x-b.x,nearest.z-b.z)<.94){
  s.hold=null;k.mode='return';possess(s,nearest);s.match.last=nearest.id;return;
 }
 const action=ai?(h.time>1.15?'pass':null):h.armed?keys.action:null;
 if(!action)return;
 if(action==='through'&&h.hands){
  h.hands=h.armed=false;h.time=0;s.match.noHands=k.id;k.mode='feet';follow(k,b,false);return;
 }
 const short=action==='pass',throwing=h.hands&&action!=='shoot';
 let target,best=-Infinity;
 for(const q of team){
  const x=q.x-b.x,z=q.z-b.z,d=Math.hypot(x,z);
  const score=(Math.sin(k.yaw)*x+Math.cos(k.yaw)*z)/Math.max(.01,d)*8-Math.abs(d-(short?10:24))*.23;
  if(score>best){best=score;target=q;}
 }
 if(!h.hands){
  const local=q=>({...q,x:q.x*side,z:q.z*side,vx:q.vx*side,vz:q.vz*side,yaw:q.yaw-(k.away?Math.PI:0)});
  const aim=local(k).yaw,shot=action==='shoot';
  const plan=shot?shotPlan(local(b),aim,keys.modifier,.64):
   passPlan(local(b),local(target),action,keys.modifier,.48,aim,{match:s.match,tick:s.tick,rivals:enemy.map(local),lowCross:keys.curve},local(k));
  Object.assign(b,{vx:side*plan.speed*Math.sin(plan.aim),vz:side*plan.speed*Math.cos(plan.aim),vy:plan.loft,spin:plan.spin,controlled:false,ownerId:null});
  k.kick=.34;k.kickDir=plan.aim+(k.away?Math.PI:0);k.mode='release';
  s.match.noHands=k.id;
  Object.assign(s,{hold:null,controlLock:.3,cancelHeld:true,challengeUntil:s.tick+10,lostAt:s.tick,
   kickEvent:{tick:s.tick,pass:!shot,power:.55,id:k.id,x:b.x,y:b.y,z:b.z}});
  if(shot){
   s.match.stats[k.id].shots++;s.match.shotAt=s.tick;s.status=k.away?'awayShot':'shot';
   if(!k.away)s.attempts++;
  }else{
   trackPass(s,k,target);s.status='pass';s.passTarget=target.id;
   if(k.away)s.remoteId=target.id;else{s.activeId=target.id;s.passes++;}
   s.meet={x:side*plan.x,z:side*plan.z,kind:plan.kind,air:plan.loft>2,until:s.tick+150};
  }
  return;
 }
 const x=target.x,z=target.z;
 const yaw=Math.atan2(x-b.x,z-b.z)+(100-stat(k,'kick'))*.001*Math.sin(s.tick);
 const d=Math.hypot(x-b.x,z-b.z),t=clamp(d/17+.29,.64,1.85);
 const v=short?Math.min(23,d*BALL.rollingDrag+5):action==='shoot'?29:d*BALL.drag/-Math.expm1(-BALL.drag*t);
 b.y=short?.32:h.hands?1.25:BALL.radius;
 Object.assign(b,{vx:v*Math.sin(yaw),vz:v*Math.cos(yaw),vy:short?-.8:action==='shoot'?7.2:4.905*t+(BALL.radius-b.y)/t,ownerId:null,controlled:false});
 k.yaw=k.kickDir=yaw;k.kick=throwing?0:.34;k.followThrow=throwing?.3:0;k.mode='release';
 trackPass(s,k,target);s.match.noHands=k.id;
 if(k.away)s.remoteId=target.id;else{s.activeId=target.id;s.passes++;}
 Object.assign(s,{hold:null,controlLock:.32,status:'pass',passTarget:target.id,meet:{x,z,air:!short,until:s.tick+145},cancelHeld:true,challengeUntil:s.tick+9,lostAt:s.tick});
}
