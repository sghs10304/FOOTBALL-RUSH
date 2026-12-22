import {recover} from './fitness.js';
import {prepare,distribution} from './restarts.js';
import {BALL,FIELD,clamp} from './config.js';
import {keeper} from './keeper.js';

export const GOAL_SECONDS=5.5;
const half=FIELD.length/2,side=FIELD.width/2;
const roles=['ST','LM','RM','DF'];
export const shirts={7:10,10:7,11:11,4:4,17:17,21:21,22:22,24:24,1:1,2:1};
const startX=[0,-8,8,0],startZ=[6,10,10,18];
export function initMatch(s,make){
 s.players=[7,10,11,4].map(id=>make({id,x:0,z:0}));
 s.rivals=[17,21,22,24].map(id=>make({id,x:0,z:0}));
 s.homeKeeper=keeper(true);
 const stats={};
 for(const [away,team] of [s.players,s.rivals].entries()){
  const lineup=[...team,away?s.keeper:s.homeKeeper];
  lineup.forEach((p,i)=>{
   p.role=roles[i]||'GK';p.away=!!away;
   stats[p.id]={id:p.id,number:shirts[p.id],role:p.role,away:p.away,goals:0,assists:0,shots:0,passes:0,complete:0,tackles:0,saves:0};
  });
 }
 s.match={phase:'live',period:1,remaining:90,stats,held:[0,0],last:7,goalLog:[],restart:null,
  pass:null,assist:null,transition:0,counts:{indirect:0,kickoff:0,corner:0,throw:0,goalKick:0,freeKick:0,penalty:0}};
 restart(s,'kickoff',false,0,0);
}
function resetPlayer(p,x,z){
 Object.assign(p,{strike:null,wallPose:false,afterUntil:0,judged:0,until:0,jump:0,leap:0,headUntil:0,x,z,vx:0,vz:0,yaw:p.away?0:Math.PI,kick:0,burst:0,touch:0,receive:0,run:null,
  pushPose:0,pushBuffer:0,trick:null,shield:false,challenge:null,followTime:0,plant:0,pivoting:false,scoop:0,stun:0,
  throwIn:false,throwMotion:0,followThrow:0,space:null,task:null,jockey:false,brake:0,turn:0,sprinting:false,close:false,readyAt:0,dribble:false,cooldown:0});
}
export function restart(s,kind,away,x,z){
 s.hold=null;s.setKick=null;s.match.wall=null;s.match.noHands=null;s.match.backpass=null;
 const m=s.match,dir=away?1:-1,team=away?s.rivals:s.players;
 const kick=kind==='kickoff',corner=kind==='corner',gk=kind==='goalKick';
 const foul=['freeKick','penalty','indirect'].includes(kind);
 if(kind==='penalty'){x=0;z=dir*21;}
 else if(foul){x=clamp(x,-16.9,16.9);z=clamp(z,-27.8,27.8);}
 else if(gk){x=4*(Math.sign(x)||1);z=-dir*(half-3);}
 else if(corner){x=(side-.2)*(Math.sign(x)||1);z=dir*(half-.2);}
 else if(!kick){x=side*(Math.sign(x)||1);z=clamp(z,-half+1,half-1);}
 const taker=gk?(away?s.keeper:s.homeKeeper):(team[kick||foul?0:x<0?1:2]||team.at(-1));
 for(const group of [s.players,s.rivals])group.forEach((q,i)=>{
  const sign=q.away?-1:1;
  let tx=q.baseX??startX[i],tz=sign*(q.baseZ??startZ[i]);
  if(!kick){
   tz=clamp(z*.71+sign*((q.baseZ??startZ[i])-8),-24,24);
   tx=clamp(tx+x*.24,-13,13);
   if(corner){
    tz=dir*(q.away===away?[23,19,19,9]:[14,21,21,24])[i];
    tx=[0,-5,5,q.away===away?1.8:.48][i];
    if(q.baseX!=null&&i!==0&&i!==3){
     tx+=q.baseX*.12;tz+=dir*(q.role==='DF'?(q.away===away?-3:1):q.role==='ST'?1:0);
    }
    if(q.away===away&&i===3){tx=Math.sign(x)*11;tz=dir*23;}
   }
   if(kind==='penalty'){
    tx=[-3,-8,8,3][i];tz=dir*(q.away===away?11:15);
   }
   if(gk){
    tz=dir*(q.away===away?[-4,-13,-13,-17]:[-9,-3,-3,8])[i];
    if(i===3&&q.away===away)tx=-x;
   }
   if(Math.hypot(tx-x,tz-z)<4)tx-=Math.sign(tx||1)*4;
  }
  if((kind==='freeKick'||kind==='indirect')&&q.away!==away&&dir*z>8&&i<Math.min(2,group.length-1)){
   const d=Math.max(.1,Math.hypot(x,dir*28-z));
   const gap=Math.min(4.7,d*.78),offset=(i-(Math.min(2,group.length-1)-1)/2)*.73;
   tx=x*(1-gap/d)+offset*(28-dir*z)/d;tz=z+(dir*28-z)*gap/d+offset*dir*x/d;
   m.wall??={taker:taker.id,x,z,spots:[]};
   m.wall.spots.push({id:q.id,x:tx,z:tz});
  }
  if(q===taker){tx=x*(corner||kind==='throw'?.96:1);tz=z-dir*.6;}
  resetPlayer(q,tx,tz);
  if(m.wall?.spots.some(a=>a.id===q.id)){q.wallPose=true;q.yaw=Math.atan2(x-tx,z-tz);}
 });
 // A restart can happen during mirrored guest play. Identity is permanent.
 for(const k of [s.keeper,s.homeKeeper])Object.assign(k,keeper(k===s.homeKeeper),{id:k.id});
 if(gk){taker.x=x;taker.z=z-dir*.55;}
 if(corner){taker.x=x+Math.sign(x)*.62;taker.z=z;taker.yaw=Math.atan2(-x,dir*23-z);}
 if(kind==='throw'){taker.yaw=-Math.sign(x)*Math.PI/2;taker.throwIn=true;taker.x=Math.sign(x)*17;taker.z=z;}
 Object.assign(s.ball,{bounceAt:null,x,z,y:kind==='throw'?1.93:BALL.radius,vx:0,vy:0,vz:0,spin:0,controlled:true,ownerId:taker.id,touchDrag:1.2});
 Object.assign(s,{counter:away,activeId:away||gk?(kick?s.players[0]:s.players.at(-1)).id:taker.id,charge:0,action:null,modifier:null,helper:null,
  status:'restart',passTarget:null,meet:null,kickEvent:null,goalTimer:0,controlLock:0,cancelHeld:false,lastPush:false});
 if(s.duel)s.remoteId=away&&!gk?taker.id:(kick?s.rivals[0]:s.rivals.at(-1)).id;
 m.advantage=null;
 m.indirect=kind==='indirect'?taker.id:null;m.last=taker.id;m.shotAt=null;m.pass=m.assist=null;m.phase='restart';m.counts[kind]++;
 const manual=(gk||corner||kind==='throw')&&(!away||s.duel);
 if(manual)s.kickAim=taker.yaw;
 m.restart={kind,away,x,z,manual,wait:manual?1.35:kick?1.95:1.8,taker:taker.id};
 if(corner)m.restart.target={x:0,z:dir*23};
}
export function trackPass(s,from,to){
 const m=s.match;
 m.stats[from.id].passes++;
 m.backpass=from.role!=='GK'?from.id:null;
 m.pass={from:from.id,to:to?.id,at:s.tick};
 m.last=from.id;m.assist=null;
 if(to&&from.role!=='DF'&&Math.abs(from.z)<23){
  from.run={x:from.x,end:clamp(from.z+(from.away?8:-8),-24,24),until:s.tick+90};
 }
}
export function touch(s,p){
 const m=s.match;
 if(!m||(m.last===p.id&&!m.pass))return;
 if(p.id!==m.last){m.noHands=m.backpass=null;s.setKick=null;}
 if(p.id!==m.indirect)m.indirect=null;
 const prev=m.stats[m.last];
 if(prev&&prev.away!==p.away){
  if(prev.role!=='GK')m.stats[p.id].tackles++;
  m.assist=null;m.transition=s.tick+115;
 }
 if(m.pass){
  const from=m.stats[m.pass.from];
  if(from.away===p.away&&from.id!==p.id&&s.tick-m.pass.at<155){
   from.complete++;m.assist={from:from.id,to:p.id,at:s.tick};
  }
  m.pass=null;
 }
 m.last=p.id;
}
export function finish(s){
 const m=s.match;
 m.phase='finished';s.status='finished';s.action=null;s.charge=0;
 m.ratings=Object.values(m.stats).map(p=>({...p,rating:Math.min(10,6+p.goals*.85+p.assists*.48+p.saves*.28+
  Math.min(1.2,p.tackles*.18)+Math.min(.7,p.complete*.12)+(p.away===(s.awayScore>s.score)?.3:0))}))
  .sort((a,b)=>b.rating-a.rating||b.goals-a.goals||b.assists-a.assists);
}
function periodEnd(s){
 const m=s.match;
 if(m.period===2&&s.score!==s.awayScore){finish(s);return;}
 m.phase='break';m.wait=4;s.status='break';s.charge=0;s.action=null;
}
// Count only the running portion of a stoppage and return it once at the end.
function delay(m,dt){
 if(m.period===3||m.added||m.remaining<=0||m.remaining===90)return;
 const amount=Math.min(m.remaining,dt*.65,12-(m.debt||0));
 m.remaining-=amount;m.debt=(m.debt||0)+amount;
}
export function clock(s,dt,input={},guest={}){
 const m=s.match;
 if(m.phase==='finished')return true;
 if(m.phase==='restart'||m.phase==='break'||s.goalTimer){
  for(const team of [s.players,s.rivals])for(const q of team)recover(q,dt,14);
 }
 if(m.phase==='break'){
  if((m.wait-=dt)<=0){
   m.debt=m.added=m.grace=0;m.period++;m.remaining=m.period===3?0:90;
   for(const p of [...s.players,...s.rivals]){p.stamina=100;p.load=(p.load||0)*.45;}
   restart(s,'kickoff',m.period===2,0,0);
  }
  return true;
 }
 if(m.phase==='restart'){
  const r=m.restart;
  if(r.kind!=='kickoff'&&!r.ready)delay(m,dt);
  if(r.target&&r.ready){
   const group=r.away?s.rivals:s.players;
   for(const [i,q] of group.entries())if(q.id!==r.taker&&i!==3){
    q.x+=clamp(r.target.x+(i===0?0:i===1?-3:3)-q.x,-dt*2,dt*2);
    q.z+=clamp(r.target.z-q.z,-dt*2,dt*2);
   }
  }
  if(r.kind==='penalty'&&(s.duel||r.away)){
   const k=r.away?s.homeKeeper:s.keeper,keys=r.away?input:guest;
   k.x=clamp(k.x+(r.away?1:-1)*(keys.x||0)*dt*3,-3,3);
   if(keys.action==='shoot'&&keys.x&&r.wait<.36){k.dive=-keys.x;k.recovery=.64;}
  }
  if(r.manual||r.kind==='throw'){
   const p=prepare(s,r.away?guest:input,dt);
   if(!p)return true;
   if(r.manual){
    const plan=distribution(s),b=s.ball,team=r.away?s.rivals:s.players;
    const receiver=team.find(q=>q.id===plan.receiver);
    const direct=s.action==='direct';
    if(direct){m.stats[p.id].shots++;m.shotAt=s.tick;if(!r.away)s.attempts++;}
    else trackPass(s,p,receiver);
    Object.assign(b,{vx:Math.sin(plan.aim)*plan.speed,vz:Math.cos(plan.aim)*plan.speed,vy:plan.loft,spin:plan.spin||0,controlled:false,ownerId:null});
    if(r.kind==='goalKick'||r.kind==='corner'){
     p.kick=.34;p.kickDir=plan.aim;
     s.kickEvent={tick:s.tick,pass:!direct,power:s.charge,id:p.id,x:b.x,y:b.y,z:b.z};
    }
    const next=receiver||team.filter(q=>q!==p).sort((a,c)=>Math.hypot(a.x-plan.x,a.z-plan.z)-Math.hypot(c.x-plan.x,c.z-plan.z))[0];
    if(r.away)s.remoteId=next.id;else{s.activeId=next.id;if(!direct)s.passes++;}
    s.passTarget=next.id;s.meet={x:plan.x,z:plan.z,until:s.tick+138,air:plan.loft>0};
    s.charge=0;s.action=null;s.status=direct?(r.away?'awayShot':'shot'):'pass';s.controlLock=.22;
    s.challengeUntil=s.tick+15;s.lostAt=s.tick;m.phase='live';m.restart=null;
    return true;
   }
  }
  if(r.kind==='throw'||(r.wait-=dt)<=0){
   m.phase='live';m.restart=null;
   s.status=r.away?'counter':'dribble';s.challengeUntil=s.tick+(r.kind==='kickoff'?66:24);
   m.openUntil=s.tick+(r.kind==='kickoff'?60:0);
   s.lostAt=s.tick;s.counterPass=false;
   const team=r.away?s.rivals:s.players;
   const taker=team.find(p=>p.id===r.taker)||(r.away?s.keeper:s.homeKeeper);
   taker.throwIn=false;
   if(['penalty','freeKick','indirect'].includes(r.kind)){
    s.setKick=r.kind;
    if(r.away&&!s.duel&&r.kind==='indirect'){
     feed(s,taker,team.find(q=>q!==taker));s.setKick=null;
    }else if(r.away&&!s.duel&&r.kind==='freeKick'&&r.z>10){
     const dz=28-r.z,dx=(r.x>=0?-2.25:2.25)-r.x,d=Math.hypot(dz,dx),v=20,t=d/v;
     Object.assign(s.ball,{vx:v*dx/d,vz:v*dz/d,vy:Math.min(7,1/t+4.905*t),controlled:false,ownerId:null});
     if(m.wall)m.wall.until=s.tick+26;
     taker.kick=.34;taker.kickDir=Math.atan2(dx,dz);m.stats[taker.id].shots++;
     s.kickEvent={tick:s.tick,pass:false,power:.6,id:taker.id,x:r.x,y:s.ball.y,z:r.z};
     s.setKick=null;s.status='awayShot';s.controlLock=.24;m.shotAt=s.tick;
    }
    if(r.kind==='penalty'&&r.away&&!s.duel){
     const dx=(s.tick%2?1:-1)*(2.1+s.tick%9*.13);
     Object.assign(s.ball,{vx:dx*3.5,vz:24.5,vy:5,controlled:false,ownerId:null});
     taker.kick=.34;taker.kickDir=Math.atan2(dx,7);m.stats[taker.id].shots++;
     s.setKick=null;s.status='awayShot';s.controlLock=.24;m.shotAt=s.tick;
    }
    return true;
   }
   if(r.kind!=='kickoff'||(r.away&&!s.duel)){
    let receiver=team.filter(p=>p!==taker).sort((a,b)=>Math.hypot(a.x-r.x,a.z-r.z)-Math.hypot(b.x-r.x,b.z-r.z))[0];
    if(r.kind==='corner')receiver=team[0];
    if(r.kind==='goalKick')receiver=team[[1,2,3][m.counts.goalKick%3]];
    if(r.kind==='kickoff')receiver=team[[1,2,3,2,1][m.counts.kickoff%5]];
    feed(s,taker,receiver&&receiver!==taker?receiver:team.find(q=>q!==taker),r.kind);
   }
  }
  return true;
 }
 if(s.goalTimer){delay(m,dt);return false;}
 if(m.period!==3&&m.remaining<=1e-7&&!m.added&&m.debt>0){
  m.remaining=m.added=Math.min(12,Math.ceil(m.debt));
 }
 if(m.added&&m.remaining<=1e-7&&(Math.abs(s.ball.z)>17||s.setKick)&&(m.grace||0)<2.4){
  m.grace=(m.grace||0)+dt;return false;
 }
 if(m.period!==3&&m.remaining<=1e-7){periodEnd(s);return true;}
 if(m.period!==3)m.remaining=Math.max(0,m.remaining-dt);
 else m.extra=(m.extra||0)+dt;
 m.held[+s.counter]++;
 return false;
}
export function afterGoal(s){
 const m=s.match;
 if(m.period===3){finish(s);return;}
 if(m.remaining<1e-7&&(!m.debt||m.added)){periodEnd(s);return;}
 restart(s,'kickoff',s.status==='goal',0,0);
}
export function feed(s,p,q,kind='pass'){
 const b=s.ball,m=s.match;
 const x=clamp(q.x+q.vx*.22,-15,15),z=clamp(q.z+q.vz*.22,-25,25);
 const dx=x-b.x,dz=z-b.z,d=Math.max(.1,Math.hypot(dx,dz));
 const air=kind==='corner'||kind==='throw';
 const t=clamp(d/15,.58,1.2),speed=air?d*.12/-Math.expm1(-.12*t):Math.min(26,d*.78+6);
 trackPass(s,p,q);
 Object.assign(b,{vx:dx/d*speed,vz:dz/d*speed,vy:air?4.905*t-(b.y-BALL.radius)/t:0,spin:0,ownerId:null,controlled:false});
 p.kick=kind==='throw'?0:.34;p.kickDir=Math.atan2(dx,dz);s.controlLock=.2;
 s.status=p.away?'awayPass':'pass';
 m.pass.x=x;m.pass.z=z;
 if(s.duel&&p.away){s.remoteId=q.id;s.passTarget=q.id;s.meet={x,z,until:s.tick+145,air};}
 if(!p.away){s.passes++;s.activeId=q.id;s.passTarget=q.id;s.meet={x,z,until:s.tick+145,air};}
}
export function boundary(s,oldX,oldZ){
 const b=s.ball,m=s.match;
 const xOut=Math.abs(b.x)>side+BALL.radius,zOut=Math.abs(b.z)>half+BALL.radius;
 if(!xOut&&!zOut)return;
 const tx=xOut?(Math.sign(b.x)*(side+BALL.radius)-oldX)/(b.x-oldX):Infinity;
 const tz=zOut?(Math.sign(b.z)*(half+BALL.radius)-oldZ)/(b.z-oldZ):Infinity;
 const last=m.stats[m.last];
 // A lost advantage takes priority over a throw or goal kick. A goal for
 // the fouled side is still allowed to stand.
 if(m.advantage&&s.tick<m.advantage.until){
  const f=m.advantage,away=m.stats[f.victim].away;
  const goal=tz<=tx&&away===(b.z>0)&&Math.abs(oldX+tz*(b.x-oldX))+BALL.radius<FIELD.goalWidth/2&&b.y+BALL.radius<FIELD.goalHeight;
  if(!goal&&!(m.shotAt>=f.tick&&last.away===away)){
   restart(s,'freeKick',away,f.x,f.z);return;
  }
  m.advantage=null;
 }
 if(tx<tz){restart(s,'throw',!last.away,b.x,oldZ+tx*(b.z-oldZ));return;}
 const away=b.z>0;
 const x=oldX+tz*(b.x-oldX);
 if(Math.abs(x)+BALL.radius<FIELD.goalWidth/2&&b.y+BALL.radius<FIELD.goalHeight){
  if(m.indirect===m.last){restart(s,'goalKick',!away,x,b.z);return;}
  if(away)s.awayScore++;else s.score++;
  const own=last.away!==away;
  if(!own)last.goals++;
  const assist=!own&&m.assist?.to===last.id&&s.tick-m.assist.at<360?m.assist.from:null;
  if(assist)m.stats[assist].assists++;
  let balance=0;
  const trailed=m.goalLog.some(g=>(balance+=g.away===away?1:-1)<0);
  m.goalLog.push({away,own,assist,trailed,tick:s.tick,id:last.id,period:m.period,second:Math.floor(m.period===3?m.extra||0:90+(m.added||0)-m.remaining)});
  m.phase='goal';s.goalTimer=GOAL_SECONDS;s.status=away?'conceded':'goal';
  s.action=null;s.charge=0;b.vx*=.28;b.vz*=.6;b.vy=Math.min(1,b.vy);b.ownerId=null;b.controlled=false;
 }else restart(s,last.away===away?'goalKick':'corner',!last.away,x,b.z);
}
