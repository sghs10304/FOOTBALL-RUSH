import {FIELD,PLAYER,clamp} from './config.js';

function dribbleSpeed(p){
 return p.sprinting ? (p.close ? 6.6 : PLAYER.sprintSpeed) : (p.close ? 4.15 : PLAYER.speed);
}

export function move(p,mx,mz,sprint,dt,close=false,coast=false){
 for(const k of ['followThrow','burst','pushCooldown','pushBuffer','pushPose','receive','followTime'])p[k]=Math.max(0,(p[k]||0)-dt);
 p.dribble=false;p.plant=Math.max(0,(p.plant||0)-dt);
 // Aiming consumes the arrows, never the runner's existing velocity.
 if(coast){
  mx=p.vx;mz=p.vz;
  sprint=p.sprinting;close=p.close;
 }
 const length=Math.hypot(mx,mz),moving=length>.05;
 mx/=Math.max(1,length);mz/=Math.max(1,length);
 p.inputX=mx;p.inputZ=mz;
 // Once empty, recover a usable reserve before sprinting again.
 if(p.stamina<=5)p.tired=true;else if(p.stamina>=25)p.tired=false;
 p.sprinting=!!sprint&&moving&&!p.tired;
 p.close=!!close&&moving;
 const drain=p.sprinting?PLAYER.staminaDrain: -PLAYER.staminaRecovery;
 p.stamina=clamp(p.stamina+(p.close? -Math.max(5,drain+4):-drain)*dt,0,100);

 const speed=Math.hypot(p.vx,p.vz);
 const alignment=moving&&speed>.1?(p.vx*mx+p.vz*mz)/(speed*Math.min(1,length)):1;
 const reverse=alignment<-.45&&speed>1;
 const cap=p.burst>0&&moving?(p.sprinting&&!p.close?10.8:7.6):dribbleSpeed(p);
 // Brake as a vector. Diagonal input has the same acceleration budget as axial input.
 const brake=!coast&&(!moving||alignment<.36||speed>cap+.1);
 const weight=p.onBall&&!p.close&&!p.receive;
 const acc=p.burst>0&&moving?42:weight?(brake?(reverse?30:24):18.5):brake?(moving?PLAYER.braking+(reverse?10:5):PLAYER.coasting):PLAYER.acceleration+6;
 const dx=mx*cap-p.vx,dz=mz*cap-p.vz;
 const f=Math.min(1,dt*acc*(p.close?1.22:1)/Math.max(.001,Math.hypot(dx,dz)));
 if(coast){
  // The next dribble touch must predict this same velocity, even mid-acceleration.
  const carryCap=dribbleSpeed(p);
  p.inputX=p.vx/carryCap;p.inputZ=p.vz/carryCap;
 }else{
  // Ordinary turns bend the run on an arc. Cuts past 100 degrees still brake and replant.
  const bend=moving&&speed>2.5&&!p.burst&&!p.direct?Math.atan2(p.vz*mx-p.vx*mz,p.vx*mx+p.vz*mz):0;
  if(Math.abs(bend)>.05&&Math.abs(bend)<1.75){
   const heading=Math.atan2(p.vx,p.vz),turn=Math.min(Math.abs(bend),dt*(weight?28:32)*(p.close?1.22:1)/speed);
   const want=cap*Math.min(1,length)*(1-.12*Math.min(1,Math.abs(bend)/1.57));
   const pace=speed+clamp(want-speed,-dt*14,dt*acc);
   const next=heading+Math.sign(bend)*turn;
   p.vx=Math.sin(next)*pace;p.vz=Math.cos(next)*pace;
  }else{p.vx+=dx*f;p.vz+=dz*f;}
 }
 if(!p.receive&&((brake&&!p.brake)||(!p.wasSprinting&&p.sprinting&&!p.burst)))p.touch=Math.min(p.touch,.035);
 p.wasSprinting=p.sprinting;
 p.brake=brake?Math.min(1,speed/6):0;
 p.turn=0;
 if(moving&&!coast){
  const delta=Math.atan2(mx,mz)-p.yaw;
  const angle=Math.atan2(Math.sin(delta),Math.cos(delta));
  if(!p.receive&&Math.abs(angle)>.55&&!p.burst)p.touch=Math.min(.035,p.touch);
  const rate=p.burst>0?21:(p.close?21:weight?15.5:17)-Math.min(8,speed);
  p.turn=clamp(angle,-rate*dt,rate*dt);
  if(speed>2.6&&Math.abs(angle)>.62&&!p.plant){
   p.plant=.16;p.plantSide=-Math.sign(angle);p.plantYaw=p.yaw;
  }
  p.yaw+=p.turn;
 }
 p.x=clamp(p.x+p.vx*dt,-FIELD.width/2+.45,FIELD.width/2-.45);
 p.z=clamp(p.z+p.vz*dt,-FIELD.length/2+.45,FIELD.length/2-.45);
 p.kick=Math.max(0,p.kick-dt);p.touch=Math.max(0,p.touch-dt);
}


// Predict the runner's travel through this stride, including acceleration.
// A cut uses several short contacts around the plant foot.
export function contact(p,b,settle){
 const speed=Math.hypot(p.vx,p.vz);
 const cutting=(b.ownerId!==p.id&&speed>5)||p.brake>0||Math.abs(p.turn)>.025;
 const long=p.sprinting&&!p.close;
 const period=cutting?.083:speed<4&&!p.close?.133:p.close?.15:long?25/60:.25;
 const running=Math.hypot(p.inputX,p.inputZ)>.05;
 const lead=cutting?.49:p.close?(p.sprinting?.58:.46):long?.76:.65;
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
 const ramp=Math.hypot(ax,az)/(period*(p.onBall&&!p.close?(cutting?29:18.5):cutting?32:24));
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
 if(distance>1.18||b.y>.42||p.stamina<10||b.ownerId!==p.id)return;
 const long=p.sprinting&&!p.close;
 const aim=Math.hypot(p.inputX,p.inputZ)>.1?Math.atan2(p.inputX,p.inputZ):p.yaw;
 const x=Math.sin(aim),z=Math.cos(aim);
 const forward=Math.max(0,p.vx*x+p.vz*z);
 const speed=long?11.85+.30*forward:6.6+.63*forward;
 b.vx=x*speed;b.vz=z*speed;b.vy=0;b.spin=0;
 b.controlled=false;b.ownerId=null;
 p.dribble=false;p.pushBuffer=0;p.pushPose=.24;p.pushCooldown=long?.82:.52;
 p.stamina-=long?10:4;
 p.burst=long?.46:.24;
 p.touch=s.controlLock=long?.32:.2;
 s.status='push';
}
