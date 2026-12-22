import {restart,finish} from './match.js';
import {insideBox} from './possession.js';
import {stat} from './ratings.js';

export function sanction(s,q,card){
 const m=s.match,row=m.stats[q.id],team=q.away?s.rivals:s.players;
 if(row.red||!card)return;
 if(card==='yellow')q.yellow=row.yellow=(row.yellow||0)+1;
 const red=card==='red'||row.yellow===2;
 m.card={id:q.id,color:red?'red':'yellow',until:s.tick+175};
 if(!red)return;
 row.red=true;
 if(team.length<=2||q.role==='GK'){
  m.forfeit=q.id;finish(s);return;
 }
 team.splice(team.indexOf(q),1);
 if(s.activeId===q.id)s.activeId=team[0].id;
 if(s.remoteId===q.id)s.remoteId=team[0].id;
 if(s.helper===q.id)s.helper=null;
 if(s.passTarget===q.id){s.meet=null;s.passTarget=null;}
}
function award(s,f){
 const away=s.match.stats[f.victim].away;
 restart(s,insideBox(f.x,f.z,!away)?'penalty':'freeKick',away,f.x,f.z);
}
export function foul(s,q,v,card,advantage,reason='contact'){
 const m=s.match;
 if(m.advantage||m.phase!=='live')return;
 const f=m.foul={victim:v.id,offender:q.id,reason,x:v.x,z:v.z,tick:s.tick};
 const row=m.stats[q.id];row.fouls=(row.fouls||0)+1;
 sanction(s,q,card);
 if(m.phase==='finished')return;
 if(advantage){v.stagger=.17;m.advantage={...f,until:s.tick+100};return;}
 v.down=.85;award(s,f);
}
export function advantage(s){
 const m=s.match,f=m.advantage;
 if(!f)return;
 if(m.phase!=='live'||s.tick>=f.until){m.advantage=null;return;}
 if(m.shotAt>=f.tick&&m.stats[m.last]?.away===m.stats[f.victim].away){m.advantage=null;return;}
 if(s.counter!==m.stats[f.victim].away){
  m.advantage=null;award(s,f);
 }
}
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
export function challenge(s,q,v){
 if(s.match.phase!=='live'||!v||q.wallPose||q.down>0||v.down>0||q.judged>s.tick||s.match.advantage)return false;
 const follow=q.afterUntil>=s.tick&&q.followTackle;
 // Treat a sustained shoulder overlap as one impact. After a clean win
 // the opponent can turn around to chase, which is not a new rear tackle.
 if(follow&&(q.afterContacts&(1<<v.id)))return false;
 const kind=follow||q.challenge,slide=kind==='slide',stand=kind==='stand';
 const dx=v.x-q.x,dz=v.z-q.z,d2=dx*dx+dz*dz;
 if(d2>(slide?3.25:stand?2.25:.67))return false;
 const d=Math.sqrt(d2)||.001,b=s.ball;
 const length=follow?.34:kind?reach(q,kind,s.tick):0;
 const shin=length>0?firstHit(q,v,length,.40):Infinity;
 const body=d<.62;
 if(!body&&!Number.isFinite(shin))return false;
 if(v.jump>.33&&!body)return false;
 if(follow&&body)q.afterContacts|=1<<v.id;
 const victimSpeed=Math.hypot(v.vx,v.vz);
 const rear=follow?!!(q.afterRear&(1<<v.id)):(victimSpeed>1?(dx*v.vx+dz*v.vz)/victimSpeed:dx*Math.sin(v.yaw)+dz*Math.cos(v.yaw))>.43*d;
 const forward=(dx*q.vx+dz*q.vz)/d;
 const closing=forward-(dx*v.vx+dz*v.vz)/d;
 const impact=follow?Math.min(q.afterSpeed,forward):forward;
 const movingInto=forward>2.2&&closing>.7;
 const nearBall=Math.hypot(v.x-b.x,v.z-b.z)<1.65&&b.y<.85;
 const boot=b.y<.58&&length>0?firstHit(q,b,length,.39):Infinity;
 const ballFirst=!!follow||Number.isFinite(boot)&&boot+.035<Math.min(shin,body?d-.3:Infinity);
 const vulnerable=v.trick||v.plant>0||v.stagger>0||v.shield;
 const excessive=body&&slide&&impact>6.4&&(closing>12.5||rear&&closing>5.5);
 const late=slide&&q.until-s.tick<12||stand&&q.until-s.tick<5;
 // Normal side-to-side shoulder contact stays legal. Closing speed alone
 // cannot penalise a stationary defender or a player moving out of the way.
 // Both runners may converge under a cross. A ball above head height is
 // not an off-ball incident while the intended receiver is tracking it.
 const aerial=b.y>.85&&(s.passTarget===v.id||v.headUntil>=s.tick||q.headUntil>=s.tick);
 const charge=body&&movingInto&&!ballFirst&&(
  kind==='shoulder'&&(rear||!nearBall||forward>6.4)||
  !aerial&&(q.task==='press'||q.contain)&&forward>4.8&&(rear||vulnerable)&&!canPlay(q,b)||
  !aerial&&q.sprinting&&forward>6.6&&closing>4&&!nearBall&&(rear||vulnerable));
 const trip=!ballFirst&&(slide||stand)&&length>0&&Number.isFinite(shin)&&
  (slide||!nearBall||rear||late||movingInto||vulnerable);
 if(excessive||charge||trip){
  q.judged=s.tick+32;
  const dangerous=slide&&!ballFirst&&rear&&impact>6&&closing>4;
  const reckless=slide&&(rear||!nearBall||impact>5||late)||forward>6.5||stand&&rear&&!nearBall;
  const card=dangerous||excessive&&(rear||closing>14||vulnerable)?'red':reckless||excessive?'yellow':null;
  const playOn=!card&&!slide&&b.controlled&&b.ownerId===v.id&&Math.abs(v.z)<17&&
   victimSpeed>4.5&&closing<6&&v.vz*(v.away?1:-1)>1;
  foul(s,q,v,card,playOn,excessive?'followThrough':charge?'charge':nearBall?'trip':'offBall');
  return true;
 }
 if(!follow&&kind==='shoulder'&&!rear&&d<.8){
  const force=stat(q,'strength')-stat(v,'balance')+(v.shield?-8*(1-(v.strain||0)):0)+Math.max(0,closing);
  if(force>12){
   v.stagger=.34;v.vx*=.68;v.vz*=.68;q.judged=s.tick+12;
  }
 }
 return false;
}
function canPlay(q,b){
 return b.y<.65&&Math.hypot(q.x-b.x,q.z-b.z)<.85;
}
