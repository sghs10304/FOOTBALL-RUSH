import {shapes,shapeKey} from './core/shape.js';
import {labels} from './core/ratings.js';
let saved;
export function loadShape(){
 try{return saved||shapeKey(localStorage.getItem('rush.shape'));}catch{return saved||'1-2-1';}
}
import {card,cards} from "./cards.js";
import {lineup,roster} from './core/roster.js';
const key='rush.lineup';
let temporary;
export function setSquad(ids,shape){
 temporary=lineup(ids);saved=shapeKey(shape);
 try{localStorage.setItem(key,JSON.stringify(temporary));localStorage.setItem('rush.shape',saved);}catch{}
}
export function loadSquad(){
 if(temporary)return [...temporary];
 try{return lineup(JSON.parse(localStorage.getItem(key)));}catch{return lineup();}
}
export function setupSquad(inspect){
 const dialog=document.getElementById('squad'),find=q=>dialog.querySelector(q);
 const pitch=find('.formation'),bench=find('.bench'),search=find('input'),filter=find('.filters select'),detail=find('aside');
 const pool=Object.keys(roster).map(Number).filter(id=>cards[id].position!=='GK');
 for(const pos of new Set(pool.flatMap(id=>[cards[id].position,...cards[id].secondary])))filter.add(new Option(pos,pos));
 const shape=find('#shape'),order=find('#order'),grid=find('.squad-grid');
 Object.keys(shapes).forEach((k,i)=>shape.add(new Option(k+' · '+['균형','안정','공격','수비','전방'][i],k)));
 for(const key of ['OVR','이름','PAC','SHO','PAS','DRI','DEF','PHY'])order.add(new Option(key,key));
 let ids,slot,selected,roles;
 find('#pool').onclick=()=>grid.classList.toggle('expanded');
 shape.onchange=()=>{
  const before=Array.from(pitch.children,b=>b.getBoundingClientRect());
  draw();
  Array.from(pitch.children).forEach((el,i)=>{
   const r=el.getBoundingClientRect();
   el.animate([{translate:(before[i].x-r.x)+'px '+(before[i].y-r.y)+'px'},{translate:'0 0'}],300);
  });
 };
 function list(){
  const q=search.value.trim().toLowerCase();
  bench.innerHTML=pool.filter(id=>{
   const c=cards[id];
   return (!filter.value||[c.position,...c.secondary].includes(filter.value))&&[c.name,c.short,c.english].some(n=>n.toLowerCase().includes(q));
  }).sort((a,b)=>{
   const value=id=>order.value==='OVR'?cards[id].rating:cards[id].summary[order.value];
   return order.value==='이름'?cards[a].name.localeCompare(cards[b].name,'ko'):value(b)-value(a);
  }).map(id=>'<button data-id="'+id+'" aria-pressed="'+(selected===id)+'">'+card(id,null,null,roles[ids.indexOf(id)])+'</button>').join('')||'<p>검색 결과가 없어요.</p>';
 }
 function draw(){
  const layout=shapes[shape.value];
  roles=layout.map(r=>r[0]);
  find('#overall').textContent='TEAM OVR　'+Math.round([...ids,2].reduce((a,id)=>a+cards[id].rating,0)/5);
  pitch.innerHTML=ids.map((id,i)=>'<button aria-pressed="'+(i===slot)+'">'+card(id,roles[i],[10,7,11,4][i])+'</button>').join('')+'<span>'+card(2,'GK',1,'자동 배정')+'</span>';
  [...layout,['GK',0,26]].forEach(([,x,z],i)=>{
   const el=pitch.children[i];
   el.style.left=(50+x*3.35)+'%';el.style.top=(15+(z-6)*3.47)+'%';
   if(i<4)el.dataset.slot=i;
  });
  find('section b').textContent=roles[slot]+'  /  필드 선수 선택';
  list();
  const c=cards[selected];
  const expanded=detail.querySelector('details')?.open;
  detail.innerHTML=card(selected)+'<div><b>'+c.english+'</b><p>'+[c.nation,c.height+' cm',c.position+' #'+c.number].filter(Boolean).join(' · ')+'</p><button class="inspect">3D 보기</button> <button class="place" '+(ids[slot]===selected?'disabled':'')+'>'+roles[slot]+(ids[slot]===selected?' 선발':ids.includes(selected)?' 교체':' 배치')+'</button></div>';
  detail.insertAdjacentHTML('beforeend','<div class="numbers">'+Object.entries(c.summary).slice(0,6).map(([k,v])=>'<span>'+k+' <b>'+v+'</b></span>').join('')+'</div><details '+(expanded?'open':'')+'><summary>'+(c.foot===1?'오른발':'왼발')+'　약발 '+c.weak+'★　개인기 '+c.stars+'★　세부 능력치</summary><div class="numbers">'+Object.values(c.attributes).slice(0,28).map((v,i)=>'<span>'+labels[i]+' <b>'+v+'</b></span>').join('')+'</div></details>');
 }
 search.oninput=filter.onchange=order.onchange=list;
 pitch.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  grid.classList.add('expanded');slot=+b.dataset.slot;selected=ids[slot];draw();pitch.children[slot].focus();
 };
 bench.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  selected=+b.dataset.id;draw();bench.querySelector('[aria-pressed=true]').focus({preventScroll:true});
 };
 detail.onclick=e=>{
  if(e.target.matches('.inspect')){dialog.close();inspect(selected);return;}
  if(!e.target.matches('.place'))return;
  place();
 };
 function place(){
  const old=ids.indexOf(selected);
  if(old>=0)ids[old]=ids[slot];ids[slot]=selected;draw();
  pitch.children[slot].animate([{opacity:.4,transform:'translateY(7px)'},{opacity:1,transform:'none'}],220);
 };
 let drag;
 dialog.addEventListener('pointerdown',e=>{
  const b=e.target.closest('button[data-id],button[data-slot]');if(!b||e.button!==0)return;
  drag={b,id:+b.dataset.id||ids[+b.dataset.slot],x:e.clientX,y:e.clientY,pointer:e.pointerId};
  b.setPointerCapture(e.pointerId);
 });
 dialog.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.pointer||Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7)return;
  if(!drag.ghost){
   drag.ghost=drag.b.firstElementChild.cloneNode(true);drag.ghost.classList.add('ghost');
   dialog.append(drag.ghost);pitch.classList.add('dragging');
  }
  drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px';
 });
 function drop(e){
  if(!drag||e.pointerId!==drag.pointer)return;
  const {ghost,id}=drag;drag=null;if(!ghost)return;
  ghost.remove();pitch.classList.remove('dragging');
  const dest=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-slot]');
  if(dest&&e.type==='pointerup'){selected=id;slot=+dest.dataset.slot;place();}
  const stop=e=>{e.stopImmediatePropagation();e.preventDefault();};
  dialog.addEventListener('click',stop,true);setTimeout(()=>dialog.removeEventListener('click',stop,true),0);
 }
 dialog.addEventListener('pointerup',drop);dialog.addEventListener('pointercancel',drop);
 function reset(value,formation='1-2-1'){shape.value=formation;ids=value;slot=0;selected=ids[0];filter.value=search.value='';draw();}
 document.getElementById('squad-btn').onclick=()=>{grid.classList.remove('expanded');reset(loadSquad(),loadShape());dialog.showModal();};
 find('.default').onclick=()=>reset(lineup());
 find('.save').onclick=()=>{
  setSquad(ids,shape.value);
  window.dispatchEvent(new CustomEvent('squadsaved',{detail:{squad:loadSquad(),shape:loadShape()}}));
  dialog.close();
 };
 find('.cancel').onclick=()=>dialog.close();
}
