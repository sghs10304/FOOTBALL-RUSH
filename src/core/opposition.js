import {spend,fatigue} from './fitness.js';
import {move,contact} from './movement.js';
import {clamp} from './config.js';

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function chase(p,x,z,dt,sprint=false,pace=1){
 const dx=x-p.x,dz=z-p.z;
 const k=pace/Math.max(1.2,Math.hypot(dx,dz));
 move(p,dx*k,dz*k,sprint,dt);
}
// The pass has gone past its target or died, so whoever is waiting for it must go and get it.
export function strayPass(s){
 const b=s.ball,m=s.match?.pass;
 if(!m||m.x==null||b.ownerId!=null||b.y>.62)return false;
 return Math.hypot(b.vx,b.vz)<1.5||(m.x-b.x)*b.vx+(m.z-b.z)*b.vz<0&&Math.hypot(b.x-m.x,b.z-m.z)>1.25;
}
// Steering for a controlled player left without input: head for the ball.
export function toBall(s,p){
 const b=s.ball;
 if(!s.match||s.controlLock>0||p.challenge||b.ownerId!=null&&b.ownerId!==p.id&&(p.away?s.rivals:s.players).some(q=>q.id===b.ownerId))return null;
 const gap=distance(p,b);
 if(gap<(b.ownerId===p.id?1.05:.3))return null;
 const lead=Math.min(.45,gap/10),dx=b.x+b.vx*lead-p.x,dz=b.z+b.vz*lead-p.z;
 const d=Math.max(1,Math.hypot(dx,dz));
 return {x:dx/d,z:dz/d,sprint:gap>3};
}
export function defending(s){return !s.course&&s.rivals.length>0&&!!s.counter;}
export function possess(s,p){
 const b=s.ball;
 s.counter=s.rivals.includes(p);
 if(p.challenge){
  p.followTackle=p.challenge;p.followTime=p.challenge==='slide'?.31:.16;
  if(s.match){
   // Preserve the committed direction and impact for the follow-through,
   // even after switching sides or gaining possession.
   p.afterUntil=s.tick+(p.challenge==='slide'?10:4);
   p.afterSpeed=Math.hypot(p.vx,p.vz);p.afterContacts=0;
   // Keep the approach at the instant of the tackle even when the former
   // carrier turns to chase the loose ball a few frames later.
   p.afterRear=0;
   for(const v of p.away?s.players:s.rivals){
    const dx=v.x-p.x,dz=v.z-p.z;
    const heading=Math.hypot(v.vx,v.vz)>1?Math.atan2(v.vx,v.vz):v.yaw;
    if(dx*Math.sin(heading)+dz*Math.cos(heading)>.43*Math.hypot(dx,dz))p.afterRear|=1<<v.id;
   }
  }
  p.challenge=null;
 }
 if(s.counter){
  if(s.duel){
   s.remoteId=p.id;s.cancelHeld=true;s.passHeld=false;s.helper=null;s.lastPush=false;
   for(const q of s.rivals){q.challenge=null;q.jockey=false;}
  }
  s.lostAt=s.tick;s.counterPass=s.status==='awayPass';
  for(const q of s.players){q.run=null;q.trick=null;q.scoop=0;q.shield=false;q.pushBuffer=0;}
 }else{
  s.activeId=p.id;s.cancelHeld=true;s.helper=null;
  for(const q of s.players){q.challenge=null;q.jockey=false;}
 }
 s.controlLock=0;s.charge=0;s.action=s.modifier=s.meet=s.passTarget=null;
 s.challengeUntil=s.tick+21;
 b.ownerId=p.id;b.controlled=true;b.vy=0;b.spin=0;
 p.touch=0;p.burst=0;
 contact(p,b,false);
 s.status=s.counter?'counter':'won';
}
export function defendInput(s,p,input,dt){
 const b=s.ball,dx=b.x-p.x,dz=b.z-p.z,r=Math.max(.01,distance(b,p));
 const kind=input.slide?'slide':input.tackle?'stand':input.duel?'shoulder':null;
 const team=p.id>=17?'cityDefense':'rushDefense';
 const held=team+'Held';
 const rising=kind&&(!s[held]||kind!==s[held]);
 s[held]=kind;
 if(rising&&s.tick>=Math.max(s[team]||0,p.readyAt||0)){
  spend(p,kind==='slide'?3:kind==='stand'?1.3:1);
  p.afterUntil=0;p.challenge=kind;p.readyAt=s[team]=s.tick+({slide:144,stand:57,shoulder:39})[kind]+Math.round(5*fatigue(p));
  p.until=s.tick+({slide:27,stand:11,shoulder:8})[kind];
  p.lunge=Math.hypot(input.x||0,input.z||0)>.1?Math.atan2(input.x||0,input.z||0):Math.atan2(dx,dz);
 }
 if(s.tick>=p.until)p.challenge=null;
 p.jockey=!!input.jockey;p.contain=!!input.contain;
 if(p.challenge==='slide'){
  const speed=8*(p.until-s.tick)/27;
  p.vx=speed*Math.sin(p.lunge);p.vz=speed*Math.cos(p.lunge);p.yaw=p.lunge;
  move(p,0,0,false,dt,false,true);
 }else if(input.contain&&!input.jockey){
  const effort=clamp((r-.68)*1.15,0,1);
  move(p,dx/r*effort,dz/r*effort,input.sprint,dt);
  p.yaw=Math.atan2(dx,dz);
 }else if(input.jockey){
  const x=input.x||0,z=input.z||0;
  const auto=x||z?0:clamp((r-1.12)*.65,-.35,.9);
  move(p,x*.62+dx/r*auto,z*.62+dz/r*auto,false,dt);
  p.yaw=Math.atan2(dx,dz);
 }else move(p,input.x||0,input.z||0,input.sprint,dt);
}
export function cover(s,q,dt){
 if(q.id===s.helper)chase(q,s.ball.x,s.ball.z+.32,dt,true);
 else chase(q,s.ball.x*.52+(q.id===10?-3:3),Math.min(26,s.ball.z+4.2),dt,true);
}
export function separate(a,b){
 const d=distance(a,b);
 if(d>=.59)return;
 const x=d?(a.x-b.x)/d:1,z=d?(a.z-b.z)/d:0;
 const push=(.59-d)*.5;
 a.x=clamp(a.x+x*push,-16.55,16.55);b.x=clamp(b.x-x*push,-16.55,16.55);
 a.z=clamp(a.z+z*push,-27.55,27.55);b.z=clamp(b.z-z*push,-27.55,27.55);
}
export function contest(s,p,input,dt){
 if(s.course||!s.rivals.length)return;
 const b=s.ball,opp=s.rivals,carrier=opp.find(q=>q.id===b.ownerId);
 const nearest=distance(opp[0],b)<distance(opp[1],b)?opp[0]:opp[1];
 const mate=opp.find(q=>q!==carrier);
 for(const q of opp){
  if(q===carrier){
   const lane=Math.abs(q.x)>2?0:q.x+(p.x>q.x?-1.4:1.4);
   chase(q,lane,27.5,dt,false,.88);
   if(!q.touch)contact(q,b,false);
  }else if(carrier)chase(q,carrier.x>0?-5:5,Math.min(24,carrier.z+4),dt,true);
  else if(q===nearest){
   const offset=s.counter?0:Math.min(1.2,distance(q,b)*.09);
   chase(q,b.x+b.vx*.09,b.z-offset,dt,distance(q,b)>6,.84);
  }else chase(q,b.x*.45+(nearest.x>0?-3:3),Math.max(-24,b.z-7),dt,false,.94);
 }
 for(const q of opp)for(const player of s.players)separate(q,player);
 separate(opp[0],opp[1]);
 if(!s.counter){
  const owner=s.players.find(q=>q.id===b.ownerId);
  const reach=owner?.trick?.38:.82*(1-.37*screen(owner,nearest,b));
  if(s.tick>s.challengeUntil&&b.y<.5&&distance(nearest,b)<reach&&Math.hypot(b.vx,b.vz)<19){
   possess(s,nearest);
  }
  return;
 }
 const helper=s.players.find(q=>q.id===s.helper);
 if((s.tick>s.challengeUntil||p.challenge&&carrier&&s.tick-s.lostAt>=2)&&b.y<.58){
  const gap=distance(p,b);
  const toward=(b.x-p.x)*Math.sin(p.lunge||0)+(b.z-p.z)*Math.cos(p.lunge||0);
  if(p.challenge==='shoulder'&&carrier&&distance(p,carrier)<1.15){
   carrier.vx+=(carrier.x-p.x)*1.6;carrier.vz+=(carrier.z-p.z)*1.6;
  }
  const reach=p.challenge==='slide'?1.75:p.challenge==='stand'?1.43:p.challenge==='shoulder'?1.17:p.jockey?.79:.51;
  if(gap<reach&&(!p.challenge||toward>-.2||gap<.55))return possess(s,p);
  if(helper&&distance(helper,b)<.89)return possess(s,helper);
 }
 if(!carrier){
  if(s.status==='awayShot'&&b.vz<0)s.status='loose';
  if(s.tick>s.challengeUntil&&distance(nearest,b)<1.18&&b.y<.5&&s.status!=='awayShot')possess(s,nearest);
  return;
 }
 const age=s.tick-s.lostAt;
 const shoot=b.z>17&&age>26;
 const pass=!shoot&&!s.counterPass&&age>45&&distance(carrier,p)<3.6&&distance(carrier,mate)>3&&mate.z>carrier.z-1;
 if(!shoot&&!pass)return;
 const dx=(shoot?1.25:mate.x)-b.x,dz=(shoot?28:mate.z+1)-b.z;
 const scale=(shoot?20:12)/Math.max(.1,Math.hypot(dx,dz));
 Object.assign(b,{vx:dx*scale,vz:dz*scale,vy:shoot?3:0,ownerId:null,controlled:false,spin:0});
 carrier.kick=.34;carrier.kickDir=Math.atan2(dx,dz);
 s.status=shoot?'awayShot':'awayPass';s.counterPass=true;
 s.challengeUntil=s.tick+(pass?12:5);
}

// Only the arc screened by the carrier's body protects the ball.
// Sustained contact makes a side step effective even against a strong carrier.
export function screen(carrier,defender,b){
 if(!carrier?.shield)return 0;
 const x=carrier.x-defender.x,z=carrier.z-defender.z;
 const bx=b.x-carrier.x,bz=b.z-carrier.z;
 const dot=(x*bx+z*bz)/Math.max(.01,Math.hypot(x,z)*Math.hypot(bx,bz));
 return clamp((dot-.15)/.75,0,1)*(1-.62*(carrier.strain||0));
}
