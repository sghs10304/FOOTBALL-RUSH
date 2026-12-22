import {defaultClub,validateClub} from '../src/core/club.js';
import {lineup} from '../src/core/roster.js';
import {shapeKey} from '../src/core/shape.js';
import {profile,stmt,startAI,finishAI} from './results.js';

export const origin='https://sghs10304.github.io';
const site=origin+'/FOOTBALL-RUSH/';
const day=86400000;
const random=()=>crypto.randomUUID()+crypto.randomUUID();
const hex=bytes=>Array.from(new Uint8Array(bytes),byte=>byte.toString(16).padStart(2,'0')).join('');
const hash=async value=>hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)));
const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST, OPTIONS',
 'Access-Control-Allow-Headers':'Authorization, Content-Type','Cache-Control':'no-store',
 'Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'};
class Failure extends Error{
 constructor(status,message){super(message);this.status=status;}
}
function check(ok,status=400,message='요청 내용을 확인해 주세요.'){
 if(!ok)throw new Failure(status,message);
}
export async function limit(db,name,max,now,period=60000){
 const key=await hash(name);
 const quota=await stmt(db,`INSERT INTO quotas(key,hits,expires) VALUES(?,1,?)
  ON CONFLICT(key) DO UPDATE SET hits=CASE WHEN expires<=? THEN 1 ELSE hits+1 END,
  expires=CASE WHEN expires<=? THEN excluded.expires ELSE expires END RETURNING hits`,key,now+period,now,now).first();
 check(quota.hits<=max,429,'요청이 많아요. 잠시 후 다시 시도해 주세요.');
}
export async function identify(db,token,now=Date.now()){
 if(typeof token!=='string'||token.length!==72)return null;
 return stmt(db,'SELECT hash,owner,created FROM sessions WHERE hash=? AND expires>?',await hash(token),now).first();
}
async function issue(db,owner,now){
 const token=random();
 return {token,insert:stmt(db,'INSERT INTO sessions(hash,owner,created,expires) VALUES(?,?,?,?)',await hash(token),owner,now,now+30*day)};
}
async function guest(env,body,now){
 const owner=crypto.randomUUID();
 const auth=await issue(env.DB,owner,now);
 await env.DB.batch([
  stmt(env.DB,'INSERT INTO accounts(id,created,club,squad,shape) VALUES(?,?,?,?,?)',
   owner,now,JSON.stringify(defaultClub()),JSON.stringify(lineup(body.squad)),shapeKey(body.shape)),
  auth.insert
 ]);
 return {...await profile(env,owner),token:auth.token};
}
async function resume(env,session,token,now){
 if(now-session.created>=day){
  const auth=await issue(env.DB,session.owner,now);
  // Grace for concurrent tabs, bounded by the original expiry.
  await env.DB.batch([auth.insert,stmt(env.DB,'UPDATE sessions SET expires=min(expires,?) WHERE hash=?',now+60000,session.hash)]);
  token=auth.token;
 }
 return {...await profile(env,session.owner),token};
}
async function save(env,id,body){
 let club;
 try{club=validateClub(body.club);}catch(e){throw new Failure(400,e.message);}
 const {shape,squad,revision}=body;
 check(Number.isSafeInteger(revision)&&shape===shapeKey(shape)&&JSON.stringify(lineup(squad))===JSON.stringify(squad));
 const row=await stmt(env.DB,`UPDATE accounts SET club=?,squad=?,shape=?,revision=revision+1
   WHERE id=? AND revision=? RETURNING revision`,JSON.stringify(club),JSON.stringify(squad),shape,id,revision).first();
 if(!row){
  const old=await profile(env,id);
  if(old.revision===revision+1&&JSON.stringify(old.club)===JSON.stringify(club)
    &&JSON.stringify(old.squad)===JSON.stringify(squad)&&old.shape===shape)return old;
  throw new Failure(409,'구단이 다른 기기에서 변경됐어요. 최신 정보를 불러와 주세요.');
 }
 return profile(env,id);
}
async function remember(db,key,owner,mode,value,expiry){
 await stmt(db,'INSERT OR REPLACE INTO challenges(key,owner,mode,value,expires) VALUES(?,?,?,?,?)',
  key,owner,mode,value,expiry).run();
}
async function take(db,key,owner,now){
 const row=await stmt(db,'DELETE FROM challenges WHERE key=? AND (? IS NULL OR owner=?) AND expires>? RETURNING *',
  key,owner,owner,now).first();
 check(row,400,'인증이 만료됐거나 올바르지 않아요.');
 return row;
}
async function verified(env,session,provider,subject,mode,now){
 // Link only the current account. Recovery changes the session, never copies records or XP.
 const db=env.DB;
 if(mode==='link')await stmt(db,'INSERT OR IGNORE INTO identities VALUES(?,?,?)',provider,subject,session.owner).run();
 const found=await stmt(db,'SELECT owner FROM identities WHERE provider=? AND subject=?',provider,subject).first();
 check(found||mode==='link',404,'연동된 구단을 찾을 수 없어요.');
 check(mode==='recover'||found?.owner===session.owner,409,'이미 다른 구단 또는 로그인 수단과 연결되어 있어요.');
 const owner=found.owner,auth=await issue(db,owner,now);
 await db.batch([auth.insert,stmt(db,'DELETE FROM sessions WHERE hash=?',session.hash)]);
 return {...await profile(env,owner),token:auth.token};
}
async function email(env,session,body,verify,now){
 const db=env.DB,id=session.owner;
 check(env.RESEND_API_KEY&&env.MAIL_FROM,503,'이메일 연동 준비 중이에요.');
 const address=typeof body.email==='string'?body.email.trim().toLowerCase():'';
 check(address.length<=254&&/^[a-z0-9._+%-]+@[a-z0-9.-]+\.[a-z]{2,63}$/.test(address));
 const subject=await hash('email:'+address);
 const key=await hash('email:'+subject+':'+id);
 const digest=code=>hash([env.RESEND_API_KEY,key,code].join(':'));
 if(verify){
  await limit(db,'verify:'+key,7,now,600000);
  check(typeof body.code==='string'&&/^\d{8}$/.test(body.code));
  const record=await stmt(db,`DELETE FROM challenges WHERE key=? AND owner=? AND value=? AND expires>? RETURNING mode`,
   key,id,await digest(body.code),now).first();
  check(record,400,'코드가 맞지 않거나 만료됐어요.');
  return verified(env,session,'email',subject,record.mode,now);
 }
 check(['link','recover'].includes(body.mode));
 await limit(db,'mail:'+subject,3,now,900000);
 await limit(db,'mail-owner:'+id,4,now,900000);
 let n;
 do{n=crypto.getRandomValues(new Uint32Array(1))[0];}while(n>=4200000000);
 const code=String(n%100000000).padStart(8,'0');
 await remember(db,key,id,body.mode,await digest(code),now+600000);
 const response=await fetch('https://api.resend.com/emails',{method:'POST',
  headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json'},
  body:JSON.stringify({from:env.MAIL_FROM,to:[address],subject:'FOOTBALL RUSH 인증 코드',
   text:'인증 코드 '+code+' (10분간 유효). 본인이 요청하지 않았다면 무시해 주세요. 누구에게도 코드를 공유하지 마세요.'})});
 check(response.ok,502,'이메일을 보내지 못했어요.');
 return {ok:true};
}
function googleEnabled(env){
 check(env.GOOGLE_CLIENT_ID&&env.GOOGLE_CLIENT_SECRET,503,'Google 연동 준비 중이에요.');
}
const callbackURL=url=>url.origin+'/api/callback';
async function google(env,id,body,now,url){
 googleEnabled(env);
 check(['link','recover'].includes(body.mode));
 const state=random(),verifier=random();
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier));
 const challenge=btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
 await remember(env.DB,await hash('state:'+state),id,body.mode,verifier,now+600000);
 const params=new URLSearchParams({client_id:env.GOOGLE_CLIENT_ID,redirect_uri:callbackURL(url),
  response_type:'code',scope:'openid email',state,code_challenge:challenge,code_challenge_method:'S256',prompt:'select_account'});
 return {url:'https://accounts.google.com/o/oauth2/v2/auth?'+params};
}
async function callback(env,url,now){
 googleEnabled(env);
 const state=url.searchParams.get('state'),code=url.searchParams.get('code');
 check(state?.length===72&&code&&code.length<4096);
 const row=await take(env.DB,await hash('state:'+state),null,now);
 const response=await fetch('https://oauth2.googleapis.com/token',{method:'POST',
  body:new URLSearchParams({code,client_id:env.GOOGLE_CLIENT_ID,client_secret:env.GOOGLE_CLIENT_SECRET,
   redirect_uri:callbackURL(url),grant_type:'authorization_code',code_verifier:row.value})});
 check(response.ok);
 const {access_token}=await response.json();check(access_token);
 const info=await fetch('https://openidconnect.googleapis.com/v1/userinfo',{headers:{Authorization:'Bearer '+access_token}});
 check(info.ok);
 const user=await info.json();check(typeof user.sub==='string'&&user.sub.length>0);
 // Callback does not authorize linking. Redeem the short-lived proof with the initiating account.
 const proof=random();
 await remember(env.DB,await hash('exchange:'+proof),row.owner,row.mode,await hash('google:'+user.sub),now+90000);
 return site+'#club='+proof;
}
async function dispatch(env,req,url,now){
 const db=env.DB,action=url.pathname.slice(5);
 check(db,503,'저장 서버를 준비 중이에요.');
 check(req.method==='POST'&&req.headers.get('Content-Type')?.split(';')[0].trim()==='application/json');
 check(Number(req.headers.get('Content-Length'))<=16384,413);
 const ip=req.headers.get('CF-Connecting-IP')||'dev';
 await limit(db,'all:'+ip,120,now);
 check(req.body);
 const reader=req.body.getReader(),decoder=new TextDecoder();
 let raw='',bytes=0;
 for(;;){
  const {done,value}=await reader.read();
  if(done)break;
  bytes+=value.byteLength;
  if(bytes>16384){await reader.cancel();throw new Failure(413,'요청이 너무 커요.');}
  raw+=decoder.decode(value,{stream:true});
 }
 raw+=decoder.decode();
 let body;
 try{body=JSON.parse(raw);}catch{throw new Failure(400,'잘못된 요청이에요.');}
 check(body&&typeof body==='object'&&!Array.isArray(body));
 const auth=req.headers.get('Authorization');
 if(action==='session'&&!auth){
  await limit(db,'guest:'+ip,20,now,600000);
  return guest(env,body,now);
 }
 const token=auth?.match(/^Bearer (.+)$/)?.[1];
 const session=await identify(db,token,now);
 check(session,401,'다시 로그인해 주세요.');
 const id=session.owner;
 await limit(db,'owner:'+id,70,now);
 switch(action){
  case 'session':return resume(env,session,token,now);
  case 'me':return profile(env,id);
  case 'save':return save(env,id,body);
  case 'start':return startAI(db,id,now);
  case 'finish':{
   const result=await finishAI(db,id,body,now);
   check(result,409,'이미 종료했거나 인정되지 않는 경기예요.');
   return {...await profile(env,id),...result};
  }
  case 'email':case 'verify':return email(env,session,body,action==='verify',now);
  case 'google':return google(env,id,body,now,url);
  case 'exchange':{
   check(typeof body.code==='string'&&body.code.length===72);
   const row=await take(db,await hash('exchange:'+body.code),id,now);
   return verified(env,session,'google',row.value,row.mode,now);
  }
  default:throw new Failure(404,'지원하지 않는 요청이에요.');
 }
}
export async function api(req,env,url,ctx){
 const now=Date.now();
 if(url.pathname==='/api/callback'&&req.method==='GET'){
  let location;
  try{location=await callback(env,url,now);}catch{location=site+'#clubError=oauth';}
  return new Response(null,{status:303,headers:{...headers,location}});
 }
 if(req.headers.get('Origin')!==origin)return new Response('Forbidden',{status:403});
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
 try{
  const data=await dispatch(env,req,url,now);
  if(ctx&&env.DB&&Math.random()<.03)ctx.waitUntil(env.DB.batch(['challenges','sessions','quotas']
   .map(table=>stmt(env.DB,'DELETE FROM '+table+' WHERE expires<=?',now))));
  return Response.json(data,{headers});
 }catch(error){
  const known=error instanceof Failure;
  return Response.json({error:known?error.message:'저장 서버 연결을 확인해 주세요.'},{status:known?error.status:503,headers});
 }
}
