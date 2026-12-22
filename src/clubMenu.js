import {getDraft,restoreDraft,profile,currentClub,saveClub,connect,connection,authenticate,receipt} from './account.js';
import {crestURL,openEditor} from './editor.js';
const $=id=>document.getElementById(id);
const date=n=>new Date(n).toLocaleDateString('ko-KR');
let mode='ai',shown,tab='overview';
function renderClub(){
 const c=currentClub(),p=profile();
 for(const img of document.querySelectorAll('[data-badge]'))img.src=crestURL(c.crest);
 for(const name of document.querySelectorAll('[data-clubname]'))name.textContent=c.name;
 for(const el of document.querySelectorAll('[data-level]'))el.textContent=p?'Lv. '+p.level:'오프라인';
 $('club-state').textContent=connection();$('restore-draft').hidden=!getDraft();
 $('manager').textContent=c.manager+' 감독　·　'+c.abbr+(p?'　·　'+date(p.createdAt)+' 창설':'');
 $('club-level').textContent=p?(p.level===100?'최고 레벨':p.progress.toLocaleString()+' / '+p.needed.toLocaleString()+' XP'):'서버 연결 시 경험치와 기록이 저장돼요.';
 $('club-meter').value=p?.needed?p.progress/p.needed:p?1:0;
 $('club-warning').textContent=p?.linked?.length?'연동 완료　'+p.linked.map(k=>k==='google'?'Google':'이메일').join(' · '):
  '게스트는 브라우저 데이터를 지우거나 세션이 만료되면 구단을 잃을 수 있어요. 계정을 연결해 두세요.';
 $('account-google').disabled=!p?.providers.google;
 $('request-code').disabled=!p?.providers.email;
 $('account-help').textContent=!p?'구단 서버에 연결할 수 없어요. 오프라인 경기는 기록되지 않아요.':
  !p.providers.google&&!p.providers.email?'계정 연동 서비스가 아직 설정되지 않았어요.':'연결은 현재 구단을 유지해요. 복구하면 연결된 구단으로 전환되며 두 구단의 전적은 합쳐지지 않아요.';
 historyTable();
}
function historyTable(){
 const stats=profile()?.history[mode],list=$('recent-games'),grid=$('history-grid');
 grid.replaceChildren();list.replaceChildren();
 for(const b of document.querySelectorAll('[data-record]'))b.setAttribute('aria-pressed',b.dataset.record===mode);
 if(!stats||!stats.played){list.textContent=stats?'아직 완료한 경기가 없어요.':'서버에 연결하면 전적을 확인할 수 있어요.';return;}
 const data=[['경기',stats.played],['승 · 무 · 패',[stats.wins,stats.draws,stats.losses].join(' / ')],['승률',(stats.winRate*100).toFixed(1)+'%'],['득점 / 실점',stats.gf+' / '+stats.ga],['무실점',stats.clean],['경기당 득점',stats.goalsPerMatch.toFixed(2)],['현재 연승',stats.streak],['최다 연승',stats.best]];
 for(const [label,value] of data){
  const div=document.createElement('div'),b=document.createElement('b');b.textContent=value;div.append(label,b);grid.append(div);
 }
 for(const g of stats.recent){
  const item=document.createElement('li'),result=document.createElement('b');
  result.textContent=g.gf===g.ga?'무':g.gf>g.ga?'승':'패';result.className=g.gf>g.ga?'victor':'';
  item.append(result);
  for(const value of [date(g.at),g.gf+'  –  '+g.ga,'+'+g.xp+' XP']){
   const cell=document.createElement('span');cell.textContent=value;item.append(cell);
  }
  list.append(item);
 }
}
function select(t){
 tab=t;
 for(const e of document.querySelectorAll('[data-pane]'))e.hidden=e.dataset.pane!==tab;
 for(const e of document.querySelectorAll('[data-page]'))e.setAttribute('aria-pressed',e.dataset.page===tab);
}
export function resultXP(){
 const r=receipt(),out=$('xp-result');
 if(shown===r&&out.childNodes.length)return;
 shown=r;out.replaceChildren();
 if(!r||r.earned==null){out.textContent=r?.message||'경기 기록 확인 중…';return;}
 const text=document.createElement('b'),detail=document.createElement('span'),bar=document.createElement('progress');
 const up=r.level>r.old;
 text.textContent=r.message+'　+'+r.earned+' XP';
 detail.textContent=(up?'LEVEL UP　':'')+'Lv. '+r.level;
 bar.max=r.needed||1;bar.value=r.needed?r.progress:1;out.append(text,bar,detail);
 const start=performance.now();
 function count(now){
  if(shown!==r||$('report').hidden)return;
  const t=Math.min(1,(now-start)/900);
  text.textContent=r.message+'　+'+Math.round(r.earned*t)+' XP';
  bar.value=!r.needed?1:up?t<.55?r.needed*t/.55:r.progress*(t-.55)/.45:Math.max(0,r.progress-r.earned*(1-t));
  if(t<1)requestAnimationFrame(count);
 }
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)requestAnimationFrame(count);
}
export function setupClub(){
 const dialog=$('club-panel');
 $('club-btn').onclick=()=>{renderClub();select('overview');dialog.showModal();};
 $('club-close').onclick=()=>dialog.close();
 for(const btn of dialog.querySelectorAll('[data-page]'))btn.onclick=()=>select(btn.dataset.page);
 for(const btn of dialog.querySelectorAll('[data-record]'))btn.onclick=()=>{mode=btn.dataset.record;historyTable();};
 for(const btn of dialog.querySelectorAll('[data-edit]'))btn.onclick=()=>openEditor(currentClub(),saveClub,btn.dataset.edit);
 $('restore-draft').onclick=async()=>{
  if(!confirm('현재 서버의 구단 디자인과 스쿼드를 오프라인에서 편집한 내용으로 교체할까요?'))return;
  $('restore-draft').disabled=true;
  try{await restoreDraft();}catch{$('club-state').textContent='저장 실패 · 서버 재연결 후 다시 시도하세요.';}
  finally{$('restore-draft').disabled=false;}
 };
 $('reconnect').onclick=async()=>{$('reconnect').disabled=true;await connect();$('reconnect').disabled=false;};
 $('login-mode').onchange=()=>{$('code-group').hidden=true;$('auth-status').textContent='';};
 const perform=async(action,button)=>{
  const email=$('club-mail'),code=$('club-code'),mode=$('login-mode').value;
  if(action!=='google'&&!email.reportValidity())return;
  if(action==='verify'&&!code.reportValidity())return;
  if(mode==='recover'&&action!=='email'&&!confirm('연동한 구단으로 전환할까요? 지금 구단이 미연동 상태라면 다시 접근하지 못할 수 있어요.'))return;
  const status=$('auth-status');status.textContent='처리 중…';button.disabled=true;
  try{
   await authenticate(action,{mode,...(action==='google'?{}:{email:email.value.trim(),code:code.value.trim()})});
   if(action==='email'){$('code-group').hidden=false;code.focus();status.textContent='이메일로 보낸 8자리 코드를 입력하세요.';}
   if(action==='verify'){$('code-group').hidden=true;code.value=email.value='';status.textContent='인증을 완료했어요.';}
  }catch(e){status.textContent=e.status?e.message:'인증 서비스에 연결할 수 없어요.';}
  finally{button.disabled=false;}
 };
 for(const [id,action] of [['account-google','google'],['request-code','email'],['verify-code','verify']])$(id).onclick=()=>perform(action,$(id));
 window.addEventListener('clubchange',renderClub);
 window.addEventListener('matchcredit',()=>{if(!$('report').hidden)resultXP();});
 renderClub();connect();
}
