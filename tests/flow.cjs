// Run from the repo root with Node 24 + Playwright. Optional CHROMIUM and THREE_DIR for offline execution.
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const {env,sql}=(await import('./support/sqlite.js')).setup();
 const worker=(await import('../server/worker.js')).default;
 const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:960,height:620}});
 const cdp=await p.context().newCDPSession(p);
 const errors=[];
 p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,180))});
 const host='https://sghs10304.github.io';
 const dir=process.env.OUTPUT||'output';fs.mkdirSync(dir,{recursive:true});
 const shot=name=>p.screenshot({path:dir+'/'+name+'.jpg',quality:85,timeout:90000});
 let offline=false;
 await p.route('**/*',async r=>{
  const req=r.request(),url=new URL(req.url()),file=url.pathname;
  if(url.hostname==='cdn.jsdelivr.net'){
   if(!process.env.THREE_DIR)return r.continue();
   return r.fulfill({path:process.env.THREE_DIR+'/'+file.split('/').pop(),contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'}});
  }
  if(file.startsWith('/api/')){
   if(offline)return r.abort();
   const response=await worker.fetch(new Request(req.url(),{method:req.method(),headers:{...req.headers(),origin:host},body:req.postData()}),env);
   console.log(file,response.status);
   return r.fulfill({status:response.status,body:await response.text(),headers:Object.fromEntries(response.headers)});
  }
  if(url.origin!==host)return r.abort();
  if(file==='/src/main.js')return r.fulfill({contentType:'text/javascript',body:fs.readFileSync('.'+file,'utf8')+'\nwindow.sim=()=>state;window.paint=render;window.go=()=>manual=false;window.playMatch=()=>{const read=controls.read;controls.read=()=>{  const s=state,p=activePlayer(s);  return s.match.restart?.manual?(s.match.restart.ready&&s.charge<.5?{action:"pass"}:{}):s.hold&&!s.counter?(s.hold.armed?{action:"pass"}:{}):s.counter?{press:true,jockey:true}:p.z<-12&&s.charge<.69?{action:"shoot",x:1,z:-1}:{z:-1,x:s.action?1:0,sprint:true};  };try{for(let i=0;i<32000&&state.match.phase!=="finished";i++)update(STEP);}finally{controls.read=read;}render(.1);return [state.match.phase,state.tick,state.score,state.awayScore];};'});
  return r.fulfill({path:file==='/'?'index.html':'.'+file});
 });
 const click=id=>p.evaluate(s=>document.querySelector(s).click(),id);
 async function boot(){
  await p.goto(host+'/');await p.waitForSelector('#start-btn:enabled');
  await p.evaluate(()=>advanceTime(1));
  await p.waitForFunction(()=>!document.getElementById('club-state').textContent.includes('연결 중'));
 }
 await boot();
 console.log(await p.textContent('#club-state'));await shot('menu');
 await click('#club-btn');await shot('club');await click('[data-edit=info]');
 await p.fill('[data-property=name]','별빛 FC');await click('[data-do=save]');
 await p.waitForSelector('#club-editor',{state:'hidden'});await click('#club-close');await boot();
 assert.equal(await p.textContent('#club-btn strong'),'별빛 FC');
 await p.evaluate(()=>{document.querySelector('#start-btn').click();advanceTime(3500)});
 await p.keyboard.down('ArrowUp');await p.keyboard.down('e');
 await p.evaluate(()=>advanceTime(1250));await p.keyboard.up('e');await p.keyboard.up('ArrowUp');
 console.log('match',await p.evaluate(()=>[sim().match.phase,sim().tick,sim().homeKeeper.identity,JSON.parse(render_game_to_text()).graphics]));
 await shot('match');
 await p.keyboard.press('Escape');
 assert.equal(await p.evaluate(()=>{const a=sim().tick;advanceTime(700);return a===sim().tick&&document.querySelector('#pause-menu').open}),true);
 await click('#resume-game');
 console.log('Frame sample',await p.evaluate(async()=>{
  go();const times=[];for(let i=0;i<41;i++)times.push(await new Promise(requestAnimationFrame));
  advanceTime(1);return {ms:(times.at(-1)-times[20])/20,fps:20000/(times.at(-1)-times[20]),...JSON.parse(render_game_to_text()).graphics,heap:performance.memory?.usedJSHeapSize};
 }));
 await p.evaluate(()=>{const s=sim();Object.assign(s.match,{phase:'live',restart:null,period:2,remaining:0,debt:0});s.score=2;s.awayScore=0;advanceTime(80);paint(1.1)});
 await shot('win');await p.evaluate(()=>paint(3.25));await shot('reveal');
 await p.keyboard.press('Enter');await p.evaluate(()=>paint(.1));
 await p.waitForSelector('#report:visible');await shot('result');console.log('XP',await p.textContent('#xp-result'));
 await click('#again');await p.evaluate(()=>advanceTime(2500));
 assert.notEqual(await p.evaluate(()=>sim().match.phase),'finished');
 await p.waitForFunction(()=>sim().match.phase==='live');
 // Accelerate only the fixture clock for the second match. The first one was rejected.
 assert.equal(sql.prepare('SELECT count(*) AS n FROM results').get().n,0);
 assert.equal(sql.prepare('UPDATE ai_ticket SET started=started-600000').run().changes,1);
 const full=await p.evaluate(()=>playMatch());console.log('full simulation',full);
 assert.equal(full[0],'finished');
 await p.evaluate(()=>paint(6));
 await p.waitForFunction(()=>document.querySelector('#xp-result progress'));
 const earned=40+(full[2]>full[3]?30:0)+Math.min(3,full[2])*5+(full[3]===0?10:0);
 assert.equal(sql.prepare('SELECT xp FROM accounts').get().xp,earned);
 await p.waitForTimeout(1200);await shot('history-result');
 await click('#result-home');await click('#club-btn');await click('[data-page=records]');
 assert.equal(await p.locator('#recent-games li').count(),1);
 await shot('records');await click('#club-close');
 await p.evaluate(()=>{document.querySelector('#free').click();advanceTime(500)});
 await click('#pause-game');await click('#quit-game');
 await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:3});
 await p.setViewportSize({width:390,height:844});await p.evaluate(()=>advanceTime(10));await click('#club-btn');await shot('mobile');
 await click('#club-close');offline=true;await boot();
 assert.match(await p.textContent('#club-state'),/오프라인/);
 await p.evaluate(()=>{document.querySelector('#start-btn').click();advanceTime(2900)});
 await shot('mobile-match');
 assert.ok(await p.isVisible('.touch-controls'));
 await click('#pause-game');await click('#quit-game');await click('#club-btn');
 await click('[data-edit=info]');await p.fill('[data-property=name]','다시 FC');await click('[data-do=save]');
 await p.waitForSelector('#club-editor',{state:'hidden'});await click('#club-close');
 offline=false;await boot();assert.equal(await p.textContent('#club-btn strong'),'다시 FC');
 await p.evaluate(()=>{document.querySelector('#free').click();advanceTime(400)});
 assert.deepEqual(await p.evaluate(()=>[document.querySelector('#game').clientWidth,document.querySelector('#game').clientHeight]),[390,844]);
 assert.deepEqual(errors,[]);console.log('flow OK');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
