// Screen-right is -Z. Quantize relative to the heading at the start of the chord.
export function gestures(){
 let base=null,sequence=[],last=0;
 const clear=()=>{base=null;sequence=[];};
 function read(events,yaw,now){
  let result=null;
  for(const {x,z,time,end,key} of events){
   if(end){clear();continue;}
   if(time-last>430)clear();
   if(base==null)base=Math.round(yaw*4/Math.PI);
   const relative=direction=>((direction-base)%8+8)%8;
   let dir=relative(Math.round(Math.atan2(x,z)*4/Math.PI));
   // A player may keep the forward key down while tapping a side.
   if(dir%2&&key&&x&&z)dir=relative({ArrowRight:4,ArrowDown:2,ArrowLeft:0,ArrowUp:6}[key]);
   if(dir%2||time-last<0)continue;
   last=time;
   if(sequence.at(-1)===dir)continue;
   if(dir===4)sequence=[4];
   else if(dir===0){
    if(sequence.length===2&&sequence[0]===4)result={skill:'roulette',side:sequence[1]===2?1:-1};
    sequence=[0];
   }else if(sequence[0]===4)sequence=[4,dir];
   else result={skill:sequence[0]===0?'stepover':'feint',side:dir===2?1:-1};
   if(result){clear();break;}
  }
  if(now-last>430)clear();
  return result;
 }
 return {read,clear};
}
