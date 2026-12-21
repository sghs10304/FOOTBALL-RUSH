import {defendInput,toBall} from './opposition.js';

// Both players attack towards negative Z in their own view. Keep IDs stable
// so tackles, assists and replays still refer to the same footballer.
function rotate(o){
 if(!o)return;
 for(const key of ['x','z','vx','vz','inputX','inputZ','end','read'])
  if(Number.isFinite(o[key]))o[key]=-o[key];
 for(const key of ['yaw','kickDir','plantYaw','scoopAngle','lunge','held','start','exit'])
  if(Number.isFinite(o[key]))o[key]+=o[key]>0?-Math.PI:Math.PI;
}
function swap(o,a,b){const v=o[a];o[a]=o[b];o[b]=v;}
export function reverseField(s){
 const m=s.match;
 swap(s,'players','rivals');swap(s,'activeId','remoteId');swap(s,'keeper','homeKeeper');
 swap(s,'score','awayScore');s.counter=!s.counter;
 for(const q of [...s.players,...s.rivals,s.keeper,s.homeKeeper]){
  if(q.baseX!=null)q.baseX=-q.baseX;rotate(q);rotate(q.space);rotate(q.run);rotate(q.trick);q.away=!q.away;
 }
 rotate(m.wall);if(m.wall)for(const a of m.wall.spots)rotate(a);
 rotate(m.foul);rotate(m.advantage);rotate(s.ball);rotate(s.kickEvent);rotate(s.meet);rotate(m.pass);rotate(m.restart);rotate(m.restart?.target);
 if(m.restart)m.restart.away=!m.restart.away;
 for(const stat of Object.values(m.stats))stat.away=!stat.away;
 for(const goal of m.goalLog)goal.away=!goal.away;
 for(const stat of m.ratings||[])stat.away=!stat.away;
 m.held.reverse();
 if(s.status==='goal'||s.status==='conceded')s.status=s.status==='goal'?'conceded':'goal';
 s.kickAim+=s.kickAim>0?-Math.PI:Math.PI;
}
export function selectByDirection(team,id,x,z){
 const origin=team.find(p=>p.id===id);
 let best=id,rank=.04;
 for(const q of team){
  const dx=q.x-origin.x,dz=q.z-origin.z,d=Math.hypot(dx,dz);
  const score=(x*dx+z*dz)/Math.max(1,d)-d*.013;
  if(score>rank){best=q.id;rank=score;}
 }
 return best;
}
export function humanDefense(s,input,dt){
 const distance=p=>Math.hypot(p.x-s.ball.x,p.z-s.ball.z);
 const alternate=()=>s.rivals.filter(q=>q.id!==s.remoteId).sort((a,b)=>distance(a)-distance(b))[0];
 if(input.manualSwitch)s.remoteId=selectByDirection(s.rivals,s.remoteId,-input.x,-input.z);
 else if(input.passTap)s.remoteId=alternate().id;
 const d=s.rivals.find(q=>q.id===s.remoteId);
 d.task='human';s.helper=input.press?alternate().id:null;
 const busy=input.x||input.z||input.jockey||input.contain||input.slide||input.tackle||input.duel;
 const auto=busy?null:toBall(s,d);
 defendInput(s,d,auto?{...input,...auto}:{...input,x:-(input.x||0),z:-(input.z||0)},dt);
 return d;
}
