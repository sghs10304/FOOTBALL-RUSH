import {gestures} from './gestures.js';
export function modifierFor(action,z,q){
 if(action==='pass' && z)return 'drive';
 if(action==='through' && q)return 'lob';
 if(action==='shoot')return z?'curve':q?'chip':null;
 return null;
}
export function createControls(){
 const combo=gestures(),events=[],taps=new Set();
 const shift=()=>keys.has('ShiftLeft')||keys.has('ShiftRight');
 const axis=()=>[Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp')),Number(keys.has('ArrowLeft'))-Number(keys.has('ArrowRight'))];
 function record(key){
  const [x,z]=axis();
  if(x||z)events.push({x,z,key,time:performance.now()});
 }
 let pending=null;
 const keys=new Set(),touch=new Set();let touchRun=false,passTap=false,course=false,closeView=false,pushTap=false,reset=false,aim=Math.PI,qHeld=false,qCombo=false;
 const watched=new Set(['KeyH','KeyB','KeyT','KeyC','KeyV','Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyD','KeyS','KeyZ','KeyW','KeyA','KeyQ','KeyE','KeyR','KeyF','ShiftLeft','ShiftRight']);
 window.addEventListener('keydown',e=>{if(!document.querySelector('dialog[open]')&&watched.has(e.code)&&!['BUTTON','SELECT','INPUT'].includes(document.activeElement?.tagName)){e.preventDefault();keys.add(e.code);if(!e.repeat){
  taps.add(e.code);
  if(shift()&&e.code.startsWith('Arrow'))record(e.code);
 }if(e.code==='KeyQ'&&!e.repeat)qHeld=true;if(e.code==='KeyS'&&!e.repeat)passTap=true;if(e.code==='KeyT'&&!e.repeat)course=true;if(e.code==='KeyV'&&!e.repeat)closeView=!closeView;if(e.code==='KeyH'&&!e.repeat)pushTap=true;if(e.code==='KeyR'&&!e.repeat)reset=true;if(e.code==='KeyF'&&!e.repeat){if(document.fullscreenElement)document.exitFullscreen?.();else document.documentElement.requestFullscreen?.().catch(()=>{});}}});
 window.addEventListener('keyup',e=>{
  keys.delete(e.code);
  if(e.code.startsWith('Shift')&&!shift())events.push({end:true});
  if(shift()&&e.code.startsWith('Arrow')&&axis().filter(Boolean).length===1)record();
 });const clear=()=>{keys.clear();events.length=0;combo.clear();taps.clear();pending=null;touch.clear();touchRun=false;passTap=false;course=false;pushTap=false;qHeld=false;qCombo=false;};window.addEventListener('blur',clear);document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
 document.querySelectorAll('[data-control]').forEach(btn=>{const k=btn.dataset.control;btn.addEventListener('pointerdown',e=>{e.preventDefault();btn.setPointerCapture(e.pointerId);touch.add(k);taps.add(k);if(['feint','stepover','roulette'].includes(k))pending=k;if(k==='run')touchRun=true;if(k==='pass')passTap=true;btn.classList.add('active');});const up=()=>{touch.delete(k);btn.classList.remove('active');};btn.addEventListener('pointerup',up);btn.addEventListener('pointercancel',up);btn.addEventListener('lostpointercapture',up);});
 const has=(...codes)=>codes.some(code=>keys.has(code)||touch.has(code));
 return {get closeView(){return closeView;},get yaw(){return aim;},read(yaw=Math.PI,defense=false){const x=Number(has('ArrowDown','down'))-Number(has('ArrowUp','up')),z=Number(has('ArrowLeft','left'))-Number(has('ArrowRight','right'));if(!shift()&&(x||z))aim=Math.atan2(x,z);
  const action=has('KeyD','shoot')?'shoot':(has('KeyS','pass')||passTap)?'pass':has('KeyW','through')?'through':has('KeyA','cross')?'cross':null;
  const q=has('KeyQ','run');if(q&&action)qCombo=true;const runOnRelease=qHeld&&!q&&!qCombo;if(!q)qCombo=false;qHeld=q;const command=combo.read(events,yaw,performance.now());events.length=0;
  const gesture=shift()||!!command;
  const tap=(key,name)=>taps.has(key)||taps.has(name);
  const input={x,z,aim,skill:command?.skill||pending,skillSide:command?.side,gesture,
   toggleAI:tap('KeyB','toggle'),press:q||has('run'),jockey:has('KeyC','push'),
   rush:has('KeyW','through'),contain:has('KeyD','shoot'),manualSwitch:defense&&shift()&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].some(k=>taps.has(k)),tackle:tap('Space','duel'),slide:tap('KeyA','slide'),duel:has('KeyC','push'),shield:has('KeyC','shield'),stickyAim:true,course,push:pushTap||has('KeyH','push'),close:has('Space','close'),sprint:has('KeyE','sprint'),action,curve:has("KeyZ","curve"),modifier:modifierFor(action,has('KeyZ','curve'),q),passDown:has('KeyS','pass'),passTap,run:(runOnRelease||touchRun)&&!action,reset};taps.clear();pending=null;passTap=false;touchRun=false;pushTap=false;course=false;if(reset){aim=Math.PI;reset=false;}return input;},reset(){reset=true;},clear};
}
