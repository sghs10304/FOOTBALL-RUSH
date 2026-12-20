import test from 'node:test';
import assert from 'node:assert/strict';
import {gestures} from '../src/input/gestures.js';
import {createState,step,activePlayer} from '../src/core/simulation.js';
const turn=(dirs,yaw=Math.PI)=>gestures().read(dirs.map(([x,z],i)=>({x,z,time:i*70})),yaw,200);
const right=[0,-1],left=[0,1],up=[-1,0],down=[1,0];
test('shift commands rotate with all eight body headings',()=>{
 for(let i=0;i<8;i++){
  const yaw=i*Math.PI/4;
  const dir=d=>[Math.round(Math.sin(yaw+d)),Math.round(Math.cos(yaw+d))];
  for(const sign of [-1,1]){
   const side=dir(sign*Math.PI/2);
   assert.deepEqual(turn([side],yaw),{skill:'feint',side:sign});
   assert.deepEqual(turn([dir(0),side],yaw),{skill:'stepover',side:sign});
   assert.deepEqual(turn([dir(Math.PI),side,dir(0)],yaw),{skill:'roulette',side:sign});
  }
 }
});
test('incomplete or expired chords cannot turn into a roulette',()=>{
 assert.equal(turn([left,up]),null);
 const g=gestures();
 g.read([{x:0,z:1,time:5},{x:-1,z:0,time:77}],Math.PI,80);
 assert.equal(g.read([{x:0,z:-1,time:850}],Math.PI,850),null);
 assert.equal(turn([right,down]).skill,'stepover');
});
function lost(){
 const s=createState({opposition:true});
 for(let i=0;i<130&&!s.counter;i++)step(s,{z:-1});
 assert.equal(s.counter,true);assert(s.rivals.some(q=>q.id===s.ball.ownerId));
 return s;
}
for(const key of ['tackle','duel','slide'])test(key+' can reclaim the ball without charging a kick',()=>{
 const s=lost();step(s,{[key]:true,action:key==='slide'?'cross':'shoot'});
 assert(activePlayer(s).challenge);step(s,{[key]:true});assert.equal(s.counter,false);
 assert.equal(s.ball.ownerId,s.activeId);assert.equal(s.attempts+s.passes,0);
});
test('AI finishes a counter and resets with score preserved',()=>{
 const s=lost();
 for(let i=0;i<280&&!s.awayScore;i++)step(s);
 assert.equal(s.awayScore,1);assert.equal(s.status,'conceded');
 for(let i=0;i<110;i++)step(s);
 assert.equal(s.counter,false);assert.equal(s.awayScore,1);assert.equal(s.score,0);
});
test('a pressing teammate wins possession, selection follows',()=>{
 const s=lost(),before=s.activeId;
 for(let i=0;i<180&&s.counter;i++)step(s,{press:true});
 assert(!s.counter);assert.notEqual(s.activeId,before);assert.equal(s.activeId,s.ball.ownerId);
});
test('AI mode and timed course can be toggled without stale possession',()=>{
 const s=lost();step(s,{course:true});
 for(let i=0;i<180;i++)step(s);
 assert(!s.counter);assert.equal(s.rivals[0].z,-4);
 step(s,{course:true});step(s,{toggleAI:true});assert.equal(s.rivals.length,0);
 step(s,{toggleAI:true});assert.equal(s.rivals.length,2);
});
test('skill rating gates a roulette but still permits a two-star feint',()=>{
 const s=createState();step(s);const p=activePlayer(s);p.skillStars=2;
 step(s,{skill:'roulette'});assert(!p.trick);
 step(s,{skill:'feint'});assert.equal(p.trick.name,'feint');
});
