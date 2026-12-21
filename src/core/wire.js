// Wire order is shared by the worker and the viewer. Omit private AI caches.
const fields='id role away x z vx vz yaw stamina brake burst challenge close dribble followTackle followTime foot jockey kick kickDir plant plantSide plantYaw pushPose reach receive scoop shield stride throwIn throwMotion followThrow trick turn pushCooldown sprinting run identity jump strike strikeFoot stagger down yellow load wallPose'.split(' ');
const pack=p=>fields.map(k=>p[k]??0);
const unpack=row=>Object.fromEntries(fields.map((k,i)=>[k,row[i]]));
export function packet(s){
 const done=s.match.phase==='finished';
 const match=done||s.match.phase==='break'?s.match:{...s.match,stats:s.goalTimer?s.match.stats:{},goalLog:s.match.goalLog.slice(-1)};
 const totals=[0,1].map(side=>Object.values(s.match.stats).filter(p=>+p.away===side)
  .reduce((a,p)=>[a[0]+p.shots,a[1]+p.passes],[0,0]));
 const state={...s,players:s.players.map(pack),rivals:s.rivals.map(pack),match};
 return JSON.stringify({state,totals},(_,v)=>typeof v==='number'?Math.round(v*10000)/10000:v);
}
export function unpackFrame(s){
 s.players=s.players.map(unpack);s.rivals=s.rivals.map(unpack);
 return s;
}
