import {fatigue} from './fitness.js';
import {challenge,canReachBall} from './rules.js';
import {stat} from './ratings.js';
import {move,contact} from './movement.js';
import {chase,possess,separate,screen,strayPass} from './opposition.js';
import {feed,touch,restart} from './match.js';
import {clamp} from './config.js';
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const lane=(a,b,p)=>{
 const x=b.x-a.x,z=b.z-a.z;
 const t=clamp(((p.x-a.x)*x+(p.z-a.z)*z)/(x*x+z*z+.001),0,1);
 return Math.hypot(p.x-a.x-x*t,p.z-a.z-z*t);
};
const closest=(team,b)=>team.reduce((a,c)=>gap(a,b)<gap(c,b)?a:c);

function support(s,q,team,enemies,dt){
 const b=s.ball,dir=q.away?1:-1,m=s.match;
 const forward=['ST','LW','RW'].includes(q.role),back=q.role==='DF';
 const wide=q.baseX!=null?Math.sign(q.baseX):q.role==='LM'?-1:q.role==='RM'?1:0;
 const fast=s.tick<m.transition;
 let x=wide?(q.baseX||wide*8.6)+b.x*.16:back?b.x*.43:-b.x*.38;
 let z=b.z+dir*(back?-10:forward?9:fast?6:q.role==='CM'?.6:2.3);
 if(q.run){
  z=q.run.end;x=q.run.x;
  if(s.tick>=q.run.until||dir*(z-q.z)<.45)q.run=null;
 }
 if(m.pass?.to===q.id&&m.pass.x!=null&&!strayPass(s)){
  chase(q,m.pass.x,m.pass.z,dt,true);return;
 }
 if((!q.run&&s.tick%9===q.id%9)||!q.space){
  // Compare the lane from the ball, clearance at reception and team spacing.
  let best=-Infinity;
  for(const [sx,sz] of [[0,0],[3,2],[-3,2],[2,-3],[-2,-3]]){
   const point={x:clamp(x+sx,-14,14),z:clamp(z+dir*sz,-24,24)};
   const path=Math.min(...enemies.map(e=>lane(b,point,e)));
   const room=Math.min(...enemies.map(e=>gap(e,point)));
   const spacing=Math.min(...team.filter(t=>t!==q).map(t=>gap(t,point)));
   const score=Math.min(3,path)*stat(q,'vision')*.02+Math.min(5,room)+Math.min(5,spacing)-Math.hypot(sx,sz)*.57-gap(point,q)*.12;
   if(score>best){best=score;q.space=point;}
  }
 }
 if(!q.run){x=q.space.x;z=q.space.z;}
 q.task=q.run?'overlap':back?'anchor':fast?'break':'support';
 chase(q,clamp(x,-15,15),clamp(z,-24,24),dt,!!q.run||fast||Math.abs(z-q.z)>7);
}
function attack(s,q,dt){
 const b=s.ball,m=s.match;
 const near=closest(s.players,q),pressure=gap(q,near);
 const dir=near.x>q.x?-1:1;
 chase(q,clamp(-q.x*.15+dir*(pressure<3?4:1),-9,9),27,dt,pressure<3,.93);
 if(!q.touch)contact(q,b,false);
 q.task='carry';
 const age=s.tick-s.lostAt;
 if(age<15||s.tick%5)return;
 const range=28-b.z;
 const clear=Math.min(...s.players.map(e=>lane(b,{x:0,z:28},e)))>1.15;
 if(range<5||range<12&&Math.abs(b.x)<7&&(clear||age>85)){
  const side=s.homeKeeper.x>.45?-1:s.homeKeeper.x<-.45?1:((s.tick+q.id)%2?1:-1);
  const placement=pressure<2.2?1.3+(s.tick%8)*.43:1.95+(s.tick%15)*.107;
  const dx=side*placement-b.x,dz=Math.max(1,range),d=Math.hypot(dx,dz);
  const power=19+s.tick%8,t=d/power;
  Object.assign(b,{vx:dx/d*power,vz:dz/d*power,vy:Math.min(7,(.7+(s.tick%7)*.16)/t+4.905*t),spin:0,ownerId:null,controlled:false});
  s.status='awayShot';s.controlLock=.25;s.challengeUntil=s.tick+7;
  q.kick=.34;q.kickDir=Math.atan2(dx,dz);m.last=q.id;m.stats[q.id].shots++;m.shotAt=s.tick;
  return;
 }
 let target,high=-Infinity;
 for(const t of s.rivals){
  if(t===q||gap(t,q)<3||gap(t,q)>21)continue;
  const free=Math.min(...s.players.map(e=>gap(t,e)));
  const corridor=Math.min(...s.players.map(e=>lane(b,t,e)));
  const score=(t.z-q.z)*.47+Math.min(6,free)-gap(q,t)*.2+Math.min(2,corridor)*1.3;
  if(corridor>1.18&&score>high){high=score;target=t;}
 }
 if(target&&age>33&&high>(pressure<3?1:6)&&range>5){
  feed(s,q,target);s.challengeUntil=s.tick+10;
 }
}
function defendShape(s,team,enemies,active,dt){
 const b=s.ball,dir=team===s.players?1:-1;
 const available=team.filter(q=>q!==active);
 const pressure=s.helper&&(s.duel||team===s.players)?available.find(q=>q.id===s.helper):
  active&&gap(active,b)<4?active:closest(available,b);
 const threats=enemies.filter(e=>e.id!==b.ownerId).sort((a,c)=>(c.z-a.z)*dir);
 const spare=available.filter(q=>q!==pressure);
 const coverScore=q=>Math.abs(q.x-b.x)*.25+Math.abs(q.z-(b.z+dir*5))*.35-(q.role==='DF'?4:0)-stat(q,'awareness')*.05;
 const anchor=spare.sort((a,c)=>coverScore(a)-coverScore(c))[0];
 const carrier=enemies.find(t=>t.id===b.ownerId);
 for(const q of available){
  let x,z;
  if(q.wallPose)continue;
  if(q===pressure){
   q.task='press';
   if(carrier?.trick&&gap(carrier,q)<2.65&&q.readTrick!==carrier.trick){
    q.readTrick=carrier.trick;q.stun=s.tick+11;
   }
   if(q.stun>s.tick){move(q,Math.sign(q.vx||1)*.45,0,false,dt);continue;}
   x=b.x+b.vx*.17;z=b.z+b.vz*.17+dir*.36;
   if(carrier?.shield&&gap(q,carrier)<2.3){
    // Step around the carrier rather than pushing directly through their spine.
    const side=q.x>=carrier.x?1:-1;
    const offset=.89*screen(carrier,q,b);
    x+=side*offset*Math.abs(Math.cos(carrier.yaw));
    z+=side*offset*Math.sin(carrier.yaw);
   }
   if(s.tick<s.match.openUntil&&!s.counter)z=Math.min(-5,z-2.5);
  }else if(q===anchor){
   q.task='cover';x=b.x*.65+(q.baseX||0)*.4;z=dir*clamp(dir*b.z+6,6,24.6);
   if(dir*b.z>7&&pressure&&gap(pressure,b)>2.1){
    x=b.x*.9;z=b.z+dir*clamp(1.1+dir*b.vz*.25,1.1,3.4);
   }
  }else{
   const target=threats.length?threats.reduce((a,c)=>gap(a,q)+.3*Math.abs(a.x-(q.baseX||0))<gap(c,q)+.3*Math.abs(c.x-(q.baseX||0))?a:c):carrier||b;
   threats.splice(threats.indexOf(target),1);
   q.task='mark';
   x=target.x*.65+b.x*.19+(q.baseX||0)*.16;z=target.z*.71+b.z*.29+dir*1.1;
   if(!b.controlled&&lane(b,{x:b.x+b.vx*.5,z:b.z+b.vz*.5},q)<2.5*stat(q,'awareness')/80){
    x=b.x+b.vx*.23;z=b.z+b.vz*.23;q.task='intercept';
   }
  }
  chase(q,clamp(x,-16,16),clamp(z,-26,26),dt,gap(q,{x,z})>4,q===pressure?.89:1);
 }
}
export function tactics(s,p,dt,defender){
 const b=s.ball,m=s.match;
 const offense=s.counter?s.rivals:s.players,defense=s.counter?s.players:s.rivals;
 const carrier=offense.find(q=>q.id===b.ownerId);
 if(carrier&&gap(carrier,b)>2.1){b.controlled=false;b.ownerId=null;return;}
 const loose=b.ownerId==null&&(!m.pass||strayPass(s))?closest(offense,b):null;
 for(const q of offense){
  if(q===p)continue;
  if(q===carrier&&q.away)attack(s,q,dt);
  else if(q===loose)chase(q,b.x,b.z,dt,true);
  else support(s,q,offense,defense,dt);
 }
 if(defender)p=defender;
 defendShape(s,defense,offense,defender||(s.counter?p:null),dt);
 // Resolve contacts before separation and before a tackle can change owner.
 // A player may foul an off-ball runner or make contact after winning the ball.
 for(const q of defense){
  if(q.challenge||q.afterUntil>=s.tick||q.sprinting||q.contain){
   for(const v of offense)if(challenge(s,q,v))return;
  }else if(carrier&&b.ownerId===carrier.id&&challenge(s,q,carrier))return;
 }
 for(const q of offense)if(q.afterUntil>=s.tick){
  for(const v of defense)if(challenge(s,q,v))return;
 }
 for(const a of s.players)for(const r of s.rivals)separate(a,r);
 for(const group of [s.players,s.rivals])for(let i=1;i<group.length;i++)
  for(let j=0;j<i;j++)separate(group[i],group[j]);
 if(b.y>.62)return;
 if(s.counter&&b.ownerId===null&&s.controlLock<=0&&Math.hypot(b.vx,b.vz)<19){
  const q=closest(s.rivals,b);
  if(gap(q,b)<1.15){possess(s,q);touch(s,q);return;}
 }
 if(m.pass&&s.tick-m.pass.at>115)m.pass=null;
 if(s.tick<=s.challengeUntil&&!((s.duel||s.counter)&&p.challenge&&s.tick-s.lostAt>=2))return;
 if(Math.hypot(b.vx,b.vz)>20){
  // A planted defender can block a low shot even when it is too fast to trap.
  for(const q of defense)if(!q.wallPose&&gap(q,b)<.58){
   b.vz*=-.35;b.vx=b.vx*.4+(q.x>b.x?-5:5);b.vy=2.1;
   m.last=q.id;m.assist=null;s.challengeUntil=s.tick+9;s.status='block';break;
  }
  return;
 }
 for(const q of defense){
  if(q.wallPose||q.stun>s.tick||q.down>0)continue;
  const d=gap(q,b);
  let reach=q===p?q.jockey?.82:.49:q.id===s.helper?.98:.78;
  if(q.challenge&&!canReachBall(s,q))continue;
  if(q===p&&p.challenge){
   const toward=(b.x-p.x)*Math.sin(p.lunge)+(b.z-p.z)*Math.cos(p.lunge);
   if(toward<-.2&&d>.55)continue;
   reach=p.challenge==='slide'?1.75:p.challenge==='stand'?1.43:1.17;
   if(p.challenge==='shoulder'&&carrier&&gap(carrier,p)<1.15){
    carrier.vx+=(carrier.x-p.x)*1.6;carrier.vz+=(carrier.z-p.z)*1.6;
   }
  }
  if(carrier?.shield){
   const cover=screen(carrier,q,b);
   if(q.contain||q.task==='press')reach=Math.max(.94,reach);
   reach=reach*(1-.35*cover)+.26*(carrier.strain||0);
  }
  if(carrier?.trick)reach*=.58;
  const key=q.challenge==='stand'?'stand':q.challenge==='slide'?'slide':carrier?'mark':'intercept';
  reach*=1+(stat(q,key)-75)*.004-.045*fatigue(q);
  if(q===p&&q.contain&&!carrier&&d<1.18&&Math.abs(b.z)>15){
   touch(s,q);Object.assign(b,{vx:(q.x>0?-1:1)*5,vz:q.away?19:-19,vy:6,controlled:false,ownerId:null});
   q.kick=.34;q.kickDir=q.away?0:Math.PI;s.controlLock=.26;s.status='clear';return;
  }
  if(d<reach){
   possess(s,q);touch(s,q);return;
  }
 }
}
