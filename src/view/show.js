import * as T from 'three';
import {releaseModel} from '../teams.js';
import {cards,portrait} from '../cards.js';
import {crestURL} from '../editor.js';
import {defaultClub,resolveKits} from '../core/club.js';
import {buildPlayer} from './models.js';
import {classifyResult,pickLineup,shows} from './showPlan.js';

const byId=id=>document.getElementById(id);
const ease=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x);};
const fallback=defaultClub();
function texture(w,h,draw){
 const image=document.createElement('canvas');image.width=w;image.height=h;
 draw(image.getContext('2d'));
 const map=new T.CanvasTexture(image);map.colorSpace=T.SRGBColorSpace;
 return map;
}
function plane(scene,w,h,x,y,z,material,flat=false){
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),material);
 mesh.position.set(x,y,z);if(flat)mesh.rotation.x=-Math.PI/2;
 scene.add(mesh);return mesh;
}
// The broadcast set is independent of the simulation, input and match arena.
function makeSet(){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(40,1,.04,90);
 scene.background=new T.Color(0x08132f);scene.fog=new T.FogExp2(0x12204d,.018);
 const rim=new T.DirectionalLight(0x58ecff,2.6),key=new T.DirectionalLight(0xfff1da,2.12);
 key.position.set(2,4,4);rim.position.set(-3,3,-4);
 scene.add(key,rim,new T.HemisphereLight(0xf0f7ff,0x51639c,1.55));
 let seed=20307;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const grass=texture(512,512,c=>{
  c.fillStyle='#195247';c.fillRect(0,0,512,512);
  c.fillStyle='#31735e';c.fillRect(0,0,256,512);
  for(let i=0;i<31000;i++){
   c.fillStyle=i%2?'#62b88566':'#092b326b';c.fillRect(rand()*512,rand()*512,1,4);
  }
 });
 grass.wrapS=grass.wrapT=T.RepeatWrapping;grass.repeat.set(6,4);
 plane(scene,48,32,0,-.01,-4,new T.MeshLambertMaterial({map:grass}),true);
 const white=new T.MeshBasicMaterial({color:0xd8e8fa});
 plane(scene,42,.09,0,.006,-3,white,true);
 plane(scene,.085,21,-3,.006,-5,white,true);
 const fans=texture(2048,512,c=>{
  c.fillStyle='#0b1631';c.fillRect(0,0,2048,512);
  const palette=['#6776a4','#c9ddf8','#1a3f7c','#172957','#154957','#324886','#60e2ca','#971d4c'];
  for(let row=0;row<25;row++)for(let i=0;i<160;i++){
   const x=i*13+(row%2)*6,y=11+row*20+rand()*4;
   if(i%32<3){c.fillStyle='#485475';c.fillRect(x,y,14,3);continue;}
   c.fillStyle=palette[Math.floor(rand()*palette.length)];
   c.fillRect(x,y,9,11);c.fillStyle='#afa09e';c.fillRect(x+2,y-5,5,5);
   if(rand()<.014){c.fillStyle='#fdfbff';c.fillRect(x+1,y-2,4,4);}
  }
  for(const y of [119,328]){
   c.fillStyle='#0b1131';c.fillRect(0,y,2048,47);
   c.fillStyle='#41e9de';c.fillRect(0,y,2048,3);
   c.font='italic 900 26px system-ui';
   for(let i=0;i<7;i++)c.fillText(i%2?'NIGHT LEAGUE':'FOOTBALL RUSH',i*300+8,y+33);
  }
 });
 const crowd=new T.MeshBasicMaterial({map:fans});
 for(const i of [-1,0,1]){
  const bank=plane(scene,31,4.65,i*23,2.21,i?-9.5:-17,crowd);
  bank.rotation.y=-i*.68;bank.rotateX(-.25);
 }
 // A single draw for the supports, roof beams and segmented floodlight arrays.
 const beams=[],matrix=new T.Matrix4(),color=new T.Color();
 const beam=(x,y,z,w,h,d,tint)=>beams.push([x,y,z,w,h,d,tint]);
 for(const side of [-1,1]){
  for(const x of [4,9,14]){
   beam(side*x,3.08,-17,.15,6.16,.18,0x344967);
   beam(side*x,5.48,-17,3.6,1.5,.2,0x24375c);
   for(let j=0;j<9;j++)for(let k=0;k<4;k++)
    beam(side*x-1.52+j*.38,4.97+k*.34,-16.85,.32,.27,.14,k%2?0xe3ffff:0x9ad7ff);
  }
 }
 beam(0,4.46,-17,36,.3,3,0x324676);beam(0,4.27,-15.6,36,.075,.095,0x6de6ff);
 beam(0,.67,-15.8,38,1.34,.16,0x131d3c);beam(0,1.33,-15.6,38,.075,.14,0x77fff0);
 const lights=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({fog:false}),beams.length);
 beams.forEach(([x,y,z,w,h,d,tint],i)=>{
  matrix.makeScale(w,h,d);matrix.setPosition(x,y,z);lights.setMatrixAt(i,matrix);lights.setColorAt(i,color.setHex(tint));
 });
 scene.add(lights);
 const flare=texture(128,128,c=>{
  const g=c.createRadialGradient(64,64,1,64,64,64);
  g.addColorStop(0,'#f7faff88');g.addColorStop(.27,'#4dc9ff44');g.addColorStop(1,'#2ea5ff00');
  c.fillStyle=g;c.fillRect(0,0,128,128);
 });
 const glint=new T.MeshBasicMaterial({map:flare,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
 for(const x of [-14,-9,-4,4,9,14])plane(scene,7,5,x,5.48,-16.5,glint);
 const boardMap=texture(1024,224,()=>{}),board=plane(scene,4.8,1.05,0,4.3,-9,new T.MeshBasicMaterial({map:boardMap}));
 let boardKey=null,disposed=false;
 function sign(club){
  const url=crestURL(club.crest),key=club.name+url;
  if(boardKey===key)return;
  boardKey=key;
  const c=boardMap.image.getContext('2d');
  c.fillStyle='#62ffdf';c.fillRect(0,0,1024,224);
  c.fillStyle='#081631';c.fillRect(6,6,1012,212);
  c.fillStyle='#f2ffff';c.font='italic 900 104px system-ui';c.fillText(club.name,220,147,766);
  const badge=new Image();badge.onload=()=>{
   if(disposed||boardKey!==key)return;
   c.drawImage(badge,23,21,182,182);boardMap.needsUpdate=true;
  };
  badge.src=url;boardMap.needsUpdate=true;
 }
 function dispose(){
  disposed=true;
  const resources=new Set([lights]);
  scene.traverse(n=>{if(n.geometry)resources.add(n.geometry);if(n.material)resources.add(n.material);if(n.material?.map)resources.add(n.material.map);});
  for(const obj of resources)obj.dispose();
 }
 return {scene,camera,board,sign,rim,glint,dispose};
}

function actor(set,slot,id,kit,club,number){
 const c=cards[id]||cards[7];
 const m=buildPlayer(set.scene,slot,true,c.id,{kit,crest:club.crest,name:c.short,number:number||c.number});
 m.ring.visible=false;m.shadow.material.opacity=.44;
 m.drop=()=>releaseModel(m);
 return m;
}
// Both hands aim at the same world point. Solve in the scaled shoulder
// frame so differences in body size do not push the palms through each other.
const reach=new T.Vector3();
function highFive({shoulder,elbow,wrist},side,d,amount){
 const a=.294,b=.296;
 reach.set((side||d)*.53,1.815,.02);
 shoulder.parent.worldToLocal(reach).sub(shoulder.position);
 const length=reach.length()/shoulder.scale.y;
 const bend=Math.acos(T.MathUtils.clamp((length*length-a*a-b*b)/(2*a*b),-1,1));
 const tilt=Math.atan2(Math.hypot(reach.x,reach.z),-reach.y)-Math.atan2(b*Math.sin(bend),a+b*Math.cos(bend));
 shoulder.rotation.x*=1-amount;
 shoulder.rotation.y=-Math.atan2(reach.z*d,reach.x*d)*amount;
 shoulder.rotation.z+=(d*tilt-shoulder.rotation.z)*amount;
 elbow.rotation.x*=1-amount;
 elbow.rotation.z=d*bend*amount;
 wrist.rotation.z=d*(Math.PI-tilt-bend)*amount;
}
function pose(m,side,t,plan){
 const win=plan&&plan.height>0,loss=plan&&!win;
 const breath=Math.sin(t*2.45+side),run=!plan?0:side?1-ease((t-.15)/1.12):1-ease(t/.57);
 const raise=win?ease((t-.18)/.57):0;
 const hit=win?Math.sin(Math.PI*ease((t-1.1-(side===1?.46:0))/.77)):0;
 const jump=win?plan.height*Math.sin(Math.PI*ease((t-2.32-.09*side)/.79)):0;
 const x=side*(1.06+run*.9),z=side?-.13-1.1*run:-.33*run;
 m.root.position.set(x,jump,z);m.root.rotation.y=-side*.28+.08*Math.sin(1.7*t);
 m.shadow.position.set(x,.01,z);
 m.neck.rotation.x=loss?.43:win?-.13*raise:.02*breath;
 m.head.rotation.y=win?.2*Math.sin(t*3):.09*Math.sin(t*1.5);
 m.spine.rotation.x=loss?.25*ease(t/.95):.014*breath+.11*run-.085*raise;
 m.spine.rotation.y=side?-.18*side:win?.22*Math.sin(t*4):-.16;
 m.body.position.y=.007*breath;
 for(let i=0;i<2;i++){
  const d=i?1:-1,{hip,knee,ankle}=m.legs[i],{shoulder,elbow,wrist}=m.arms[i];
  const step=run*d*Math.sin(14*t+side);
  hip.rotation.set(.51*step-.15*jump,0,d*.1);
  knee.rotation.x=.51*Math.abs(step)+jump*.96;
  ankle.rotation.x=-hip.rotation.x-knee.rotation.x;
  let up=.19+.04*breath+raise*(2.62+.115*Math.sin(7*t+side+d));
  let bend=-.23-.45*raise-.25*run;
  let pitch=-.43*step-.08*raise;
  if(!plan){up=.24+.02*breath;pitch=-.10+.035*breath;bend=-.35-.04*breath;}
  if(loss){up=.26;pitch=.23;bend=-.12;}
  shoulder.rotation.set(pitch,0,d*up,'YZX');
  elbow.rotation.set(bend,0,0);wrist.rotation.z=0;
  if(win&&(!side||side===-d)){
   const contact=side?hit:Math.sin(Math.PI*ease((t-1.1-(d===1?.46:0))/.77));
   if(contact>.001)highFive(m.arms[i],side,d,contact);
  }
 }
}

// Synthesis is unlocked only by player input. Cancelling the bus also silences
// any notes scheduled beyond an early skip.
function fanfare(){
 let ac,bus;
 function unlock(){
  if(!window.AudioContext)return;
  try{ac??=new AudioContext();if(ac.state==='suspended')ac.resume().catch(()=>{});}catch{}
 }
 function stop(){bus?.disconnect();bus=null;}
 function play(plan){
  if(!ac||ac.state!=='running')return;
  stop();
  const now=ac.currentTime,win=!!plan.height;
  bus=ac.createGain();bus.gain.value=.19;bus.connect(ac.destination);
  const noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),data=noise.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  const fans=ac.createBufferSource(),filter=ac.createBiquadFilter(),crowd=ac.createGain();
  fans.buffer=noise;fans.loop=true;filter.type='bandpass';filter.frequency.value=win?780:390;filter.Q.value=.6;
  fans.connect(filter).connect(crowd).connect(bus);
  crowd.gain.setValueAtTime(.01,now);crowd.gain.linearRampToValueAtTime(win?.7:.11,now+.55);
  crowd.gain.linearRampToValueAtTime(win?.27:.05,now+3);crowd.gain.linearRampToValueAtTime(.01,now+5.8);
  fans.start();fans.stop(now+5.8);
  for(const [i,n] of plan.notes.entries())for(const [octave,amp] of [[0,.29],[-12,.23]]){
   const osc=ac.createOscillator(),env=ac.createGain(),at=now+.42+i*(win?.35:.6);
   osc.type=win?'triangle':'sine';osc.frequency.value=(win?293.66:220)*2**((n+octave)/12);
   env.gain.setValueAtTime(.001,at);env.gain.linearRampToValueAtTime(amp,at+.045);
   env.gain.exponentialRampToValueAtTime(.001,at+(i===plan.notes.length-1?1.95:.86));
   osc.connect(env).connect(bus);osc.start(at);osc.stop(at+2);
  }
 }
 return {unlock,play,stop,dispose(){stop();ac?.close().catch(()=>{});}};
}

export function createShow(renderer,canvas){
 const pitch=byId('pitch'),intro=byId('intro'),start=byId('start-btn'),poster=start.querySelector('img');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),audio=fanfare();
 const final=document.createElement('section');final.id='final-show';final.hidden=true;
 final.innerHTML='<div class="ft-title"><span>FULL TIME</span><strong></strong></div><div class="ft-card"><img alt=""><small></small><strong></strong><b></b><div class="ft-score"></div></div><button type="button">결과로 건너뛰기　↵</button>';
 const card=final.querySelector('.ft-card'),title=final.querySelector('.ft-title');
 pitch.append(final);
 const original=poster.getAttribute('src');
 let set,actors=[],mode='',t=0,signature='',activeClub,plan,sideIndex=0,rotate=0;
 let width,height,heroX,heroY,tileWidth,tileHeight,dirty=true;
 function invalidate(){dirty=true;}
 const ro=new ResizeObserver(invalidate);ro.observe(canvas);ro.observe(start);
 intro.addEventListener('scroll',invalidate,{passive:true});
 function measure(){
  const b=canvas.getBoundingClientRect(),tile=start.getBoundingClientRect();
  width=b.width;height=b.height;tileWidth=tile.width;tileHeight=tile.height;
  heroX=tile.left-b.left+tile.width*.713;heroY=tile.top-b.top+tile.height*.57;
  dirty=false;
 }
 function draw(){
  const {scene,camera}=set;
  camera.updateProjectionMatrix();
  if(mode==='menu'){
   camera.projectionMatrix.elements[8]=1-heroX*2/width;
   camera.projectionMatrix.elements[9]=heroY*2/height-1;
   camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }
  renderer.render(scene,camera);
 }
 function release(){for(const a of actors)a.drop();actors=[];}
 function stop(){
  if(!mode)return;
  mode='';t=0;rotate=0;signature='';dirty=true;
  release();audio.stop();final.hidden=true;
  intro.classList.remove('stadium','static-hero');
  pitch.classList.remove('has-final','show-result');
  poster.src=original;
 }
 function menu(club,ids,dt,quality){
  if(document.hidden||intro.classList.contains('hidden'))return;
  club??=fallback;
  if(mode!=='menu'){stop();mode='menu';sideIndex=0;rotate=.62;dirty=true;}
  const low=quality==='low'||reduced.matches||navigator.deviceMemory<3;
  if(!low){t+=dt;rotate+=dt;}
  if(rotate>=10){sideIndex=(sideIndex+1)%Math.max(1,ids.length);rotate=0;}
  const id=ids[sideIndex]||ids[0]||7;
  const key=low?-id:id;
  if(signature!==key||activeClub!==club){
   activeClub=club;
   signature=key;release();dirty=true;
   start.dataset.hero=cards[id].short;
   intro.classList.toggle('stadium',!low);intro.classList.toggle('static-hero',low);
   if(low){poster.src=portrait(id);return;}
   set??=makeSet();set.sign(club);
   actors.push(actor(set,7,id,club.kits.home,club));
  }
  if(low)return;
  if(dirty)measure();
  if(!(width&&height&&tileHeight&&tileWidth))return;
  const {camera,board,rim,glint}=set,m=actors[0];
  const visibleHeight=Math.max(1.36,1.42*height/tileHeight,1.14*height/tileWidth);
  const d=visibleHeight/(2*Math.tan(Math.PI/9));
  camera.aspect=width/height;
  camera.position.set(.13*Math.sin(t*.44),1.22+.02*Math.sin(t*.7),d+.045*Math.cos(t*.54));
  camera.lookAt(0,1.16,0);
  board.visible=true;
  const scale=(d+9)/d;
  board.scale.setScalar(scale*.071);
  board.position.set(scale*.37,1.16+scale*.50,-9);
  rim.intensity=2.55+.41*Math.sin(t*1.1);
  glint.opacity=.76+.10*Math.sin(t*.74);
  pose(m,0,t,null);m.root.position.z=0;m.root.rotation.y=-.175+.10*Math.sin(t*.65);
  m.head.rotation.y=.195+.08*Math.sin(t*1.25);
  m.root.position.x=.014*Math.sin(t*.83)+1.4*(1-ease(rotate/.55))-1.4*ease((rotate-9.55)/.45);
  draw();
 }
 function skip(){
  if(mode!=='final')return;
  mode='result';release();audio.stop();final.hidden=true;
  pitch.classList.replace('has-final','show-result');
 }
 function begin(s){
  stop();mode='final';
  const type=classifyResult(s);plan=shows[type];
  const index=+!!s.guest,clubs=s.clubs||[fallback,fallback],club=clubs[index]||fallback;
  const kit=resolveKits(clubs)[index];
  final.hidden=false;final.style.setProperty('--accent',plan.color);
  card.hidden=true;title.hidden=false;pitch.classList.add('has-final');
  title.querySelector('strong').textContent=club.name+'　'+s.score+' – '+s.awayScore;
  card.querySelector('img').src=crestURL(club.crest);
  card.querySelector('strong').textContent=plan.title;
  card.querySelector('b').textContent=club.name;
  card.querySelector('small').textContent=s.match.forfeit?'몰수 '+plan.caption:plan.caption;
  card.querySelector('.ft-score').textContent=club.abbr+'　'+s.score+' – '+s.awayScore+'　'+clubs[1-index].abbr;
  if(!reduced.matches){
   set??=makeSet();set.sign(club);set.board.visible=false;
   actors=pickLineup(s).map(p=>actor(set,p.id,p.identity||p.id,kit,club,s.match.stats?.[p.id]?.number));
  }
  audio.play(plan);
 }
 function finish(s,dt,coast){
  if(mode==='result')return false;
  if(mode!=='final')begin(s);
  t+=dt;
  const reducedMotion=reduced.matches||!actors.length;
  if(t<.78&&!reducedMotion&&coast){coast();return true;}
  if(t>=(reducedMotion?2:6)){skip();return false;}
  if(t>=4||reducedMotion){
   if(card.hidden){card.hidden=false;title.hidden=true;}
   return true;
  }
  const {camera,rim,glint}=set;
  camera.aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight);
  const win=plan.height>0;
  const close=ease(t/1.46)-ease((t-1.54)/1.32);
  const distance=(4.1-2.81*close)*Math.max(1,.87/camera.aspect);
  const orbit=plan.sweep*(.74-t*.26);
  camera.position.set(distance*Math.sin(orbit),1.31+.24*close,distance*Math.cos(orbit));
  camera.lookAt(0,1.08+.49*close+.34*plan.height*ease((t-2)/.45),0);
  rim.intensity=win?3.8+.7*Math.sin(t*5):1.36;glint.opacity=win?.92:.38;
  for(let i=0;i<actors.length;i++)pose(actors[i],i===0?0:i===1?-1:1,t,plan);
  draw();return true;
 }
 function onKey(e){
  if(mode==='final'&&e.code==='Enter'&&!e.repeat){
   e.preventDefault();e.stopImmediatePropagation();skip();return;
  }
  if(e.isTrusted)audio.unlock();
 }
 final.querySelector('button').onclick=skip;
 window.addEventListener('keydown',onKey,true);
 window.addEventListener('pointerdown',audio.unlock,{passive:true});
 function dispose(){
  stop();set?.dispose();final.remove();ro.disconnect();audio.dispose();
  window.removeEventListener('keydown',onKey,true);window.removeEventListener('pointerdown',audio.unlock);
  intro.removeEventListener('scroll',invalidate);
 }
 return {menu,finish,skip,stop,dispose};
}
