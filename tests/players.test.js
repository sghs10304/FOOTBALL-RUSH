import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {additions,newKeeperIds} from '../src/players.js';
import {fits,sculptFace} from '../src/playerHeads.js';
import {cards,profile,portrait} from '../src/cards.js';
import {applySquad,assignKeepers,lineup} from '../src/core/roster.js';
import {createState} from '../src/core/simulation.js';
import {ability} from '../src/core/ratings.js';
import {packet,unpackFrame} from '../src/core/wire.js';

test('all supplied faces have unique contours, portraits, atlases and celebrations',()=>{
 const art=new Set(),geometry=new Set();
 assert.equal(additions.length,15);
 for(const field of ['english','id','celebration'])assert.equal(new Set(additions.map(p=>p[field])).size,15);
 for(const p of additions){
  const {id}=p;
  assert.equal(cards[id].model,id);
  assert.equal(cards[id].height,p.heightCm);
  assert.equal(cards[id].foot,p.stats[6]);
  assert.equal(cards[id].celebration,p.celebration);
  assert.equal(cards[id].rating,ability({identity:id}).rating);
  for(const path of [cards[id].portrait,portrait(id,17)]){
   const bytes=readFileSync(path);
   assert.equal(bytes.toString('ascii',8,12),'WEBP');
   assert.ok(bytes.length>1024);
  }
  const svg=readFileSync('art/faces/head-'+id+'.svg','utf8');
  assert.ok(Buffer.from(svg.match(/base64,([^"]+)/)[1],'base64').length>1024);
  art.add(svg);
  assert.ok(fits[id]);
  const shape=[];
  for(let y=0;y<=20;y++){
   const t=y/20;
   for(let i=0;i<=24;i++){
    const xyz=sculptFace(id,i/24,t);
    assert.ok(xyz.every(Number.isFinite));
    assert.ok(xyz[1]>1.5&&xyz[1]<1.85);
    shape.push(...xyz);
   }
   const a=sculptFace(id,0,t),b=sculptFace(id,1,t);
   assert.ok(a.every((n,i)=>Math.abs(n-b[i])<1e-6));
  }
  geometry.add(shape.join(','));
 }
 assert.equal(art.size,15);assert.equal(geometry.size,15);
});

test('all fifteen identities survive match snapshots and automated keeper assignments',()=>{
 const field=additions.filter(p=>!p.keeper).map(p=>p.id),seen=new Set();
 for(let seed=0;seed<3;seed++){
  const s=createState({match:true});
  const ids=field.slice(seed*4,seed*4+4);
  applySquad(s,ids);assignKeepers(s,seed);
  const frame=unpackFrame(JSON.parse(packet(s)).state);
  assert.deepEqual(frame.players.map(p=>p.identity),ids);
  assert.notEqual(frame.homeKeeper.identity,frame.keeper.identity);
  for(const k of [frame.homeKeeper,frame.keeper]){
   assert.ok(newKeeperIds.includes(k.identity));
   assert.equal(profile(k).position,'GK');
   assert.deepEqual(lineup([k.identity,7,10,4]),[7,10,11,4]);
   seen.add(k.identity);
  }
  s.match.phase="finished";
  const result=unpackFrame(JSON.parse(packet(s)).state);
  for(const p of [...frame.players,frame.homeKeeper,frame.keeper]){
   assert.equal(profile(result.match.stats[p.id]).id,p.identity);
  }
 }
 assert.equal(seen.size,3);
});
