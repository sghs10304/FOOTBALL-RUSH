import {lineup,roster} from './core/roster.js';
const key='rush.lineup',roles=['ST','LM','RM','DF'];
let temporary;
export function loadSquad(){
 if(temporary)return [...temporary];
 try{return lineup(JSON.parse(localStorage.getItem(key)));}catch{return lineup();}
}
export function setupSquad(){
 const dialog=document.getElementById('squad');
 let ids,slot;
 const pitch=dialog.querySelector('.formation'),bench=dialog.querySelector('.bench');
 function draw(){
  pitch.innerHTML=ids.map((id,i)=>'<button aria-pressed="'+(i===slot)+'"><small>'+roles[i]+'</small>'+roster[id][0]+'</button>').join('')+'<span>GK　고정</span>';
  bench.innerHTML=[31,32,33,34,7,10,11,4].map(id=>'<button data-id="'+id+'" aria-pressed="'+(ids[slot]===id)+'"><small>'+roster[id][2]+'</small>'+roster[id][0]+'<em>'+(roles[ids.indexOf(id)]||'＋')+'</em></button>').join('');
  dialog.querySelector('b').textContent=roles[slot]+' 선수 선택';
 }
 pitch.onclick=e=>{
  const button=e.target.closest('button');if(!button)return;
  slot=[...pitch.children].indexOf(button);draw();pitch.children[slot].focus();
 };
 bench.onclick=e=>{
  const button=e.target.closest('button');if(!button)return;
  const id=Number(button.dataset.id),old=ids.indexOf(id);
  if(old>=0)ids[old]=ids[slot];ids[slot]=id;draw();
  bench.querySelector('[data-id="'+id+'"]').focus();
 };
 document.getElementById('squad-btn').onclick=()=>{ids=loadSquad();slot=0;draw();dialog.showModal();};
 dialog.querySelector('.save').onclick=()=>{
  temporary=ids.slice();
  try{localStorage.setItem(key,JSON.stringify(ids));}catch{}
  dialog.close();
 };
 dialog.querySelector('.cancel').onclick=()=>dialog.close();
}
