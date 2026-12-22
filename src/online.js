import {credential,beginOnline,onlineSaved} from './account.js';
import {readTeams} from './teams.js';
import {validateCrest} from './core/club.js';
import {crestURL} from './editor.js';
import {loadShape,loadSquad} from './squad.js';
import {timeline} from './smoothing.js';
import {unpackFrame} from './core/wire.js';
import {reverseField} from './core/duel.js';
import {chargeTime} from './core/kicks.js';
const $=id=>document.getElementById(id);
const endpoint='wss://football-rush.footballrush-10304.workers.dev/room/';
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const makeCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>alphabet[n%32]).join('');
const invite=location.hash.slice(1).toUpperCase();
const valid=code=>/^[A-Z2-9]{8}$/.test(code);

export function setupOnline(start,home,clear){
 let ws,code,side,token,live=false,paused=false,ping=null,retries=0,heartbeat,timeout,retry;
 let clubs,matchId;
 let frame,buffer=timeline(),lastKeys,pressedAt,action;
 const notice=t=>{if($('net-status').textContent!==t)$('net-status').textContent=t;};
 const send=obj=>{if(ws?.readyState===1)ws.send(JSON.stringify(obj));};
 function leave(msg=''){
  send({type:'leave'});ws?.close();ws=null;side=undefined;clubs=matchId=undefined;
  clearInterval(heartbeat);clearTimeout(timeout);clearTimeout(retry);
  if(live)home();
  live=paused=false;frame=action=null;clear();
  $('lobby').hidden=false;$('waiting').hidden=true;$('network').hidden=true;
  $('again').disabled=false;$('again').textContent='한 경기 더　↗';
  $('practice').textContent='자유 연습';$('start-btn').disabled=false;
  for(const id of ['help','model','ai','reset'])$(id).disabled=false;
  $('room-status').textContent=msg;notice(msg);$('load-status').textContent=msg||'준비 완료 · PC / 모바일 지원';
  if(!$('room-panel').hidden)list();
  if(valid(location.hash.slice(1)))history.replaceState(null,'',location.pathname+location.search);
 }
 function connect(create,resume=false){
  const sock=ws=new WebSocket(endpoint+code);
  clearTimeout(timeout);clearInterval(heartbeat);
  timeout=setTimeout(()=>sock.close(),resume?8000:28000);
  ping=null;sock.onopen=()=>send({type:'join',session:credential()||undefined,presentation:1,squad:loadSquad(),shape:loadShape(),token,create,resume,public:create&&$('public-room').checked});
  sock.onmessage=e=>{
   if(ws!==sock)return;
   const msg=JSON.parse(e.data);
   if(msg.clubs){
    clubs=readTeams(msg.clubs);matchId=msg.matchId;
    beginOnline(matchId,msg.ranked);return;
   }
   if(msg.saved!=null){onlineSaved(msg);return;}
   if(msg.ended){leave('방이 종료됐어요.');return;}
   if(msg.side!=null){
    clearTimeout(timeout);side=msg.side;retries=0;
    $('room-id').textContent=code;$('copy-room').disabled=false;
    notice(live?'경기 복구 중…':'친구가 입장하면 자동으로 시작해요');
    const beat=()=>send({type:'ping',t:performance.now()});
    beat();heartbeat=setInterval(beat,3000);return;
   }
   if(msg.pong!=null){ping=Math.round(performance.now()-msg.pong);return;}
   if(msg.paused){paused=true;clear();notice('상대 재접속 대기 · 최대 25초');return;}
   if(msg.vote){$('again').textContent=$('again').disabled?'상대 대기 중…':'재경기 수락 →';return;}
   if(!msg.state)return;
   const s=unpackFrame(msg.state);
   if(side)reverseField(s);
   [s.attempts,s.passes]=msg.totals[side];
   s.guest=!!side;s.clubs=clubs??=readTeams();s.matchId=matchId;
   if(s.counter){s.action=null;s.charge=0;}
   if(!live||paused||s.tick<frame.tick){
    clear();lastKeys=null;buffer=timeline();action=null;
    $('again').disabled=false;$('again').textContent='재경기 요청 →';
    $('practice').textContent='나가기';
    if(!live){live=true;directory(false);start();}
   }
   paused=false;frame=s;buffer.push(s,performance.now());
   if(s.match.phase==='finished')$('network').hidden=true;
   else $('network').hidden=false;
   notice(clubs[side].abbr+(ping==null?' · 연결됨':(' · '+ping+' ms'+(ping>180?' · 불안정':''))));
  };
  sock.onclose=e=>{
   if(ws!==sock)return;
   clearInterval(heartbeat);clearTimeout(timeout);
   if([4001,4002,4003,4004,4006].includes(e.code))return leave(({4001:'방이 없거나 만료됐어요. 코드를 확인하세요.',4002:'이미 두 명이 있는 방이에요.',4003:'다른 창에서 접속했어요.',4004:'방이 종료됐어요.',4006:'세션 만료 또는 중복 참가예요. 구단에서 재연결해 주세요.'})[e.code]);
   if(side==null||++retries>5)return leave('서버에 연결하지 못했어요. 네트워크를 확인하세요.');
   paused=true;clear();notice('다시 연결하는 중…');
   retry=setTimeout(()=>connect(false,true),1000*retries);
  };
 }
 function join(create){
  if(ws||$('start-btn').disabled||$('join').disabled)return;
  code=create?makeCode():$('room-code').value.trim().toUpperCase();
  if(!valid(code)){$('room-status').textContent='영문과 숫자 8자리 방 코드를 입력하세요.';return;}
  $('room-status').textContent='';token=crypto.randomUUID();retries=0;
  $('lobby').hidden=true;$('waiting').hidden=false;$('network').hidden=false;
  $('start-btn').disabled=true;$('copy-room').disabled=true;$('room-id').textContent='연결 중…';
  for(const id of ['help','model','ai','reset'])$(id).disabled=true;
  notice('서버 연결 중…');connect(create);
 }
 let polling,request;
 async function list(){
  if(ws||$('room-panel').hidden||document.hidden)return;
  request?.abort();
  const control=request=new AbortController();
  const ul=$('room-list');
  if(!ul.children.length)ul.textContent='방을 찾는 중…';
  try{
   const res=await fetch(endpoint.replace('wss:', 'https:').replace('/room/','/rooms')+'?t='+Date.now(),{signal:control.signal,cache:'no-store'});
   if(!res.ok)throw Error();
   const rows=await res.json();
   if(control!==request||ws)return;
   const focus=document.activeElement?.dataset.room;
   ul.replaceChildren();
   for(const {code:id,club} of rows){
    if(!valid(id))continue;
    const li=document.createElement('li'),btn=document.createElement('button');
    btn.dataset.room=id;btn.textContent=id+'　 ·　 1 / 2　　참가 →';
    if(club)try{
     const badge=new Image();badge.src=crestURL(validateCrest(club.crest));badge.className='club-emblem';
     btn.prepend(badge,document.createTextNode(club.name+'　'));
    }catch{}
    btn.onclick=()=>{$('room-code').value=id;join(false);};
    li.append(btn);ul.append(li);
    if(focus===id)btn.focus({preventScroll:true});
   }
   if(!ul.children.length)ul.textContent='열린 방이 없어요. 먼저 방을 만들어 보세요.';
  }catch{if(!control.signal.aborted)ul.textContent='방 목록을 불러오지 못했어요. 코드로도 입장할 수 있어요.';}
 }
 function directory(open){
  clearInterval(polling);request?.abort();
  if(open){list();polling=setInterval(list,15000);}
 }
 $('refresh-list').onclick=list;
 if(valid(invite))$('room-code').value=invite;
 $('host').onclick=()=>join(true);$('join').onclick=()=>join(false);
 $('room-code').onkeydown=e=>{if(e.key==='Enter')join(false);};
 $('copy-room').onclick=async()=>{
  try{await navigator.clipboard.writeText(location.href.split('#')[0]+'#'+code);notice('초대 링크를 복사했어요');}
  catch{notice('친구에게 방 코드를 알려 주세요');}
 };
 $('leave').onclick=()=>leave();
 return {
  get busy(){return !!ws;},leave,directory,
  skip(tick){send({type:"skip",tick});},
  again(){send({type:'again'});$('again').disabled=true;$('again').textContent='상대 대기 중…';},
  sample(input){
   if(paused||!frame||frame.match.phase==='finished')return frame;
   const now=performance.now(),keys=JSON.stringify(input);
   if(keys!==lastKeys){send({type:'keys',keys:input});lastKeys=keys;}
   if(input.action!==action){action=input.action;pressedAt=now;}
   const s={...buffer.sample(now)};
   if(!action||s.counter||s.cancelHeld||s.match.restart?.release){s.action=null;s.charge=0;}
   if(!s.counter&&!s.cancelHeld&&action&&s.ball.ownerId===s.activeId&&s.match.phase==='live'){
    s.action=action;s.modifier=input.modifier;
    s.charge=Math.min(1,(now-pressedAt)/1000/chargeTime);
    if(input.x||input.z)s.kickAim=Math.atan2(input.x,input.z);
   }
   return s;
  }
 };
}
