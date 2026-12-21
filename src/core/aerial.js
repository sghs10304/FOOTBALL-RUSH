import {BALL,STEP,clamp} from './config.js';
import {touch} from './match.js';

// Integrate a copy with the same fixed steps as live play, including spin.
export function advanceFlight(b,dt,ground=false){
 const drag=Math.exp(-(ground?(b.controlled?b.touchDrag:BALL.rollingDrag):BALL.drag)*dt);
 if(Math.abs(b.spin)>.01){
  const angle=b.spin*dt*.42,c=Math.cos(angle),sn=Math.sin(angle),vx=b.vx;
  b.vx=vx*c-b.vz*sn;b.vz=vx*sn+b.vz*c;b.spin*=Math.exp(-dt);
 }
 b.vx*=drag;b.vz*=drag;if(!ground)b.vy-=BALL.gravity*dt;
 b.x+=b.vx*dt;b.z+=b.vz*dt;b.y+=b.vy*dt;
}
export function intercept(ball,height){
 const b={...ball};
 if(!ball.spin&&height===BALL.radius){
  const time=(b.vy+Math.sqrt(b.vy*b.vy+2*BALL.gravity*Math.max(0,b.y-height)))/BALL.gravity;
  const travel=-Math.expm1(-BALL.drag*Math.min(2.1,time))/BALL.drag;
  return {x:b.x+b.vx*travel,z:b.z+b.vz*travel,time,y:height};
 }
 let n=0;
 while(n<150&&(b.vy>0||b.y>height)){advanceFlight(b,STEP);n++;}
 return {x:b.x,z:b.z,time:n*STEP,y:b.y};
}
const gap=(p,b)=>Math.hypot(p.x-b.x,p.z-b.z);
export function prepareHeaders(s,input,guest){
 const b=s.ball;
 for(const p of [...s.players,...s.rivals]){
  p.jump=p.leap>0?.47*Math.sin(Math.PI*p.leap/32):0;
  if(p.leap>0)p.leap--;
 }
 if(b.ownerId!=null||b.y<.85||s.tick-(s.headerAt??-100)<32)return false;
 const target=intercept(b,2.08);
 if(target.y<1.55&&b.y<1.55)return false;
 for(const [away,team,keys,id] of [[false,s.players,input,s.activeId],[true,s.rivals,guest,s.remoteId]]){
  const human=!away||s.duel;
  const player=human?team.find(q=>q.id===id):team.slice().sort((a,c)=>gap(a,target)-gap(c,target))[0];
  if(!player||player.challenge||player.stun>0)continue;
  if(human?(keys.action==='shoot'||keys.tackle):!!s.match?.pass&&Math.abs(target.z)>14){
   player.headUntil=s.tick+32;player.headSide=keys.x||0;
  }
  if(player.headUntil>=s.tick&&!player.leap&&target.time<=.27&&gap(player,target)<1+target.time*7){
   player.leap=32;
  }
 }
 return true;
}
export function header(s){
 const b=s.ball;
 if(b.ownerId!=null||b.vy>0||b.y<1.54||b.y>2.46||s.controlLock>0||s.tick-(s.headerAt??-100)<32)return;
 const distance=p=>Math.hypot(gap(p,b),b.y-1.71-p.jump);
 const p=[...s.players,...s.rivals].filter(q=>q.leap&&q.headUntil>=s.tick&&Math.abs(b.y-1.71-q.jump)<.31&&distance(q)<.83)
  .sort((a,c)=>distance(a)-distance(c))[0];
 if(!p)return;
 const side=p.away?-1:1,shoot=-side*b.z>10;
 const dx=side*2.45*p.headSide-b.x,dz=-side*28-b.z,d=Math.max(.1,Math.hypot(dx,dz));
 const v=shoot?20:16,t=d/v;
 touch(s,p);
 if(s.match){
  if(shoot){s.match.stats[p.id].shots++;s.match.shotAt=s.tick;}
  else s.match.shotAt=null;
 }
 if(p.away)s.remoteId=p.id;else{s.activeId=p.id;if(shoot)s.attempts++;}
 Object.assign(b,{vx:v*dx/d,vz:v*dz/d,vy:shoot?clamp((1.15-b.y)/t+4.905*t,-4,4):5,spin:0,controlled:false,ownerId:null});
 p.yaw=Math.atan2(dx,dz);
 Object.assign(s,{counter:!!p.away,headerAt:s.tick,passTarget:null,meet:null,charge:0,action:null,
  status:shoot?(p.away?'awayShot':'shot'):'clear',challengeUntil:s.tick+10,controlLock:.24,
  kickEvent:{tick:s.tick,pass:false,header:true,power:.8,id:p.id,x:b.x,y:b.y,z:b.z}});
}
