import test from 'node:test';
import assert from 'node:assert/strict';
import {createState,step} from '../src/core/simulation.js';
import {collect} from '../src/core/possession.js';
import {restart} from '../src/core/match.js';
import {move} from '../src/core/movement.js';

function live(duel=true){
 const s=Object.assign(createState({match:true}),{duel,remoteId:17});
 while(s.match.restart)step(s);
 s.challengeUntil=s.match.openUntil=0;
 return s;
}
for(const away of [true,false]){
 test('keeper catch allows movement, switching, pressure and legal recovery after drop '+away,()=>{
  const s=live(),k=away?s.keeper:s.homeKeeper,sign=away?-1:1;
  const defenders=away?s.players:s.rivals,key=away?'activeId':'remoteId';
  const play=(attack,defense)=>step(s,away?defense:attack,1/60,away?attack:defense);
  Object.assign(s.ball,{x:0,z:sign*26});assert.ok(collect(s,k));
  const first=s[key],q=defenders.find(q=>q.id===first);
  const initial=q.x;
  for(let i=0;i<23;i++)play({x:1},{x:1,sprint:true});
  assert.ok((initial-q.x)*sign>1);
  play({},{passTap:true});assert.notEqual(s[key],first);
  const runner=defenders.find(q=>q.id===s[key]);
  Object.assign(runner,{x:k.x,z:k.z-4*sign,vx:0,vz:0});
  for(let i=0;i<60;i++)play({z:-1},{contain:true,sprint:true,tackle:true});
  assert.ok(s.hold.hands);assert.equal(s.ball.ownerId,k.id);
  play({action:'through'},{contain:true});
  assert.equal(s.hold.hands,false);
  for(let i=0;i<30&&s.hold;i++)play({},{contain:true});
  assert.equal(s.ball.ownerId,runner.id);assert.equal(s.hold,null);
  assert.equal(s.match.last,runner.id);assert.equal(s.match.stats[runner.id].tackles,1);
  play({},{});assert.equal(s.ball.ownerId,runner.id);
 });
}
test('a better positioned challenger may win even if another player is closer to the keeper',()=>{
 const s=live(),k=s.homeKeeper,[rear,front]=s.rivals;
 collect(s,k,false);Object.assign(rear,{x:0,z:k.z+.65});Object.assign(front,{x:0,z:k.z-1.08});
 step(s);assert.equal(s.ball.ownerId,front.id);
});
for(const duel of [true,false]){
 test('C screens briefly but sustained pressure exposes a foot '+duel,()=>{
  const s=live(duel),p=s.players[0],q=s.rivals[0];
  Object.assign(p,{x:0,z:0,yaw:0});Object.assign(q,{x:0,z:-1});
  Object.assign(s.ball,{x:0,z:.54,ownerId:7,controlled:true});
  const tick=()=>step(s,{shield:true},1/60,{contain:true});
  for(let i=0;i<30;i++)tick();
  assert.equal(s.ball.ownerId,7);
  for(let i=0;i<170&&s.ball.ownerId===7;i++)tick();
  assert.equal(s.ball.ownerId,17);assert.equal(s.match.phase,'live');
 });
}
test('a sustained sprint still allows a recovery run',()=>{
 const p=live().players[0];
 function run(seconds,sprint){
  for(let i=0;i<seconds*60;i++){p.z=0;move(p,0,-1,sprint,1/60);}
 }
 run(6,true);const peak=-p.vz;assert.ok(p.stamina>60);
 run(19,true);assert.ok(-p.vz>peak*.89);
 run(3,false);assert.ok(p.stamina>34);
});
test('120 corner finishes cover both seats, sides, spin directions, power and aim',()=>{
 const goals=[0,0,0];
 for(const x of [-1,0,1])for(const away of [false,true])for(const side of [-1,1])for(const curve of [false,true])for(const charge of [4,14,22,32,42]){
  const s=createState({match:true});s.duel=true;restart(s,'corner',away,side,0);
  function go(i={}){step(s,away?{}:i,1/60,away?i:{});}
  for(let i=0;i<90;i++)go();
  for(let i=0;i<charge;i++)go({action:'cross',curve});
  for(let i=0;i<15&&s.match.restart;i++)go({curve});
  for(let i=0;i<105&&!s.kickEvent?.header;i++)go({action:'shoot',x});
  assert.ok(s.kickEvent?.header);
  for(let i=0;i<78&&!s.hold&&!s.goalTimer&&!s.match.restart;i++)go();
  if(s.goalTimer){assert.equal(s.match.goalLog.at(-1).away,away);goals[x+1]++;}
 }
 assert.ok(goals.every(n=>n>=8&&n<30),String(goals));
});
