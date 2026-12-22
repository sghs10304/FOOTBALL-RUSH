import test from 'node:test';
import assert from 'node:assert/strict';
import {statSync} from 'node:fs';
import {createState,step} from '../src/core/simulation.js';
import {boundary,GOAL_SECONDS} from '../src/core/match.js';
import {applySquad,roster} from '../src/core/roster.js';
import {packet,unpackFrame} from '../src/core/wire.js';
import {reverseField} from '../src/core/duel.js';
import {cards,profile,portrait} from '../src/cards.js';
import {voteSkip} from '../server/worker.js';
function score(){
 const s=createState({match:true});
 while(s.match.phase==='restart')step(s);
 applySquad(s,[31,32,33,34]);
 s.match.last=7;s.match.assist={from:10,to:7,at:s.tick};
 Object.assign(s.ball,{x:0,z:-28.2,y:.3,vz:-20});
 boundary(s,0,-27.95);return s;
}
test('static portraits exist for all roles, with stable IDs and calculated ratings',()=>{
 assert.equal(Object.keys(cards).length,29);
 for(const c of Object.values(cards)){
  assert.ok(statSync(c.portrait).size>500);
  assert.ok(c.rating>=1&&c.rating<=99);
  if(roster[c.id])assert.ok(statSync(portrait(c.id,17)).size>500);
  if(roster[c.id])assert.equal(roster[c.id][0],c.name);
 }
});
test('goal log resolves scorer and assist in both field orientations',()=>{
 const s=score(),guest=unpackFrame(JSON.parse(packet(s)).state);
 reverseField(guest);
 for(const view of [s,guest]){
  const g=view.match.goalLog[0],stats=view.match.stats;
  assert.equal(profile(stats[g.id]).id,31);
  assert.equal(profile(stats[g.assist]).id,32);
  assert.equal(stats[g.assist].assists,1);
 }
 assert.equal(guest.match.goalLog[0].away,true);
});
test('skip requires both connected seats voting on this goal and resumes once',()=>{
 const s=score(),seats=[{ws:{}},{ws:{}}];
 voteSkip(s,seats,seats[0],s.tick);
 voteSkip(s,seats,seats[1],s.tick-1);
 assert.equal(s.goalTimer,GOAL_SECONDS);
 voteSkip(s,seats,seats[1],s.tick);step(s);
 assert.equal(s.match.phase,'restart');
 voteSkip(s,seats,seats[0],s.tick-1);
 assert.equal(s.goalTimer,0);assert.equal(s.match.goalLog.length,1);
});
test('no vote completes after 5.5 seconds, preserving the live clock',()=>{
 const s=score(),time=s.match.remaining;
 for(let i=0;i<329;i++)step(s);
 assert.equal(s.match.phase,'goal');assert.equal(s.match.remaining,time);
 step(s);step(s);assert.equal(s.match.phase,'restart');
});
test('legacy camera receives a bounded visual timer without moving authoritative time',async()=>{
 const {Room}=await import('../server/worker.js');
 const room=new Room(),frames=[];
 room.game=score();
 room.seats=[false,true].map(presentation=>({presentation,ws:{send:msg=>frames.push(JSON.parse(msg).state)}}));
 room.frame();
 assert.equal(frames[0].goalTimer,2.1);
 assert.equal(frames[1].goalTimer,GOAL_SECONDS);
 assert.equal(room.game.goalTimer,GOAL_SECONDS);
 assert.equal(frames[0].tick,frames[1].tick);
});
