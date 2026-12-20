import test from 'node:test';
import assert from 'node:assert/strict';
import {createState,activePlayer,step} from '../src/core/simulation.js';
import {surface} from '../src/view/head.js';
const run=(s,n,input)=>{for(let i=0;i<n;i++)step(s,input);};
function reception(input,n=20){
 const s=createState();run(s,n,{action:'pass'});step(s);
 const p=activePlayer(s);
 for(let i=0;i<120&&!p.receive;i++){
  step(s,Math.hypot(p.x-s.ball.x,p.z-s.ball.z)<1.7?input:{});
 }
 assert(p.receive>0);assert.equal(s.ball.ownerId,p.id);
 return s;
}
test('a sprinting first touch travels farther than a cushioned touch',()=>{
 const soft=reception({z:-1,close:true}),hard=reception({z:-1,sprint:true});
 run(soft,6,{z:-1,close:true});run(hard,6,{z:-1,sprint:true});
 assert(hard.ball.z<soft.ball.z-.32);
});
test('incoming pace and chosen exit affect reception',()=>{
 const right=reception({x:1}),left=reception({x:-1});
 assert(right.ball.vx>0&&left.ball.vx<0);
 assert(reception({x:1},35).ball.vx>reception({x:1},10).ball.vx);
});
test('sprint alternates touches, a cut loads the opposite foot',()=>{
 const s=createState(),feet=new Set(),p=activePlayer(s);
 for(let i=0;i<85;i++){step(s,{z:-1,sprint:true});if(p.dribble)feet.add(p.foot);}
 assert.equal(feet.size,2);step(s,{x:1});for(let i=0;i<6&&!p.dribble;i++)step(s,{x:1});assert(p.dribble&&p.plant>0);assert.equal(p.plantSide,-p.foot);
});
for(const skill of ['feint','stepover','roulette'])test(skill+' completes in motion, keeps ball and allows shot',()=>{
 const s=createState();run(s,58,{sprint:true,z:-1});step(s,{skill,x:1});
 const p=activePlayer(s);assert.equal(p.trick.name,skill);
 for(let i=0;i<42;i++){
  const {x,z}=s.ball;step(s,{x:1});
  assert(Math.hypot(s.ball.x-x,s.ball.z-z)<.25);
 }
 assert.equal(p.trick,null);assert.equal(s.ball.ownerId,p.id);
 run(s,14,{action:'shoot'});step(s);assert.equal(s.attempts,1);
});
test('shield turns away from the keeper and releases on a pass',()=>{
 const s=createState(),p=activePlayer(s);p.z=-24;s.ball.z=-25;
 step(s);run(s,48,{shield:true});
 assert(p.shield&&s.ball.z>p.z&&s.ball.ownerId===p.id);
 run(s,12,{action:'pass'});step(s);assert(!p.shield);assert.equal(s.passes,1);
});
test('head sections meet at rear UV seam and stay finite',()=>{
 for(let y=8;y<=435;y++){
  const a=surface(0,y),b=surface(1,y);
  assert(Math.abs(a.x-b.x)<.0001&&a.z===b.z);
 }
});
