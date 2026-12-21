import test from 'node:test';
import assert from 'node:assert/strict';
import {createState,activePlayer,aimedKick,step} from '../src/core/simulation.js';
import {chargeTime} from '../src/core/kicks.js';
import {STEP} from '../src/core/config.js';

function run(s,n,input={}){for(let i=0;i<n;i++)step(s,input);}
const full=Math.round(chargeTime/STEP);
for(const action of ['pass','through','cross','shoot']){
 test(action+' locks heading on the first tick and shares the same power scale',()=>{
  const s=createState(),p=activePlayer(s);
  run(s,60,{z:-1,sprint:true});
  const angle=p.yaw;
  run(s,full/2,{action,x:-1,z:-1});
  assert(Math.abs(s.charge-.5)<1e-6);
  assert.equal(p.yaw,angle);
  assert.equal(p.vx,0);
  const first=s.kickAim;
  run(s,5,{action,x:1,z:-1});
  assert.notEqual(s.kickAim,first);
  assert.equal(p.yaw,angle);
  step(s,{x:1,z:-1});
  assert.equal(p.yaw,angle);
  assert(s.ball.vx>0);
 });
}
test('receiver preview changes wings and the last indicated runner receives the ball',()=>{
 const s=createState();
 run(s,20,{action:'pass',x:-1,z:-1});
 assert.equal(aimedKick(s).receiver,10);
 run(s,15,{action:'pass',x:1,z:-1});
 assert.equal(aimedKick(s).receiver,11);
 step(s);
 assert.equal(s.passTarget,11);
 run(s,100);
 assert.equal(s.ball.ownerId,11);
});
test('uncovered lane passes into space instead of targeting a runner behind',()=>{
 const s=createState();
 run(s,18,{action:'pass',z:1});step(s);
 assert.equal(s.passTarget,null);assert.equal(s.activeId,7);
 assert(s.ball.vz>0&&Math.abs(s.ball.vx)<.01);
});
test('four full segments remove pass assist and send the ball high',()=>{
 const s=createState();run(s,full,{action:'pass',z:-1,x:1});
 assert.equal(s.charge,1);step(s);assert.equal(s.passTarget,null);
 run(s,22);assert(s.ball.y>2.5);
});
test('a measured shot rises and scores while an overhit shot clears the goal',()=>{
 for(const n of [30,full]){
  const s=createState({goalkeeper:false});
  run(s,78,{z:-1,sprint:true});run(s,n,{action:'shoot',z:-1});
  let peak=0;
  for(let i=0;i<110&&!s.missTimer&&!s.goalTimer;i++){step(s);peak=Math.max(peak,s.ball.y);}
  if(n===full){assert(s.missTimer>0&&s.score===0&&peak>4);}
  else assert(peak>1.3&&s.score===1);
 }
});

for(const action of ['pass','through','cross','shoot']){
 test(action+' preserves a running stride through aim changes and release',()=>{
  const s=createState(),p=activePlayer(s);
  run(s,60,{z:-1,sprint:true});
  const {vx,vz,x,z,yaw}=p;
  assert(vz < -8);
  run(s,21,{action,x:-1,z:-1});
  const left=s.kickAim;
  run(s,21,{action,x:1,z:-1});
  assert.notEqual(left,s.kickAim);
  run(s,6,{action});
  step(s);
  assert.equal(p.yaw,yaw);
  assert.equal(p.vx,vx);assert.equal(p.vz,vz);
  assert.equal(p.x,x);
  assert(Math.abs(p.z-(z+49*STEP*vz))<1e-6);
  assert(s.ball.vx>0&&s.kickEvent);
 });
}
test('stationary aim stays still, and diagonal mid-stride aim keeps both velocity components',()=>{
 for(const count of [0,8,48]){
  const s=createState(),p=activePlayer(s);
  run(s,count,{x:-1,z:-1});
  const {vx,vz,x,z,yaw}=p;
  run(s,28,{action:'shoot',x:1,z:1});
  assert.equal(p.yaw,yaw);
  assert(Math.abs(p.x-(x+vx*STEP*28))<1e-6);
  assert(Math.abs(p.z-(z+vz*STEP*28))<1e-6);
 }
});
