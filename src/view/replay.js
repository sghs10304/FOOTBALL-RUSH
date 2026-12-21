// Six seconds at 30 samples/s. Never retain mutable physics objects or match logs.
export function createReplay(){
 const frames=new Array(180);
 let head=0,count=0,play=0,duration=0,endSign=1;
 const copy=p=>({...p,trick:p.trick?{...p.trick}:null,run:null,space:null,readTrick:null});
 function clear(){head=count=duration=play=0;}
 function record(s){
  if(s.duel||!s.match)return;
  if(s.match.phase==='restart'||s.match.phase==='break'){clear();return;}
  if(s.match.phase!=='live'&&s.match.phase!=='goal')return;
  if(s.tick%2&&s.match.phase!=='goal')return;
  frames[head]={replay:true,match:{phase:'replay',goalLog:[]},players:s.players.map(copy),rivals:s.rivals.map(copy),
   ball:{...s.ball},keeper:copy(s.keeper),homeKeeper:copy(s.homeKeeper),activeId:s.activeId,
   tick:s.tick,counter:s.counter,status:'shot',charge:0,goalTimer:0,kickEvent:s.kickEvent?{...s.kickEvent}:null};
  head=(head+1)%frames.length;count=Math.min(frames.length,count+1);
 }
 function begin(){
  if(count<2)return;
  endSign=Math.sign(frames[(head+179)%180].ball.z)||1;
  duration=Math.max(1.1,Math.min(3.8,count/23));play=duration;
 }
 function skip(s,step){
  if(s.duel||s.match?.phase!=='goal')return;
  if(!play&&s.goalTimer>.34){
   begin();
   if(play){s.goalTimer=step;return;}
  }
  clear();s.goalTimer=step;
 }
 return {record,begin,clear,skip,get playing(){return play>0;},advance(dt){play=Math.max(0,play-dt);},
  frame(){
   if(!play)return null;
   const t=1-play/duration;
   const offset=Math.floor((count-1)*(1-(1-t)**1.45));
   return {...frames[(head-count+frames.length+offset)%frames.length],endSign};
  }};
}
