import test from 'node:test';
import assert from 'node:assert/strict';
import {createState,activePlayer,step} from '../src/core/simulation.js';
import {poseRunner} from '../src/view/gait.js';

function advance(s,n,input){
 for(let i=0;i<n;i++)step(s,input);
}

test('short and sprint pushes release the ball once, then allow a recovery',()=>{
 const peaks=[];
 for(const sprint of [false,true]){
  const s=createState(),p=activePlayer(s),input={z:-1,sprint};
  advance(s,60,input);
  const prev=s.ball.z;
  step(s,{...input,push:true});
  assert.equal(s.ball.ownerId,null);
  assert(Math.abs(prev-s.ball.z)<.27);
  let peak=0;
  for(let t=0;t<90;t++){
   step(s,{...input,push:true});
   peak=Math.max(peak,p.z-s.ball.z);
  }
  assert.equal(s.ball.ownerId,7);
  assert.equal(p.pushCooldown,0);
  peaks.push(peak);
 }
 assert(peaks[1]>peaks[0]+.3);
});

test('turning too soon after a long touch lets the ball escape',()=>{
 const s=createState();
 advance(s,60,{z:-1,sprint:true});
 step(s,{push:true,z:-1,sprint:true});
 advance(s,35,{z:1,sprint:true});
 assert.equal(s.ball.ownerId,null);
 assert(activePlayer(s).z-s.ball.z>3);
});

test('three gates, shot and timed finish, then retry or exit',()=>{
 const s=createState();
 step(s,{course:true});
 advance(s,30,{});
 assert.equal(s.course.time,0);
 for(const [n,x] of [[34,-1],[40,0],[60,1],[23,0],[52,-1],[30,0]])advance(s,n,{x,z:-1,sprint:true});
 assert.equal(s.course.next,3);
 advance(s,28,{action:'shoot',z:-1});
 advance(s,90,{aim:Math.PI});
 assert(s.course.finished&&s.score===1);
 const best=s.courseBest;
 step(s,{reset:true});
 assert.equal(s.course.next,0);assert.equal(s.courseBest,best);
 step(s,{course:true});assert.equal(s.course,null);
});

test('running has heel recovery and a planted ankle, including at low render rates',()=>{
 const node=()=>({rotation:{x:0,y:0,z:0}});
 for(const hz of [30,60,120]){
  const m={phase:0,body:{position:{},scale:{y:1,z:1}},spine:node(),
   legs:[0,1].map(()=>({hip:node(),knee:node(),ankle:node()})),
   arms:[0,1].map(()=>({shoulder:node(),elbow:node()}))};
  const heights=[];
  for(let i=0;i<hz;i++){
   poseRunner(m,{vx:0,vz:-8.7},1/hz);
   const {hip,knee,ankle}=m.legs[0];
   const a=hip.rotation.x,b=a+knee.rotation.x;
   const h=.91+m.body.position.y-.422*Math.cos(a)-.4*Math.cos(b);
   heights.push(h);
   if(m.phase<.205)assert(Math.abs(b+ankle.rotation.x)<1e-5);
  }
  assert(Math.min(...heights)>.085&&Math.min(...heights)<.10);
  assert(Math.max(...heights)>.40);
 }
});
