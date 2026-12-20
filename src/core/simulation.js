import {FIELD,BALL,PLAYER,STEP,clamp} from './config.js';
export function createState(){return {tick:0,elapsed:0,player:{x:0,z:10,vx:0,vz:0,yaw:Math.PI,stamina:100,kick:0},ball:{x:0,y:BALL.radius,z:9,vx:0,vy:0,vz:0,controlled:false},score:0,attempts:0,charge:0,wasCharging:false,goalTimer:0,status:'ready',lastShot:0,controlLock:0};}
const approach=(a,b,n)=>a<b?Math.min(a+n,b):Math.max(a-n,b);
export function resetPositions(s){const fresh=createState();Object.assign(s.player,fresh.player);Object.assign(s.ball,fresh.ball);s.charge=0;s.wasCharging=false;s.goalTimer=0;s.controlLock=0;s.status='ready';}
export function step(s,input={},dt=STEP){
  s.tick++;s.elapsed+=dt; const p=s.player,b=s.ball;
  if(input.reset){resetPositions(s);return;}
  if(s.goalTimer>0){s.goalTimer=Math.max(0,s.goalTimer-dt);if(!s.goalTimer)resetPositions(s);return;}
  p.kick=Math.max(0,p.kick-dt);s.controlLock=Math.max(0,s.controlLock-dt);
  let mx=clamp(input.x||0,-1,1),mz=clamp(input.z||0,-1,1),m=Math.hypot(mx,mz);if(m>1){mx/=m;mz/=m;m=1;}
  const sprint=!!input.sprint&&p.stamina>5&&m>.05;
  p.stamina=clamp(p.stamina+(sprint?-PLAYER.staminaDrain:PLAYER.staminaRecovery)*dt,0,100);
  const speed=sprint?PLAYER.sprintSpeed:PLAYER.speed;
  p.vx=approach(p.vx,mx*speed,(m?PLAYER.acceleration:PLAYER.braking)*dt);p.vz=approach(p.vz,mz*speed,(m?PLAYER.acceleration:PLAYER.braking)*dt);
  p.x=clamp(p.x+p.vx*dt,-FIELD.width/2+.45,FIELD.width/2-.45);p.z=clamp(p.z+p.vz*dt,-FIELD.length/2+.45,FIELD.length/2-.45);
  if(m>.05)p.yaw=Math.atan2(mx,mz);
  const dx=b.x-p.x,dz=b.z-p.z,dist=Math.hypot(dx,dz);
  if(s.controlLock===0&&b.y<.55&&dist<PLAYER.controlRadius&&Math.hypot(b.vx,b.vz)<10)b.controlled=true;
  if(b.controlled){const fx=Math.sin(p.yaw),fz=Math.cos(p.yaw);
    b.x=p.x+fx*PLAYER.dribbleOffset;b.z=p.z+fz*PLAYER.dribbleOffset;b.y=BALL.radius;b.vx=p.vx;b.vz=p.vz;b.vy=0;
  }
  if(b.controlled&&input.charge)s.charge=clamp(s.charge+dt*1.35,0,1);
  if(b.controlled&&s.wasCharging&&!input.charge){
    const aim=Number.isFinite(input.aim)?input.aim:p.yaw, strength=10+20*Math.max(.08,s.charge), loft=input.loft?6.8:1.5;
    b.controlled=false;b.vx=Math.sin(aim)*strength;b.vz=Math.cos(aim)*strength;b.vy=loft;b.x=p.x+Math.sin(aim)*.8;b.z=p.z+Math.cos(aim)*.8;
    s.lastShot=strength;s.attempts++;s.controlLock=.42;s.charge=0;p.kick=.32;s.status='shot';
  }
  s.wasCharging=!!input.charge&&b.controlled;
  if(!b.controlled){
    const wasZ=b.z; const grounded=b.y<=BALL.radius+.001&&b.vy<=0;
    const drag=Math.exp(-(grounded?BALL.rollingDrag:BALL.drag)*dt);b.vx*=drag;b.vz*=drag;
    if(!grounded)b.vy-=BALL.gravity*dt;
    b.x+=b.vx*dt;b.z+=b.vz*dt;b.y+=b.vy*dt;
    if(b.y<BALL.radius){b.y=BALL.radius;b.vy=Math.abs(b.vy)>.8?-b.vy*BALL.bounce:0;}
    const line=FIELD.length/2;const goal=Math.abs(b.x)<FIELD.goalWidth/2-BALL.radius&&b.y<FIELD.goalHeight-BALL.radius;
    if(wasZ>=-line&&b.z<-line&&goal){s.score++;s.goalTimer=1.55;s.status='goal';b.vx*=.25;b.vz=0;b.vy=0;b.z=-line-.7;return;}
    if(Math.abs(b.x)>FIELD.width/2-BALL.radius){b.x=clamp(b.x,-FIELD.width/2+BALL.radius,FIELD.width/2-BALL.radius);b.vx*=-.65;}
    if(Math.abs(b.z)>line-BALL.radius&&!(goal&&b.z<0)){b.z=clamp(b.z,-line+BALL.radius,line-BALL.radius);b.vz*=-.65;}
    if(b.z<-line-FIELD.goalDepth){b.z=-line-FIELD.goalDepth;b.vz*=-.5;}
  }
  if(s.status!=='shot')s.status=b.controlled?'dribble':'ready';
  if(s.status==='shot'&&s.controlLock===0)s.status=b.controlled?'dribble':'ready';
}
export function snapshot(s){const rounded=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,typeof v==='number'?Math.round(v*1000)/1000:v]));return {coordinateSystem:'x right; y up; z downfield positive; attack negative z',tick:s.tick,time:Math.round(s.elapsed*10)/10,player:rounded(s.player),ball:rounded(s.ball),score:s.score,attempts:s.attempts,charge:s.charge,status:s.status,goalTimer:s.goalTimer};}
