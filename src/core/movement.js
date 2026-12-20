import {FIELD,PLAYER,clamp} from './config.js';

export function move(p,mx,mz,sprint,dt,close=false){
 const length=Math.hypot(mx,mz),moving=length>.05;
 mx/=Math.max(1,length);mz/=Math.max(1,length);
 p.inputX=mx;p.inputZ=mz;
 p.sprinting=!!sprint&&moving&&p.stamina>5;
 p.close=!!close&&moving;
 const drain=p.sprinting?PLAYER.staminaDrain: -PLAYER.staminaRecovery;
 p.stamina=clamp(p.stamina+(p.close? -Math.max(5,drain+4):-drain)*dt,0,100);

 const speed=Math.hypot(p.vx,p.vz);
 const alignment=moving&&speed>.1?(p.vx*mx+p.vz*mz)/(speed*Math.min(1,length)):1;
 const reverse=alignment<-.45&&speed>1;
 const cap=p.sprinting?(p.close?6.6:PLAYER.sprintSpeed):(p.close?4.15:PLAYER.speed);
 // Brake as a vector. Diagonal input has the same acceleration budget as axial input.
 const brake=!moving||alignment<.36||speed>cap+.1;
 const acc=brake?PLAYER.braking+(reverse?6:0):PLAYER.acceleration;
 const dx=mx*cap-p.vx,dz=mz*cap-p.vz;
 const f=Math.min(1,dt*acc*(p.close?1.22:1)/Math.max(.001,Math.hypot(dx,dz)));
 p.vx+=dx*f;p.vz+=dz*f;
 if(brake&&!p.brake)p.touch=Math.min(p.touch,.035);
 p.brake=brake?Math.min(1,speed/6):0;
 p.turn=0;
 if(moving){
  const delta=Math.atan2(mx,mz)-p.yaw;
  const angle=Math.atan2(Math.sin(delta),Math.cos(delta));
  const rate=(p.close?19:16)-Math.min(9,speed*1.08);
  p.turn=clamp(angle,-rate*dt,rate*dt);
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
 const cutting=p.brake>0||Math.abs(p.turn)>.025;
 const long=p.sprinting&&!p.close;
 const period=cutting?.083:p.close?.15:long?.35:.25;
 const running=Math.hypot(p.inputX,p.inputZ)>.05;
 const lead=cutting?.49:p.close?(p.sprinting?.58:.46):long?.68:.65;
 const cap=p.sprinting?(p.close?6.6:PLAYER.sprintSpeed):(p.close?4.15:PLAYER.speed);
 const fx=Math.sin(p.yaw),fz=Math.cos(p.yaw);
 const angle=p.yaw+(cutting?clamp(p.turn*3,-.65,.65):0);
 const side=cutting?0:long?.12:(p.foot===1?-.115:.115);
 const drive=running&&!settle;
 const moving=drive||(!settle&&speed>.5);
 const x=p.x-b.x+Math.sin(angle)*lead+fz*side;
 const z=p.z-b.z+Math.cos(angle)*lead-fx*side;
 const ax=p.inputX*cap-p.vx,az=p.inputZ*cap-p.vz;
 const ramp=Math.hypot(ax,az)/(period*(cutting?29:18));
 const avg=ramp>1?.5/ramp:1-.5*ramp;
 const drag=long&&!cutting?2.2:1.2;
 const gain=drag/Math.expm1(drag*period)+drag;
 const vx=moving?(x+(p.vx+ax*avg)*period)*gain:0;
 const vz=moving?(z+(p.vz+az*avg)*period)*gain:0;
 const scale=Math.min(1,(long?14:10)/Math.max(.01,Math.hypot(vx,vz)));
 const absorb=settle?.96:.97;
 b.vx+=(vx*scale-b.vx)*absorb;b.vz+=(vz*scale-b.vz)*absorb;b.spin*=.22;
 b.touchDrag=drag;p.touch=period-1e-8;
 if(moving){p.foot=long&&!cutting?1:p.foot===1?-1:1;p.stride=period;p.steps=long&&!cutting?2:1;}
}
