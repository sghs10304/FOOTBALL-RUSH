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
 let ws,code,side,token,live=false,paused=false,ping=0,retries=0,heartbeat,timeout,retry;
 let frame,from,at,lastKeys,pressedAt,action;
 const notice=t=>$('net-status').textContent=t;
 const send=obj=>{if(ws?.readyState===1)ws.send(JSON.stringify(obj));};
 function leave(msg=''){
  send({type:'leave'});ws?.close();ws=null;side=undefined;
  clearInterval(heartbeat);clearTimeout(timeout);clearTimeout(retry);
  if(live)home();
  live=paused=false;frame=from=action=null;clear();
  $('lobby').hidden=false;$('waiting').hidden=true;$('network').hidden=true;
  $('again').disabled=false;$('again').textContent='한 경기 더　↗';
  $('practice').textContent='자유 연습';$('start-btn').disabled=false;
  for(const id of ['help','model','ai','reset'])$(id).disabled=false;
  notice(msg);$('load-status').textContent=msg||'준비 완료 · PC / 모바일 지원';
  if(valid(location.hash.slice(1)))history.replaceState(null,'',location.pathname+location.search);
 }
 function connect(create,resume=false){
  const sock=ws=new WebSocket(endpoint+code);
  clearTimeout(timeout);clearInterval(heartbeat);
  timeout=setTimeout(()=>sock.close(),9000);
  sock.onopen=()=>send({type:'join',token,create,resume});
  sock.onmessage=e=>{
   if(ws!==sock)return;
   const msg=JSON.parse(e.data);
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
   s.guest=!!side;
   if(s.counter){s.action=null;s.charge=0;}
   if(!live||paused||s.tick<frame.tick){
    clear();lastKeys=null;from=null;action=null;
    $('again').disabled=false;$('again').textContent='재경기 요청 →';
    $('practice').textContent='나가기';
    if(!live){live=true;start();}
   }else from=frame;
   paused=false;frame=s;at=performance.now();
   if(s.match.phase==='finished')$('network').hidden=true;
   else $('network').hidden=false;
   notice((side?'CITY · 레드':'RUSH · 민트')+'　'+ping+' ms');
  };
  sock.onclose=e=>{
   if(ws!==sock)return;
   clearInterval(heartbeat);clearTimeout(timeout);
   if([4001,4002,4003,4004].includes(e.code))return leave(({4001:'방이 없거나 만료됐어요. 코드를 확인하세요.',4002:'이미 두 명이 있는 방이에요.',4003:'다른 창에서 접속했어요.',4004:'방이 종료됐어요.'})[e.code]);
   if(side==null||++retries>5)return leave('서버에 연결하지 못했어요. 네트워크를 확인하세요.');
   paused=true;clear();notice('다시 연결하는 중…');
   retry=setTimeout(()=>connect(false,true),1000*retries);
  };
 }
 function join(create){
  if(ws||$('start-btn').disabled||$('join').disabled)return;
  code=create?makeCode():$('room-code').value.trim().toUpperCase();
  if(!valid(code)){$('load-status').textContent='영문과 숫자 8자리 방 코드를 입력하세요.';return;}
  token=crypto.randomUUID();retries=0;
  $('lobby').hidden=true;$('waiting').hidden=false;$('network').hidden=false;
  $('start-btn').disabled=true;$('copy-room').disabled=true;$('room-id').textContent='연결 중…';
  for(const id of ['help','model','ai','reset'])$(id).disabled=true;
  notice('서버 연결 중…');connect(create);
 }
 async function probe(){
  $('host').disabled=$('join').disabled=true;
  $('availability').textContent='연결 확인 중…';
  try{
   const url=new URL('/health',endpoint);url.protocol=location.protocol;
   const response=await fetch(url,{signal:AbortSignal.timeout(6000)});
   if((await response.json()).game!=='football-rush')throw Error();
   $('host').disabled=$('join').disabled=false;
   $('availability').textContent='ONLINE 1 vs 1';
  }catch{
   $('availability').textContent='서버 연결 대기 · 다시 확인 ↻';
  }
 }
 $('availability').onclick=probe;probe();
 if(valid(invite))$('room-code').value=invite;
 $('host').onclick=()=>join(true);$('join').onclick=()=>join(false);
 $('room-code').onkeydown=e=>{if(e.key==='Enter')join(false);};
 $('copy-room').onclick=async()=>{
  try{await navigator.clipboard.writeText(location.href.split('#')[0]+'#'+code);notice('초대 링크를 복사했어요');}
  catch{notice('친구에게 방 코드를 알려 주세요');}
 };
 $('leave').onclick=()=>leave();
 return {
  get busy(){return !!ws;},leave,
  again(){send({type:'again'});$('again').disabled=true;$('again').textContent='상대 대기 중…';},
  sample(input){
   if(paused||!frame||frame.match.phase==='finished')return frame;
   const now=performance.now(),keys=JSON.stringify(input);
   if(keys!==lastKeys){send({type:'keys',keys:input});lastKeys=keys;}
   if(input.action!==action){action=input.action;pressedAt=now;}
   const s={...frame};
   if(!s.counter&&action&&s.ball.ownerId===s.activeId&&s.match.phase==='live'){
    s.action=action;s.modifier=input.modifier;
    s.charge=Math.min(1,(now-pressedAt)/1000/chargeTime);
    if(input.x||input.z)s.kickAim=Math.atan2(input.x,input.z);
   }
   if(!from||from.match.phase!==s.match.phase||s.match.phase!=='live')return s;
   const t=Math.min(1,(now-at)/50);
   function blend(p,old){
    const q={...p},mine=p.id===s.activeId;
    if(!old||Math.hypot(p.x-old.x,p.z-old.z)>4)return q;
    for(const k of ['x','z']){
     q[k]=mine?p[k]+p['v'+k]*Math.min(.075,(now-at+ping/2)/1000):old[k]+(p[k]-old[k])*t;
    }
    if(p.y!=null)q.y=old.y+(p.y-old.y)*t;
    return q;
   }
   for(const k of ['players','rivals'])s[k]=s[k].map((p,i)=>blend(p,from[k][i]));
   for(const k of ['ball','homeKeeper','keeper'])s[k]=blend(s[k],from[k]);
   return s;
  }
 };
}
