import {teamName,fieldKits} from '../teams.js';
import {crestURL} from '../editor.js';
import {profile,card} from '../cards.js';
import {shirts} from '../core/match.js';
const names={indirect:'간접 프리킥',kickoff:'킥오프',goalKick:'골킥',throw:'스로인',penalty:'페널티킥',freeKick:'프리킥',corner:'코너킥'};
const $=id=>document.getElementById(id);
let previous,animation,lastClubs;
export function broadcast(s){
 const m=s.match,phase=m?.phase;
 const city=!!s.guest;
 const hud=$('broadcast');hud.hidden=!m;
 document.getElementById('pitch').classList.toggle('official',!!m);
 const info=$('official-note');
 info.hidden=true;
 if(!m){previous=null;return;}
 function write(id,value){const el=$(id);if(el.textContent!==value)el.textContent=value;}
 write('team-a',teamName(s,false));write('team-b',teamName(s,true));
 if(s.clubs&&s.clubs!==lastClubs){
  lastClubs=s.clubs;
  for(const [i,el] of [$('team-a'),$('team-b')].entries()){
   const side=i^Number(city),club=s.clubs[side];
   el.style.backgroundImage='url("'+crestURL(club.crest)+'")';el.title=club.name;
   el.style.borderBottom='3px solid '+fieldKits(s.clubs)[side].shirt;
  }
 }
 write('half',m.period===3?'GOLDEN GOAL':m.period+'H');
 if(phase==='goal'&&previous!=='goal'+m.period)$('goals').animate([{transform:'translateY(-35%)',opacity:.2},{transform:'none',opacity:1}],290);
 write('goals',s.score+'  –  '+s.awayScore);
 write('watch',(m.added?'+'+m.added+'　':'')+$('time').textContent);
 const notices=[];
 if(m.card?.until>s.tick)notices.push((m.card.color==='red'?'🟥 퇴장':'🟨 경고')+'　#'+shirts[m.card.id]);
 if(m.advantage)notices.push('어드밴티지');
 if(s.hold?.hands)notices.push('GK　'+Math.max(0,Math.ceil(8-s.hold.time))+'초');
 if(m.restart?.ready)notices.push(names[m.restart.kind]);
 if(s.setKick)notices.push(names[s.setKick]);
 if(notices.length){write('official-note',notices.join('　·　'));info.hidden=false;}
 hud.classList.toggle('city-first',city);
 const cd=Math.max(0,((city?s.cityDefense:s.rushDefense)||0)-s.tick)/60;
 write('recovery',s.counter&&cd>0?'수비 회복  '+cd.toFixed(1)+'초':'');
 const key=phase+m.period+(m.restart?.kind||'');
 if(previous===key)return;
 previous=key;animation?.cancel();
 const curtain=$('curtain');
 if(!['restart','break','finished'].includes(phase)||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const reset=phase==='restart';
 write('cue',reset?names[m.restart.kind]:phase==='finished'?'FULL TIME':m.period===1?'HALF TIME':'GOLDEN GOAL');
 write('cue-score',reset?(m.restart.away?'상대 팀':'우리 팀')+'　/　'+(m.period===3?'골든골':m.period+'H'):
  $('team-a').textContent+'　'+s.score+' – '+s.awayScore+'　'+$('team-b').textContent);
 const slots=$('lineups');
 slots.replaceChildren();
 const opening=reset&&m.restart.kind==='kickoff'&&m.counts.kickoff===1;
 curtain.classList.toggle('opening',opening);
 if(opening){
  write('cue',$('team-a').textContent+'　VS　'+$('team-b').textContent);write('cue-score',s.clubs?s.clubs[+city].name+'　 /　'+s.clubs[+!city].name:'');
  for(const team of [[...s.players,s.homeKeeper],[...s.rivals,s.keeper]]){
   const row=document.createElement('div');
   row.innerHTML=team.map(q=>card(profile(q).id,q.role,shirts[q.id],'',q.id)).join('');
   if(s.clubs){const badge=new Image();badge.src=crestURL(s.clubs[+(team[0].away!==city)].crest);badge.className='lineup-badge';row.prepend(badge);}
   slots.append(row);
  }
 }else if(phase==='break'){
  const stats=Object.values(m.stats);
  const total=m.held[0]+m.held[1];
  const sum=(away,key)=>stats.reduce((n,p)=>n+(p.away===away?p[key]:0),0);
  if(stats.length)slots.textContent=(total?'점유율  '+Math.round(100*m.held[0]/total)+'% – '+Math.round(100*m.held[1]/total)+'%　':'')+
   '슈팅  '+sum(false,'shots')+' – '+sum(true,'shots')+'　패스 성공  '+sum(false,'complete')+' – '+sum(true,'complete');
 }else if(reset){
  const p=[...s.players,...s.rivals,s.keeper,s.homeKeeper].find(q=>q.id===m.restart.taker);
  if(p)slots.innerHTML=card(profile(p).id,p.role,shirts[p.id],'',p.id);
 }
 animation=curtain.animate([
  {opacity:1,transform:'translateX(0)'},{opacity:1,transform:'translateX(0)',offset:.61},
  {opacity:0,transform:'translateX(-12%)'}
 ],{delay:opening?0:reset?320:phase==='finished'?1250:900,duration:opening?1850:reset?(m.restart.manual?850:1170):phase==='finished'?800:2300,easing:'ease-in-out'});
}
export function resetBroadcast(){previous=null;animation?.cancel();}
