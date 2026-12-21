// Follow the server timeline rather than restarting a tween on every packet.
// During gaps, coast for at most 83 ms. Never predict a goal or a restart.
export function timeline(){
 const frames=[];
 let cursor,last,previous;
 function push(s,now){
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
  const a=frames[0],b=frames[1]||a;
  const t=Math.max(0,Math.min(1,(cursor-a.tick)/(b.tick-a.tick||1)));
  const coast=Math.min(5,Math.max(0,cursor-b.tick))/60;
  function blend(p,q){
   if(!p||p.id!==q.id||Math.abs(q.x-p.x)+Math.abs(q.z-p.z)>5)return q;
   const out={...q};
   for(const k of ['x','z','y','jump'])if(q[k]!=null)
    out[k]=p[k]+(q[k]-p[k])*t+(q['v'+k]||0)*coast;
   if(q.yaw!=null){
    const angle=q.yaw-p.yaw;
    out.yaw=p.yaw+t*Math.atan2(Math.sin(angle),Math.cos(angle));
   }
   return out;
  }
  const out={...s};
  for(const key of ['players','rivals'])out[key]=b[key].map((p,i)=>blend(a[key][i],p));
  for(const key of ['ball','keeper','homeKeeper'])out[key]=blend(a[key],b[key]);
  return out;
 }
 return {push,sample};
}
