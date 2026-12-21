import {FIELD,clamp} from './config.js';

export function keeper(home=false){
 return {id:home?2:1,x:0,z:(home?-1:1)*(1.35-FIELD.length/2),yaw:home?Math.PI:0,vx:0,vz:0,kick:0,dive:0,reach:0,recovery:0};
}
export function defend(s,dt){
 if(s.course)return;
 if(s.keeper)guard(s,s.keeper,1,dt);
 if(s.homeKeeper)guard(s,s.homeKeeper,-1,dt);
}
function guard(s,k,dir,dt){
 k.kick=Math.max(0,k.kick-dt);
 const b=s.ball,dz=(b.z-k.z)*dir,speed=-b.vz*dir;
 const time=dz/Math.max(.01,speed);
 const incoming=speed>3&&time>=0&&time<1.6&&!b.controlled;
 const reacted=incoming&&s.tick-(dir<0?s.match.shotAt??0:s.kickEvent?.tick??0)>(s.match?4:6);
 // Include lateral curvature before the dive and sample the crossing height.
 const long=s.match&&s.kickEvent&&!s.kickEvent.pass&&s.kickEvent.z*dir>=-6&&s.tick-s.kickEvent.tick<210;
 // Spin decays in flight. Integrate the lateral deflection to the keeper plane.
 const projected=b.x+b.vx*time-(s.match&&incoming?b.vz*b.spin*.42*(time+Math.expm1(-time)):0);
 const set=long&&reacted;
 const height=b.y+b.vy*time-4.905*time*time;
 k.high=set&&time<.32&&height>1.7?clamp((.32-time)*6,0,1):Math.max(0,(k.high||0)-dt*5);
 // In matches, step towards the near post and anticipate repeated finishes.
 const limit=set?2.62:s.match?2.28:1.76;
 const bias=s.match&&incoming?(k.read||0)*.65:0;
 const target=clamp(reacted?projected:b.x*.31+bias,-limit,limit);
 k.recovery=Math.max(0,k.recovery-dt);
 if(!k.recovery){
  const line=dir*((set?.56:1.35)-FIELD.length/2);
  k.z+=clamp(line-k.z,-dt*3,dt*3);
  const cap=reacted?(set?6.85:s.match?6.25:4.25):3.1;
  k.vx=clamp((target-k.x)*(set?11:7),-cap,cap);k.x+=k.vx*dt;
  if(reacted&&time<(set?.19:.255)&&Math.abs(projected-k.x)>(set?.56:.36)&&b.y<3.4){
   k.dive=dir*Math.sign(projected-k.x);k.recovery=.76;
  }
 }else k.vx=0;
 k.reach=k.recovery?Math.min(1,(.76-k.recovery)*(s.match?6.8:5.4),k.recovery*3.3):0;
 if(!k.recovery)k.dive=0;
 if(speed<=0||dz<0||dz>speed*dt+.12)return;
 const t=Math.min(dt,dz/speed);
 const dx=b.x+b.vx*t-k.x;
 const stretch=dx*k.dive*dir>0?k.reach:0;
 const repeated=s.match&&Math.sign(projected)===k.read;
 if(s.match)k.read=Math.sign(projected);
 const radius=s.match?.74+stretch*(repeated?1.34:1.2):.62+stretch*.88;
 if(Math.abs(dx)>radius||b.y+b.vy*t>(set?2.38-.13*stretch:s.match?2.24-.16*stretch:2.14-.45*stretch))return;
 b.vz=dir*(8+speed*.25);b.vx=(dx<0?-1:1)*4.2;b.vy=2.7;
 b.ownerId=null;b.controlled=false;b.spin=0;
 if(s.match){
  s.match.stats[k.id].saves++;s.match.last=k.id;s.match.pass=s.match.assist=null;
 }
 if(dir>0)s.saves++;
 s.status='save';s.controlLock=.28;s.passTarget=null;s.meet=null;
 s.action=null;s.charge=0;s.modifier=null;
}
