// All calls originate from the Worker or the authoritative Room.
export const stmt=(db,sql,...params)=>db.prepare(sql).bind(...params);
export const next=l=>10*Math.round((200+50*(l-1)+3*(l-1)**2)/10);
export function levelFor(xp){
 let level=1,progress=xp;
 while(level<100&&progress>=next(level)){progress-=next(level);level++;}
 return {level,progress:level===100?0:progress,needed:level===100?0:next(level)};
}
export function award(mode,gf,ga){
 return (mode==='ai'?40:60)+(gf>ga?30:0)+5*Math.min(3,gf)+(ga===0?10:0);
}
export async function profile(env,id){
 const db=env.DB;
 const [account,links,records,...recent]=await db.batch([
  stmt(db,'SELECT * FROM accounts WHERE id=?',id),
  stmt(db,'SELECT provider FROM identities WHERE owner=?',id),
  stmt(db,'SELECT * FROM records WHERE owner=?',id),
  ...['ai','online'].map(mode=>stmt(db,'SELECT id,gf,ga,xp,at FROM results WHERE owner=? AND mode=? ORDER BY at DESC,rowid DESC LIMIT 12',id,mode))
 ]);
 const row=account.results[0],history={};
 for(const [i,mode] of ['ai','online'].entries()){
  const r=records.results.find(x=>x.mode===mode);
  const {played=0,wins=0,draws=0,losses=0,gf=0,ga=0,clean=0,streak=0,best=0}=r||{};
  history[mode]={played,wins,draws,losses,gf,ga,clean,streak,best,recent:recent[i].results,
   winRate:played?wins/played:0,goalsPerMatch:played?gf/played:0};
 }
 return {id,createdAt:row.created,club:JSON.parse(row.club),squad:JSON.parse(row.squad),shape:row.shape,
  revision:row.revision,xp:row.xp,...levelFor(row.xp),highestLevel:row.highest,
  linked:links.results.map(l=>l.provider),history,
  providers:{google:!!(env.GOOGLE_CLIENT_ID&&env.GOOGLE_CLIENT_SECRET),email:!!(env.RESEND_API_KEY&&env.MAIL_FROM)}};
}
export async function startAI(db,owner,now){
 const matchId=crypto.randomUUID();
 await stmt(db,'INSERT OR REPLACE INTO ai_ticket(owner,id,started) VALUES(?,?,?)',owner,matchId,now).run();
 return {matchId};
}
export async function finishAI(db,owner,{matchId,gf,ga,ticks},now){
 if(typeof matchId!=='string'||matchId.length!==36||![gf,ga,ticks].every(Number.isSafeInteger)
  ||Math.min(gf,ga)<0||gf+ga>30||ticks<10800||ticks>432000||gf===ga)return null;
 const earned=award('ai',gf,ga);
 // A single live ticket per account, actual elapsed time, tick budget and daily cap.
 // State is untrusted even with these limits. Never promote client results to online.
 const minimum=Math.max(175000,Math.floor(ticks*1000/60)-6000);
 const [insert,proof]=await db.batch([
  stmt(db,`INSERT OR IGNORE INTO results(owner,id,mode,gf,ga,xp,at)
   SELECT owner,id,'ai',?,?,?,? FROM ai_ticket WHERE owner=? AND id=? AND started BETWEEN ? AND ?
    AND (SELECT count(*) FROM results WHERE owner=? AND mode='ai' AND at>?)<30`,
    gf,ga,earned,now,owner,matchId,now-7200000,now-minimum,owner,now-86400000),
  stmt(db,"SELECT xp FROM results WHERE owner=? AND id=? AND mode='ai' AND gf=? AND ga=?",owner,matchId,gf,ga),
  stmt(db,'DELETE FROM ai_ticket WHERE owner=? AND id=? AND EXISTS(SELECT 1 FROM results WHERE owner=? AND id=?)',owner,matchId,owner,matchId)
 ]);
 if(!proof.results.length)return null;
 return {earned:insert.meta.changes?earned:0,duplicate:!insert.meta.changes};
}
export async function finishOnline(db,job){
 const {owners,id,score,at}=job;
 const statements=[],earned=[0,0];
 for(const [i,owner] of owners.entries()){
  if(!owner)continue;
  const gf=score[i],ga=score[1-i];
  earned[i]=award('online',gf,ga);
  statements.push(stmt(db,`INSERT OR IGNORE INTO results(owner,id,mode,gf,ga,xp,at)
   VALUES(?,?,'online',?,?,?,?)`,owner,id,gf,ga,earned[i],at));
 }
 if(statements.length)await db.batch(statements);
 return earned;
}
