import {FIELD,clamp} from './config.js';

export function sendRunner(s,p,x,z){
 const available=s.players.filter(q=>q!==p&&q.z> -FIELD.length/2+5&&!q.run);
 const score=q=>(q.x-p.x)*x+(q.z-p.z)*z-Math.abs(q.z-p.z)*.2;
 const q=available.sort((a,b)=>score(b)-score(a))[0];
 if(!q)return;
 q.run={x:q.x,end:Math.max(-FIELD.length/2+3,q.z-10),until:s.tick+102};
}
export function runForward(q,tick,dt,move){
 const r=q.run;
 if(!r)return false;
 const remaining=q.z-r.end;
 if(tick>=r.until||remaining<.35){q.run=null;return false;}
 move(q,clamp((r.x-q.x)*.6,-.45,.45),-Math.min(1,remaining/2),remaining>2,dt);
 return true;
}
export function scoop(s,p,input){
 const b=s.ball;
 s.action=null;s.charge=0;s.modifier=null;s.cancelHeld=true;
 if(Math.hypot(b.x-p.x,b.z-p.z)>1.5||b.y>.6)return;
 const dir=input.x||input.z?Math.atan2(input.x||0,input.z||0):p.yaw;
 const delta=Math.atan2(Math.sin(dir-p.yaw),Math.cos(dir-p.yaw));
 const angle=p.yaw+(Math.abs(delta)<.25?Math.PI*.46:clamp(delta,-2.35,2.35));
 const x=Math.sin(angle),z=Math.cos(angle);
 p.scoop=.27;p.scoopAngle=angle;p.touch=.24;p.burst=0;
 p.vx=x*4;p.vz=z*4;
 b.vx=(p.x+x*1.65-b.x)*4.45;b.vz=(p.z+z*1.65-b.z)*4.45;
 b.vy=1.25;b.spin=0;b.ownerId=p.id;b.controlled=true;b.touchDrag=1;
 s.status='scoop';s.controlLock=.23;
}
