import {exert,fatigue,spend} from './fitness.js';
import {stat} from './ratings.js';
import {FIELD,PLAYER,clamp} from './config.js';

function dribbleSpeed(p){
 const pace=p.role?1+(stat(p,'speed')-80)*.005:1;
 const sprint=p.role?9.65:PLAYER.sprintSpeed;
 const top=p.sprinting?(p.close?6.6:sprint):p.close?4.15:PLAYER.speed;
 return top*pace*(p.role&&p.onBall&&!p.close?.955:1)*(1-(p.sprinting?.105:.025)*fatigue(p));

}

export function move(p,mx,mz,sprint,dt,close=false,coast=false){
 for(const k of ['followThrow','burst','pushCooldown','pushBuffer','pushPose','receive','followTime'])p[k]=Math.max(0,(p[k]||0)-dt);
 p.dribble=false;p.plant=Math.max(0,(p.plant||0)-dt);
 // Aiming consumes the arrows, never the runner's existing velocity.
 if(coast){
  mx=p.vx;mz=p.vz;
  sprint=p.sprinting;close=p.close;
 }
 if(p.stagger>0){mx*=.5;mz*=.5;sprint=false;}
 if(p.down>0){mx=mz=0;sprint=false;coast=false;}
 const length=Math.hypot(mx,mz),moving=length>.05;
 mx/=Math.max(1,length);mz/=Math.max(1,length);
 p.inputX=mx;p.inputZ=mz;
 p.sprinting=!!sprint&&moving;
 p.close=!!close&&moving;
 const speed=Math.hypot(p.vx,p.vz);
 const alignment=moving&&speed>.1?(p.vx*mx+p.vz*mz)/(speed*Math.min(1,length)):1;
 const reverse=alignment<-.45&&speed>1;
 const cap=p.burst>0&&moving?(p.sprinting&&!p.close?10.8:7.6):dribbleSpeed(p);
 // Brake as a vector. Diagonal input has the same acceleration budget as axial input.
 const lateral=moving?Math.abs(p.vx*mz-p.vz*mx)/Math.min(1,length):0;
 const sliding=lateral>.65&&p.pivoting&&alignment<.995;
 p.pivoting=!coast&&moving&&speed>1&&(alignment<.36||!!sliding);
 const brake=!coast&&(!moving||alignment<.36||sliding||speed>cap+.1);
 const weight=p.onBall&&!p.close&&!p.receive;
 const base=p.burst>0&&moving?42:weight?(brake?(reverse?30:24):18.5):brake?PLAYER.braking+(reverse?10:5):PLAYER.acceleration+6;
 const acc=!p.role?base:base*(p.burst?1:(brake?.84:.67)*(1+(stat(p,brake?'balance':'acceleration')-80)*.009)*(brake?1:1-.30*Math.min(speed/10,1)));
 // Shed momentum along the old path before driving out of a sharp cut.
 // Keep a little lateral drive even on the first step so a cut responds immediately.
 const pivot=p.pivoting;
 const grip=!moving?1.73:pivot?(reverse?1.28:1.74):1;
 const drive=pivot?clamp((speed*alignment+.43*lateral)/cap,.15,1):1;
 const dx=mx*cap*drive-p.vx,dz=mz*cap*drive-p.vz;
 p.traction=acc*grip*(1-.09*fatigue(p))*(p.close?1.22:1);
 const f=Math.min(1,dt*p.traction/Math.max(.001,Math.hypot(dx,dz)));
 if(coast){
  // The next dribble touch must predict this same velocity, even mid-acceleration.
  const carryCap=dribbleSpeed(p);
  p.inputX=p.vx/carryCap;p.inputZ=p.vz/carryCap;
 }else{
  p.vx+=dx*f;p.vz+=dz*f;
 }
 if(!p.receive&&((brake&&!p.brake)||(!p.wasSprinting&&p.sprinting&&!p.burst)))p.touch=Math.min(p.touch,.035);
 const start=p.sprinting&&!p.wasSprinting;
 p.wasSprinting=p.sprinting;
 p.brake=brake?Math.min(1,speed/6):0;
 p.turn=0;
 if(moving&&!coast){
  const delta=Math.atan2(mx,mz)-p.yaw;
  const angle=Math.atan2(Math.sin(delta),Math.cos(delta));
  if(!p.receive&&Math.abs(angle)>.55&&!p.burst)p.touch=Math.min(.035,p.touch);
  const rate=(1-.055*fatigue(p))*(p.burst>0?21:(p.close?21:weight?15.5:17)-Math.min(8,speed)*(pivot?.72:1))*(p.role?1+(stat(p,'agility')-80)*.007:1);
  p.turn=clamp(angle,-rate*dt,rate*dt);
  if(speed>2.6&&Math.abs(angle)>.62&&!p.plant&&alignment<.8){
   p.plant=.16;p.plantSide=-Math.sign(angle);p.plantYaw=p.yaw;
  }
  p.yaw+=p.turn;
 }
 const oldX=p.x,oldZ=p.z;
 p.x=clamp(p.x+p.vx*dt,-FIELD.width/2+.45,FIELD.width/2-.45);
 p.z=clamp(p.z+p.vz*dt,-FIELD.length/2+.45,FIELD.length/2-.45);
 const actual=Math.hypot(p.x-oldX,p.z-oldZ)/Math.max(dt,.0001);
 const top=p.role?9.65*(1+(stat(p,'speed')-80)*.005):PLAYER.sprintSpeed;
 exert(p,actual,top,dt,p.plant===.16&&speed>4,start&&actual>.05);
 p.kick=Math.max(0,p.kick-dt);p.touch=Math.max(0,p.touch-dt);
}


// Predict the runner's travel through this stride, including acceleration.
// A cut uses several short contacts around the plant foot.
export function contact(p,b,settle){
 const speed=Math.hypot(p.vx,p.vz);
 const cutting=(b.ownerId!==p.id&&speed>5)||p.brake>0||Math.abs(p.turn)>.025;
 const long=p.sprinting&&!p.close;
 const period=(cutting?.083:speed<4&&!p.close?.133:p.close?.15:long?25/60:.25)*(p.role?1+(80-stat(p,'dribble'))*.003:1);
 const running=Math.hypot(p.inputX,p.inputZ)>.05;
 const lead=(1+.045*fatigue(p))*(cutting?.49:p.close?(p.sprinting?.58:.46):long?(p.role?.87:.76):.65)*(p.role?1+(80-stat(p,'control'))*.005:1);
 const cap=dribbleSpeed(p);
 const fx=Math.sin(p.yaw),fz=Math.cos(p.yaw);
 const angle=p.yaw+(cutting?clamp(p.turn*3,-.65,.65):0);
 const foot=Math.abs(p.turn)>.035?Math.sign(p.turn):p.foot===1?-1:1;
 const side=foot*(cutting?.065:long?.085:.115);
 const drive=running&&!settle;
 const moving=drive||(!settle&&speed>.5);
 const x=p.x-b.x+Math.sin(angle)*lead+fz*side;
 const z=p.z-b.z+Math.cos(angle)*lead-fx*side;
 const ax=p.inputX*cap-p.vx,az=p.inputZ*cap-p.vz;
 const ramp=Math.hypot(ax,az)/(period*(p.traction||PLAYER.acceleration));
 const avg=ramp>1?.5/ramp:1-.5*ramp;
 const drag=long&&!cutting?1.85:1.2;
 const gain=(drag/Math.expm1(drag*period)+drag)*(1+drag/120);
 const vx=moving?(x+(p.vx+ax*avg)*period)*gain:0;
 const vz=moving?(z+(p.vz+az*avg)*period)*gain:0;
 const scale=Math.min(1,(long?14:10)/Math.max(.01,Math.hypot(vx,vz)));
 const absorb=settle?.96:p.onBall&&speed>2&&!p.close?(cutting?.80:.89):.97;
 b.vx+=(vx*scale-b.vx)*absorb;b.vz+=(vz*scale-b.vz)*absorb;b.spin*=.22;
 b.touchDrag=drag;p.touch=period-1e-8;
 if(moving){p.foot=foot;p.stride=period;p.steps=long&&!cutting?2:1;p.dribble=true;}
}

// One push per press. A heavy touch frees the ball, so the runner can miss it.
export function pushBall(s,p,input){
 const b=s.ball;
 if(!p.pushBuffer||p.pushCooldown>0||s.action||input.action||s.controlLock>0)return;
 const distance=Math.hypot(p.x-b.x,p.z-b.z);
 if(distance>1.18||b.y>.42||b.ownerId!==p.id)return;
 const long=p.sprinting&&!p.close;
 const aim=Math.hypot(p.inputX,p.inputZ)>.1?Math.atan2(p.inputX,p.inputZ):p.yaw;
 const x=Math.sin(aim),z=Math.cos(aim);
 const forward=Math.max(0,p.vx*x+p.vz*z);
 const speed=long?11.85+.30*forward:6.6+.63*forward;
 b.vx=x*speed;b.vz=z*speed;b.vy=0;b.spin=0;
 b.controlled=false;b.ownerId=null;
 p.dribble=false;p.pushBuffer=0;p.pushPose=.24;p.pushCooldown=long?.82:.52;
 spend(p,long?3:1);
 p.burst=long?.46:.24;
 p.touch=s.controlLock=long?.32:.2;
 s.status='push';
}
