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
export function foul(s,q,v,card,advantage){
 const m=s.match;
 if(m.advantage||m.phase!=='live')return;
 const f=m.foul={victim:v.id,offender:q.id,x:v.x,z:v.z,tick:s.tick};
 sanction(s,q,card);
 if(m.phase==='finished')return;
 if(advantage){m.advantage={...f,until:s.tick+100};return;}
 v.down=.85;award(s,f);
}
export function advantage(s){
 const m=s.match,f=m.advantage;
 if(!f)return;
 if(m.phase!=='live'||s.tick>=f.until||m.shotAt>=f.tick){m.advantage=null;return;}
 if(s.counter!==m.stats[f.victim].away){
  m.advantage=null;award(s,f);
 }
}
export function challenge(s,q,v){
 const gap=Math.hypot(v.x-q.x,v.z-q.z);
 const slide=q.challenge==='slide',stand=q.challenge==='stand';
 const velocity=Math.hypot(q.vx-v.vx,q.vz-v.vz);
 const rear=(v.x-q.x)*v.vx+(v.z-q.z)*v.vz>1;
 const misses=Math.hypot(q.x-s.ball.x,q.z-s.ball.z)>1.02;
 if(gap>.86||q.judged>s.tick)return false;
 const late=slide&&q.until-s.tick<24||stand&&velocity>5||q.task==='press'&&v.trick&&velocity>6;
 const reckless=slide&&rear&&velocity>10;
 if(late&&((misses&&(rear||velocity>7))||reckless)){
  q.judged=s.tick+32;
  const card=reckless?'red':slide&&rear||velocity>7?'yellow':null;
  const playOn=!slide&&!reckless&&s.ball.controlled&&Math.abs(v.z)<17&&Math.hypot(v.vx,v.vz)>4.5&&velocity<6;
  foul(s,q,v,card,playOn);return true;
 }
 if(q.challenge==='shoulder'&&!rear&&gap<.83){
  const force=stat(q,'strength')-stat(v,'balance')+(v.shield?-20:0)+velocity;
  if(force>12){v.stagger=.34;v.vx*=.68;v.vz*=.68;}
 }
 return false;
}
