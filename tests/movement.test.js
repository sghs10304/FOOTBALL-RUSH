import test from 'node:test';
import assert from 'node:assert/strict';
import {createState,step,activePlayer} from '../src/core/simulation.js';
function run(s,input,n){for(let i=0;i<n;i++)step(s,input);}
test('diagonal acceleration has the same magnitude as straight acceleration',()=>{
 const speeds=[{z:-1},{x:1,z:-1}].map(dir=>{
  const s=createState();run(s,dir,8);const p=activePlayer(s);return Math.hypot(p.vx,p.vz);
 });
 assert(Math.abs(speeds[0]-speeds[1])<1e-6);
});
test('sprint reversal brakes before accelerating, without instantly flipping',()=>{
 const s=createState(),p=activePlayer(s);
 run(s,{z:-1,sprint:true},120);
 const start=p.z;
 step(s,{z:1,sprint:true});
 assert(p.vz<0&&p.brake>0&&Math.cos(p.yaw)<-.9);
 run(s,{z:1,sprint:true},18);
 assert(p.vz>0&&start-p.z>0&&start-p.z<1.4);
});
test('close, fast close, normal and sprint have distinct touch distances',()=>{
 const gaps=[{close:true},{close:true,sprint:true},{},{sprint:true}].map(opts=>{
  const s=createState(),p=activePlayer(s);
  let sum=0;
  for(let i=0;i<120;i++){
   step(s,{z:-1,...opts});
   if(i>=60)sum+=Math.hypot(p.x-s.ball.x,p.z-s.ball.z);
  }
  return sum/60;
 });
 assert(gaps.every((g,i)=>i===0||g>gaps[i-1]));
});
test('braking contacts work at different points of the stride',()=>{
 for(const opts of [{},{sprint:true},{close:true},{close:true,sprint:true}]){
  for(const change of [{},{x:1},{z:1}]){
   for(let duration=80;duration<140;duration++){
    const s=createState();run(s,{z:-1,...opts},duration);
    run(s,{...change,...opts},55);
    assert.equal(s.ball.ownerId,7);
   }
  }
 }
});
