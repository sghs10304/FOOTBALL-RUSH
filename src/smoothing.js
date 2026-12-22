// Follow the server timeline rather than restarting a tween on every packet.
// During gaps, coast for at most 83 ms. Never predict a goal or a restart.
export function timeline(){
 const frames=[];
 let cursor,last,previous;
 function push(s,now){
  if(previous&&s.tick===previous.tick&&s.hold===previous.hold&&s.match.phase===previous.match.phase){frames[frames.length-1]=previous=s;return;}
  if(!previous||!!s.hold!==!!previous.hold||s.players.length!==previous.players.length||s.rivals.length!==previous.rivals.length||s.tick<=previous.tick||s.match.phase!==previous.match.phase||s.tick-previous.tick>18){
   frames.length=0;cursor=s.tick-4.5;last=now;
  }
  frames.push(s);if(frames.length>10)frames.shift();previous=s;
 }
 function sample(now){
  const s=previous;
  if(!s||s.hold||s.match.phase!=='live')return s;
  const delay=s.tick-cursor;
  cursor=Math.min(s.tick+5,cursor+Math.max(0,now-last)*.06*Math.max(.88,Math.min(1.15,1+(delay-4.5)*.025)));
  last=now;
  if(delay>14)cursor=s.tick-4.5;
  while(frames.length>2&&frames[1].tick<=cursor)frames.shift();
  // The controlled player and their dribble use a shorter presentation
  // delay. Keep opponents on the jitter buffer and never feed poses back.
  const local=cursor+1.25;
  let n=0;
  while(n+2<frames.length&&frames[n+1].tick<=local)n++;
  function blend(key,index,controlled=false){
   const i=controlled?n:0,time=controlled?local:cursor;
   const a=frames[i],b=frames[i+1]||a;
   const p=index==null?a[key]:a[key][index],q=index==null?b[key]:b[key][index];
   if(!p||!q||p.id!==q.id||Math.abs(q.x-p.x)+Math.abs(q.z-p.z)>5)return q;
   const t=Math.max(0,Math.min(1,(time-a.tick)/(b.tick-a.tick||1)));
   const coast=Math.min(5,Math.max(0,time-b.tick))/60;
   const out={...q};
   for(const k of ['x','z','y','jump','vx','vz','turn','brake','plant'])if(q[k]!=null&&p[k]!=null)
    out[k]=p[k]+(q[k]-p[k])*t+(q['v'+k]||0)*coast;
   if(q.yaw!=null){
    const angle=q.yaw-p.yaw;
    out.yaw=p.yaw+t*Math.atan2(Math.sin(angle),Math.cos(angle));
   }
   return out;
  }
  const out={...s};
  out.players=s.players.map((p,i)=>blend('players',i,p.id===s.activeId));
  out.rivals=s.rivals.map((p,i)=>blend('rivals',i));
  out.ball=blend('ball',null,s.ball.ownerId===s.activeId);
  out.keeper=blend('keeper');out.homeKeeper=blend('homeKeeper');
  return out;
 }
 return {push,sample};
}
