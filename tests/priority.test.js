import test from 'node:test';
import assert from 'node:assert/strict';
import {createState,step} from '../src/core/simulation.js';
import {move} from '../src/core/movement.js';
import {feed} from '../src/core/match.js';

function live(){
 const s=createState({match:true});s.match.phase='live';s.match.restart=null;
 for(const p of [...s.players,...s.rivals]){p.x=-13;p.z=8;}
 return s;
}
function fire(s,ball){
 Object.assign(s.ball,{vx:0,vy:.3,spin:0,ownerId:null,controlled:false},ball);s.controlLock=9;
}
for(const [name,x,y] of [['post',3.66,.155],['crossbar',0,2.44]])test('a ball hitting the '+name+' rebounds into play',()=>{
 const s=live();s.keeper.x=-10;s.keeper.recovery=99;
 fire(s,{x,y,z:-27,vz:-30});
 for(let i=0;i<6;i++)step(s);
 assert.equal(s.match.phase,'live');assert(s.ball.vz>0);assert(s.ball.z>-28.2);assert.equal(s.score,0);
});

const runner=()=>({x:0,z:0,vx:0,vz:0,yaw:0,stamina:100,kick:0,touch:0});
const run=(p,x,z,n,sprint=true)=>{for(let i=0;i<n;i++)move(p,x,z,sprint,1/60);};
test('an exhausted runner does not flicker between sprint and jog',()=>{
 const p=runner();let flips=0,last;
 for(let i=0;i<900;i++){
  run(p,0,i%240<120?1:-1,1);
  if(i>300&&p.sprinting!==last&&last!==undefined)flips++;
  last=p.sprinting;
 }
 // Draining and recovering the reserve takes about two seconds per cycle.
 assert(flips<=12,'flips '+flips);
});
test('a right-angle turn keeps momentum and releasing coasts to a stop',()=>{
 let p=runner();run(p,0,1,90);let low=99;
 for(let i=0;i<40;i++){run(p,1,0,1);low=Math.min(low,Math.hypot(p.vx,p.vz));}
 assert(low>=7,'low '+low);assert(p.vx>8.4&&Math.abs(p.vz)<.3);
 p=runner();run(p,0,1,90);let ticks=0;
 while(Math.hypot(p.vx,p.vz)>.05&&ticks<90){run(p,0,0,1);ticks++;}
 assert(ticks>=24&&ticks<=36,'ticks '+ticks);
});

test('AI passes create a kick event for sound and keeper reaction',()=>{
 const s=live();s.tick=10;const [p,q]=s.rivals;
 feed(s,p,q);
 assert.equal(s.kickEvent.tick,10);assert.equal(s.kickEvent.id,p.id);assert.equal(s.kickEvent.pass,true);
});

for(const home of [false,true])test((home?'home':'away')+' keeper catches a soft shot and then distributes it',()=>{
 const s=live(),k=home?s.homeKeeper:s.keeper,dir=home?-1:1;
 s.counter=home;
 fire(s,{x:0,y:.6,z:k.z+dir*3,vz:-dir*11,vy:1.5});s.match.shotAt=0;s.tick=20;
 for(let i=0;i<40&&!k.hold;i++)step(s);
 assert(k.hold>0);assert.equal(s.ball.ownerId,k.id);assert.equal(s.counter,!home);assert.equal(s.match.stats[k.id].saves,1);
 for(let i=0;i<90&&k.hold;i++)step(s);
 assert(!k.hold);assert.equal(s.ball.ownerId,null);assert(s.ball.vz*dir>0);assert.equal(s.match.phase,'live');
 assert.equal(s.score+s.awayScore,0);
});
