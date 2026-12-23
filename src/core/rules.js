import {stat} from './ratings.js';

// Sweep a boot from the supporting leg along the committed lunge. Radius
// includes the ball or the opponent's lower leg, not the torso's full width.
function reach(q,kind,tick){
 const left=q.until-tick;
 if(kind==='slide')return left>4?Math.min(1.32,.44+(27-left)*.18,(left-4)*.23):0;
 if(kind==='stand')return left>1?Math.min(1,.34+(11-left)*.24,(left-1)*.23):0;
 return .34;
}
function firstHit(q,target,extent,radius){
 const dx=target.x-q.x,dz=target.z-q.z;
 const ax=Math.sin(q.lunge??q.yaw),az=Math.cos(q.lunge??q.yaw);
 const along=ax*dx+az*dz,side=az*dx-ax*dz;
 if(Math.abs(side)>radius)return Infinity;
 const half=Math.sqrt(radius*radius-side*side);
 if(along+half<0||along-half>extent)return Infinity;
 return Math.max(0,along-half);
}
export function canReachBall(s,q){
 const length=reach(q,q.challenge,s.tick);
 return q.challenge==='shoulder'||length>0&&s.ball.y<.58&&Number.isFinite(firstHit(q,s.ball,length,.39));
}
// Fouls and cards are switched off: contact never stops play. Only the legal
// shoulder-to-shoulder strength contest remains.
export function challenge(s,q,v){
 if(s.match.phase!=='live'||!v||q.wallPose||q.down>0||v.down>0||q.judged>s.tick||q.challenge!=='shoulder')return false;
 const dx=v.x-q.x,dz=v.z-q.z,d=Math.hypot(dx,dz)||.001;
 const speed=Math.hypot(v.vx,v.vz);
 const rear=(speed>1?(dx*v.vx+dz*v.vz)/speed:dx*Math.sin(v.yaw)+dz*Math.cos(v.yaw))>.43*d;
 if(rear||d>=.8)return false;
 const closing=((dx*q.vx+dz*q.vz)-(dx*v.vx+dz*v.vz))/d;
 const force=stat(q,'strength')-stat(v,'balance')+(v.shield?-8*(1-(v.strain||0)):0)+Math.max(0,closing);
 if(force>12){
  v.stagger=.34;v.vx*=.68;v.vz*=.68;q.judged=s.tick+12;
 }
 return false;
}
