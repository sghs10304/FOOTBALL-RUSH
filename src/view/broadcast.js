const names={kickoff:'킥오프',goalKick:'골킥',throw:'스로인',penalty:'페널티킥',freeKick:'프리킥',corner:'코너킥'};
const $=id=>document.getElementById(id);
let previous,animation;
export function broadcast(s){
 const m=s.match,phase=m?.phase;
 const city=!!s.guest;
 const hud=$('broadcast');hud.hidden=!m;
 document.getElementById('pitch').classList.toggle('official',!!m);
 if(!m){previous=null;return;}
 function write(id,value){const el=$(id);if(el.textContent!==value)el.textContent=value;}
 write('team-a',city?'CITY':'RUSH');write('team-b',city?'RUSH':'CITY');
 write('goals',s.score+'  –  '+s.awayScore);
 write('watch',$('time').textContent);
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
 animation=curtain.animate([
  {opacity:1,transform:'translateX(0)'},{opacity:1,transform:'translateX(0)',offset:.61},
  {opacity:0,transform:'translateX(-12%)'}
 ],{duration:reset?(m.restart.manual?1150:1480):2300,easing:'ease-in-out'});
}
export function resetBroadcast(){previous=null;animation?.cancel();}
