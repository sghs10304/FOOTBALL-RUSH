import {BALL, FIELD, clamp} from './config.js';

export const chargeTime=50/60;
export const powerMin=.66,powerMax=.74;
export const perfect=power=>power>=powerMin-1e-8&&power<=powerMax+1e-8;

// Only assist within the requested lane. Power breaks ties between near and far runners.
export function passReceiver(s,p,aim,power){
 const fx=Math.sin(aim),fz=Math.cos(aim);
 let best=null,score=-Infinity;
 for(const q of s.players){
  if(q===p)continue;
  const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);
  const cosine=(dx*fx+dz*fz)/Math.max(.01,d);
  if(cosine<.52||d<.8)continue;
  const rank=cosine*6-Math.abs(d-(4+power*19))*.065;
  if(rank>score){best=q;score=rank;}
 }
 return best;
}

export function passPlan(ball,receiver,action,modifier,power,direction=Math.PI){
 const through=action==='through',high=action==='cross'||(through&&modifier==='lob');
 const driven=action==='pass'&&modifier==='drive';
 if(power>=1||!receiver){
  return {aim:direction,speed:power>=1?32:8+power*16+(driven?5:0),
   loft:power>=1?10:high?4+power*4:0,spin:0};
 }
 const lead=clamp(Math.hypot(receiver.x-ball.x,receiver.z-ball.z)*.026,.12,.46);
 const x=clamp(receiver.x+receiver.vx*lead,-FIELD.width/2+1,FIELD.width/2-1);
 const z=clamp(receiver.z+(through?Math.min(0,receiver.vz):receiver.vz)*lead-(through?2.6+2*power:0),-FIELD.length/2+1,FIELD.length/2-1);
 const dx=x-ball.x,dz=z-ball.z,distance=Math.hypot(dx,dz);
 let speed=clamp(distance*BALL.rollingDrag+(driven?10:4)+power*5,8,driven?31:26);
 let loft=0;
 if(high){
  const flight=clamp(distance/15+.38-power*.14,.7,2);
  loft=BALL.gravity*flight/2;
  speed=Math.min(BALL.maxSpeed,distance*BALL.drag/-Math.expm1(-BALL.drag*flight));
 }
 return {aim:Math.atan2(dx,dz),speed,loft,spin:0,x,z};
}

export function shotPlan(ball,aim,modifier,power){
 const curve=modifier==='curve',chip=modifier==='chip';
 const speed=perfect(power)&&!chip?34:(12+21*Math.max(.08,power))*(curve?.92:chip?.73:1);
 const distance=Math.max(.5,FIELD.length/2+ball.z);
 const side=Math.sign(ball.x)||1;
 const corner=perfect(power)&&Math.abs(Math.sin(aim))>.4?Math.sign(Math.sin(aim))*3.14:Math.abs(Math.sin(aim))>.4?Math.sign(Math.sin(aim))*2.75:0;
 const forward=Math.cos(aim)<-.4;
 const spin=curve?-side*.82:0;
 if(power>=1)return {aim,speed,loft:15,spin};
 const range=Math.hypot(distance,corner-ball.x);
 const time=-Math.log(Math.max(.1,1-range*BALL.drag/speed))/BALL.drag;
 if(forward){
  aim=Math.atan2(corner-ball.x,-distance);
  if(curve)aim+=spin*.42*(1+Math.expm1(-time)/time);
 }
 // Aim for increasing heights. A weak long shot can bounce before reaching goal.
 const targetHeight=.32+1.65*power+(curve?.18:0);
 const rise=targetHeight/Math.max(.32,time)+BALL.gravity*time/2;
 const loft=chip?7.6+power*2:Math.min(2.4+power*7.7,rise)+Math.max(0,power-.8)*16;
 return {aim,speed,loft,spin};
}
