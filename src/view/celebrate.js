import {uniformFor,releaseModel} from '../teams.js';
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
 const salute=type==='sky'||type==='tower'||type==='reach';
 m.head.rotation.x=salute?-.43*lift:type==='captain'?.18*lift:0;
 m.spine.rotation.z=type==='wings'?.25*wave*lift:type==='archer'?.13*lift:0;
 m.spine.rotation.x=type==='roar'?-.25*lift:type==='guard'?.16*lift:0;
 if(type==='bounce')height=.18*Math.abs(Math.sin(t*5))*lift;
 if(type==='march')height=.06*Math.abs(wave)*lift;
 if(type==='reach')height=.24*jump;
 if(type==='archer'||type==='assist')turn=(type==='assist'?-.67:.83)*lift;
 if(type==='wings')turn=.36*Math.sin(t*3)*lift;
 if(type==='jump'||type==='turn'){height=.36*jump;turn=type==='turn'?Math.PI*2*ease((t-.18)/.95):0;}
 if(type==='slide')height=-.41*lift;
 if(type==='calm')height=-.72*lift;
 m.root.rotation.y=Math.PI/2+turn+side*.28;
 m.root.position.set(-6+(side?-.76:0)+(type==='run'?t*.65:type==='slide'?1.6*lift:0),height,side*(.69+2*(1-ease((t-1)/1.8))));
 m.legs.forEach(({hip,knee},i)=>{
  const d=i?1:-1;
  hip.rotation.set(type==='calm'?-1.55*lift:running?d*.55*Math.sin(t*10):-.22*jump,0,d*(type==='calm'?1.1*lift:.12));
  if(type==='march')hip.rotation.x=-.75*(1+d*wave)*lift;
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
  switch(type){
   case 'wings':z=1.53+.16*d*wave;x=.23;break;
   case 'captain':z=i?2.84:.21;x=i?-.18:-.59;bend=i?-.06:-1.21;break;
   case 'pulse':z=i?.08:1.22;x=i?-.95:-.25;bend=i?-1.98+.15*wave:-.22;across=i?-1.32:0;break;
   case 'march':z=.21;x=.88*d*wave;bend=-1.12;break;
   case 'keeperCall':z=1.98;x=-.42;bend=-1.25+.46*wave;break;
   case 'archer':z=i?.13:1.47;x=i?-1.59:-.12;bend=i?-.05:-1.84;across=i?0:1.12;break;
   case 'bounce':z=.81+.42*wave;x=-.21;bend=-1.32;break;
   case 'glasses':z=.51;x=-1.36;bend=-2.08;across=-d*.61;break;
   case 'guard':z=.54;x=-.63;bend=-1.91;across=-d*.52;break;
   case 'roar':z=.79+.13*wave;x=.21;bend=-.74;break;
   case 'sky':z=2.63;x=-.31;bend=-.11;break;
   case 'camera':z=i?.34:.48;x=i?-1.32:-1.18;bend=i?-1.93:-1.85;across=-d*.66;break;
   case 'assist':z=i?1.13:.37;x=i?-1.46:-.53;bend=i?-.09:-1.22;break;
   case 'tower':z=i?2.99:1.54;x=.12;bend=-.05;break;
   case 'reach':z=2.63+.38*jump;x=-.24;bend=-.65+.56*jump;break;
  }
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
 let clubs;
 function show(p,hero){
  const key=p.id+':'+(p.identity||p.id)+':'+hero;
  if(!cache.has(key))cache.set(key,buildPlayer(group,p.id,hero,p.identity,uniformFor(clubs,p)));
  const m=cache.get(key);m.root.visible=true;m.shadow.visible=m.ring.visible=false;return m;
 }
 function clear(){
  for(const m of cache.values())releaseModel(m);
  cache.clear();clubs=null;group.visible=false;
 }
 function play(s,reduce){
  if(clubs!==s.clubs){clear();clubs=s.clubs;}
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
 }
 play.clear=clear;return play;
}
