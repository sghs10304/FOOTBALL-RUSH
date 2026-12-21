import {FIELD} from '../core/config.js';
import {activePlayer} from '../core/simulation.js';
import {label} from './report.js';
const $=id=>document.getElementById(id);
const mint='#78f5d4',red='#ff6478';

// Same orientation as the broadcast camera.
export function radarPoint(x,z,w,h){
 return [(FIELD.length/2-z)/FIELD.length*w,(x+FIELD.width/2)/FIELD.width*h];
}
export function tagged(s){
 return [activePlayer(s),s.rivals.find(p=>p.id===s.ball.ownerId)];
}
export function drawRadar(s){
 const canvas=$('radar');
 canvas.hidden=!s.match;
 if(!s.match)return;
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 c.clearRect(0,0,w,h);
 c.strokeStyle='#ffffff55';c.lineWidth=2;c.strokeRect(1,1,w-2,h-2);
 c.beginPath();c.moveTo(w/2,0);c.lineTo(w/2,h);c.stroke();
 c.beginPath();c.arc(w/2,h/2,h*.15,0,Math.PI*2);c.stroke();
 for(const x of [0,w-w*.18])c.strokeRect(x,h*.2,w*.18,h*.6);
 const dot=(o,color,r)=>{
  const [x,y]=radarPoint(o.x,o.z,w,h);
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();
  return [x,y];
 };
 const mine=s.guest?red:mint,other=s.guest?mint:red;
 for(const [team,color] of [[s.players,mine],[s.rivals,other]])for(const p of team)dot(p,color,6);
 for(const [k,color] of [[s.guest?s.keeper:s.homeKeeper,mine],[s.guest?s.homeKeeper:s.keeper,other]])if(k)dot(k,color,5);
 const [x,y]=dot(activePlayer(s),mine,6);
 c.beginPath();c.arc(x,y,10,0,Math.PI*2);c.strokeStyle='#fff';c.stroke();
 dot(s.ball,'#fff',4);
}
export function drawTags(s,camera,canvas,point){
 tagged(s).forEach((p,i)=>{
  const tag=$(i?'tag-rival':'tag-active');
  // The kick meter uses the same space above the controlled player.
  tag.hidden=!s.match||!p||!!s.match.restart||s.status==='goal'||s.status==='conceded'||(!i&&!!s.action);
  if(tag.hidden)return;
  point.set(p.x,2.35+(p.jump||0),p.z).project(camera);
  tag.hidden=Math.abs(point.x)>1||Math.abs(point.y)>1;
  const stats=s.match.stats[p.id],text=stats?label({...stats,identity:p.identity}):'GK';
  if(tag.textContent!==text)tag.textContent=text;
  tag.classList.toggle('city',i? !s.guest:!!s.guest);
  tag.style.transform='translate('+((point.x+1)/2*canvas.clientWidth)+'px,'+((1-point.y)/2*canvas.clientHeight)+'px) translate(-50%,-100%)';
 });
}
