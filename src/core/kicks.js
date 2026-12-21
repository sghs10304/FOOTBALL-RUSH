import {precision,stat} from './ratings.js';
import {BALL, FIELD, clamp} from './config.js';

export const chargeTime=42/60;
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
  const run=s.action==='through'?(q.run?1.2:0)+clamp(-q.vz*.085,-.4,.6):0;
  const rank=cosine*6+run-Math.abs(d-(4+power*19))*.065;
  if(rank>score){best=q;score=rank;}
 }
 return best;
}

export function passPlan(ball,receiver,action,modifier,power,direction=Math.PI,s,p){
 const through=action==='through',high=action==='cross'||(through&&modifier==='lob');
 const driven=action==='pass'&&modifier==='drive';
 if(power>=1||!receiver){
  return {aim:direction,speed:power>=1?32:8+power*16+(driven?5:0),
   loft:power>=1?10:high?4+power*4:0,spin:0};
 }
 const range=Math.hypot(receiver.x-ball.x,receiver.z-ball.z);
 const lead=clamp(range*(through?.048:.016),.08,through?.75:.29);
 let x=receiver.x+receiver.vx*lead;
 let z=receiver.z+receiver.vz*lead;
 const cross=action==='cross',low=cross&&s?.lowCross;
 const early=cross&&ball.z>-9;
 if(through){
  const run=(receiver.run?1.1:0)+Math.min(1,Math.max(0,-receiver.vz)*.17);
  const space=2.7+power*4.9+run;
  x+=Math.sin(direction)*space*.42;
  z=Math.min(receiver.z,z)-space;
  if(s?.match){
   let best=-Infinity,offset=0;
   for(const lateral of [0,-2,2]){
    const room=Math.min(5,...s.rivals.map(d=>Math.hypot(d.x-x-lateral,d.z-z)));
    const value=room*stat(p,'vision')/80-Math.abs(lateral)*.65;
    if(value>best){offset=lateral;best=value;}
   }
   x+=offset;
  }
 }
 if(s?.match&&p){
  const pressure=Math.max(0,1-Math.min(...s.rivals.map(d=>Math.hypot(d.x-p.x,d.z-p.z)))/3);
  const risk=precision(p,ball,cross?'cross':through||range>14?'longPass':'shortPass')+.23*pressure+(p.sprinting?.23:0)+(1-Math.cos(direction-p.yaw))*.1;
  const error=(cross?3.7:through?1.7:.72)*risk;
  const phase=(s.tick+p.id*29)*.27;
  x+=Math.cos(phase)*error;z+=Math.sin(phase)*error;
  if(cross){x+=(x-ball.x)*(power-.5)*.18;z+=(z-ball.z)*(power-.5)*.18;}
 }
 if(power<.85){x=clamp(x,-16.4,16.4);z=clamp(z,-27.2,27.2);}
 const dx=x-ball.x,dz=z-ball.z,distance=Math.hypot(dx,dz);
 let speed=clamp(distance*BALL.rollingDrag+(driven?10:4)+power*5,8,driven?31:26);
 let loft=0;
 if(through&&!high){
  const run=Math.hypot(x-receiver.x,z-receiver.z);
  const t=clamp(.32+run/8,.62,1.65);
  speed=clamp(distance*BALL.rollingDrag/-Math.expm1(-BALL.rollingDrag*t)+.4+power,7,28);
 }
 if(high){
  const flight=clamp(distance/15+(early?.5:.38)-power*.14,through?1.05:.7,2);
  loft=low?1.5:BALL.gravity*flight/2;
  speed=Math.min(BALL.maxSpeed,distance*BALL.drag/-Math.expm1(-BALL.drag*flight));
 }
 return {aim:Math.atan2(dx,dz),speed:low?Math.min(29,12+distance*.7):speed,loft,spin:0,x,z,kind:low?'lowCross':early?'earlyCross':cross?'cross':through?high?'lob':'through':driven?'drive':'pass'};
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
