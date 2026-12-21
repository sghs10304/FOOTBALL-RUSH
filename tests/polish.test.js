import test from 'node:test';
import assert from 'node:assert/strict';
import {createState,step} from '../src/core/simulation.js';
import {restart} from '../src/core/match.js';
import {move} from '../src/core/movement.js';
import {createReplay} from '../src/view/replay.js';
import {holdWall,releaseWall,wallHit} from '../src/core/wall.js';
import {reverseField} from '../src/core/duel.js';
import {stagePlayer} from '../src/view/stoppage.js';
const game=()=>createState({match:true});
function run(p,seconds,sprint,close=false){
 for(let i=0;i<seconds*60;i++){p.z=0;move(p,0,-1,sprint,1/60,close);}
}
test('long sprint fades smoothly and tracking back recovers energy',()=>{
 const p=game().players[0];run(p,6,true);assert.ok(p.stamina>52);
 const top=-p.vz;run(p,19,true);assert.ok(p.sprinting&&-p.vz>top*.84);
 const low=p.stamina;run(p,3,false);assert.ok(p.stamina>low+23&&-p.vz>5.7);
 run(p,1,true);assert.ok(-p.vz>top*.94);
});
test('close control restores energy, exhaustion never disables sprint',()=>{
 const p=game().players[0];p.stamina=0;run(p,1,true);assert.ok(p.sprinting);
 run(p,2,false,true);assert.ok(p.stamina>16);
});
test('high endurance recovers more and accumulates less load',()=>{
 const [a,b]=game().players;a.identity=34;b.identity=10;
 for(const q of [a,b])run(q,6,true);assert.ok(a.load<b.load);
 for(const q of [a,b]){q.stamina=0;run(q,1,false);}
 assert.ok(a.stamina>b.stamina);
});
test('short restarts restore some energy, half time resets short-term fatigue',()=>{
 const s=game(),p=s.players[0];p.stamina=0;p.load=40;
 for(let i=0;i<40;i++)step(s);assert.ok(p.stamina>5&&p.stamina<30);
 Object.assign(s.match,{phase:'break',wait:.01});step(s);assert.equal(p.stamina,100);assert.equal(p.load,18);
});
test('defensive wall holds, jumps, blocks torso shots and clears after impact',()=>{
 const s=game();restart(s,'freeKick',false,0,-15);
 for(let i=0;i<115;i++)step(s);
 assert.equal(s.rivals.filter(q=>q.wallPose).length,2);
 const w=s.match.wall,a=w.spots[0];releaseWall(s,true);s.tick+=13;holdWall(s);
 assert.ok(s.rivals[0].jump>.3);
 const from={...a,y:1,z:a.z+.2};Object.assign(s.ball,{...a,y:1,z:a.z-.2,vz:-23});
 assert.ok(wallHit(s,from));assert.equal(s.match.wall,null);assert.ok(s.ball.vz>0);
});
test('mirrored wall lets a high shot pass and releases on a short pass',()=>{
 const s=game();restart(s,'freeKick',true,3,15);const x=s.match.wall.x;
 reverseField(s);assert.equal(s.match.wall.x,-x);reverseField(s);
 releaseWall(s,true);const a=s.match.wall.spots[0];Object.assign(s.ball,{...a,y:3});
 assert.equal(wallHit(s,{...a,y:3}),false);releaseWall(s,false);assert.ok(!s.match.wall);
});
test('skip advances one scene per press and does not award the goal twice',()=>{
 const r=createReplay(),s=game();s.match.phase='live';
 for(let i=0;i<80;i++){s.tick=i;r.record(s);}
 s.match.phase='goal';s.goalTimer=4;s.score=1;r.skip(s,1/60);assert.ok(r.playing);
 r.skip(s,1/60);assert.ok(!r.playing);step(s);assert.equal(s.score,1);assert.equal(s.match.phase,'restart');
});
test('stoppage coasting and end poses never move simulation players',()=>{
 const s=game(),p=s.players[0],m={};s.match.phase='live';p.vz=5;
 stagePlayer(m,p,s,.1,false);s.match.phase='finished';s.score=1;
 const z=p.z;assert.ok(stagePlayer(m,p,s,.2,false).z>z);
 assert.equal(stagePlayer(m,p,s,.4,false).result,1);assert.equal(p.z,z);
});
import {finishType} from '../src/core/simulation.js';
import {packet,unpackFrame} from '../src/core/wire.js';
test('shot context distinguishes the bounce, low power, balance and a requested chip',()=>{
 const s=game(),p=s.players[0],plan={aim:Math.PI};
 s.tick=21;s.ball.z=-18;s.ball.bounceAt=18;assert.equal(finishType(s,p,plan),'halfVolley');
 s.tick=32;assert.equal(finishType(s,p,plan),'low');
 p.stagger=.3;assert.equal(finishType(s,p,plan),'offBalance');
 s.modifier='chip';assert.equal(finishType(s,p,plan),'chip');
});
test('guest receives the same energy, load and wall placement after mirroring',()=>{
 const s=game();s.duel=true;s.remoteId=17;run(s.rivals[0],4,true);
 restart(s,'freeKick',true,4,15);
 const view=unpackFrame(JSON.parse(packet(s)).state);reverseField(view);
 assert.equal(view.match.wall.x,-4);
 assert.ok(Math.abs(view.players[0].stamina-s.rivals[0].stamina)<.001);
 assert.ok(view.players[0].load>0);assert.ok(view.rivals[0].wallPose);
});
test('AI shoots an attacking free kick and releases the wall',()=>{
 const s=game();restart(s,'freeKick',true,0,16);
 for(let i=0;i<112;i++)step(s);assert.equal(s.match.stats[17].shots,1);
 for(let i=0;i<30;i++)step(s);assert.ok(!s.match.wall);
});
test('online replay never consumes a local skip or changes goal time',()=>{
 const s=game();s.duel=true;s.match.phase='goal';s.goalTimer=3;
 const r=createReplay();r.skip(s,1/60);assert.equal(s.goalTimer,3);assert.equal(r.playing,false);
});
