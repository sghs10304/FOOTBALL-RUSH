import test from 'node:test';
import assert from 'node:assert/strict';
import {step,createState} from '../src/core/simulation.js';
import {modifierFor} from '../src/input/controls.js';

function play(action,modifier,frames=20,side=0,goalkeeper=true){
 const s=createState({goalkeeper});
 s.players[0].x=s.ball.x=side;
 for(let i=0;i<frames;i++)step(s,{action,modifier});
 step(s,{aim:Math.PI});
 return s;
}

test('Z and Q map to distinct commands',()=>{
 assert.equal(modifierFor('pass',true,false),'drive');
 assert.equal(modifierFor('through',false,true),'lob');
 assert.equal(modifierFor('shoot',true,false),'curve');
 assert.equal(modifierFor('shoot',false,true),'chip');
});
test('driven pass is faster at equal power and stays low',()=>{
 const a=play('pass'), b=play('pass','drive');
 assert(Math.hypot(b.ball.vx,b.ball.vz)>Math.hypot(a.ball.vx,a.ball.vz)+4);
 assert.equal(b.ball.vy,0);
});
for(const [action,modifier] of [['pass'],['pass','drive'],['through'],['through','lob'],['cross']]){
 test('reception across 3 power levels: '+action+' '+(modifier||''),()=>{
  for(const frames of [2,20,40]){
   const s=play(action,modifier,frames), id=s.activeId;
   if(action==='through')assert(s.meet.z<s.players.find(p=>p.id===id).z-2);
   if(modifier==='lob'||action==='cross')assert(s.ball.vy>2);
   for(let i=0;i<160;i++)step(s);
   assert.equal(s.ball.ownerId,id);
   assert.equal(s.activeId,id);
   assert.equal(s.meet,null);
  }
 });
}
test('curved shots from opposite wings bend in opposite directions',()=>{
 const a=play('shoot','curve',33,-6,false),b=play('shoot','curve',33,6,false);
 assert(a.ball.spin*b.ball.spin<0);
 for(let i=0;i<150;i++){step(a);step(b);}
 assert.equal(a.score,1);assert.equal(b.score,1);
});
