// Local +Z is forward. Solve the ankle target with the actual kit bone lengths.
const A=.422,B=.400,TAU=Math.PI*2;
const sat=x=>Math.max(0,Math.min(1,x));
const ease=t=>t*t*(3-2*t);
const mix=(a,b,t)=>a+(b-a)*t;
function solve(leg,z,down,pitch){
 const d=Math.max(.04,Math.min(A+B,Math.hypot(z,down)));
 const knee=Math.acos(Math.max(-1,Math.min(1,(d*d-A*A-B*B)/(2*A*B))));
 const hip=-Math.atan2(z,down)-Math.atan2(B*Math.sin(knee),A+B*Math.cos(knee));
 leg.hip.rotation.x=hip;
 leg.knee.rotation.x=knee;
 leg.ankle.rotation.x=pitch-hip-knee;
}

// Stance slides backwards in local space at ground speed. Recovery goes
// heel-up, knee-forward, then reaches out before the next landing.
export function poseRunner(m,p,dt){
 const speed=Math.hypot(p.vx,p.vz);
 const blend=1-Math.exp(-dt*18);
 const run=sat(speed/8.7),brake=p.brake||0,effort=sat(speed/3);
 const cadence=1.48+.91*run+(p.close?.35:0);
 // Nudge touchdown toward the contact frame without resetting a swinging leg.
 if(p.dribble&&p.stride>=.24&&speed>4&&!brake){
  const goal=p.foot===1?.5:0;
  m.offset=((goal-m.phase+1.5)%1)-.5;
 }
 const correction=Math.min(dt*1.1,Math.max(-dt*1.1,m.offset||0));
 m.offset=(m.offset||0)-correction;
 m.phase=(1+m.phase+dt*cadence*sat(speed/1.8)+correction)%1;
 const stance=mix(.39,.205,run);
 const travel=Math.min(.79,speed*stance/cadence/m.body.scale.z)*(1-.52*brake);
 const bounce=Math.cos((m.phase-stance/2)*TAU*2);
 const sink=.022+effort*(.038+.045*run+.029*bounce)+brake*.068;
 m.body.position.y=-sink*m.body.scale.y;
 const twist=Math.cos(TAU*m.phase)*effort;
 m.spine.rotation.x+=(.04+run*.26+.10*(p.burst>0)-.26*brake-m.spine.rotation.x)*blend;
 m.spine.rotation.z+=(-1.25*(p.turn||0)*effort-m.spine.rotation.z)*blend;
 m.spine.rotation.y=.19*twist;
 for(let i=0;i<2;i++){
  const leg=m.legs[i],arm=m.arms[i],side=i?1:-1;
  const t=(m.phase+i*.5)%1;
  let z=travel*(.5-t/stance),lift=0,pitch=0;
  if(t>stance){
   const u=(t-stance)/(1-stance);
   const recover=ease(sat((u-.14)/.7));
   z=travel*(recover-.5)-.14*run*Math.sin(TAU*u);
   lift=effort*(.12+.265*run)*Math.sin(Math.PI*u)**2*(1+.45*Math.cos(Math.PI*u));
   pitch=effort*(.28+.63*run)*Math.sin(TAU*u)*Math.sin(Math.PI*u);
  }
  const push=sat((p.pushPose||0)/.24);
  if(i&&push){
   const reach=Math.sin(Math.PI*Math.sqrt(1-push));
   z=mix(z,.55,reach);lift=mix(lift,.15,reach);pitch*=1-reach;
  }
  solve(leg,z,.822-sink-lift,pitch);
  leg.hip.rotation.z=side*(.035+.13*brake);
  const swing=Math.cos(TAU*(t+.1))*effort;
  arm.shoulder.rotation.x=.18+.85*swing;
  arm.shoulder.rotation.z=side*(.15+.12*effort+.38*brake);
  arm.elbow.rotation.x=-.26-effort*(.91-.23*swing);
 }
 if(p.kick>0){
  const strike=Math.sin(sat(p.kick/.34)*Math.PI);
  const leg=m.legs[1];
  leg.hip.rotation.x=mix(leg.hip.rotation.x,-1.28,strike);
  leg.knee.rotation.x=mix(leg.knee.rotation.x,.22,strike);
  leg.ankle.rotation.x=mix(leg.ankle.rotation.x,.55,strike);
 }
}
