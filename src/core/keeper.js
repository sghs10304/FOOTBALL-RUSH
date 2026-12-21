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
 const reacted=incoming&&s.tick-(dir<0?s.match.shotAt??0:s.kickEvent?.tick??0)>6;
 const projected=b.x+b.vx*time;
 // In matches, step towards the near post and anticipate repeated finishes.
 const limit=s.match?2.01:1.76;
 const bias=s.match&&incoming?(k.read||0)*.65:0;
 const target=clamp(reacted?projected:b.x*.31+bias,-limit,limit);
 k.recovery=Math.max(0,k.recovery-dt);
 if(!k.recovery){
  const line=dir*(1.35-FIELD.length/2);
  k.z+=clamp(line-k.z,-dt*3,dt*3);
  const cap=reacted?(s.match?5.3:4.25):3.1;
  k.vx=clamp((target-k.x)*7,-cap,cap);k.x+=k.vx*dt;
  if(reacted&&time<.255&&Math.abs(projected-k.x)>.36&&b.y<3.4){
   k.dive=dir*Math.sign(projected-k.x);k.recovery=.76;
  }
 }else k.vx=0;
 k.reach=k.recovery?Math.min(1,(.76-k.recovery)*5.4,k.recovery*3.3):0;
 if(!k.recovery)k.dive=0;
 if(speed<=0||dz<0||dz>speed*dt+.12)return;
 const dx=b.x+b.vx*dt-k.x;
 const stretch=dx*k.dive*dir>0?k.reach:0;
 const repeated=s.match&&Math.sign(projected)===k.read;
 if(s.match)k.read=Math.sign(projected);
 const radius=s.match?.68+stretch*(repeated?1.24:1.06):.62+stretch*.88;
 if(Math.abs(dx)>radius||b.y>2.14-(s.match?.32:.45)*stretch)return;
 b.vz=dir*(8+speed*.25);b.vx=(dx<0?-1:1)*4.2;b.vy=2.7;
 b.ownerId=null;b.controlled=false;b.spin=0;
 if(s.match){
  s.match.stats[k.id].saves++;s.match.last=k.id;s.match.pass=s.match.assist=null;
 }
 if(dir>0)s.saves++;
 s.status='save';s.controlLock=.28;s.passTarget=null;s.meet=null;
 s.action=null;s.charge=0;s.modifier=null;
}
