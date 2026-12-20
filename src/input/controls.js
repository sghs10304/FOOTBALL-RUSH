export function createControls(canvas){
 const keys=new Set(),touch=new Set();let yaw=Math.PI,drag=false,lastX=0,reset=false;
 const watched=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','ShiftLeft','ShiftRight','KeyQ','KeyE','KeyR','KeyF','KeyC']);
 window.addEventListener('keydown',e=>{if(watched.has(e.code)&&!['BUTTON','SELECT','INPUT'].includes(document.activeElement?.tagName)){e.preventDefault();keys.add(e.code);if(e.code==='KeyR'&&!e.repeat)reset=true;if(e.code==='KeyF'&&!e.repeat){if(document.fullscreenElement)document.exitFullscreen?.();else document.documentElement.requestFullscreen?.().catch(()=>{});}}});
 window.addEventListener('keyup',e=>keys.delete(e.code));const clear=()=>{keys.clear();touch.clear();drag=false;};window.addEventListener('blur',clear);document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
 canvas.addEventListener('pointerdown',e=>{if(e.button===0){drag=true;lastX=e.clientX;canvas.setPointerCapture(e.pointerId);}});
 canvas.addEventListener('pointermove',e=>{if(drag){yaw-=(e.clientX-lastX)*.006;lastX=e.clientX;}});canvas.addEventListener('pointerup',()=>drag=false);canvas.addEventListener('pointercancel',()=>drag=false);
 document.querySelectorAll('[data-control]').forEach(btn=>{const k=btn.dataset.control;btn.addEventListener('pointerdown',e=>{e.preventDefault();btn.setPointerCapture(e.pointerId);touch.add(k);btn.classList.add('active');});const up=()=>{touch.delete(k);btn.classList.remove('active');};btn.addEventListener('pointerup',up);btn.addEventListener('pointercancel',up);btn.addEventListener('lostpointercapture',up);});
 const has=(...codes)=>codes.some(code=>keys.has(code)||touch.has(code));
 return {get yaw(){return yaw;},read(dt){if(has('KeyQ','turnLeft'))yaw+=dt*1.8;if(has('KeyE','turnRight'))yaw-=dt*1.8;
  let forward=Number(has('KeyW','ArrowUp','up'))-Number(has('KeyS','ArrowDown','down')),right=Number(has('KeyD','ArrowRight','right'))-Number(has('KeyA','ArrowLeft','left'));
  const input={x:Math.sin(yaw)*forward-Math.cos(yaw)*right,z:Math.cos(yaw)*forward+Math.sin(yaw)*right,aim:yaw,sprint:has('ShiftLeft','ShiftRight','sprint'),charge:has('Space','shoot'),loft:has('KeyC','loft'),reset};if(reset){yaw=Math.PI;reset=false;}return input;},reset(){reset=true;},clear};
}
