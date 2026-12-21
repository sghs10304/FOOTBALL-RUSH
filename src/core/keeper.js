import {collect,canHandle,insideBox} from './possession.js';
import {stat} from './ratings.js';
import {FIELD,clamp} from './config.js';

export function keeper(home=false){
 return {mode:"set",advanceUntil:0,followThrow:0,id:home?2:1,x:0,z:(home?-1:1)*(1.35-FIELD.length/2),yaw:home?Math.PI:0,vx:0,vz:0,kick:0,dive:0,reach:0,recovery:0};
}
export function defend(s,dt){
 if(s.course||s.hold)return;
 if(s.keeper)guard(s,s.keeper,1,dt);
 if(!s.hold&&s.homeKeeper&&s.match?.phase==='live')guard(s,s.homeKeeper,-1,dt);
}
function guard(s,k,dir,dt){
 k.followThrow=Math.max(0,(k.followThrow||0)-dt);
 k.kick=Math.max(0,k.kick-dt);
 const b=s.ball,dz=(b.z-k.z)*dir,speed=-b.vz*dir;
 if(s.match){
  const owner=s.match.stats[b.ownerId],enemy=b.controlled&&owner&&owner.away!==k.away;
  const range=Math.hypot(b.x-k.x,b.z-k.z),depth=28+b.z*dir;
  const cross=b.y>.65&&!!s.match.pass;
  const loose=b.ownerId==null&&Math.hypot(b.vx,b.vz)<10;
  const request=k.away?s.rushAway:s.rushHome;
  if(request||enemy&&depth<9&&Math.abs(b.x)<8||loose&&!cross&&depth<7&&range<6||cross&&depth<3.4&&range<4)k.advanceUntil=s.tick+10;
  const advance=request||s.tick<k.advanceUntil;
  if(advance&&!k.recovery&&depth>0){
   const cap=(request?7.5:6.15)*stat(k,'oneOnOne')/86;
   const travel=Math.min(cap/Math.max(.1,range),1/dt);
   k.vx=(b.x-k.x)*travel;k.vz=(b.z-k.z)*travel;
   k.x=clamp(k.x+k.vx*dt,-16,16);k.z=clamp(k.z+k.vz*dt,-27.6,27.6);
   k.mode='rush';k.yaw=Math.atan2(b.x-k.x,b.z-k.z);
  }else{k.mode=k.recovery?'dive':'set';k.yaw=k.away?0:Math.PI;k.vz=0;}
  if(range<(cross?1.33:enemy?.93:1.12)&&!k.recovery&&(enemy||!owner)&&b.y<(cross?2.67:1.65)&&depth>0&&s.match.last!==k.id){
   if(!canHandle(s,k)){
    if(request&&insideBox(b.x,b.z,k.away)&&insideBox(k.x,k.z,k.away)&&b.y>=.65&&range<1.25){
     collect(s,k,true);return;
    }
    if(b.y<.65){collect(s,k,false);return;}
   }else if(cross&&Math.hypot(b.vx,b.vz)>16){
    Object.assign(b,{vz:dir*12,vx:Math.sign(b.x||1)*7,vy:5,ownerId:null,controlled:false,spin:0});
    k.mode='punch';k.high=1;k.recovery=.45;s.match.last=k.id;s.match.pass=s.match.assist=null;s.controlLock=.25;s.status='save';return;
   }else if(Math.hypot(b.vx,b.vz)<stat(k,'handling')*.19){
    collect(s,k);return;
   }
  }
  if(advance&&!k.recovery&&speed<10)return;
 }
 const time=dz/Math.max(.01,speed);
 const incoming=speed>3&&time>=0&&time<1.6&&!b.controlled;
 const reacted=!(s.match?.pass&&Math.abs(b.vx)>speed*1.4)&&incoming&&s.tick-(dir<0?s.match.shotAt??0:s.kickEvent?.tick??0)>(s.match?4:6);
 // Include lateral curvature before the dive and sample the crossing height.
 const long=s.match&&s.kickEvent&&!s.kickEvent.pass&&s.kickEvent.z*dir>=-6&&s.tick-s.kickEvent.tick<210;
 // Spin decays in flight. Integrate the lateral deflection to the keeper plane.
 const projected=b.x+b.vx*time-(s.match&&incoming?b.vz*b.spin*.42*(time+Math.expm1(-time)):0);
 const set=long&&reacted;
 const height=b.y+b.vy*time-4.905*time*time;
 k.high=set&&time<.32&&height>1.7?clamp((.32-time)*6,0,1):Math.max(0,(k.high||0)-dt*5);
 // In matches, step towards the near post and anticipate repeated finishes.
 const limit=set?2.62:s.match?2.28*stat(k,'position')/86:1.76;
 const bias=s.match&&incoming?(k.read||0)*.65:0;
 const target=clamp(reacted?projected:b.x*.31+bias,-limit,limit);
 k.recovery=Math.max(0,k.recovery-dt);
 if(!k.recovery&&k.mode!=='rush'){
  const line=dir*((set?.56:1.35)-FIELD.length/2);
  k.z+=clamp(line-k.z,-dt*3,dt*3);
  const cap=reacted?(set?6.85:s.match?6.25*stat(k,"reflex")/86:4.25):3.1;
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
 const radius=s.match?.74+stretch*(repeated?1.34:1.2)*stat(k,"diving")/86:.62+stretch*.88;
 if(Math.abs(dx)>radius||b.y+b.vy*t>(set?2.38-.13*stretch:s.match?2.24-.16*stretch:2.14-.45*stretch))return;
 if(s.match&&!canHandle(s,k)&&b.y>.72)return;
 b.vz=dir*(8+speed*.25);b.vx=(dx<0?-1:1)*4.2;b.vy=2.7;
 b.ownerId=null;b.controlled=false;b.spin=0;
 if(s.match){
  s.match.stats[k.id].saves++;s.match.last=k.id;s.match.pass=s.match.assist=null;
 }
 if(dir>0)s.saves++;
 s.status='save';s.controlLock=.28;s.passTarget=null;s.meet=null;
 s.action=null;s.charge=0;s.modifier=null;
}
