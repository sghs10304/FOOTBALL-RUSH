import {FIELD,PLAYER,clamp} from './config.js';

export function move(p,mx,mz,sprint,dt,close=false){
 const length=Math.hypot(mx,mz),moving=length>.05;
 mx/=Math.max(1,length);mz/=Math.max(1,length);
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

// A contact changes velocity only. Compensate for rolling friction until the next stride.
export function contact(p,b,settle){
 const speed=Math.hypot(p.vx,p.vz);
 const period=p.brake?.10:p.close?.115:p.sprinting?.265:.185;
 const lead=p.brake?.45:p.close?.48:p.sprinting?1.09:.74;
 const moving=speed>.45&&!settle;
 const gain=p.brake?7:p.close?6:3.5,carry=1+period*.4;
 const vx=moving?p.vx*carry+(Math.sin(p.yaw)*lead+p.x-b.x)*gain:0;
 const vz=moving?p.vz*carry+(Math.cos(p.yaw)*lead+p.z-b.z)*gain:0;
 const limit=p.sprinting?11:8.2;
 const scale=Math.min(1,limit/Math.max(.001,Math.hypot(vx,vz)));
 const absorb=settle?.96:.90;
 b.vx+=(vx*scale-b.vx)*absorb;b.vz+=(vz*scale-b.vz)*absorb;b.spin*=.22;
 p.touch=period;
}
