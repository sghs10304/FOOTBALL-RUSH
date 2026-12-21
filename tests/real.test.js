import test from 'node:test';
import assert from 'node:assert/strict';
import {createState,step,aimedKick} from '../src/core/simulation.js';
import {applySquad} from '../src/core/roster.js';
import {restart,trackPass} from '../src/core/match.js';
import {collect,canHandle} from '../src/core/possession.js';
import {foul,sanction,advantage} from '../src/core/rules.js';
import {airStrike} from '../src/core/aerial.js';
import {createReplay} from '../src/view/replay.js';
import {Room} from '../server/worker.js';
function live(){
 const s=createState({match:true});
 for(let i=0;i<150&&s.match.restart;i++)step(s);
 assert.equal(s.match.phase,'live');return s;
}
function held(){
 const s=live();s.ball.z=26;s.match.last=17;assert.ok(collect(s,s.homeKeeper));step(s);return s;
}
test('shape and identity survive restarts and invalid saved input falls back',()=>{
 const s=live();applySquad(s,[31,32,33,34],false,'2-2');restart(s,'kickoff',true,0,0);
 assert.deepEqual(s.players.map(p=>p.role),['ST','ST','DF','DF']);
 assert.equal(s.players[0].identity,31);applySquad(s,[31,31,32,33],false,'constructor');
 assert.equal(s.players[0].identity,7);assert.equal(s.players[1].role,'LM');
});
test('a runner receives a target in space for W and near the feet for S',()=>{
 const s=live();Object.assign(s.players[1],{x:0,z:-9,vz:-2});
 Object.assign(s,{action:'pass',kickAim:Math.PI,charge:.48});
 const short=aimedKick(s);s.action='through';const long=aimedKick(s);
 assert.ok(Math.abs(short.z+9)<1&&short.z-long.z>5&&long.speed>short.speed);
});
test('keeper can roll, throw and punt after releasing catch input',()=>{
 for(const action of ['pass','cross','shoot']){
  const s=held();step(s,{action});assert.equal(s.hold,null);
  assert.ok(s.ball.vz<0);assert.equal(s.ball.vy>0,action!=='pass');
 }
});
test('backpass and voluntary drop disallow another hand catch',()=>{
 const s=held();step(s,{action:'through'});assert.equal(s.hold.hands,false);
 assert.equal(canHandle(s,s.homeKeeper),false);
 trackPass(s,s.players[1],s.homeKeeper);assert.equal(collect(s,s.homeKeeper),false);
});
test('keeper hand timer awards corner at eight seconds',()=>{
 const s=held();for(let i=1;i<479;i++)step(s);assert.ok(s.hold);step(s);
 assert.equal(s.match.restart.kind,'corner');assert.equal(s.match.restart.away,true);
});
test('second caution at box boundary awards penalty and removes defender',()=>{
 const s=live(),q=s.players[0],v=s.rivals[0];Object.assign(v,{x:10,z:17});
 sanction(s,q,'yellow');foul(s,q,v,'yellow',false);
 assert.ok(s.match.stats[q.id].red);assert.equal(s.players.length,3);
 assert.notEqual(s.activeId,q.id);assert.equal(s.match.restart.kind,'penalty');
 for(let i=0;i<200;i++)step(s);assert.ok(Number.isFinite(s.ball.z));
});
test('loss of advantage brings ball back to foul spot',()=>{
 const s=live(),q=s.rivals[1],v=s.players[0];v.x=5;foul(s,q,v,null,true);
 s.counter=true;advantage(s);assert.equal(s.match.restart.kind,'freeKick');assert.equal(s.ball.x,5);
});
test('dead ball allowance granted once',()=>{
 const s=live(),m=s.match;m.remaining=30;restart(s,'freeKick',false,0,0);
 for(let i=0;i<115;i++)step(s);
 assert.ok(m.debt>0);m.remaining=0;step(s);assert.ok(m.added>0);
 for(let i=0;i<300&&m.phase==='live';i++)step(s);assert.equal(m.phase,'break');
});
test('height, orientation and movement select a strike',()=>{
 const p={id:10,x:0,z:0,yaw:0,vx:0,vz:0,jump:.3,leap:15},b={x:.1,z:0,y:2,vy:-1};
 assert.equal(airStrike(p,b),'header');b.y=1.3;assert.equal(airStrike(p,b),'overhead');
 p.yaw=Math.PI;p.vz=-6;b.x=.6;assert.equal(airStrike(p,b),'diving');b.y=.9;assert.equal(airStrike(p,b),'volley');
});
test('offline replay wraps at 180 samples without mutating live frames',()=>{
 const r=createReplay(),s=live();for(let i=0;i<400;i++){s.tick=i;s.ball.x=i;r.record(s);}
 r.begin();assert.equal(r.frame().ball.x,40);r.advance(4);assert.equal(r.frame(),null);
 r.clear();s.duel=true;for(let i=0;i<100;i++)r.record(s);r.begin();assert.equal(r.playing,false);
});
test('two Room clients share frames, handle keeper drop and reconnect',()=>{
 const room=new Room();
 class Peer extends EventTarget{
  send(data){this.last=JSON.parse(data);}
  close(){this.dispatchEvent(new Event('close'));}
  input(msg){this.dispatchEvent(new MessageEvent('message',{data:JSON.stringify(msg)}));}
  constructor(side,resume=false){
   super();room.listen(this);this.input({type:'join',token:(side?'a':'b').repeat(36),create:!side,resume,shape:side?'3-1':'2-2',presentation:1});
  }
 }
 try{
  const a=new Peer(0),b=new Peer(1);room.advance(160);
  const s=room.game;assert.equal(s.rivals[1].role,'DF');assert.equal(s.players[1].role,'ST');
  s.ball.z=-26;assert.ok(collect(s,s.keeper));room.advance(1);
  b.input({type:'keys',keys:{action:'through'}});room.advance(1);room.frame();
  assert.deepEqual(a.last,b.last);assert.equal(a.last.state.hold.hands,false);
  b.close();assert.ok(a.last.paused);assert.equal(room.timer,null);
  const c=new Peer(1,true);assert.deepEqual(a.last,c.last);assert.equal(c.last.state.tick,s.tick);
 }finally{room.end();}
});
test('illegal hand contact on backpass gives indirect kick, never a penalty',()=>{
 const s=live();Object.assign(s.ball,{x:0,z:26,y:.9});trackPass(s,s.players[2],s.homeKeeper);
 s.match.pass=null;
 assert.equal(collect(s,s.homeKeeper),false);assert.equal(s.match.restart.kind,'indirect');
 assert.equal(s.match.restart.away,true);
});
test('W advances a defending keeper and releasing eventually restores the line',()=>{
 const s=live();s.duel=true;s.remoteId=17;
 const initial=s.keeper.z;
 for(let i=0;i<20;i++)step(s,{},1/60,{rush:true});
 assert.ok(s.keeper.z>initial+1);
 for(let i=0;i<110;i++)step(s,{},1/60,{});
 assert.ok(Math.abs(s.keeper.z-initial)<.2);
});
test('after drop the keeper can sprint and play through to a runner',()=>{
 const s=held();step(s,{action:'through'});step(s,{sprint:true,z:-1});
 assert.ok(s.homeKeeper.vz<-6);step(s,{action:'through',modifier:'lob'});
 assert.equal(s.meet.kind,'lob');assert.ok(s.ball.vy>0);
});
