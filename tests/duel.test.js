import test from 'node:test';
import assert from 'node:assert/strict';
import {createState,step} from '../src/core/simulation.js';
import {restart} from '../src/core/match.js';
import {reverseField} from '../src/core/duel.js';
import {packet,unpackFrame} from '../src/core/wire.js';
import {clean,Room} from '../server/worker.js';
import {defend} from '../src/core/keeper.js';
function fresh(away=false){
 const s=Object.assign(createState({match:true}),{duel:true,remoteId:17});
 restart(s,'kickoff',away,0,0);
 while(s.match.phase==='restart')step(s);
 return s;
}
test('second player can take kickoff, aim, charge and release toward the home net',()=>{
 const s=fresh(true);
 for(let i=0;i<20;i++)step(s,{passTap:i===0},1/60,{action:'shoot',z:-1});
 assert.notEqual(s.activeId,7);assert.equal(s.remoteId,17);
 assert(s.charge>.4);step(s);
 assert(s.ball.vz>10);assert.equal(s.match.stats[17].shots,1);
 assert.equal(s.match.stats[7].shots,0);
});
test('red possession gives the home defender manual control, including slide',()=>{
 const s=fresh(true);
 step(s,{slide:true,z:-1},1/60,{x:1});
 assert.equal(s.players[0].challenge,'slide');assert(s.players[0].vz<0);
 assert(s.rivals[0].vx<0);
});
test('both views use the same scorer and opposite score, possession and outcome',()=>{
 const s=fresh(true);
 s.match.period=3;
 Object.assign(s.ball,{x:0,z:28.1,y:1,vz:20,ownerId:null,controlled:false});
 for(let i=0;i<350;i++)step(s);
 assert.equal(s.match.phase,'finished');
 const guest=unpackFrame(JSON.parse(packet(s)).state);
 reverseField(guest);
 assert.equal(guest.match.goalLog[0].id,17);
 assert.equal(guest.match.goalLog[0].away,false);
 assert.equal(guest.score,1);assert.equal(s.awayScore,1);
 assert.equal(guest.activeId,17);
 assert.equal(guest.match.ratings.find(p=>p.id===17).away,false);
 assert.equal(guest.ball.z,-Math.round(s.ball.z*10000)/10000);
});
test('room ignores invented state, practice/reset keys and invalid input ranges',()=>{
 const k=clean({x:500,z:-1,score:999,reset:true,course:true,skill:'constructor',action:'goal',tackle:true});
 assert.equal(k.x,0);assert.equal(k.z,-1);assert.equal(k.tackle,true);
 for(const name of ['score','reset','course','skill','action'])assert.equal(k[name],undefined);
});
test('short press and release within one network frame survives the input queue',()=>{
 const room=new Room();room.game=fresh();
 room.seats=[{input:{},queue:[clean({action:'shoot'}),clean({})]},{input:{},queue:[]}];
 room.advance(3);assert.equal(room.game.match.stats[7].shots,1);
});
test('both keepers react to a curling shot sooner, leaving wide finishes possible',()=>{
 for(const dir of [-1,1]){
  const s=fresh(),k=dir===1?s.keeper:s.homeKeeper;
  s.tick=5;s.kickEvent={tick:0};s.match.shotAt=0;
  Object.assign(s.ball,{x:0,vx:0,z:k.z+dir*6,vz:-dir*20,spin:2,controlled:false});
  defend(s,1/60);assert(k.vx*dir>0);
  Object.assign(s.ball,{x:3.1,z:k.z+dir*.1,y:1.5});
  defend(s,1/60);assert.equal(s.match.stats[k.id].saves,0);
 }
});
for(const away of [false,true])for(const kind of ['goalKick','throw']){
 test(kind+' waits for the correct team, then follows aim and charge '+away,()=>{
  const s=fresh();restart(s,kind,away,17,3);
  const play=(input={},other={})=>step(s,away?other:input,1/60,away?input:other);
  const time=s.match.remaining;
  for(let i=0;i<120;i++)play({},{action:'pass'});
  assert.equal(s.match.phase,'restart');assert.equal(s.match.remaining,time);
  assert.equal(s.charge,0);
  for(let i=0;i<25;i++)play({action:'cross',z:-1});
  assert(s.charge>.5);assert.equal(s.ball.vz,0);
  for(let i=0;i<13;i++)play();
  assert.equal(s.match.phase,'live');assert.equal(s.ball.ownerId,null);
  assert(s.ball.vz*(away?1:-1)>5);assert(s.ball.vy>0);
  if(kind==='throw'){
   assert(s.ball.vx<0);assert(s.ball.y>1.7);
   assert((away?s.rivals:s.players).some(q=>q.followThrow>0));
  }
 });
}
test('a long rising shot draws the keeper back toward the goal line',()=>{
 const s=fresh();
 s.kickEvent={tick:0,pass:false,z:4};
 Object.assign(s.ball,{x:0,y:3,z:-17,vx:0,vy:-.5,vz:-23,controlled:false,ownerId:null});
 const start=s.keeper.z;
 for(let i=0;i<30&&!s.saves;i++)step(s);
 assert(s.keeper.z<start);assert.equal(s.saves,1);
});
