import test from 'node:test';
import assert from 'node:assert/strict';
import {createState,step} from '../src/core/simulation.js';
import {restart} from '../src/core/match.js';
import {defendInput} from '../src/core/opposition.js';
import {timeline} from '../src/smoothing.js';
import {newer} from '../src/updates.js';
import {reverseField} from '../src/core/duel.js';
import {readFileSync} from 'node:fs';

test('release notice compares full versions, no downgrades',()=>{
 const release=JSON.parse(readFileSync('version.json'));
 assert.equal(release.version,JSON.parse(readFileSync('package.json')).version);
 assert(newer('1.10.0','1.9.0'));
 assert(!newer('1.4.0','1.4.0'));assert(!newer('1.3.9','1.4.0'));
 assert(!newer('javascript:','1.4.0'));
});
for(const kind of ['cross','throw'])for(const frames of [6,16,24,34]){
 test(kind+' receiver cushions ball while steering at '+frames+' ticks',()=>{
  const s=createState({match:kind==='throw'});
  if(s.match){restart(s,kind,false,17,1);for(let k=0;k<90;k++)step(s);}
  for(let i=0;i<frames;i++)step(s,{action:s.match?'pass':'cross',x:s.match?-1:0});
  step(s);for(let k=0;k<20&&s.match?.restart;k++)step(s);
  const id=s.activeId;
  for(let i=0;i<110&&s.ball.ownerId!==id;i++)step(s,{x:1,z:-1});
  assert.equal(s.ball.ownerId,id);
  assert(s.ball.y<.5);
 });
}
for(const [kind,delay] of [['slide',144],['tackle',57],['duel',39]]){
 test(kind+' requires recovery even after switching defenders',()=>{
  const s=createState({match:true});
  const [a,b]=s.players;
  defendInput(s,a,{[kind]:true},1/60);
  assert.equal(s.rushDefense,delay);
  for(let i=1;i<delay;i++){
   s.tick=i;defendInput(s,b,{slide:i%2===0},1/60);
   assert(!b.challenge);
  }
  s.tick=delay;defendInput(s,b,{},1/60);defendInput(s,b,{slide:true},1/60);
  assert.equal(b.challenge,'slide');
 });
}
for(const guest of [true,false])test('jitter and bunched packets do not rewind running players '+guest,()=>{
 const stream=timeline();
 function send(tick,now){
  const s=Object.assign(createState({match:true}),{tick,remoteId:17});
  s.match.phase='live';s.match.restart=null;
  s.rivals[0].x=tick/10;s.rivals[0].vx=6;
  if(guest)reverseField(s);
  stream.push(s,now);
 }
 const trace=[];
 for(let i=0;i<60;i++){
  const time=i*1000/60;
  if(i%3===0&&i!==18)send(i,time);
  if(i===20)send(18,time);
  const state=stream.sample(time);
  trace.push(guest?-state.players[0].x:state.rivals[0].x);
 }
 for(let i=9;i<trace.length;i++){
  const dx=trace[i]-trace[i-1];
  assert(dx>0&&dx<.16,'unexpected step '+dx);
 }
});
