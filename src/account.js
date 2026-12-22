import {defaultClub,validateClub} from './core/club.js';
import {loadSquad,loadShape,setSquad} from './squad.js';

const endpoint='https://football-rush.footballrush-10304.workers.dev/api/';
const read=k=>{try{return localStorage.getItem('rush.'+k);}catch{return null;}};
const put=(k,v)=>{try{localStorage.setItem('rush.'+k,v);return true;}catch{return false;}};
let token=read('session')||'',club=defaultClub(),account=null,ready,queue=Promise.resolve(),status='구단 연결 중…';
let savedOnDevice=!!read('draft');
try{club=validateClub(JSON.parse(read('club')));}catch{}
export const currentClub=()=>club;
export const profile=()=>account;
export const connection=()=>status;
export const credential=()=>account?token:'';
const notify=()=>window.dispatchEvent(new Event('clubchange'));
async function post(route,data={},auth=token){
 const response=await fetch(endpoint+route,{method:'POST',headers:{'Content-Type':'application/json',...(auth?{Authorization:'Bearer '+auth}:{})},
  body:JSON.stringify(data),cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(route==='email'?16000:6500)});
 const body=await response.json();
 if(!response.ok)throw Object.assign(new Error(body.error||'구단 서버를 확인해 주세요.'),{status:response.status});
 return body;
}
function apply(data,hydrate=true){
 const checked=validateClub(data.club);
 if(data.token){token=data.token;put('session',token);}
 const {token:ignored,...safe}=data;
 account=safe;
 if(hydrate){
  put('cacheOwner',data.id);put('cacheRevision',String(data.revision));
  club=checked;setSquad(data.squad,data.shape);
  put('club',JSON.stringify(club));put('draft','');savedOnDevice=false;
 }
 status=data.linked.length?'계정 연동됨':'게스트 · 서버 저장';
 notify();return safe;
}
async function boot(){
 const params=new URLSearchParams(location.hash.slice(1)),code=params.get('club');
 if(code||params.has('clubError'))history.replaceState(null,'',location.pathname+location.search);
 const candidate={club,squad:loadSquad(),shape:loadShape()};
 let server;
 try{
  if(code){
   try{return apply(await post('exchange',{code}));}
   catch{params.set('clubError','oauth');}
  }
  try{server=await post('session',{squad:candidate.squad,shape:candidate.shape});}
  catch(e){
   if(e.status!==401||!token)throw e;
   server=await post('session',{},'');params.set('expired','1');
  }
  // Never overwrite a newer cloud edit or upload a draft into a different account.
  let pending=false;
  if(savedOnDevice&&!params.has('expired')){
   const owner=read('cacheOwner'),revision=Number(read('cacheRevision'));
   if((owner===server.id&&revision===server.revision)||(!owner&&!server.revision&&!server.linked.length)){
    try{
     const data=await post('save',{...candidate,revision:server.revision},server.token);
     server={...data,token:server.token};
    }catch{pending=true;}
   }else pending=owner===server.id;
  }
  if(pending)put('pending',JSON.stringify({...candidate,owner:server.id}));
  apply(server);
  if(getDraft())status='오프라인 변경 사항 대기 중';
  if(params.has('clubError'))status='Google 인증 실패 · 다시 시도해 주세요';
  if(params.has('expired'))status='세션 만료 · 연동 계정으로 복구하세요';
 }catch{account=null;status='오프라인 · 기기 저장';}
 notify();return account;
}
export function getDraft(){
 try{
  const draft=JSON.parse(read('pending'));
  if(draft&&account&&draft.owner===account.id)return {...draft,club:validateClub(draft.club)};
 }catch{}
}
export async function restoreDraft(){
 const draft=getDraft();
 if(!draft)return;
 await queue;
 if(account?.id!==draft.owner)throw new Error('구단이 변경됐어요.');
 const data=await post('save',{club:draft.club,squad:draft.squad,shape:draft.shape,revision:account.revision});
 put('pending','');apply(data);
}
export function connect(){ready=boot();return ready;}
export function saveClub(value){
 const design=validateClub(value),squad=loadSquad(),shape=loadShape();
 const job=async()=>{
  await ready;
  if(!account){
   club=design;setSquad(squad,shape);savedOnDevice=true;
   status=put('club',JSON.stringify(club))&&put('draft','1')?'오프라인 · 기기에만 저장':'저장 불가 · 이번 접속만 유지';
   notify();return;
  }
  try{
   const data=await post('save',{club:design,squad,shape,revision:account.revision});
   apply(data);
  }catch(e){
   if(e.status===409)apply(await post('me'));
   else {setSquad(account.squad,account.shape);status='저장 실패 · 다시 연결해 주세요';notify();}
   throw e;
  }
 };
 const result=queue.then(job);queue=result.catch(()=>{});return result;
}
window.addEventListener('squadsaved',()=>saveClub(club).catch(()=>{status='선발 저장 실패 · 구단에서 재연결';notify();}));
export async function authenticate(action,payload){
 await queue;
 if(!account)throw new Error('서버 연결 후 다시 시도해 주세요.');
 const data=await post(action,payload);
 if(action==='google')location.assign(data.url);
 if(action==='verify')apply(data);
 return data;
}
let active,record;
export function beginAI(){
 const pending=Promise.resolve(ready).then(async()=>{
  await queue;
  if(!account)return null;
  const owner=account.id;
  const data=await post('start');
  return {...data,owner};
 }).catch(()=>null);
 active={pending,old:account?.level||1};record=null;
}
export function beginOnline(id,ranked){
 if(active?.id===id&&active?.online)return;
 active={id,online:true,ranked,old:account?.level||1};record=null;
}
export function resetRecord(){active=record=null;}
function showRecord(run,earned,message){
 if(active!==run)return;
 record={earned,message,old:run.old,level:account?.level,needed:account?.needed,progress:account?.progress};
 window.dispatchEvent(new Event('matchcredit'));
}
export async function onlineSaved(msg){
 const run=active;
 if(!run?.online||run.id!==msg.matchId)return;
 if(msg.saved&&account){
  try{apply(await post('me'),false);showRecord(run,msg.earned,'온라인 경기');return;}catch{}
 }
 showRecord(run,null,msg.saved?'저장됨 · 전적 새로고침 필요':'서버 전적 미반영');
}
export async function credit(s){
 const run=active;
 if(!run||run.sent)return;
 run.sent=true;
 if(run.online){
  if(!run.ranked)showRecord(run,null,'비기록 친선전 · 양쪽 모두 서버 연결 필요');
  else setTimeout(()=>{if(run===active&&!record)showRecord(run,null,'전적에서 저장 여부를 확인해 주세요');},12000);
  return;
 }
 if(s.match.forfeit)return showRecord(run,0,'몰수 경기');
 const {score:gf,awayScore:ga,tick:ticks}=s;
 const ticket=await run.pending;
 if(!ticket||ticket.owner!==account?.id)return showRecord(run,null,'오프라인 경기 · 전적 미반영');
 for(let i=0;i<2;i++){
  try{
   const data=await post('finish',{matchId:ticket.matchId,gf,ga,ticks});
   if(account?.id===ticket.owner)apply(data,false);
   showRecord(run,data.earned,data.duplicate?'이미 반영된 경기':'AI 경기');return;
  }catch(e){
   if(e.status===409)return showRecord(run,null,'경기 시간 또는 기록 기준 미충족 · XP 미지급');
   if(e.status||i)break;
  }
 }
 showRecord(run,null,'저장 확인 불가 · 전적에서 확인해 주세요');
}
export const receipt=()=>record;
