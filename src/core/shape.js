// Slot order is independent of the display order (defence to attack).
export const shapes={
 '1-2-1':[['ST',0,6],['LM',-8,10],['RM',8,10],['DF',0,18]],
 '2-2':[['ST',6,6],['ST',-6,6],['DF',7,16],['DF',-7,16]],
 '1-1-2':[['ST',6,6],['ST',-6,6],['CM',0,12],['DF',0,19]],
 '3-1':[['ST',0,6],['DF',-10,15],['DF',10,15],['DF',0,18]],
 '1-3':[['ST',0,6],['LW',-10,8],['RW',10,8],['DF',0,18]]
};
export const shapeKey=v=>typeof v==='string'&&Object.hasOwn(shapes,v)?v:'1-2-1';
export function setShape(s,key,away=false){
 const shape=shapes[shapeKey(key)],team=away?s.rivals:s.players;
 team.forEach((p,i)=>{
  const [role,x,z]=shape[i];
  Object.assign(p,{role,baseX:x,baseZ:z});
  s.match.stats[p.id].role=role;
  if(s.match.restart?.kind==='kickoff'&&s.match.restart.taker!==p.id){
   p.x=x;p.z=away?-z:z;
  }
 });
}
