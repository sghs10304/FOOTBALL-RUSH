import test from 'node:test';
import assert from 'node:assert/strict';
import {createState} from '../src/core/simulation.js';
import {radarPoint,tagged} from '../src/view/hud.js';

test('radar matches the broadcast view: attack is right, positive x is down',()=>{
 assert.deepEqual(radarPoint(0,0,168,102),[84,51]);
 assert(radarPoint(0,-28,168,102)[0]>160);
 assert(radarPoint(17,0,168,102)[1]>96);
});
test('name tags follow the controlled player and an opposing ball carrier',()=>{
 const s=createState({match:true});s.activeId=7;s.ball.ownerId=17;
 assert.deepEqual(tagged(s).map(p=>p?.id),[7,17]);
 s.ball.ownerId=10;assert.equal(tagged(s)[1],undefined);
});
