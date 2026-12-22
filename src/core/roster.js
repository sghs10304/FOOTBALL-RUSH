import {additions,newKeeperIds} from '../players.js';
import {ability} from './ratings.js';
import {setShape} from './shape.js';
// Slot IDs remain stable across substitutions, wire snapshots and match reports.
export const roster={
 7:['음바페','MBAPPÉ','ST',178],10:['호날두','RONALDO','FW',187],
 11:['러시 윙어','RUSH','RM',181],4:['러시 수비수','RUSH','DF',187],
 31:['홀란드','HAALAND','ST',195],32:['살라','SALAH','RW',175],
 33:['비니시우스','VINI JR.','LW',176],34:['벨링엄','BELLINGHAM','CM',186]
};
for(const p of additions)roster[p.id]=[p.name,p.short,p.position,p.heightCm];
export function assignKeepers(s,seed=0){
 if(!s.match)return;
 const n=Array.from(String(seed)).reduce((sum,c)=>(31*sum+c.charCodeAt(0))>>>0,0);
 [s.homeKeeper,s.keeper].forEach((k,i)=>{
  k.identity=newKeeperIds[(n+i)%newKeeperIds.length];
  s.match.stats[k.id].identity=k.identity;
 });
}
export function lineup(ids){
 return Array.isArray(ids)&&ids.length===4&&new Set(ids).size===4&&ids.every(id=>Number.isInteger(id)&&roster[id]&&roster[id][2]!=='GK')?[...ids]:[7,10,11,4];
}
export function applySquad(s,ids,away=false,shape){
 const list=lineup(ids);
 if(s.match)setShape(s,shape,away);
 (away?s.rivals:s.players).forEach((p,i)=>{
  p.identity=list[i];p.skillStars=ability(p).stars;
  if(s.match)s.match.stats[p.id].identity=p.identity;
 });
}
