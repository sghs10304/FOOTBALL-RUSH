import test from 'node:test';
import assert from 'node:assert/strict';
import {createState,step} from '../src/core/simulation.js';
import {applySquad,lineup} from '../src/core/roster.js';
import {restart} from '../src/core/match.js';
import {reverseField} from '../src/core/duel.js';
import {packet,unpackFrame} from '../src/core/wire.js';
import {header} from '../src/core/aerial.js';

test('lineup is unique and travels with the selected side',()=>{
 const s=createState({match:true});
 for(const bad of [null,[],[31,31,33,34],[31,32,33,99],[31,32,33,'34']])assert.deepEqual(lineup(bad),[7,10,11,4]);
 applySquad(s,[31,32,33,34],true);
 const guest=unpackFrame(JSON.parse(packet(s)).state);reverseField(guest);
 assert.deepEqual(guest.players.map(p=>p.identity),[31,32,33,34]);
 assert.equal(s.match.stats[17].identity,31);
});
for(const away of [false,true])for(const side of [-1,1])for(const curve of [false,true]){
 test('aim and head a corner '+[away,side,curve],()=>{
  for(const charge of [4,22,42]){
   const s=createState({match:true});s.duel=true;restart(s,'corner',away,side,0);
   function go(i={}){step(s,away?{}:i,1/60,away?i:{});}
   for(let i=0;i<90;i++)go();
   assert(s.match.restart.ready);assert.equal(s.match.remaining,90);
   for(let i=0;i<charge;i++)go({action:'cross',curve});
   for(let i=0;i<15&&s.match.restart;i++)go({curve});
   assert.equal(Math.sign(s.ball.spin),side*(curve?-1:1)*(away?-1:1));
   for(let i=0;i<105&&!s.kickEvent?.header;i++)go({action:'shoot',x:1});
   assert(s.kickEvent?.header);assert(s.kickEvent.y>1.54);
   assert.equal(s.match.stats[away?17:7].shots,1);
   assert.equal(s.match.stats[away?17:7].away,away);
  }
 });
}
test('a remote jump cannot redirect the ball',()=>{
 const s=createState();Object.assign(s.players[0],{headUntil:33,leap:18,jump:.4});
 Object.assign(s.ball,{x:2,y:2.1,z:10,vy:-2});
 header(s);assert.equal(s.kickEvent,null);
});
