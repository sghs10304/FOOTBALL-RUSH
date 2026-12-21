import * as T from 'three';
import {profile} from '../cards.js';
import {GOAL_SECONDS} from '../core/match.js';
import {buildPlayer} from './models.js';

const ease=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x);};
const lenses=[[0,1.58,1.43],[.68,1.43,1.65],[-.28,1.27,1.55],[.08,1.6,1.94],[-.48,1.44,1.62]];
function pose(m,type,t,side){
 const lift=ease(t/.65),wave=Math.sin(6*t),jump=Math.sin(Math.PI*ease((t-.18)/.95));
 const running=type==='run'||(side&&t<2.8);
 let height=0,turn=0;
 if(type==='jump'||type==='turn'){height=.36*jump;turn=type==='turn'?Math.PI*2*ease((t-.18)/.95):0;}
 if(type==='slide')height=-.41*lift;
 if(type==='calm')height=-.72*lift;
 m.root.rotation.y=Math.PI/2+turn+side*.28;
 m.root.position.set(-6+(side?-.76:0)+(type==='run'?t*.65:type==='slide'?1.6*lift:0),height,side*(.69+2*(1-ease((t-1)/1.8))));
 m.legs.forEach(({hip,knee},i)=>{
  const d=i?1:-1;
  hip.rotation.set(type==='calm'?-1.55*lift:running?d*.55*Math.sin(t*10):-.22*jump,0,d*(type==='calm'?1.1*lift:.12));
  knee.rotation.x=type==='slide'?1.54*lift:type==='calm'?1.9*lift:running?.4+.4*d*Math.cos(t*10):.5*jump;
 });
 m.arms.forEach(({shoulder,elbow},i)=>{
  const d=i?1:-1;
  let z=1.48,x=-.12,bend=-.18,across=0;
  if(type==='fold'){z=.08;x=-1.07;bend=-1.16-i*.23;across=-d*1.38;}
  if(type==='punch'||type==='salute'){z=i?2.65+.14*wave:.35;bend=i?-.48:-.8;}
  if(type==='jump'||type==='group')z=2.25+.2*wave;
  if(type==='turn')z=2.58-2.08*ease((t-.83)/.4);
  if(type==='calm'){z=.38;x=-.65;bend=-1.04;across=-d*.65;}
  if(type==='group'){z=i?2.1+.2*wave:.8+.14*wave;bend=-.64;}
  shoulder.rotation.set(x*lift,0,d*(.16+(z-.16)*lift));
  elbow.rotation.set(bend*lift,across*lift,0,'YXZ');
 });
 m.shadow.visible=true;
 m.shadow.position.set(m.root.position.x,.032,m.root.position.z);
 return height;
}
// A separate render group keeps cinematic poses out of simulation and network snapshots.
export function celebration(scene,camera){
 const group=new T.Group(),cache=new Map(),fill=new T.DirectionalLight(0xfff3e4,.8);
 fill.position.set(3,2,1);group.add(fill);scene.add(group);
 function show(p,hero){
  const key=p.id+':'+(p.identity||p.id)+':'+hero;
  if(!cache.has(key))cache.set(key,buildPlayer(group,p.id,hero,p.identity));
  const m=cache.get(key);m.root.visible=true;m.shadow.visible=m.ring.visible=false;return m;
 }
 return (s,reduce)=>{
  const g=s.match?.goalLog.at(-1),t=(g?.tick==null?2.1:GOAL_SECONDS)-s.goalTimer-(g?.tick==null?.24:.88);
  group.visible=s.match?.phase==='goal'&&!g?.own&&!!g&&t>=0&&s.goalTimer>.48;
  if(!group.visible)return false;
  for(const m of cache.values())m.root.visible=m.shadow.visible=false;
  const team=g.away?s.rivals:s.players;
  const scorer=team.find(p=>p.id===g.id)||s.match.stats[g.id];
  const c=profile(scorer),hero=show(scorer,true);
  const [a,y,r]=lenses[(s.score+s.awayScore-1)%lenses.length];
  const h=pose(hero,c.celebration,t,0);
  let n=0;
  for(const q of team)if(q.id!==g.id&&n<2){
   const teammate=show(q,false);
   pose(teammate,'group',t,++n===1?-1:1);
   teammate.root.position.x+=hero.root.position.x+6;
   teammate.shadow.position.x=teammate.root.position.x;
  }
  const angle=reduce?0:a*(1-ease(t/3.8));
  const distance=(r*.79+(reduce?0:.54*(1-ease(t/1.45))+.72*ease((t-2.4)/1.4)))*Math.max(1,.75/camera.aspect);
  const x=hero.root.position.x,eye=(c.height||188)/100-.30+h;
  camera.position.set(x+distance*Math.cos(angle),eye+y-1.43,distance*Math.sin(angle));
  camera.lookAt(x,eye,0);return true;
 };
}
