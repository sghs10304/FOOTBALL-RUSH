// Local +Z is forward. Solve the ankle target with the actual kit bone lengths.
const headContact=type=>type==='header'||type==='diving';
const A=.422,B=.400,TAU=Math.PI*2;
const sat=x=>Math.max(0,Math.min(1,x));
const ease=t=>t*t*(3-2*t);
const mix=(a,b,t)=>a+(b-a)*t;
function solve(leg,z,down,pitch,length=1){
 const d=Math.max(.04,Math.min((A+B)*length,Math.hypot(z,down)));
 // The hip's non-uniform Y scale also stretches the rotated shin. Solve
 // for cos(knee) in the scaled rig rather than assuming two longer bones.
 const l2=length*length,u=B*B*(l2-1),v=2*l2*A*B,w=l2*A*A+B*B-d*d;
 const c=-2*w/(v+Math.sqrt(Math.max(0,v*v-4*u*w)));
 const knee=Math.acos(Math.max(-1,Math.min(1,c)));
 const hip=-Math.atan2(z,down)-Math.atan2(B*Math.sin(knee),length*(A+B*Math.cos(knee)));
 leg.hip.rotation.x=hip;
 leg.knee.rotation.x=knee;
 leg.ankle.rotation.x=pitch-hip-knee;
}

// Stance slides backwards in local space at ground speed. Recovery goes
// heel-up, knee-forward, then reaches out before the next landing.
export function poseRunner(m,p,dt){
 if(m.body.rotation)m.body.rotation.x=0;
 // Advance from presented displacement, including network interpolation.
 // Discard anchors across a camera cut, respawn or dropped frame.
 const dx=p.x-m.lastX,dz=p.z-m.lastZ,distance=Math.hypot(dx,dz);
 const continuous=dt>0&&dt<=.1&&distance<=dt*15+.03;
 const speed=continuous?distance/dt:Math.hypot(p.vx,p.vz);
 m.lastX=p.x;m.lastZ=p.z;
 const canLock=continuous&&!p.jump&&!p.kick&&!p.trick&&!p.challenge&&!p.followTime&&
  !p.jockey&&!p.wallPose&&!p.shield&&!p.receive&&!p.pushPose&&!p.down&&!p.dive&&!p.scoop&&!p.throwIn;
 const sin=Math.sin(p.yaw),cos=Math.cos(p.yaw);
 const sx=m.body.scale.x||1,sz=m.body.scale.z;
 const stepRate=sat(speed/1.8);
 const blend=m.joints?1:1-Math.exp(-dt*18);
 const run=sat(speed/8.7),brake=p.brake||0,effort=sat(speed/3);
 const cadence=(1.48+.91*run+(p.close?.35:0))/Math.sqrt(m.legs[0].hip.scale?.y||1);
 // Nudge touchdown toward the contact frame without resetting a swinging leg.
 if(p.dribble&&p.stride>=.24&&speed>4&&!brake){
  const goal=p.foot===1?.5:0;
  m.offset=((goal-m.phase+1.5)%1)-.5;
 }
 const correction=stepRate*Math.min(dt*1.1,Math.max(-dt*1.1,m.offset||0));
 m.offset=(m.offset||0)-correction;
 m.phase=(1+m.phase+dt*cadence*stepRate+correction)%1;
 const stance=mix(.39,.205,run);
 const travel=Math.min(.79,speed*stance/cadence/m.body.scale.z)*(1-.52*brake);
 const bounce=Math.cos((m.phase-stance/2)*TAU*2);
 const plant=Math.sin(Math.PI*(p.plant||0)/.16);
 const sink=plant*.046+(p.shield?.056:0)+.022+effort*(.038+.045*run+.029*bounce)+brake*.068;
 m.body.position.y=-sink*m.body.scale.y;
 const twist=Math.cos(TAU*m.phase)*effort;
 m.spine.rotation.x+=(.04+run*.26+.10*(p.burst>0)-.26*brake-m.spine.rotation.x)*blend;
 m.spine.rotation.z+=(-1.25*(p.turn||0)*effort-m.spine.rotation.z)*blend;
 m.spine.rotation.y=.19*twist-(p.turn||0)*plant;
 m.spine.rotation.z-=(p.plantSide||0)*.11*plant;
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
  if(plant&&side===p.plantSide){
   z=mix(z,.19,plant);lift*=1-plant;pitch*=1-plant;
  }
  if(p.receive>0&&side===p.foot){
   const cushion=Math.sin(Math.PI*p.receive/.21);
   z=mix(z,.34,cushion);lift+=.11*cushion;
  }
  const length=leg.hip.scale?.y||1;
  solve(leg,z,.822*length-sink-lift,pitch,length);
  leg.ankle.rotation.y=plant&&side===p.plantSide?Math.sin(p.plantYaw-p.yaw)*.48*plant:0;
  leg.hip.rotation.z=side*(.035+.13*brake+.17*plant+(p.shield?.24:0));
  const pivot=side===p.plantSide&&plant>.38;
  const stanceFoot=canLock&&(pivot||t<=stance&&speed>.15);
  leg.ankle.rotation.z=0;
  if(stanceFoot){
   // Save the ground contact once. Project it back into the rotated pelvis
   // frame on subsequent steps instead of sweeping the boot around the hip.
   const hip=leg.hip.position?.x??side*.102;
   if(!leg.fixed){
    const x=(hip+side*(.025+.065*brake))*sx;
    const forward=(pivot?.21:z)*sz;
    leg.groundX=p.x+cos*x+sin*forward;
    leg.groundZ=p.z-sin*x+cos*forward;
    leg.groundYaw=p.yaw;
   }
   const px=leg.groundX-p.x,pz=leg.groundZ-p.z;
   const lateral=(cos*px-sin*pz)/sx-hip;
   const along=(sin*px+cos*pz)/sz;
   const down=.822*length-sink;
   const roll=Math.atan2(lateral,down);
   // Release a pivot once the foot is behind the reachable arc.
   const reach=Math.hypot(lateral,along,down);
   if(reach<=.822*length+.002){
    solve(leg,along,Math.hypot(down,lateral),0,length);
    leg.hip.rotation.z=roll;
    leg.ankle.rotation.z=-roll;
    leg.ankle.rotation.y=Math.max(-.6,Math.min(.6,Math.sin(leg.groundYaw-p.yaw)));
   }
   leg.fixed=reach<=.822*length+.002;
  }else leg.fixed=false;
  const swing=Math.cos(TAU*(t+.1))*effort;
  arm.shoulder.rotation.x=.18+.85*swing;
  arm.shoulder.rotation.z=side*(.15+.12*effort+.38*brake);
  arm.elbow.rotation.x=-.26-effort*(.91-.23*swing);
 }
 if(p.shield){
  m.spine.rotation.y=.68;
  m.arms[0].shoulder.rotation.z=-1.21;
  m.arms[1].shoulder.rotation.x=-.65;
 }
 if(p.kick>0){
  const strike=Math.sin(sat(p.kick/.34)*2.45);
  const leg=m.legs[p.strikeFoot===-1?0:1];
  const short=['pass','drive','through'].includes(p.strike);
  const angle=short?-.8:p.strike==='running'?-1.46:p.strike==='volley'?-1.84:p.strike==='chip'?-1.05:-1.28;
  if(p.strike==='offBalance')m.spine.rotation.z+=.55*strike*(p.strikeFoot||1);
  if(p.strike==='low')m.spine.rotation.x+=.36*strike;
  if(p.strike==='halfVolley'){
   m.body.position.y-=.07*strike;m.spine.rotation.x+=.18*strike;
   leg.hip.rotation.x-=.54*strike;
  }
  if(!headContact(p.strike))leg.hip.rotation.x=mix(leg.hip.rotation.x,angle,strike);
  if(short||p.strike==='curve')leg.ankle.rotation.y=(p.strikeFoot||1)*.57*strike;
  if(p.strike==='outside')leg.ankle.rotation.y=-(p.strikeFoot||1)*.53*strike;
  if(p.strike==='overhead'){
   m.body.rotation.x=-2.15*strike;m.body.position.y+=1.5*strike;leg.hip.rotation.x=-2.25*strike;
  }else if(p.strike==='diving'){
   m.body.rotation.x=1.15*strike;m.body.position.y+=.31*strike;
  }else if(p.strike==='header')m.spine.rotation.x=.48*strike;
  else if(p.strike==='first')m.spine.rotation.y+=.47*strike;
  if(!headContact(p.strike)){
   m.spine.rotation.y-=(p.strikeFoot||1)*strike*(short?.18:.55);
   const support=m.legs[leg===m.legs[0]?1:0];
   support.knee.rotation.x+=.26*strike;support.hip.rotation.x-=.14*strike;
  }
  if(!headContact(p.strike))leg.knee.rotation.x=mix(leg.knee.rotation.x,p.strike==='halfVolley'?.46:.22,strike);
  leg.ankle.rotation.x=mix(leg.ankle.rotation.x,.55,strike);
 }
}
