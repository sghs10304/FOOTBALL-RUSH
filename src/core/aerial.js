import {spend,fatigue} from './fitness.js';
import {stat,footFor} from './ratings.js';
import {FIELD,BALL,STEP,clamp} from './config.js';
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
  p.jump=p.leap>0?(.44+(stat(p,'jump')-75)*.004)*Math.sin(Math.PI*p.leap/32):0;
  if(p.leap>0)p.leap--;
 }
 if(b.ownerId!=null||b.y<.85||s.tick-(s.headerAt??-100)<32)return false;
 const target=intercept(b,2.08);
 if(target.y<.76&&b.y<.76)return false;
 for(const [away,team,keys,id] of [[false,s.players,input,s.activeId],[true,s.rivals,guest,s.remoteId]]){
  const human=!away||s.duel;
  const player=human?team.find(q=>q.id===id):team.slice().sort((a,c)=>gap(a,target)-gap(c,target))[0];
  if(!player||player.wallPose||player.challenge||player.stun>0)continue;
  if(human?(keys.action==='shoot'||keys.contain):!!s.match?.pass&&Math.abs(target.z)>14){
   player.headUntil=s.tick+38;player.headSide=keys.x||0;
  }
  if(target.y>=1.54&&player.headUntil>=s.tick&&!player.leap&&target.time<=.27&&gap(player,target)<1+target.time*7){
   player.leap=32;spend(player,1.6);
  }
 }
 return true;
}
export function airStrike(p,b){
 const d=gap(p,b);
 if(d>.96||b.y<.72||b.y>2.58||b.vy>0)return null;
 if(b.y>=1.54&&b.y<1.86&&!p.leap&&d<.54)return 'header';
 if(b.y>=1.54)return p.leap&&Math.abs(b.y-1.71-p.jump)<.31&&Math.hypot(d,b.y-1.71-p.jump)<.83?'header':null;
 if(Math.cos(p.yaw)*(p.away?1:-1)<-.55&&b.y>1.15&&stat(p,'volley')>=80&&d<.78)return 'overhead';
 if(b.y>1.09&&Math.hypot(p.vx,p.vz)>4.6&&d>.48)return 'diving';
 return d<.84?'volley':null;
}
export function header(s){
 const b=s.ball;
 if(b.ownerId!=null||b.vy>0||b.y<.72||b.y>2.58||s.controlLock>0||s.tick-(s.headerAt??-100)<32)return;
 const distance=p=>gap(p,b)+.055*fatigue(p)-stat(p,'strength')*.0025-(p.jump||0)*.24;
 const p=[...s.players,...s.rivals].filter(q=>q.headUntil>=s.tick&&airStrike(q,b))
  .sort((a,c)=>distance(a)-distance(c))[0];
 if(!p)return;
 const side=p.away?-1:1,shoot=-side*b.z>10;
 const type=airStrike(p,b),head=type==='header'||type==='diving';
 const pressure=[...s.players,...s.rivals].some(q=>q.away!==p.away&&gap(q,p)<1.55);
 const rating=stat(p,head?'heading':'volley');
 const miss=head?(100-rating)*.025+(pressure?1.18:0)+.35*fatigue(p):
  (100-rating)*.044+(pressure?2.35:0)+(type==='overhead'?.8:0);
 // Aim slightly away from the keeper when no side is requested.
 const keeper=p.away?s.homeKeeper:s.keeper;
 const open=side*(keeper?.x??0)>0?-1:1;
 const target=head?(p.headSide?2.46*p.headSide:.68*open):2.45*(p.headSide||0);
 const error=miss*Math.sin(s.tick*.73+p.id);
 const dx=side*(target+error*(head&&p.headSide ? .61 : 1))-b.x,dz=-side*28-b.z,d=Math.max(.1,Math.hypot(dx,dz));
 const incoming=Math.hypot(b.vx,b.vz);
 const speed=head?16.4+Math.min(2.5,incoming*.115):20;
 const v=shoot?speed+.095*(rating-70)-(pressure?(head?1.3:1.8):0):16;
 const t=head?-Math.log1p(-Math.min(.95,BALL.drag*d/v))/BALL.drag:d/v;
 const height=head?(pressure?1.05:.82):1.15;
 p.strike=type;p.strikeFoot=footFor(p,b);p.kick=.34;p.kickDir=Math.atan2(dx,dz);
 if(type==='overhead'||type==='diving')p.stagger=.6;
 touch(s,p);
 if(s.match){
  if(shoot){s.match.stats[p.id].shots++;s.match.shotAt=s.tick;}
  else s.match.shotAt=null;
 }
 if(p.away)s.remoteId=p.id;else{s.activeId=p.id;if(shoot)s.attempts++;}
 Object.assign(b,{vx:v*dx/d,vz:v*dz/d,vy:shoot?clamp((height-b.y)/t+4.905*t,head?-6:-4,head?6:4):5,spin:0,controlled:false,ownerId:null});
 if(type!=='overhead')p.yaw=Math.atan2(dx,dz);
 Object.assign(s,{counter:!!p.away,headerAt:s.tick,passTarget:null,meet:null,charge:0,action:null,
  status:shoot?(p.away?'awayShot':'shot'):'clear',challengeUntil:s.tick+10,controlLock:.24,
  kickEvent:{tick:s.tick,pass:false,header:head,type,power:.8,id:p.id,x:b.x,y:b.y,z:b.z}});
}
// Posts and crossbar. Sweep this tick so a hard shot cannot tunnel through.
export function hitFrame(b,from){
 const half=FIELD.length/2,post=FIELD.goalWidth/2,R=BALL.radius+.06;
 for(const line of [-half,half]){
  if(Math.abs(b.z-line)>1.5&&Math.abs(from.z-line)>1.5)continue;
  for(const x of [-post,post])if((from.y+b.y)/2<FIELD.goalHeight+R&&bounce(b,from,'x','vx',x,line,R))return true;
  if(Math.min(Math.abs(from.x),Math.abs(b.x))<=post&&bounce(b,from,'y','vy',FIELD.goalHeight,line,R))return true;
 }
 return false;
}
function bounce(b,from,a,va,ca,cz,R){
 const da=b[a]-from[a],dz=b.z-from.z,oa=from[a]-ca,oz=from.z-cz;
 const q=da*da+dz*dz,k=oa*da+oz*dz,c=oa*oa+oz*oz-R*R,disc=k*k-q*c;
 if(q<1e-12||k>=0||disc<0)return false;
 const t=c<=0?0:(-k-Math.sqrt(disc))/q;
 if(t>1)return false;
 const pa=from[a]+da*t,pz=from.z+dz*t,len=Math.hypot(pa-ca,pz-cz)||1,na=(pa-ca)/len,nz=(pz-cz)/len;
 const into=b[va]*na+b.vz*nz;
 if(into>=0)return false;
 b[va]-=1.65*into*na;b.vz-=1.65*into*nz;b.spin=0;
 b[a]=ca+na*(R+.001);b.z=cz+nz*(R+.001);
 return true;
}
