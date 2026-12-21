import {packet} from '../src/core/wire.js';
import {createState,step} from '../src/core/simulation.js';

const origin='https://sghs10304.github.io';
export default {
 async fetch(req,env){
  const url=new URL(req.url);
  if(url.pathname==='/health')return Response.json({game:'football-rush',version:'1.2.1'},{headers:{'Access-Control-Allow-Origin':origin,'Cache-Control':'no-store'}});
  if(req.headers.get('Origin')!==origin)return new Response('Forbidden',{status:403});
  if(!/^\/room\/[A-Z2-9]{8}$/.test(url.pathname)||req.headers.get('Upgrade')?.toLowerCase()!=='websocket')
   return new Response('Invalid room',{status:400});
  return env.ROOMS.get(env.ROOMS.idFromName(url.pathname)).fetch(req);
 }
};
const pulses=['skill','passTap','run','tackle','slide'];
export function clean(raw){
 const cmd={stickyAim:true};
 for(const k of ['x','z','skillSide'])cmd[k]=[-1,1].includes(raw[k])?raw[k]:0;
 for(const k of ['gesture','press','jockey','tackle','slide','duel','shield','push','close','sprint','passDown','passTap','run'])
  cmd[k]=raw[k]===true;
 if(['shoot','through','pass','cross'].includes(raw.action))cmd.action=raw.action;
 if(['curve','drive','lob','chip'].includes(raw.modifier)&&
    ({curve:'shoot',drive:'pass',lob:'through',chip:'shoot'})[raw.modifier]===cmd.action)cmd.modifier=raw.modifier;
 if(['feint','stepover','roulette'].includes(raw.skill))cmd.skill=raw.skill;
 return cmd;
}
function send(ws,data){try{ws.send(data);}catch{}}
export class Room {
 constructor(){this.seats=[];}
 fetch(){
  const [client,ws]=Object.values(new WebSocketPair());
  ws.accept();
  this.listen(ws);
  return new Response(null,{status:101,webSocket:client});
 }
 listen(ws){
  let seat,start=Date.now(),count=0;
  const timeout=setTimeout(()=>ws.close(1008,'timeout'),5000);
  ws.addEventListener('message',ev=>{
   const now=Date.now();
   if(now-start>=1000){start=now;count=0;}
   if(++count>90||typeof ev.data!=='string'||ev.data.length>800)return ws.close(1008,'limit');
   let msg;
   try{msg=JSON.parse(ev.data);}catch{return;}
   if(!msg||typeof msg!=='object')return;
   if(!seat){
    if(msg.type!=='join'||typeof msg.token!=='string'||!/^[-a-f0-9]{36}$/.test(msg.token))return ws.close(1008,'invalid');
    clearTimeout(timeout);
    seat=this.seats.find(p=>p.token===msg.token);
    if(!seat){
     if(msg.resume||!!msg.create!==!this.seats.length)return ws.close(4001,'missing');
     if(this.seats.length>=2)return ws.close(4002,'full');
     seat={token:msg.token,side:this.seats.length};
     this.seats.push(seat);
    }
    const old=seat.ws;
    Object.assign(seat,{ws,input:{},queue:[],seen:now});
    old?.close(4003,'replaced');
    send(ws,JSON.stringify({side:seat.side}));
    if(this.seats.length===2&&this.seats.every(p=>p.ws)){
     clearTimeout(this.expire);
     if(!this.game)this.reset();
     this.play();
    }else if(!this.game)this.deadline(300000);
    return;
   }
   if(seat.ws!==ws)return;
   seat.seen=now;
   if(msg.type==='ping'&&Number.isFinite(msg.t))send(ws,JSON.stringify({pong:msg.t}));
   if(msg.type==='leave')return this.end();
   if(msg.type==='again'&&this.game?.match.phase==='finished'){
    seat.again=true;
    if(this.seats.every(p=>p.again&&p.ws)){this.reset();this.play();}
    else this.broadcast('{"vote":true}');
   }
   if(msg.type==='keys'&&this.timer&&msg.keys&&seat.queue.length<8)
    seat.queue.push(clean(msg.keys));
  });
  const lost=()=>{
   clearTimeout(timeout);
   if(!seat||seat.ws!==ws)return;
   seat.ws=null;this.stop();
   this.broadcast('{"paused":true}');this.deadline(25000);
  };
  ws.addEventListener('close',lost);ws.addEventListener('error',lost);
 }
 reset(){
  this.game=Object.assign(createState({match:true}),{duel:true,remoteId:17});
  this.game.match.restart.wait=2.5;
  for(const p of this.seats)p.again=false;
 }
 broadcast(data){for(const p of this.seats)if(p.ws)send(p.ws,data);}
 stop(){clearInterval(this.timer);this.timer=null;}
 deadline(ms){clearTimeout(this.expire);this.expire=setTimeout(()=>this.end(),ms);}
 end(){
  this.stop();clearTimeout(this.expire);
  this.broadcast('{"ended":true}');
  const seats=this.seats;this.seats=[];this.game=null;
  for(const p of seats){const ws=p.ws;p.ws=null;try{ws?.close(4004,'ended');}catch{}}
 }
 play(){
  this.stop();clearTimeout(this.expire);
  for(const p of this.seats){p.queue=[];p.input={};p.seen=Date.now();}
  this.frame();
  if(this.game.match.phase==='finished')return;
  let last=Date.now();
  this.timer=setInterval(()=>{
   const now=Date.now();
   for(const p of this.seats)if(now-p.seen>12000){
    p.ws.close(4005,'inactive');return;
   }
   const n=Math.min(9,Math.round((now-last)*.06));
   last=Math.max(now-150,last+n*1000/60);
   this.advance(n);this.frame();
  },50);
 }
 advance(n){
  for(let i=0;i<n;i++){
   const keys=this.seats.map(p=>p.input=p.queue.shift()||p.input);
   step(this.game,keys[0],1/60,keys[1]);
   for(const input of keys)for(const key of pulses)delete input[key];
  }
 }
 frame(){
  const s=this.game;
  this.broadcast(packet(s));
  if(s.match.phase==='finished'){this.stop();this.deadline(120000);}
 }
}
