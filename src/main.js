import {gates} from './core/course.js';
import {createState,step,snapshot,activePlayer} from './core/simulation.js';
import {STEP} from './core/config.js';
import {createControls} from './input/controls.js';
const $=id=>document.getElementById(id),canvas=$('game'),state=createState(),controls=createControls(canvas);
let view,active=false,last=0,acc=0,manual=false,frameCount=0,statTime=0,fps=0;
const ui={score:$('score'),attempts:$('attempts'),time:$('time'),stamina:$('stamina'),staminaText:$('stamina-text'),power:$('power-fill'),powerText:$('power-text'),possession:$('possession'),message:$('message'),goal:$('goal-banner'),fps:$('fps'),draws:$('draws')};
const pad=n=>String(n).padStart(2,'0');
function hud(){
 $('kick-label').textContent=({drive:'강한 땅볼 패스',lob:'로빙 침투 패스',chip:'칩 슛',curve:'감아차기'})[state.modifier] || ({shoot:'슛',pass:'짧은 패스',cross:'로빙 패스',through:'침투 패스'})[state.action] || 'KICK POWER';
 const p=activePlayer(state);ui.score.textContent=pad(state.score);ui.attempts.textContent=pad(state.attempts);ui.time.textContent=pad(Math.floor(state.elapsed/60))+':'+pad(Math.floor(state.elapsed%60));ui.stamina.style.width=p.stamina+'%';ui.staminaText.textContent=Math.round(p.stamina);ui.power.style.width=state.charge*100+'%';ui.powerText.textContent=Math.round(state.charge*100)+'%';$('player-number').textContent=pad(p.id);$('player-name').textContent='RUSH · '+({7:'ST',10:'LM',11:'RM'}[p.id]||'ST');$('passes').textContent=pad(state.passes);ui.possession.textContent=p.pushCooldown>0?'치고 나가기 · '+p.pushCooldown.toFixed(1)+'초':state.ball.ownerId===p.id?(p.close?(p.sprinting?'빠른 짧은 드리블':'짧은 드리블'):p.sprinting?'질주 드리블':'공 소유 중 · D 슛 / S 패스'):'공을 컨트롤하세요';ui.message.textContent=state.status==='goal'?'GOAL! 잠시 후 재개됩니다':state.charge>.05?'키를 놓아 킥!':state.status==='push'?'치고 나가기!':state.status==='pass'?'패스 · 수신 선수 자동 선택':state.ball.ownerId===p.id?'방향키 조준 · D 슛 · S 패스':'Q 선수 전환 · 공을 따라가세요';const c=state.course;
 if(c){
  ui.time.textContent=c.time.toFixed(2);
  const gate=gates[c.next]?.x;
  const hint=gate===undefined?'골대를 향해 D 슛':(Math.abs(gate-p.x)<1?'→':gate<p.x?'↑':'↓')+'  라임색 게이트 통과';
  ui.message.textContent=c.finished?'기록 '+c.time.toFixed(2)+'초 · 최고 '+state.courseBest.toFixed(2)+'초 · R 재도전':
    (c.next+'/3  ·  '+(c.miss?'놓쳤어요! 왼쪽으로 돌아가 다시 통과':hint)+'  ·  T 종료');
 }
 ui.goal.classList.toggle('show',state.status==='goal'&&(!c||c.finished));}
function update(dt){if(active)step(state,controls.read(dt),dt);}
function render(dt){view?.render(state,controls.yaw,dt,controls.closeView);hud();}
function loop(t){requestAnimationFrame(loop);const dt=last?Math.min(.1,(t-last)/1000):STEP;last=t;if(!manual){acc+=dt;while(acc>=STEP){update(STEP);acc-=STEP;}render(dt);}
 frameCount++;statTime+=dt;if(statTime>=1){fps=Math.round(frameCount/statTime);frameCount=0;statTime=0;ui.fps.textContent=fps+' FPS';const stats=view?.stats();ui.draws.textContent=stats?stats.calls+' DRAW':'— DRAW';}}
window.render_game_to_text=()=>JSON.stringify({...snapshot(state),mode:active?'training':'menu',cameraYaw:controls.yaw,graphics:view?.stats()||null});
window.advanceTime=ms=>{manual=true;for(let i=0;i<Math.max(1,Math.round(ms*60/1000));i++)update(STEP);render(STEP);};
function start(){if(!view)return;active=true;manual=false;acc=0;$('intro').classList.add('hidden');$('start-btn').blur();canvas.focus();}
$('start-btn').addEventListener('click',start);$('help').addEventListener('click',()=>{active=false;controls.clear();$('start-btn').textContent='연습 계속하기 →';$('intro').classList.remove('hidden');});$('reset').addEventListener('click',()=>{controls.reset();$('reset').blur();});$('quality').addEventListener('change',e=>{view?.quality(e.target.value);e.target.blur();});
(async()=>{try{const {createRenderer}=await import('./view/renderer.js');view=createRenderer(canvas);render(STEP);$('start-btn').disabled=false;$('start-btn').textContent='연습 시작하기 →';$('load-status').textContent='준비 완료 · PC / 모바일 지원';requestAnimationFrame(loop);}catch(error){$('load-status').textContent='3D 엔진을 불러오지 못했어요. WebGL 2 지원 및 인터넷 연결을 확인한 뒤 새로고침하세요.';console.error(error);}})();
