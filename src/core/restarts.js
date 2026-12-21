import {BALL,clamp} from './config.js';
import {chargeTime} from './kicks.js';

// Aim in the taker's half-plane. A horizontal command at the sideline
// still puts the throw inside the pitch.
export function prepare(s,input,dt){
 const r=s.match.restart,b=s.ball,throwing=r.kind==='throw';
 const team=r.away?s.rivals:s.players;
 const p=throwing||r.target?team.find(q=>q.id===r.taker):r.away?s.keeper:s.homeKeeper;
 const side=r.away?-1:1;
 const manual=r.manual;
 r.wait-=dt;
 if(!manual){
  p.throwMotion=clamp(1-r.wait/.22,0,1);
  if(r.wait>0)return;
 }else{
  if(!r.ready){
   if(r.wait>0)return;
   r.ready=true;r.wait=12;r.armed=!input.action;
  }
  if(!r.armed&&!input.action)r.armed=true;
  if(!r.release){
   if(r.target){
    r.target.x=clamp(r.target.x+side*(input.x||0)*dt*7,-10,10);
    r.target.z=-side*clamp(-side*r.target.z-(input.z||0)*dt*6,15,26);
    r.bend=(input.curve?-1:1)*Math.sign(r.x)*side;
    s.kickAim=Math.atan2(r.target.x-r.x,r.target.z-r.z);
   }else if(input.x||input.z){
    const dx=side*(input.x||0),dz=side*(input.z||0);
    const inward=-Math.sign(r.x);
    s.kickAim=throwing?Math.atan2(inward*Math.max(.31,inward*dx),dz):Math.atan2(dx,-side*Math.max(.38,-side*dz));
   }
   if(r.armed&&input.action){
    s.action=throwing?'throw':input.action==='pass'?'pass':r.target&&input.action==='shoot'?'direct':'cross';
    r.low=!!(r.target&&input.close);
    s.charge=Math.min(1,s.charge+dt/chargeTime);
   }
   if((s.action&&!input.action)||(s.duel&&r.wait<=0)){
    s.action??=throwing?'throw':'pass';r.release=.2;
   }
  }
  p.yaw=s.kickAim;
  if(!r.release)return;
  r.release-=dt;
  p.throwMotion=throwing?clamp(1-r.release/.2,0,1):0;
  if(r.release>0)return;
 }
 if(throwing){
  p.throwIn=false;p.followThrow=.24;p.throwMotion=0;
  b.x=p.x+Math.sin(p.yaw)*.42;b.z=p.z+Math.cos(p.yaw)*.42;b.y=1.84;
 }
 return p;
}

export function distribution(s){
 const r=s.match.restart,throwing=r.kind==='throw',low=s.action==='pass';
 if(r.target){
  const team=(r.away?s.rivals:s.players).filter(p=>p.id!==r.taker);
  const target=low?(team.find(p=>p.role==='DF')||team.at(-1)):r.target;
  const {x,z}=s.action==='direct'?{x:Math.sign(r.x)*1.4,z:(r.away?1:-1)*28}:target,dx=x-r.x,dz=z-r.z,d=Math.hypot(dx,dz);
  const gap=p=>Math.hypot(p.x-x,p.z-z);
  const q=team.sort((a,b)=>gap(a)-gap(b))[0];
  const t=clamp(d/16+.32-.48*s.charge,.83,1.58);
  const spin=low?0:(r.bend||0)*.94;
  // Compensate for angular velocity decaying exponentially during the flight.
  const aim=Math.atan2(dx,dz)+spin*.42*(1+Math.expm1(-t)/t);
  const speed=low?d*BALL.rollingDrag+5+5*s.charge:d*BALL.drag/-Math.expm1(-BALL.drag*t);
  const loft=low?0:BALL.gravity*(t+1/60)/2+(1.94-BALL.radius)/t;
  return {aim,speed,loft:r.low?1.4:loft,spin,receiver:q.id,x,z,t};
 }
 const reach=throwing?5+14*s.charge:low?7+19*s.charge:16+24*s.charge;
 const fx=Math.sin(s.kickAim),fz=Math.cos(s.kickAim);
 const b=s.ball;
 let aim=s.kickAim,d=reach,receiver,best=-Infinity;
 for(const q of r.away?s.rivals:s.players){
  if(q.id===r.taker)continue;
  const x=q.x-b.x,z=q.z-b.z,len=Math.hypot(x,z);
  const dot=(x*fx+z*fz)/Math.max(len,.01),error=Math.abs(len-reach);
  if(dot<.83||error>5||len<2)continue;
  const score=dot*10-error*.36;
  if(score>best){best=score;aim=Math.atan2(x,z);d=len;receiver=q.id;}
 }
 const t=throwing?.56+d*.035:.67+d*.023;
 const speed=low?d*BALL.rollingDrag+4:d*BALL.drag/-Math.expm1(-BALL.drag*t);
 const loft=low?0:BALL.gravity*t/2+(BALL.radius-b.y)/t+.08;
 return {aim,speed,loft,receiver,x:b.x+Math.sin(aim)*d,z:b.z+Math.cos(aim)*d};
}
