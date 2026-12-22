// All match snapshots have already been oriented for the current seat.
export function classifyResult(s){
 const m=s.match,forfeit=m.stats?.[m.forfeit];
 const won=forfeit?forfeit.away:s.score>s.awayScore;
 let lead=0,trailed=false;
 for(const g of m.goalLog||[]){
  lead+=g.away?-1:1;
  trailed ||= lead<0;
 }
 return !won?'loss':forfeit?'win':m.period===3?'gold':trailed?'comeback':s.score-s.awayScore>=3?'rout':'win';
}
export const shows={
 win:{title:'VICTORY',caption:'승리',notes:[0,4,7,12,7,11,12],sweep:.39,height:.17,color:'#96ffe3'},
 rout:{title:'VICTORY',caption:'대승',notes:[0,7,12,16,12,16,19,24],sweep:-.84,height:.37,color:'#b7ff75'},
 comeback:{title:'VICTORY',caption:'역전승',notes:[-5,-2,0,4,7,14,12],sweep:.76,height:.29,color:'#ffab73'},
 gold:{title:'VICTORY',caption:'골든골 승리',notes:[0,7,11,12,14,16,19,23,24],sweep:-.48,height:.43,color:'#ffe690'},
 loss:{title:'DEFEAT',caption:'패배',notes:[3,0,-5,-9],sweep:.14,height:0,color:'#ff967e'}
};
export function pickLineup(s){
 const team=s.players.filter(p=>!s.match.stats?.[p.id]?.red);
 if(!team.length)return [];
 const star=s.match.ratings?.find(row=>!row.away&&team.some(p=>p.id===row.id));
 const hero=team.find(p=>p.id===star?.id)||team[0];
 return [hero,...team.filter(p=>p!==hero)].slice(0,3);
}
