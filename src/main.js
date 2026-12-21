import {createReplay} from './view/replay.js';
const replay=createReplay();
import {broadcast,resetBroadcast} from './view/broadcast.js';
import {loadShape,loadSquad,setupSquad} from './squad.js';
import {applySquad,roster} from './core/roster.js';
let fromSquad=false;
setupSquad(id=>{fromSquad=true;toggleStudio();view.preview(id);});
import {monitorUpdates} from './updates.js';
import {setupOnline} from './online.js';
import {report,label} from './view/report.js';
import {kickAudio} from './view/impact.js';
import {gates} from './core/course.js';
import {createState,step,snapshot,activePlayer} from './core/simulation.js';
import {STEP} from './core/config.js';
import {createControls} from './input/controls.js';
const $=id=>document.getElementById(id),canvas=$('game'),controls=createControls(canvas);
let state=createState({match:true});
let view,active=false,last=0,acc=0,manual=false,frameCount=0,statTime=0,fps=0;
const ui={score:$('score'),attempts:$('attempts'),time:$('time'),stamina:$('stamina'),staminaText:$('stamina-text'),possession:$('possession'),message:$('message'),goal:$('goal-banner'),fps:$('fps'),draws:$('draws')};
const sound=kickAudio(),passKey=document.querySelector('[data-control=pass]');
let inspecting=false;
function toggleStudio(){
 if(!view||online.busy||$('squad').open||$('update').open||$('guide').open||!$('room-panel').hidden)return;
 inspecting=!inspecting;controls.clear();$('home').hidden=inspecting||!active;
 $('studio').hidden=!inspecting;
 $('pitch').classList.toggle('inspecting',inspecting);
 $('help').disabled=inspecting;
 canvas.focus();render(STEP);if(!inspecting&&fromSquad){fromSquad=false;$('squad').showModal();}
}
$('model').onclick=$('exit').onclick=toggleStudio;
window.addEventListener('keydown',e=>{
 if(e.target.tagName!=='INPUT'&&!e.repeat&&(e.code==='KeyM'||(inspecting&&e.code==='Escape')))toggleStudio();
});
const control=name=>document.querySelector('[data-control="'+name+'"]');
let lastMode;
function defenseHUD(){
 const defense=state.counter,mode=defense?'defense':state.hold?.hands?'keeper':'attack';
 if(lastMode===mode)return;
 lastMode=mode;
 $('pitch').classList.toggle('defense',defense);
 control('shoot').textContent=defense?'압박':mode==='keeper'?'드롭킥':'슛';
 control('duel').textContent='태클';
 control('through').textContent=defense?'GK 전진':mode==='keeper'?'내려놓기':'스루';
 control('cross').textContent=mode==='keeper'?'긴 스로우':'크로스';
 control('run').textContent=defense?'협력':'침투';
 control('push').textContent=defense?'견제':'돌파';
}
const shirt=id=>id<=2?1:id===7?10:id===10?7:id;
const pad=n=>String(n).padStart(2,'0');
function hud(){
 defenseHUD();
 const p=activePlayer(state);passKey.textContent=state.action==='shoot'?'스쿱턴':state.ball.ownerId===p.id?'패스':'전환';
 if(!state.match){
 $('ai').textContent=state.duel?(state.guest?'CITY · ONLINE':'RUSH · ONLINE'):state.course?'TIME TRIAL':state.rivals.length?'5 vs 5 · B':'자유 연습 · B';
 $('away').textContent=state.rivals.length&&!state.course?' : '+pad(state.awayScore):'';
 $('goal-unit').hidden=!!state.rivals.length&&!state.course;
  ui.score.textContent=pad(state.score);ui.attempts.textContent=pad(state.attempts);ui.time.textContent=pad(Math.floor(state.elapsed/60))+':'+pad(Math.floor(state.elapsed%60));ui.stamina.style.width=(p.stamina??100)+'%';ui.staminaText.textContent=Math.round(p.stamina??100);$('player-number').textContent=pad(shirt(p.id));$('player-name').textContent=(roster[p.identity||p.id]?.[1]||(state.guest?'CITY':'RUSH'))+' · '+(p.role||{7:'ST',10:'LM',11:'RM',4:'DF'}[p.id]||'ST');$('passes').textContent=pad(state.passes);ui.possession.textContent=p.pushCooldown>0?'치고 나가기 · '+p.pushCooldown.toFixed(1)+'초':state.ball.ownerId===p.id?(p.close?(p.sprinting?'빠른 짧은 드리블':'짧은 드리블'):p.sprinting?'질주 드리블':'공 소유 중 · D 슛 / S 패스'):'공을 컨트롤하세요';
 }
 ui.message.textContent=state.status==='goal'?'GOAL! 잠시 후 재개됩니다':state.action?'방향키 조준 · 키를 놓아 킥!':state.status==='push'?'치고 나가기!':state.status==='pass'?(state.passTarget?'패스 · 수신 선수 자동 선택':'공간 패스'):state.ball.ownerId===p.id?'방향키 조준 · D 슛 · S 패스':'S 선수 전환 · 공을 따라가세요';const c=state.course;
 if(c){
  ui.time.textContent=c.time.toFixed(2);
  const gate=gates[c.next]?.x;
  const hint=gate===undefined?'골대를 향해 D 슛':(Math.abs(gate-p.x)<1?'→':gate<p.x?'↑':'↓')+'  라임색 게이트 통과';
  ui.message.textContent=c.finished?'기록 '+c.time.toFixed(2)+'초 · 최고 '+state.courseBest.toFixed(2)+'초 · R 재도전':
    (c.next+'/3  ·  '+(c.miss?'놓쳤어요! 왼쪽으로 돌아가 다시 통과':hint)+'  ·  T 종료');
 }
 if(!c){
  if(p.receive>0)ui.message.textContent='퍼스트 터치';
  if(p.shield)ui.message.textContent='볼 보호';
  if(p.trick)ui.message.textContent=({feint:'바디 페인팅',stepover:'스텝오버',roulette:'마르세유 턴'})[p.trick.name];
  if(state.status==='save')ui.message.textContent='선방! 세컨드 볼을 노리세요';
  if(state.status==='scoop')ui.message.textContent='스쿱턴!';
  if(state.action==='shoot')ui.message.textContent='방향키 조준 · S로 스쿱턴';
  if(!state.action&&state.ball.ownerId===p.id&&state.players.some(q=>q.run))
   ui.message.textContent=state.players.filter(q=>q.run).map(q=>shirt(q.id)+'번').join(' · ')+' 침투 중';
 }
 if(state.counter){
  ui.possession.textContent='수비 · S 전환 / Q 동료 압박';
  ui.message.textContent=state.status==='conceded'?'실점 · 잠시 후 재개':p.challenge==='slide'?'슬라이딩':p.challenge==='stand'?'스탠딩 태클':p.challenge==='shoulder'?'몸싸움':state.helper?'동료 압박 중':p.jockey?'견제 중':'D 압박 · Space 태클 · C 몸싸움 · W GK 전진';
 }
 if(state.missTimer)ui.message.textContent='아웃 · 다시 시작합니다';
 else if(state.charge>=1)ui.message.textContent='4칸 가득 참 · 다음엔 조금 일찍 놓으세요';
 if(state.status==='save')ui.message.textContent=state.counter?'우리 팀 선방! 세컨드 볼을 잡으세요':'상대 선방! 세컨드 볼을 노리세요';
 if(state.match?.restart)ui.message.textContent=state.match.restart.away?'수비 준비':'공격 준비  →';
 const restart=state.match?.restart;
 if(restart?.manual){
  const throwing=restart.kind==='throw';
  ui.message.textContent=state.counter?'상대가 재개를 준비 중':restart.target?'방향키 조준 · A/D 크로스 · Z 역회전 · S 짧게':throwing?'방향키 조준 · S를 눌렀다 놓아 던지기':'방향키 조준 · S 짧은 골킥 / A 또는 D 긴 골킥';
  ui.possession.textContent=(restart.target?'코너킥':ui.message.textContent)+(state.duel?' · '+Math.max(0,Math.ceil(restart.wait))+'초':'');
  if(!state.counter){passKey.textContent=throwing?'던지기':'짧게';control('shoot').textContent=throwing?'던지기':'길게';lastMode=null;}
 }
 if(restart&&!restart.away&&['freeKick','penalty'].includes(restart.kind))ui.message.textContent='방향키 조준 · D 슛 / S 패스';
 if(!restart&&state.ball.y>1&&state.ball.ownerId==null&&state.match?.phase==='live')ui.message.textContent='D 헤딩 · ↑↓ 방향 조절';
 if(state.setKick&&!state.counter)ui.message.textContent=state.setKick==='indirect'?'간접 프리킥 · S 패스 또는 A 로빙':'방향키 조준 · D 슛 · Z+D 감아차기 · S 패스';
 if(state.hold&&!state.counter){
  passKey.textContent=state.hold.hands?'굴리기':'패스';
  ui.message.textContent=state.hold.hands?'S 굴리기 · A 긴 스로우 · D 드롭킥 · W 내려놓기':'골키퍼 발밑 · 방향키 이동 · S 패스 · D 킥';
 }
 report(state);broadcast(state);lowerThird(state);
 const conceded=state.status==='conceded',goal=conceded||state.status==='goal';
 if(goal&&!state.match&&!ui.goal.classList.contains('show')){
  ui.goal.classList.toggle('city-goal',conceded);
  const scorer=state.match?.stats[state.match.last],own=state.match?.goalLog.at(-1)?.own;
  const n=scorer?scorer.goals:state.score;
  const line=['','첫 골! 포문을 엽니다','멀티골! 한 골 더!','해트트릭 달성!','네 골째! 멈출 수 없습니다','다섯 골! 골망을 지배합니다'][n]||
   n+'골째! '+(n%5===0?'새로운 이정표!':n%2?'또 한 번 골망을 흔듭니다':'거침없는 질주!');
  ui.goal.querySelector('small').textContent=c?'코스 완주!':(conceded!==!!state.guest?'CITY':'RUSH')+'  ·  '+state.score+' – '+state.awayScore+'  ·  '+(scorer?label(scorer)+'  ·  ':'')+(own?'자책골':line);
  ui.goal.querySelector('strong').textContent=state.match?.period===3?'GOLDEN GOAL!':n===3&&!c&&!own?'HAT TRICK!':'GOAL!';
 }
 ui.goal.classList.toggle('show',goal&&!state.match&&(!c||c.finished));}
function newGame(match,course=false){
 replay.clear();resetBroadcast();const best=state.courseBest;controls.clear();state=createState({match});applySquad(state,loadSquad(),false,loadShape());state.courseBest=best;
 if(course)step(state,{course:true});
 canvas.focus();$('report').hidden=true;
}
const online=setupOnline(start,()=>{
 showMenu();
 $('start-label').textContent='AI 경기 시작 →';
},controls.clear);
$('again').onclick=()=>state.duel?online.again():newGame(true);
$('practice').onclick=()=>state.duel?online.leave():newGame(false);
function update(dt){
 if(!active||inspecting||($('guide').open&&!online.busy))return;
 if(replay.playing){replay.advance(dt);if(!replay.playing)state.goalTimer=STEP;return;}
 const before=state.goalTimer;
 const input=state.match?.phase==='goal'||$('guide').open?{}:controls.read(activePlayer(state).yaw,state.counter);
 if(!online.busy){
 if(input.toggleAI)return newGame(!state.match);
 if(input.course)return newGame(false,!state.course);
 if(input.reset&&state.match)return newGame(true);
 }
 const score=state.score+state.awayScore,phase=state.match?.phase;
 if(online.busy)state=online.sample(input)??state;else step(state,input,dt);
 if(!online.busy&&state.match){
  if(phase!=='goal')replay.record(state);
  if(phase==='goal'&&before>.34&&state.goalTimer<=.34)replay.begin();
 }
 if(state.match&&phase!==state.match.phase){
  const next=state.match.phase;
  if(next==='restart'&&phase==='live')sound.whistle(1);
  if(next==='break'||next==='finished')sound.whistle(next==='break'?2:3);
  if(next==='live'&&phase==='restart')sound.whistle(1);
 }
 if(state.score+state.awayScore>score){controls.clear();sound.cheer();}
 if(phase==="goal"&&state.match?.phase!=="goal"){controls.clear();canvas.focus();}
 sound.play(state.kickEvent);
}
function render(dt){if(!active&&!inspecting)return;if(inspecting)return view.preview();const frame=replay.frame();
 $('replay').hidden=!frame;
 view?.render(frame||state,controls.yaw,dt,controls.closeView);
 if(frame){
  $('scorer').hidden=true;$('official-note').hidden=true;
  const g=state.match.goalLog.at(-1);
  const text='▶　'+(g?label(state.match.stats[g.id])+'　':'')+'하이라이트 건너뛰기　↵';
  if($('replay').textContent!==text)$('replay').textContent=text;
  return;
 }
 hud();}
function loop(t){requestAnimationFrame(loop);const dt=last?Math.min(.1,(t-last)/1000):STEP;last=t;if(!manual){
 if(online.busy){acc=0;update(dt);}
 else{acc+=dt;while(acc>=STEP){update(STEP);acc-=STEP;}}
 render(dt);
 }
 frameCount++;statTime+=dt;if(statTime>=1){fps=Math.round(frameCount/statTime);frameCount=0;statTime=0;ui.fps.textContent=fps+' FPS';const stats=view?.stats();ui.draws.textContent=stats?stats.calls+' DRAW':'— DRAW';}}
window.render_game_to_text=()=>JSON.stringify({...snapshot(state),mode:active?state.match?'match':'training':'menu',cameraYaw:controls.yaw,graphics:view?.stats()||null});
window.advanceTime=ms=>{manual=true;for(let i=0;i<Math.max(1,Math.round(ms*60/1000));i++)update(STEP);render(STEP);};
function start(){if(!view)return;resetBroadcast();controls.clear();document.querySelector('.hub').inert=false;$('room-panel').hidden=true;$('home').hidden=online.busy;sound.enable();active=true;manual=false;acc=0;$('intro').classList.add('hidden');$('start-btn').blur();canvas.focus();}
monitorUpdates(()=>!$('squad').open&&!inspecting&&!$('guide').open&&$('room-panel').hidden&&
 ((!active&&!online.busy)||(active&&state.match?.phase==='finished'&&!$('report').hidden)));
const tiles=['start-btn','friendly','free','trial','squad-btn'].map($);
function showMenu(){
 $('replay').hidden=$('official-note').hidden=$('field-ui').hidden=$('scorer').hidden=true;$('pitch').classList.remove('scored');
 active=false;replay.clear();resetBroadcast();controls.clear();$('guide').close();$('room-panel').hidden=true;
 $('intro').classList.remove('hidden');$('home').hidden=true;
 $('report').hidden=true;$('goal-banner').classList.remove('show');
 $('start-btn').focus();
}
function room(open){
 if(online.busy){online.leave();return;}
 $('room-panel').hidden=!open;online.directory(open);
 document.querySelector('.hub').inert=open;
 (open?$('room-code'):$('friendly')).focus();
}
$('result-home').onclick=()=>state.duel?online.leave():showMenu();
$('home').onclick=showMenu;
$('friendly').onclick=()=>room(true);
$('room-back').onclick=()=>room(false);
$('start-btn').onclick=()=>{newGame(true);start();};
$('free').onclick=()=>{newGame(false);start();};
$('trial').onclick=()=>{newGame(false,true);start();};
$('help').onclick=()=>{controls.clear();$('guide').showModal();};
$('guide-back').onclick=()=>$('guide').close();
$('guide').onclose=()=>{controls.clear();if(active)canvas.focus();};
window.addEventListener('keydown',e=>{
 if(active||inspecting||$('guide').open||$('squad').open||$('update').open||!view)return;
 if(!$('room-panel').hidden){if(e.key==='Escape')room(false);return;}
 const i=tiles.indexOf(document.activeElement);
 const offsets={ArrowRight:1,ArrowLeft:-1,ArrowDown:1,ArrowUp:-1};
 if(offsets[e.key]){
  e.preventDefault();tiles[i<0?0:(i+offsets[e.key]+tiles.length)%tiles.length].focus();
 }else if(e.key==='Enter'&&document.activeElement===document.body)$('start-btn').click();
});
$('reset').addEventListener('click',()=>{controls.reset();$('reset').blur();});$('quality').addEventListener('change',e=>{view?.quality(e.target.value);e.target.blur();});
(async()=>{try{const {createRenderer}=await import('./view/renderer.js');view=createRenderer(canvas);render(STEP);if(location.hash==='#model')toggleStudio();tiles.forEach(tile=>tile.disabled=false);if($('room-code').value)room(true);$('start-label').textContent='AI 경기 시작 →';$('load-status').textContent='준비 완료 · PC / 모바일 지원';requestAnimationFrame(loop);}catch(error){$('load-status').textContent='3D 엔진을 불러오지 못했어요. WebGL 2 지원 및 인터넷 연결을 확인한 뒤 새로고침하세요.';console.error(error);}})();

import {lowerThird} from './view/overlay.js';
function skip(){
 if(state.match?.phase!=='goal'||!active||inspecting||$('guide').open)return;
 controls.clear();
 if(!state.duel){replay.skip(state,STEP);canvas.focus();return;}
 online.skip(state.match.goalLog.at(-1).tick);
 $('skip').disabled=true;$('skip').textContent='상대 대기 중…';
}
$('replay').onclick=$('skip').onclick=skip;
window.addEventListener('keydown',e=>{
 if(!e.repeat&&e.code==='Enter'&&state.match?.phase==='goal'){e.preventDefault();skip();}
});
for(const item of $('options').querySelectorAll('input,select')){
 const size=item.tagName==='SELECT',key='rush.ui.'+(size?'size':item.value);
 try{
  const saved=localStorage.getItem(key);
  if(size)item.value=saved||'1';else item.checked=saved!=='off';
 }catch{}
 item.onchange=()=>{
  if(size)document.body.style.setProperty('--scale',item.value);
  else document.body.classList.toggle('no-'+item.value,!item.checked);
  try{localStorage.setItem(key,size?item.value:item.checked?'on':'off');}catch{}
 };
 item.onchange();
}
