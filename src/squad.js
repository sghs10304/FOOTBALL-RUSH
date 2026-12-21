import {card,cards} from "./cards.js";
import {lineup,roster} from './core/roster.js';
const key='rush.lineup',roles=['ST','LM','RM','DF'];
let temporary;
export function loadSquad(){
 if(temporary)return [...temporary];
 try{return lineup(JSON.parse(localStorage.getItem(key)));}catch{return lineup();}
}
export function setupSquad(inspect){
 const dialog=document.getElementById('squad'),find=q=>dialog.querySelector(q);
 const pitch=find('.formation'),bench=find('.bench'),search=find('input'),filter=find('select'),detail=find('aside');
 const pool=Object.keys(roster).map(Number);
 for(const pos of new Set(pool.flatMap(id=>[cards[id].position,...cards[id].secondary])))filter.add(new Option(pos,pos));
 let ids,slot,selected;
 function list(){
  const q=search.value.trim().toLowerCase();
  bench.innerHTML=pool.filter(id=>{
   const c=cards[id];
   return (!filter.value||[c.position,...c.secondary].includes(filter.value))&&[c.name,c.short,c.english].some(n=>n.toLowerCase().includes(q));
  }).map(id=>'<button data-id="'+id+'" aria-pressed="'+(selected===id)+'">'+card(id,null,null,roles[ids.indexOf(id)])+'</button>').join('')||'<p>검색 결과가 없어요.</p>';
 }
 function draw(){
  pitch.innerHTML=ids.map((id,i)=>'<button aria-pressed="'+(i===slot)+'">'+card(id,roles[i],[10,7,11,4][i])+'</button>').join('')+'<span>'+card(2,'GK',1,'고정')+'</span>';
  find('section b').textContent=roles[slot]+'  /  필드 선수 선택';
  list();
  const c=cards[selected];
  detail.innerHTML=card(selected)+'<div><b>'+c.english+'</b><p>'+[c.nation,c.height+' cm',c.position+' #'+c.number].filter(Boolean).join(' · ')+'</p><button class="inspect">3D 보기</button> <button class="place" '+(ids[slot]===selected?'disabled':'')+'>'+roles[slot]+(ids[slot]===selected?' 선발':ids.includes(selected)?' 교체':' 배치')+'</button></div>';
 }
 search.oninput=filter.onchange=list;
 pitch.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  slot=[...pitch.children].indexOf(b);selected=ids[slot];draw();pitch.children[slot].focus();
 };
 bench.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  selected=+b.dataset.id;draw();bench.querySelector('[aria-pressed=true]').focus({preventScroll:true});
 };
 detail.onclick=e=>{
  if(e.target.matches('.inspect')){dialog.close();inspect(selected);return;}
  if(!e.target.matches('.place'))return;
  const old=ids.indexOf(selected);
  if(old>=0)ids[old]=ids[slot];ids[slot]=selected;draw();
  pitch.children[slot].animate([{opacity:.4,transform:'translateY(7px)'},{opacity:1,transform:'none'}],220);
 };
 function reset(value){ids=value;slot=0;selected=ids[0];filter.value=search.value='';draw();}
 document.getElementById('squad-btn').onclick=()=>{reset(loadSquad());dialog.showModal();};
 find('.default').onclick=()=>reset(lineup());
 find('.save').onclick=()=>{
  temporary=ids.slice();
  try{localStorage.setItem(key,JSON.stringify(ids));}catch{}
  dialog.close();
 };
 find('.cancel').onclick=()=>dialog.close();
}
