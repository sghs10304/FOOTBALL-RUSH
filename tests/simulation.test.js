import test from 'node:test';import assert from 'node:assert/strict';import {createState,step,resetPositions} from '../src/core/simulation.js';import {FIELD,BALL,STEP} from '../src/core/config.js';
const run=(s,input,frames)=>{for(let i=0;i<frames;i++)step(s,input,STEP);};
test('initial state and controlled dribble',()=>{const s=createState();run(s,{z:-1},60);assert(s.player.z<6);assert(s.ball.controlled);assert(s.ball.z<s.player.z);});
test('charge and release shoots towards target',()=>{const s=createState();run(s,{charge:true},60);assert(s.charge>.9);step(s,{aim:Math.PI});assert.equal(s.attempts,1);assert(s.ball.vz<-20);assert.equal(s.ball.controlled,false);});
test('goal and reset preserve score',()=>{const s=createState();Object.assign(s.ball,{x:0,z:-FIELD.length/2+.1,y:BALL.radius,vz:-20});step(s);assert.equal(s.score,1);assert.equal(s.status,'goal');run(s,{},100);assert.equal(s.score,1);assert(s.ball.z>0);});
test('wall bounce and player clamp',()=>{const s=createState();s.player.x=FIELD.width/2-.46;s.ball.x=FIELD.width/2-.25;s.ball.z=-10;s.ball.vx=20;run(s,{x:1},60);assert(s.player.x<=FIELD.width/2-.45);assert(Math.abs(s.ball.x)<=FIELD.width/2-BALL.radius);});
test('sprint drains and recovers stamina',()=>{const s=createState();run(s,{z:-1,sprint:true},60);assert(s.player.stamina<85);run(s,{},180);assert.equal(s.player.stamina,100);});
test('simulation deterministic',()=>{const a=createState(),b=createState();run(a,{x:.5,z:-1},100);run(b,{x:.5,z:-1},100);assert.deepEqual(a,b);});
test('manual reset preserves stats',()=>{const s=createState();s.score=3;s.attempts=4;run(s,{x:1},60);resetPositions(s);assert.equal(s.player.x,0);assert.equal(s.score,3);assert.equal(s.attempts,4);});
