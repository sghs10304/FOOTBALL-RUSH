// Transitions run on the display clock. The authoritative positions stay intact.
export function stagePlayer(model,p,s,dt,reduced){
 const phase=s.match?.phase,rest=phase==='break'||phase==='finished'||phase==='restart';
 const key=rest?phase+':'+s.match.period+':'+(s.match.restart?.kind||''):'play';
 if(key!==model.stage){
  model.stopTime=0;model.stage=key;
  model.stopFrom=model.lastRunner;
 }
 const a=model.stopFrom;
 if(!rest||!a||reduced||s.match.restart?.ready){
  if(!rest){
   const prev=model.lastRunner??={};
   prev.x=p.x;prev.z=p.z;prev.vx=p.vx;prev.vz=p.vz;prev.yaw=p.yaw;
  }
  return p;
 }
 const t=model.stopTime+=dt;
 const coast=Math.min(t,.4),k=coast*(1-1.25*coast);
 const pose={...p,x:a.x+a.vx*k,z:a.z+a.vz*k,vx:a.vx*(1-coast/.4),vz:a.vz*(1-coast/.4),yaw:a.yaw,
  trick:null,kick:0,jump:0,challenge:null,scoop:0,plant:0,followTime:0};
 if(t<.4)return pose;
 if(phase==='restart'){
  // Hide long repositioning cuts under the broadcast graphic.
  const d=Math.hypot(p.x-pose.x,p.z-pose.z);
  if(d>3||t>=1.26)return p;
  const u=(t-.4)/.86,blend=u*u*(3-2*u);
  pose.vx=(p.x-pose.x)*6*u*(1-u)/.86;pose.vz=(p.z-pose.z)*6*u*(1-u)/.86;
  pose.x+=(p.x-pose.x)*blend;pose.z+=(p.z-pose.z)*blend;
  pose.yaw=d>.1?Math.atan2(pose.vx,pose.vz):p.yaw;
 }else if(phase==='break'){
  pose.x=Math.min(17.8,pose.x+1.55*(t-.4));pose.yaw=Math.PI/2;pose.vx=pose.x<17.8?1.55:0;
 }else{
  const lost=s.match.stats?.[s.match.forfeit];
  pose.result=lost?(lost.away===p.away?-1:1):Math.sign((s.score-s.awayScore)*(p.away?-1:1));
 }
 return pose;
}
