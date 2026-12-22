import test from 'node:test';
import assert from 'node:assert/strict';
import {setup} from './support/sqlite.js';
import worker,{Room} from '../server/worker.js';
import {origin} from '../server/api.js';
import {finishOnline,levelFor,next,award} from '../server/results.js';


test('anonymous session import, isolation, optimistic revisions and invalid design rejection',async()=>{
 const {post}=setup();
 const a=await post('session',null,{squad:[31,32,33,34],shape:'3-1',xp:5000}),b=await post('session');
 assert.equal(a.xp,0);assert.equal(a.level,1);assert.notEqual(a.id,b.id);
 assert.equal((await post('session',a.token)).id,a.id);
 const body={club:{...a.club,name:'달빛 FC'},shape:a.shape,squad:a.squad,revision:0,id:b.id,xp:1000};
 const saved=await post('save',a.token,body);
 assert.equal(saved.revision,1);assert.equal(saved.club.name,'달빛 FC');assert.equal(saved.xp,0);
 assert.equal((await post('save',a.token,body)).revision,1);
 assert.equal((await post('me',b.token)).club.name,b.club.name);
 await post('save',a.token,{...body,shape:'1-3'},409);
 await post('save',a.token,{...body,club:{...a.club,name:'<script>'}},400);
 await post('save',a.token,{...body,squad:[7,7,7,7]},400);
 await post('save',a.token,{...body,shape:'constructor'},400);
 await post('me','unknown',{},401);
});
test('session secret is hashed, rotates after one day and expires',async()=>{
 const {post,sql}=setup();const a=await post('session');
 assert.notEqual(sql.prepare('SELECT hash FROM sessions').get().hash,a.token);
 sql.exec('UPDATE sessions SET created=0');
 const b=await post('session',a.token);
 assert.notEqual(b.token,a.token);assert.equal(b.id,a.id);
 sql.exec('UPDATE sessions SET expires=0');await post('me',b.token,{},401);
});
test('origin, unconfigured providers, quotas and absent backend are handled',async()=>{
 const {post,env}=setup();
 const forbidden=await worker.fetch(new Request('https://local/api/me'),env);
 assert.equal(forbidden.status,403);
 const request=new Request('https://local/api/session',{method:'POST',headers:{Origin:origin}});
 assert.equal((await worker.fetch(request,{})).status,503);
 const a=await post('session');
 await post('google',a.token,{mode:'link'},503);await post('email',a.token,{},503);
 for(let i=1;i<20;i++)await post('session');
 await post('session',null,{},429);
});
test('email transport with a captured test code checks one-time proof, conflict and recovery',async t=>{
 const {post,env}=setup();env.RESEND_API_KEY=crypto.randomUUID();env.MAIL_FROM='Test <test@example.invalid>';
 let code;
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  assert.equal(url,'https://api.resend.com/emails');
  code=JSON.parse(options.body).text.match(/[0-9]{8}/)[0];
  return new Response('{}');
 });
 const a=await post('session'),b=await post('session');
 const email='a@example.invalid';
 await post('email',a.token,{email,mode:'link'});
 await post('verify',a.token,{email,code:'bad'},400);
 const link=await post('verify',a.token,{email,code});
 assert.equal(link.id,a.id);assert.deepEqual(link.linked,['email']);
 await post('me',a.token,{},401);await post('verify',link.token,{email,code},400);
 await post('email',b.token,{email,mode:'link'});
 await post('verify',b.token,{email,code},409);
 await post('email',b.token,{email,mode:'recover'});
 const recovered=await post('verify',b.token,{email,code});
 assert.equal(recovered.id,a.id);assert.notEqual(recovered.token,b.token);
});
test('Google state and exchange are single-use and bound to the initiating account',async t=>{
 const {post,env}=setup();env.GOOGLE_CLIENT_ID=crypto.randomUUID();env.GOOGLE_CLIENT_SECRET=crypto.randomUUID();
 t.mock.method(globalThis,'fetch',async(url,opts)=>{
  if(url==='https://oauth2.googleapis.com/token'){
   assert.ok(opts.body.get('code_verifier'));return Response.json({access_token:'local'});
  }
  assert.equal(url,'https://openidconnect.googleapis.com/v1/userinfo');return Response.json({sub:'test-subject'});
 });
 const a=await post('session'),b=await post('session');
 const {url}=await post('google',a.token,{mode:'link'});
 const auth=new URL(url).searchParams;
 assert.ok(auth.get('code_challenge'));assert.equal(auth.get('code_challenge_method'),'S256');
 const callback=new Request(auth.get('redirect_uri')+'?state='+auth.get('state')+'&code=local');
 const location=(await worker.fetch(callback,env)).headers.get('location');
 const code=location.split('#club=')[1];
 assert.ok(code);assert.match((await worker.fetch(callback,env)).headers.get('location'),/clubError/);
 await post('exchange',b.token,{code},400);
 const link=await post('exchange',a.token,{code});
 assert.equal(link.id,a.id);assert.deepEqual(link.linked,['google']);
 await post('exchange',link.token,{code},400);
});
test('AI ticket cannot be borrowed, accelerated, replayed, or credited as online',async()=>{
 const {sql,post}=setup();
 const a=await post('session'),b=await post('session');
 const {matchId}=await post('start',a.token),result={matchId,gf:4,ga:0,ticks:10800,xp:999,mode:'online'};
 await post('finish',a.token,result,409);
 sql.exec('UPDATE ai_ticket SET started=started-190000');
 await post('finish',b.token,result,409);
 await post('finish',a.token,{...result,gf:31},409);
 await post('finish',a.token,{...result,ticks:99},409);
 const saved=await post('finish',a.token,result);
 assert.equal(saved.xp,95);assert.equal(saved.earned,95);assert.equal(saved.history.ai.played,1);
 assert.equal(saved.history.online.played,0);
 const replay=await post('finish',a.token,result);
 assert.equal(replay.earned,0);assert.equal(replay.xp,95);assert.ok(replay.duplicate);
 await post('finish',a.token,{...result,gf:9},409);
});
test('transactional online ledger and records track both teams, streak and lifetime best',async()=>{
 const {env,post}=setup();
 const a=await post('session'),b=await post('session');
 const job={owners:[a.id,b.id],score:[3,0],id:crypto.randomUUID(),at:Date.now()};
 await finishOnline(env.DB,job);await finishOnline(env.DB,job);
 await finishOnline(env.DB,{...job,id:crypto.randomUUID(),score:[2,1],at:job.at+1});
 await finishOnline(env.DB,{...job,id:crypto.randomUUID(),score:[0,1],at:job.at+2});
 const p=await post('me',a.token),stats=p.history.online;
 assert.equal(p.xp,115+100+60);assert.equal(p.level,2);assert.equal(p.highestLevel,2);
 assert.equal(stats.played,3);assert.equal(stats.best,2);assert.equal(stats.streak,0);
 assert.equal(stats.gf,5);assert.equal(stats.ga,2);assert.equal(stats.clean,1);assert.equal(stats.recent[0].gf,0);
 assert.equal((await post('me',b.token)).history.online.wins,1);
 await assert.rejects(finishOnline(env.DB,{...job,id:crypto.randomUUID(),owners:[a.id,'not-an-account']}));
 assert.equal((await post('me',a.token)).xp,p.xp);
});
test('XP curve and level cap include all 99 promotions',()=>{
 assert.equal(award('ai',4,0),95);assert.equal(award('online',3,0),115);
 let xp=0;
 for(let l=1;l<100;l++){
  assert.equal(levelFor(xp).level,l);
  assert.equal(next(l),Math.round((200+50*(l-1)+3*(l-1)**2)/10)*10);
  xp+=next(l);
 }
 assert.equal(levelFor(xp+50000).level,100);
});
class Peer extends EventTarget{
 messages=[];
 send(msg){this.messages.push(JSON.parse(msg));if('side' in this.messages.at(-1))this.complete();}
 close(reason){this.complete();this.reason=reason;this.dispatchEvent(new Event('close'));}
 input(value){this.dispatchEvent(new MessageEvent('message',{data:JSON.stringify(value)}));}
 async join(room,session,create){
  room.listen(this);
  await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error('join timed out')),3000);
   this.complete=()=>{clearTimeout(timer);resolve();};
   this.input({type:'join',token:crypto.randomUUID(),session,create,club:{name:'Forged'},shape:'1-3'});
  });
 }
}
test('Room validates owners, transmits saved clubs and credits only server score after retry',async()=>{
 const {env,post,sql}=setup();
 const store=new Map(),ctx={waitUntil(){},storage:{
  put:(k,v)=>store.set(k,v),delete:k=>store.delete(k),list:()=>store,setAlarm(){},
 }};
 const a=await post('session'),b=await post('session'),room=new Room(ctx,env);
 const host=new Peer(),peer=new Peer(),bad=new Peer();
 try{
  await host.join(room,a.token,true);await bad.join(room,a.token,false);assert.equal(bad.reason,4006);
  await peer.join(room,b.token,false);room.stop();
  const meta=host.messages.find(m=>m.clubs);
  assert.equal(meta.clubs[0].name,a.club.name);assert.equal(meta.ranked,true);
  assert.equal(room.seats[0].shape,'1-2-1');assert.doesNotMatch(JSON.stringify(peer.messages),new RegExp(a.token));
  host.input({type:'finish',score:50});assert.equal(room.game.score,0);
  room.game.score=2;room.game.match.phase='finished';
  const batch=env.DB.batch;
  env.DB.batch=async()=>{throw Error('unavailable');};
  room.frame();await room.outcome;assert.equal(store.size,1);
  env.DB.batch=batch;await room.alarm();assert.equal(store.size,0);
  room.frame();assert.equal((await post('me',a.token)).xp,110);
  assert.equal((await post('me',b.token)).xp,60);
  assert.equal(sql.prepare('SELECT count(*) n FROM results').get().n,2);
  assert.equal(peer.messages.at(-1).earned,60);
  room.reset();room.game.match.phase='finished';room.game.match.forfeit=7;room.frame();
  assert.equal((await post('me',a.token)).xp,110);
 }finally{room.end();}
});
test('late Durable Object commits reconstruct winning streaks in match order',async()=>{
 const {env,post}=setup();
 const a=await post('session'),b=await post('session');
 for(const [at,score] of [[1,[2,1]],[3,[3,1]],[4,[4,1]],[2,[0,1]]]){
  await finishOnline(env.DB,{owners:[a.id,b.id],id:crypto.randomUUID(),score,at});
 }
 const {streak,best}= (await post('me',a.token)).history.online;
 assert.equal(streak,2);assert.equal(best,2);
 assert.equal((await post('me',b.token)).history.online.streak,0);
});
test('streamed JSON and declared request bodies have a byte limit',async()=>{
 const {post}=setup();
 await post('session',null,{junk:'가'.repeat(6000)},413);
});
test('D1 trigger and JS progression agree at every level boundary',async()=>{
 const {env,sql,post}=setup();
 const a=await post('session'),b=await post('session');
 const set=sql.prepare('UPDATE accounts SET xp=? WHERE id=?');
 const read=sql.prepare('SELECT highest,xp FROM accounts WHERE id=?');
 let threshold=0;
 for(let level=1;level<=99;level++){
  threshold+=next(level);
  set.run(threshold-115,a.id);
  await finishOnline(env.DB,{owners:[a.id,b.id],id:crypto.randomUUID(),score:[3,0],at:level});
  const {highest,xp}=read.get(a.id);
  assert.equal(xp,threshold);assert.equal(highest,level+1);assert.equal(highest,levelFor(xp).level);
 }
 const p=await post('me',a.token);
 assert.equal(p.level,100);assert.equal(p.highestLevel,100);assert.equal(p.needed,0);
 assert.equal(p.history.online.recent.length,12);
});
test('new AI ticket invalidates the previous one and rolling daily limit resets',async()=>{
 const {sql,post}=setup();
 const a=await post('session'),old=await post('start',a.token);
 const age=()=>sql.exec('UPDATE ai_ticket SET started=started-190000');
 const score={gf:1,ga:0,ticks:10800};
 for(let i=0;i<30;i++){
  const ticket=await post('start',a.token);age();
  if(i===0)await post('finish',a.token,{...old,...score},409);
  await post('finish',a.token,{...ticket,...score});
 }
 const ticket=await post('start',a.token);age();
 await post('finish',a.token,{...ticket,...score},409);
 sql.exec('UPDATE results SET at=at-86500000');
 const last=await post('finish',a.token,{...ticket,...score});
 assert.equal(last.history.ai.played,31);
});
