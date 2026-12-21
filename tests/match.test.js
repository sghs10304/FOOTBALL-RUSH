import test from 'node:test';
import assert from 'node:assert/strict';
import {createState,step,activePlayer} from '../src/core/simulation.js';
import {boundary,trackPass,touch} from '../src/core/match.js';
import {defend} from '../src/core/keeper.js';
import {STEP} from '../src/core/config.js';
function run(s,n,input={}){for(let i=0;i<n;i++)step(s,input);}
function play(){
 const s=createState({match:true});
 while(s.match.phase==='restart')step(s);
 return s;
}
function goal(s,away){
 const sign=away?1:-1;
 s.match.last=away?17:7;s.counter=away;
 Object.assign(s.ball,{x:0,z:28.2*sign,y:.2,vz:22*sign});
 boundary(s,0,27.99*sign);
}
test('5 a side, diamond, both keepers, dead ball clock and support roles',()=>{
 const s=play();assert.equal(s.match.remaining,90);
 assert.equal(Object.keys(s.match.stats).length,10);
 for(const team of [s.players,s.rivals])assert.deepEqual(team.map(p=>p.role),['ST','LM','RM','DF']);
 run(s,12);
 assert.equal(s.rivals.filter(q=>q.task==='press').length,1);
 assert.equal(s.rivals.filter(q=>q.task==='mark').length,2);
 assert.equal(s.rivals.filter(q=>q.task==='cover').length,1);
 assert.equal(s.players.filter(q=>q.task==='anchor').length,1);
 assert(s.players[1].x<0&&s.players[2].x>0);
});
test('give-and-go triggers a supporting run, completion and assist',()=>{
 const s=play(),[a,b]=s.players;
 trackPass(s,a,b);assert(a.run.end<a.z);
 touch(s,b);Object.assign(s.ball,{x:1,y:.6,z:-28.3});boundary(s,1,-27.9);
 assert.equal(s.match.stats[a.id].complete,1);assert.equal(s.match.stats[a.id].assists,1);
 assert.equal(s.match.stats[b.id].goals,1);
});
for(const away of [false,true]){
 test('goal celebration and conceding kickoff '+away,()=>{
  const s=play();goal(s,away);
  assert.equal(s.status,away?'conceded':'goal');run(s,128);
  assert.equal(s.match.restart.kind,'kickoff');assert.equal(s.match.restart.away,!away);
  assert.equal(s.match.remaining,90);
 });
 test('mirrored keeper parry '+away,()=>{
  const s=play(),k=away?s.homeKeeper:s.keeper,sign=away?1:-1;
  Object.assign(s.ball,{x:0,y:.3,z:k.z-sign*.2,vz:sign*23,controlled:false,ownerId:null});
  defend(s,STEP);assert.equal(s.match.stats[k.id].saves,1);
  assert(s.ball.vz*sign<0);assert.equal(s.match.last,k.id);
 });
 for(const kind of ['corner','goalKick','throw']){
  test(kind+' awarded by last touch and back in play '+away,()=>{
   const s=play();
   s.match.last=away?7:17;
   const sign=(away?1:-1)*(kind==='goalKick'?-1:1);
   Object.assign(s.ball,{x:kind==='throw'?17.3:8,z:kind==='throw'?2:sign*28.3});
   boundary(s,kind==='throw'?16:8,kind==='throw'?2:27.8*sign);
   assert.equal(s.match.restart.kind,kind);assert.equal(s.match.restart.away,away);
   run(s,62);
   if(!away&&kind!=='corner'){
    assert.equal(s.match.phase,'restart');
    run(s,21,{action:'pass',z:-1});run(s,14);
   }
   assert.equal(s.match.phase,'live');assert(Math.hypot(s.ball.vx,s.ball.vz)>1);
   assert(Number.isFinite(s.ball.y));
  });
 }
}
test('regulation tie, golden goal, completed report and frozen final score',()=>{
 const s=play();
 for(const period of [1,2]){
  s.match.remaining=STEP;run(s,2);assert.equal(s.match.phase,'break');
  run(s,160);assert.equal(s.match.period,period+1);
  assert.equal(s.match.restart.away,period===1);run(s,65);
 }
 goal(s,true);run(s,135);assert.equal(s.match.phase,'finished');
 assert.equal(s.match.ratings.length,10);assert.equal(s.match.ratings[0].id,17);
 const copy=structuredClone(s);run(s,10,{action:'shoot'});assert.deepEqual(s,copy);
 step(s,{reset:true});assert.equal(s.awayScore,0);assert.equal(s.match.period,1);
});
test('last live tick goal is counted before full time',()=>{
 const s=play();s.match.period=2;s.match.remaining=STEP;
 Object.assign(s.ball,{x:0,z:-28,y:.3,vz:-25,ownerId:null,controlled:false});
 step(s);assert.equal(s.score,1);run(s,130);assert.equal(s.match.phase,'finished');
});
test('late slide from behind gives a free kick or penalty',()=>{
 for(const z of [7,20]){
  const s=play(),p=activePlayer(s),r=s.rivals[0];
  s.counter=true;s.lostAt=s.tick;s.challengeUntil=0;
  Object.assign(r,{x:0,z,vz:5,touch:.2});
  Object.assign(s.ball,{x:0,z:z+.7,ownerId:r.id,vz:5});
  Object.assign(p,{x:0,z:z-.65,challenge:'slide',until:s.tick+18,lunge:0});
  step(s);assert.equal(s.match.restart?.kind,z>17?'penalty':'freeKick');
  assert(s.match.restart.away);
 }
});
test('full simulated game is finite and produces both teams’ ratings',()=>{
 const s=play();
 for(let i=0;i<24500&&s.match.phase!=='finished';i++){
  const p=activePlayer(s);
  const shoot=p.z<-12&&s.charge<.69;
  step(s,s.match.restart?.manual?(s.match.restart.ready&&s.charge<.5?{action:'pass'}:{}):s.counter?{press:true,jockey:true}:shoot?{action:'shoot',x:1,z:-1}:{z:-1,x:s.action?1:0,sprint:true});
  assert(Number.isFinite(s.ball.z+s.ball.x+s.ball.y));
 }
 assert.equal(s.match.phase,'finished');assert.notEqual(s.score,s.awayScore);
 assert.equal(s.match.goalLog.length,s.score+s.awayScore);
 assert.equal(s.match.ratings.length,10);assert(s.match.ratings.every(p=>p.rating>=6&&p.rating<=10));
 assert(s.match.held[0]+s.match.held[1]>=10800);
});
