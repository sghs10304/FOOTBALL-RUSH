import {perfect,powerMin,powerMax} from '../core/kicks.js';
import * as T from 'three';
import {aimedKick} from '../core/simulation.js';

export function buildAim(scene,canvas){
 const meter=document.getElementById('meter');
 meter.style.setProperty('--zone',powerMin*100+'%');
 meter.style.setProperty('--window',(powerMax-powerMin)*100+'%');
 const fill=meter?.querySelector('.kick-track i'),label=document.getElementById('kick-label');
 const screen=new T.Vector3();
 const ink=new T.MeshBasicMaterial({color:0xe6ff96,transparent:true,opacity:.9,depthWrite:false});
 const pointer=new T.Group();
 const stem=new T.Mesh(new T.BoxGeometry(.085,.015,1),ink);
 const tip=new T.Mesh(new T.ConeGeometry(.19,.45,8),ink);
 tip.rotation.x=Math.PI/2;
 pointer.add(stem,tip);scene.add(pointer);
 const target=new T.Mesh(new T.RingGeometry(.64,.725,36),ink);
 target.rotation.x=-Math.PI/2;scene.add(target);
 const trail=new T.Group();scene.add(trail);
 const dot=new T.SphereGeometry(.088,6,4);
 for(let i=0;i<18;i++)trail.add(new T.Mesh(dot,ink));
 return (s,p,camera)=>{
  trail.visible=false;
  const fx=document.getElementById('impact'),event=s.kickEvent;
  const age=event?s.tick-event.tick:100;
  fx.hidden=!event||event.pass||age>13;
  if(!fx.hidden&&fx.dataset.tick!==String(event.tick)){
   fx.dataset.tick=String(event.tick);
   screen.set(event.x,event.y,event.z).project(camera);
   fx.style.setProperty('--x',(screen.x+1)*50+'%');
   fx.style.setProperty('--y',(1-screen.y)*50+'%');
   fx.classList.toggle('power',event.perfect);
   fx.querySelector('b').textContent=event.perfect?'POWER!':'';
  }
  const restart=s.match?.restart;
  const placing=restart?.manual&&restart.ready&&!s.counter;
  const visible=s.match?.phase!=='goal'&&(!s.counter&&!restart?.release&&
   (placing||!!s.action&&s.controlLock<=0&&s.ball.ownerId===p.id));
  if(!visible){
   pointer.visible=target.visible=false;
   if(!meter.hidden&&!meter.classList.contains('fade')){
    meter.classList.add('fade');
    setTimeout(()=>{if(meter.classList.contains('fade'))meter.hidden=true;},165);
   }
   return;
  }
  meter.classList.remove('fade');
  pointer.visible=visible;target.visible=false;
  if(meter)meter.hidden=!visible||!fill;

  const plan=aimedKick(s,p),power=s.charge;
  const receiver=s.players.find(q=>q.id===plan.receiver);
  if(receiver){
   target.visible=true;
   target.position.set(plan.x??receiver.x,.06,plan.z??receiver.z);
  }
  if(placing&&restart.target){
   target.visible=true;target.position.set(plan.x,.059,plan.z);
   if(plan.loft){
    trail.visible=true;
    let {x,y,z}=s.ball,v=plan.speed,h=plan.loft,a=plan.aim,spin=plan.spin;
    const dt=plan.t/trail.children.length;
    for(const dot of trail.children){
     a-=spin*.42*dt;spin*=Math.exp(-dt);
     v*=Math.exp(-.12*dt);
     x+=Math.sin(a)*v*dt;z+=Math.cos(a)*v*dt;
     y+=h*dt-4.905*dt*dt;h-=9.81*dt;
     dot.position.set(x,y,z);
    }
   }
  }
  const length=1.45+1.55*power;
  pointer.position.set(s.ball.x,.067,s.ball.z);
  pointer.rotation.y=plan.aim;
  stem.scale.z=length;stem.position.z=.25+length/2;tip.position.z=.44+length;
  ink.color.setHex(power>=1&&!placing?0xff573f:receiver?0x80faff:0xe6ff96);
  if(!fill)return;
  screen.set(p.x,p.throwIn?2.6:2.1,p.z).project(camera);
  meter.style.left=Math.max(49,Math.min(canvas.clientWidth-49,(screen.x+1)*canvas.clientWidth/2))+'px';
  meter.style.top=Math.max(42,(1-screen.y)*canvas.clientHeight/2)+'px';
  const shot=s.action==='shoot'&&s.modifier!=='chip';
  meter.classList.toggle('shot',shot);
  meter.classList.toggle('perfect',shot&&perfect(power));
  meter.classList.toggle('hot',power>.75);
  meter.classList.toggle('over',power>=1&&!placing);
  fill.style.transform='scaleX('+power+')';
  const name=placing?(restart.target?(s.action==='pass'?'숏 코너':'코너킥'):p.throwIn?'스로인':s.action==='cross'?'긴 골킥':'골킥'):({drive:'강한 패스',lob:'로빙 침투',chip:'칩 슛',curve:'감아차기'})[s.modifier]||
   ({shoot:'슛',through:'침투',pass:'패스',cross:'로빙'})[s.action];
  if(label)label.textContent=power>=1&&!placing?'오버파워':shot&&perfect(power)?'POWER':name+(receiver?' · '+(receiver.id===7?10:receiver.id===10?7:receiver.id):'');
 };
}
