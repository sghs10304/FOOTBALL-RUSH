import {teamName,fieldKits} from '../teams.js';
import {crestURL} from '../editor.js';
import * as T from 'three';
import {profile,card,portrait} from '../cards.js';
import {shirts,GOAL_SECONDS} from '../core/match.js';
import {FIELD} from '../core/config.js';
const $=id=>document.getElementById(id);
const radar=$('radar'),ctx=radar.getContext('2d'),pos=new T.Vector3();
const mint='#74ffdc',red='#ff647e';
const nearest=(list,b,exclude)=>{
 let best,d=Infinity;
 for(const q of list){
  const v=(q.x-b.x)**2+(q.z-b.z)**2;
  if(q.id!==exclude&&v<d){best=q;d=v;}
 }
 return best;
};
function panel(el,p){
 if(!p)return;
 const c=profile(p),key=p.id+'-'+c.id+'-'+p.yellow;
 if(el.dataset.key!==key){
  el.dataset.key=key;
  el.innerHTML='<img alt="" src="'+portrait(c.id,p.id)+'"><div><small>'+(p.yellow?'🟨 ':'')+p.role+'　 /　 '+shirts[p.id]+'</small><strong>'+c.short+'</strong><i></i></div>';
  el.animate([{opacity:.28,transform:'translateY(5px)'},{opacity:1,transform:'none'}],200);
 }
 const bar=el.querySelector('i'),energy=p.stamina??100;
 bar.style.transform='scaleX('+(energy/100)+')';
 bar.style.background=energy<18?'#ff866b':energy<42?'#ffda65':'';
 if(el.id==='local'&&p.role!=='GK'){
  const caption=p.role+'　/　'+shirts[p.id]+'　'+Math.round(energy)+'%';
  const text=(p.yellow?'🟨 ':'')+caption;
  if(el.querySelector('small').textContent!==text)el.querySelector('small').textContent=text;
 }
}
function map(s,p,next,foe){
 const c=ctx;
 c.clearRect(0,0,320,200);c.strokeStyle='#ffffffa0';c.lineWidth=2;
 c.strokeRect(10,9,300,182);c.strokeRect(10,47,59,106);c.strokeRect(251,47,59,106);
 c.beginPath();c.moveTo(160,9);c.lineTo(160,191);c.stroke();
 c.beginPath();c.arc(160,100,26,0,7);c.stroke();
 function dot(q,away,ball=false){
  const x=160-300*q.z/FIELD.length,y=100+182*q.x/FIELD.width;
  c.fillStyle=ball?'#ffff89':away!==!!s.guest?red:mint;
  c.strokeStyle='#081328';c.lineWidth=2;c.beginPath();
  if(away)c.rect(x-6,y-6,12,12);else c.arc(x,y,ball?5:6,0,7);
  c.fill();c.stroke();
  if(q===p||q===next||q===foe){
   c.strokeStyle=q===next?'#ffffff8a':'white';c.lineWidth=q===p?3:1.5;
   c.beginPath();c.arc(x,y,10,0,7);c.stroke();
  }
  if(q.role==='GK'){c.fillStyle='#102138';c.fillRect(x-3,y-3,6,6);}
 }
 for(const q of s.players)dot(q,false);
 for(const q of s.rivals)dot(q,true);
 dot(s.homeKeeper,false);dot(s.keeper,true);dot(s.ball,false,true);
}
function marker(id,q,camera,name){
 const el=$(id);el.hidden=!q;if(!q)return;
 pos.set(q.x,2.15+(q.jump||0),q.z).project(camera);
 el.style.left=(pos.x+1)*50+'%';el.style.top=(1-pos.y)*50+'%';
 if(el.textContent!==name)el.textContent=name;
}
export function overlay(s,camera){
 const m=s.match,play=!s.replay&&!!m&&!['finished','break','goal'].includes(m.phase);
 $('field-ui').hidden=!play;if(!play)return;
 const r=m.restart;
 const p=s.players.find(q=>q.id===s.activeId),foe=s.rivals.find(q=>q.id===s.remoteId)||nearest(s.rivals,s.ball);
 const next=s.ball.ownerId===p.id?null:nearest(s.players,s.ball,p.id);
 const active=(s.hold&&!s.counter||r&&!r.away&&r.kind==='goalKick')?s.homeKeeper:p;
 const rival=(s.hold&&s.counter||r?.away&&r.kind==='goalKick')?s.keeper:foe;
 panel($('local'),active);panel($('opponent'),rival);
 marker('above',active,camera,s.action?'':profile(active).short);
 marker('other',rival,camera,'');marker('next',r?null:next,camera,'');
 if(!document.body.classList.contains('no-radar'))map(s,active,next,rival);
}
const clock=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
let last,stage;
export function lowerThird(s){
 const m=s.match,g=m?.goalLog.at(-1),box=$('scorer');
 const goal=m?.phase==='goal'&&g;
 $('pitch').classList.toggle('scored',!!goal);
 box.hidden=!goal;
 if(!goal){last=null;stage=0;return;}
 const t=(g.tick==null?2.1:GOAL_SECONDS)-s.goalTimer;
 if(last!==g.tick+':'+s.score+':'+s.awayScore){
  last=g.tick+':'+s.score+':'+s.awayScore;stage=0;
  const stat=m.stats[g.id],c=profile(stat),a=m.stats[g.assist];
  const diff=g.away?s.awayScore-s.score:s.score-s.awayScore;
  const lead=diff===1;
  const trailed=g.trailed;
  const event=g.period===3?'GOLDEN GOAL':diff===0?'동점골':lead&&trailed?'역전골':lead?'리드골':'GOAL';
  const count=g.own?'자책골':stat.goals===3?'해트트릭':stat.goals===2?'멀티골':stat.goals+'골';
  box.dataset.tone=g.period===3?'gold':diff===0?'tie':lead&&trailed?'comeback':lead?'lead':'normal';
  $('record').innerHTML=card(c.id,stat.role,stat.number,"",stat.id)+'<div><small>'+event+'　 /　'+(g.period===3?'ET':g.period+'H')+'　'+clock(g.second)+'</small><strong>'+stat.number+'　'+c.name+'</strong><b>'+teamName(s,false)+'　'+s.score+' – '+s.awayScore+'　'+teamName(s,true)+'</b><p>'+teamName(s,stat.away)+' · '+count+(a?'　도움 '+profile(a).name:'')+'</p></div>';
  if(s.clubs){
   const club=s.clubs[+(!!stat.away!==!!s.guest)],badge=new Image();badge.src=crestURL(club.crest);badge.className='club-emblem';
   $('record').querySelector('p').prepend(badge);
  }
  $('skip').disabled=s.duel&&g.tick==null;$('skip').textContent=s.duel?'세리머니 스킵 요청　↵':'세리머니 건너뛰기　↵';
 }
 if(g.tick!=null&&!g.own&&((stage===0&&t>.56)||(stage===1&&s.goalTimer<.8))){
  stage++;
  $('wipe').animate([{transform:'translateX(-110%)'},{transform:'translateX(0)'},{transform:'translateX(110%)'}],640);
 }
 box.classList.toggle('shown',t>(g.tick==null?.25:.92)&&s.goalTimer>.36);
}
