export const gates=[{x:-3,z:2},{x:3,z:-7},{x:-2,z:-16}];
export const halfWidth=2.25;
export function newRun(){
 return {next:0,time:0,started:false,finished:false,miss:false};
}

export function checkCourse(s,p,oldZ,dt){
 const c=s.course;
 if(!c||c.finished)return;
 if(!c.started&&Math.hypot(p.vx,p.vz)<.01&&!s.action&&!s.ball.vz)return;
 c.started=true;c.time+=dt;
 const gate=gates[c.next],b=s.ball;
 if(gate){
  if(b.z>gate.z)c.miss=false;
  if(oldZ>gate.z&&b.z<=gate.z){
   // Only a dribble counts. A shot through a later gate cannot skip a stage.
   const carried=b.ownerId===p.id||((p.pushCooldown>0||p.burst>0)&&Math.hypot(p.x-b.x,p.z-b.z)<2.6);
   if(carried&&Math.abs(b.x-gate.x)<halfWidth&&Math.abs(p.x-gate.x)<halfWidth+.5)c.next++;
   else c.miss=true;
  }
 }else if(s.goalTimer>0){
  c.finished=true;
  s.courseBest=Math.min(s.courseBest??Infinity,c.time);
 }
}
