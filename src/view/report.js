import {teamName,fieldKits} from '../teams.js';
import {crestURL} from '../editor.js';
import {profile,card} from '../cards.js';
import {roster} from '../core/roster.js';
const $=id=>document.getElementById(id);
const pad=n=>String(n).padStart(2,'0');
const clock=t=>pad(Math.floor(t/60))+':'+pad(t%60);
const resets={indirect:'간접 프리킥',kickoff:'킥오프',throw:'스로인',corner:'코너킥',goalKick:'골킥',freeKick:'프리킥',penalty:'페널티킥'};
export const label=p=>roster[p.identity||p.id]?.[0]||(p.id>=17||p.id===1?'시티 ':'러시 ')+p.number+'번';

let rendered;
export function report(s){
 const team=away=>teamName(s,!!away!==!!s.guest);
 const m=s.match,done=m?.phase==='finished';
 $('report').hidden=!done;
 $('period').textContent=m?['','전반','후반','골든골'][m.period]:'TIME';
 const banner=$('referee');
 banner.hidden=true;
 if(!m)return;
 $('time').textContent=clock(m.period===3?Math.floor(m.extra||0):Math.ceil(m.remaining));
 if(m.phase==='break'||m.restart){
  banner.hidden=!!m.restart?.ready;
  const title=m.restart?resets[m.restart.kind]:m.period===1?'하프타임':'골든골';
  const info=m.restart?team(m.restart.away!==!!s.guest)+'  ·  '+(m.restart.away?'상대 팀':'우리 팀'):
   m.period===1?'후반전이 곧 시작됩니다':'먼저 득점하면 승리합니다';
  $('ref-title').textContent=title;$('ref-detail').textContent=info;
 }
 if(!done||rendered===m)return;
 rendered=m;
 const [left,right]=document.querySelectorAll('.result-score b');
 left.textContent=team(!!s.guest);right.textContent=team(!s.guest);
 if(s.clubs)for(const [i,el] of [left,right].entries()){
  const c=s.clubs[i^Number(!!s.guest)],img=new Image();img.src=crestURL(c.crest);img.className='club-emblem';el.prepend(img);el.title=c.name;
 }
 $('report').classList.toggle('city-first',!!s.guest);
 const win=m.forfeit?m.stats[m.forfeit].away:s.score>s.awayScore;
 const title=$('outcome');title.textContent=(m.forfeit?'몰수 ':'')+(win?'승리':'패배');title.classList.toggle('loss',!win);
 $('result-score').textContent=s.score+' – '+s.awayScore;
 $('result-phase').textContent=m.period===3?'GOLDEN GOAL  /  +'+clock(Math.floor(m.extra||0)):'FULL TIME  /  03:00';
 const mvp=m.ratings[0];
 $('winner-card').innerHTML=card(profile(mvp).id,mvp.role,mvp.number,'',mvp.id);
 $('mvp').textContent=label(mvp)+'  ·  '+mvp.role+'  ·  '+mvp.rating.toFixed(1);
 const sums=(key,away)=>m.ratings.filter(p=>p.away===away).reduce((v,p)=>v+p[key],0);
 const share=Math.round(100*m.held[0]/Math.max(1,m.held[0]+m.held[1]));
 $('totals').replaceChildren();
 for(const [key,name] of [['time','점유율'],['shots','슈팅'],['complete','패스 성공 / 시도'],['tackles','볼 탈취'],['saves','선방']]){
  const value=away=>key==='time'?(away?100-share:share)+'%':key==='complete'?sums(key,away)+' / '+sums('passes',away):sums(key,away);
  const row=document.createElement('div');
  for(const text of [value(false),name,value(true)]){
   const el=document.createElement('span');el.textContent=text;row.append(el);
  }
  $('totals').append(row);
 }
 $('ratings').replaceChildren();
 for(const p of m.ratings){
  const row=document.createElement('div');row.className=p.away?'city':'rush';
  for(const text of [p.role,(p.red?'🟥 ':p.yellow?'🟨 ':'')+label(p),p.role==='GK'?p.saves+' 선방':p.goals+'골 '+p.assists+'도움',p.rating.toFixed(1)]){
   const el=document.createElement('span');el.textContent=text;row.append(el);
  }
  $('ratings').append(row);
 }
 const winner=m.goalLog.filter(g=>g.away===!win)[Math.min(s.score,s.awayScore)];
 $('history').textContent=m.goalLog.map(g=>['','전반','후반','연장'][g.period]+' '+clock(g.second)+' '+label(m.stats[g.id])+(g.own?' (자책골)':g.assist?' (도움 '+label(m.stats[g.assist])+')':'')+(g===winner?' · 결승골':'')).join('　·　');
}
