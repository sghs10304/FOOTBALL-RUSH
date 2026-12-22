import {spend} from './fitness.js';
import {stat} from './ratings.js';
import {FIELD,clamp} from './config.js';

export function sendRunner(s,p,x,z){
 if(s.tick<(p.runReady||0))return;
 const available=s.players.filter(q=>q!==p&&q.z> -FIELD.length/2+5&&!q.run);
 const score=q=>(q.x-p.x)*x+(q.z-p.z)*z-Math.abs(q.z-p.z)*.2;
 const q=available.sort((a,b)=>score(b)-score(a))[0];
 if(!q)return;
 p.runReady=s.tick+54;q.run={x:q.x,end:Math.max(-FIELD.length/2+3,q.z-10),until:s.tick+102};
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
 if(s.tick<(p.scoopReady||0)||p.cooldown||Math.hypot(b.x-p.x,b.z-p.z)>1.5||b.y>.6)return;
 const dir=input.x||input.z?Math.atan2(input.x||0,input.z||0):p.yaw;
 const delta=Math.atan2(Math.sin(dir-p.yaw),Math.cos(dir-p.yaw));
 const angle=p.yaw+(Math.abs(delta)<.25?Math.PI*.46:clamp(delta,-2.35,2.35));
 const x=Math.sin(angle),z=Math.cos(angle);
 p.scoopReady=s.tick+66;p.scoop=.27;p.scoopAngle=angle;p.touch=.24;p.burst=0;
 p.vx=x*4;p.vz=z*4;
 b.vx=(p.x+x*1.65-b.x)*4.45;b.vz=(p.z+z*1.65-b.z)*4.45;
 b.vy=1.25;b.spin=0;b.ownerId=p.id;b.controlled=true;b.touchDrag=1;
 s.status='scoop';s.controlLock=.23;
}

// First contact absorbs pace. A directed reception pushes the ball into space.
export function receive(p,b,input,held){
 const x=held?0:input.x||0,z=held?0:input.z||0;
 const length=Math.hypot(x,z),speed=Math.hypot(b.vx,b.vz);
 const angle=length?Math.atan2(x,z):Math.atan2(b.x-p.x,b.z-p.z);
 const soft=input.close||!length;
 const lead=soft?.42:Math.min(1.22,.53+speed*.021+(input.sprint?.27:0));
 const gain=soft?7.2:8.2;
 const carry=(soft?.018:.055)*(1+(86-stat(p,'control'))*.02)*(speed>16?1.6:1);
 b.vx=(p.x+Math.sin(angle)*lead-b.x)*gain+p.vx*.56+b.vx*carry;
 b.vz=(p.z+Math.cos(angle)*lead-b.z)*gain+p.vz*.56+b.vz*carry;
 b.vy=Math.max(0,-b.vy*.09);b.spin=0;b.touchDrag=soft?4:1.8;
 p.foot=Math.sign(Math.sin(angle-p.yaw))||1;
 p.receive=.21;p.touch=soft?.15:.125;
}
const requirement={feint:2,stepover:2,roulette:3};
const tricks={feint:.33,stepover:.42,roulette:.56};
export function skillMove(s,p,input,dt,move){
 const b=s.ball;
 p.cooldown=Math.max(0,(p.cooldown||0)-dt);
 const shield=p.shield;
 if(!shield||!input.shield)p.strain=0;
 p.shield=false;
 if(s.action||input.action||s.controlLock||p.scoop>0||b.ownerId!==p.id||b.y>.47){
  p.trick=null;return false;
 }
 const x=input.x||0,z=input.z||0;
 if(s.tick>=(p.scoopReady||0)&&input.skill&&tricks[input.skill]&&(p.skillStars??3)>=requirement[input.skill]&&!p.cooldown&&!p.trick){
  const dir=x||z?Math.atan2(x,z):p.yaw;
  const delta=Math.atan2(Math.sin(dir-p.yaw),Math.cos(dir-p.yaw));
  const side=input.skillSide||(Math.abs(delta)<.1?-(p.foot||1):Math.sign(delta));
  p.trick={name:input.skill,time:0,start:p.yaw,side,exit:p.yaw+(input.skillSide?(input.skill==='feint'?-side:side)*.69:Math.abs(delta)<.1?side*.58:clamp(delta,-1.8,1.8))};
  p.cooldown=tricks[input.skill]+.37;spend(p,2);p.touch=0;p.burst=0;
 }
 const trick=p.trick;
 if(!trick&&!input.shield)return false;
 let angle,lead;
 if(trick){
  const {name,start,side,exit}=trick;
  const t=trick.time=Math.min(1,trick.time+dt/tricks[name]);
  const spin=name==='roulette',fake=name==='feint';
  if(!input.gesture&&(x||z)&&t<.7){
   const d=Math.atan2(x,z)-start;
   trick.exit=start+clamp(Math.atan2(Math.sin(d),Math.cos(d)),-1.8,1.8);
  }
  const cut=clamp((t-(spin?.64:.43))*3.8,0,1);
  const dir=start+(exit-start)*cut+(fake?.68:.14)*side*Math.sin(Math.PI*t*2)*(1-cut);
  const pace=(spin?.48:fake?.6:.54)+cut*.46;
  move(p,Math.sin(dir)*pace,Math.cos(dir)*pace,false,dt);
  angle=spin?start+side*Math.sin(t*Math.PI)*1.6+(exit-start)*cut:start+(exit-start)*cut;
  lead=spin?.46:fake?.58:.64;
  if(t>=1){p.trick=null;p.touch=0;}
 }else{
  p.shield=true;
  const face=shield?p.yaw:Math.atan2(b.x-p.x,b.z-p.z);
  move(p,x*.48,z*.48,false,dt,true);
  const k=s.course?null:[s.keeper,...s.rivals].filter(Boolean).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];
  const distance=k?Math.hypot(k.x-p.x,k.z-p.z):Infinity;
  const balance=stat(p,'balance')+stat(p,'strength');
  const load=distance<1.45?(1+(stat(k,'strength')-balance*.5)*.009)/2.15:-.85;
  p.strain=clamp((p.strain||0)+dt*load,0,1);
  const rate=dt*(2.55-2.25*p.strain);
  const away=distance<4?Math.atan2(p.x-k.x,p.z-k.z):face;
  p.yaw=face+clamp(Math.atan2(Math.sin(away-face),Math.cos(away-face)),-rate,rate);
  // Under prolonged pressure the ball rolls across the body towards the outside foot.
  angle=p.yaw+(p.foot||1)*1.64*p.strain**3;lead=.54+.1*p.strain;
 }
 // Guide the ball with short impulses, without changing its position.
 if(!p.touch||p.touch>.09){
  b.vx=clamp((p.x+Math.sin(angle)*lead-b.x)*9+p.vx,-10,10);
  b.vz=clamp((p.z+Math.cos(angle)*lead-b.z)*9+p.vz,-10,10);
  b.touchDrag=1.8;p.touch=.074;
 }
 return true;
}
