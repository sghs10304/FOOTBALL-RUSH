import test from 'node:test';
import assert from 'node:assert/strict';
import {createState} from '../src/core/simulation.js';
import {capture,blend} from '../src/view/interpolate.js';

test('rendering blends between fixed steps without touching the simulation',()=>{
 const s=createState({match:true});
 const p=s.players[0],before=capture(s);
 const x=p.x;p.x+=.1;p.yaw=-Math.PI+.1;before.players[0].yaw=Math.PI-.1;s.ball.y+=1;
 const out=blend(before,s,.5);
 assert(Math.abs(out.players[0].x-(x+.05))<1e-9);
 assert(Math.abs(Math.abs(out.players[0].yaw)-Math.PI)<1e-9);
 assert(Math.abs(out.ball.y-(s.ball.y-.5))<1e-9);
 assert.equal(p.x,x+.1);assert.equal(out.match,s.match);
});
test('teleports such as restarts snap instead of sliding',()=>{
 const s=createState({match:true});
 const before=capture(s);s.players[0].x+=9;
 assert.equal(blend(before,s,.5).players[0].x,s.players[0].x);
});
