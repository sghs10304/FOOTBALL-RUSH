import {spend} from './fitness.js';

// The wall belongs to the restart, independent of which way the client faces.
export function releaseWall(s,shot){
 if(!s.match?.wall)return;
 if(!shot){clearWall(s);return;}
 s.match.wall.until=s.tick+26;
}
export function clearWall(s){
 for(const team of [s.players,s.rivals])for(const p of team)if(p.wallPose){
  p.wallPose=false;p.jump=0;
 }
 s.match.wall=null;
}
export function holdWall(s){
 const w=s.match.wall;
 if(!w)return;
 if(w.until?s.tick>=w.until:!s.setKick||s.ball.ownerId!==w.taker||
  Math.hypot(s.ball.x-w.x,s.ball.z-w.z)>1.3){
  clearWall(s);s.setKick=null;return;
 }
 for(const a of w.spots){
  const p=(s.players.find(q=>q.id===a.id)||s.rivals.find(q=>q.id===a.id));
  if(!p)continue;
  p.x=a.x;p.z=a.z;p.yaw=Math.atan2(w.x-a.x,w.z-a.z);
  p.vx=p.vz=0;p.wallPose=true;
  if(w.until){
   if(w.until===s.tick+26)spend(p,1.5);
   p.jump=.39*Math.sin(Math.PI*(w.until-s.tick)/26);
  }
 }
}
export function wallHit(s,from){
 const w=s.match.wall,b=s.ball;
 if(!w?.until)return false;
 const dx=b.x-from.x,dz=b.z-from.z;
 for(const q of [...s.players,...s.rivals]){
  if(!q.wallPose)continue;
  const t=Math.max(0,Math.min(1,((q.x-from.x)*dx+(q.z-from.z)*dz)/(dx*dx+dz*dz||1)));
  const x=from.x+dx*t,z=from.z+dz*t,y=from.y+(b.y-from.y)*t;
  if(y<q.jump-.15||y>1.94+q.jump||Math.hypot(q.x-x,q.z-z)>.42)continue;
  Object.assign(b,{x,z,vx:b.vx*.28+(x<q.x?-3:3),vz:-b.vz*.32,vy:2.25,spin:0,controlled:false,ownerId:null});
  Object.assign(s.match,{last:q.id,assist:null,pass:null,shotAt:null});
  s.status='block';s.controlLock=.11;s.challengeUntil=s.tick+5;clearWall(s);return true;
 }
 return false;
}
