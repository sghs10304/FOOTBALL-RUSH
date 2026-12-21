import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createState,step,activePlayer} from '../src/core/simulation.js';
const frames=(s,n,input={})=>{for(let i=0;i<n;i++)step(s,input);};
function shot(n,x){
 const s=createState();
 frames(s,n,{action:'shoot',x,z:-1});step(s,{x,z:-1});
 return s;
}
test('keeper parries a central power shot into live play',()=>{
 const s=shot(30,0);
 for(let i=0;i<100&&!s.saves;i++)step(s);
 assert.equal(s.status,'save');assert.equal(s.saves,1);
 assert.equal(s.score,0);assert(s.ball.vz>0);
});
test('keeper commits to the correct side but a perfect corner beats the dive',()=>{
 for(const x of [-1,1]){
  const s=shot(30,x);
  frames(s,85);
  assert.equal(s.keeper.dive,x);
  assert.equal(s.score,1);
 }
});
test('a low ordinary corner shot can be parried',()=>{
 const s=shot(25,1);frames(s,120);assert.equal(s.saves,1);
});
test('only 28 through 31 ticks grant power, charge caps after 42',()=>{
 for(const n of [27,28,30,31,32,42]){
  const s=shot(n,1),perfect=n>=28&&n<=31;
  assert.equal(s.kickEvent.perfect,perfect);
  assert.equal(s.lastShot===34,perfect);
  if(n===42)assert.equal(s.kickEvent.power,1);
 }
});
test('S cancels D into a scoop and consumes held keys',()=>{
 const s=createState();frames(s,24,{action:'shoot'});
 frames(s,2,{action:'shoot',passDown:true,x:1});
 assert.equal(s.status,'scoop');assert(activePlayer(s).vx>0);
 frames(s,26,{action:'shoot',passDown:true});frames(s,12,{action:'pass'});step(s);
 assert.equal(s.attempts+s.passes,0);assert.equal(s.activeId,7);
 assert.equal(s.action,null);
});
test('runner keeps lane then falls back into support',()=>{
 const s=createState();step(s,{run:true});
 const runner=s.players.find(q=>q.run),{x,z}=runner;
 frames(s,60);assert(Math.abs(runner.x-x)<.05);assert(runner.z<z-5);
 const forward=runner.z;frames(s,200);
 assert.equal(runner.run,null);assert(runner.z>forward+3);
});
test('after a goal the ball settles inside the net and the keeper recovers',()=>{
 const s=shot(30,1);frames(s,145);
 assert.equal(s.score,1);assert.equal(s.keeper.reach,0);
 assert(s.ball.z<-28&&s.ball.z>-30.2);assert(s.ball.y<.2);
});
