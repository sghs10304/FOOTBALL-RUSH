import {FIELD,clamp} from './config.js';

export function keeper(){
 return {id:1,x:0,z:1.35-FIELD.length/2,yaw:0,vx:0,vz:0,kick:0,dive:0,reach:0,recovery:0};
}

// The keeper reads the moving ball after a reaction delay, then commits to one side.
export function defend(s,dt){
 const k=s.keeper,b=s.ball;
 if(!k||s.course)return;
 const time=(b.z-k.z)/Math.max(.01,-b.vz);
 const incoming=b.vz<-3&&time>=0&&time<1.5&&!b.controlled;
 const reacted=incoming&&s.tick-(s.kickEvent?.tick??0)>8;
 const projected=b.x+b.vx*time;
 const target=clamp(reacted?projected:b.x*.27,-1.65,1.65);
 k.recovery=Math.max(0,k.recovery-dt);
 if(!k.recovery){
  const cap=reacted?3.65:2.8;
  k.vx=clamp((target-k.x)*6,-cap,cap);
  k.x+=k.vx*dt;
  if(reacted&&time<.235&&Math.abs(projected-k.x)>.38&&b.y<3.4){
   k.dive=Math.sign(projected-k.x);k.recovery=.82;
  }
 }else k.vx=0;
 k.reach=k.recovery?Math.min(1,(.82-k.recovery)*5,k.recovery*3):0;
 if(!k.recovery)k.dive=0;
 const dz=b.z-k.z;
 if(b.vz>=0||dz<0||dz>-b.vz*dt+.12)return;
 const dx=b.x+b.vx*dt-k.x;
 const stretch=dx*k.dive>0?k.reach:0;
 if(Math.abs(dx)>.58+stretch*.82||b.y>2.09-.44*stretch)return;
 b.vz=8+Math.abs(b.vz)*.25;b.vx=(dx<0?-1:1)*4.2;b.vy=2.7;
 b.ownerId=null;b.controlled=false;b.spin=0;
 s.saves++;s.status='save';s.controlLock=.32;s.passTarget=null;s.meet=null;
 s.action=null;s.charge=0;s.modifier=null;
}
