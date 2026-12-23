import test from 'node:test';
import assert from 'node:assert/strict';
import {createState,step} from '../src/core/simulation.js';
import {canReachBall,challenge} from '../src/core/rules.js';
import {possess} from '../src/core/opposition.js';
import {move} from '../src/core/movement.js';
import {poseRunner} from '../src/view/gait.js';
import {timeline} from '../src/smoothing.js';

function duel(kind='slide',z=5){
 const s=createState({match:true}),q=s.players[0],v=s.rivals[0];
 s.match.phase='live';s.match.restart=null;s.tick=200;s.counter=true;
 Object.assign(q,{x:0,z:z-1.1,challenge:kind,until:s.tick+(kind==='slide'?19:7),lunge:0,vz:4});
 Object.assign(v,{x:0,z,yaw:0,vz:2});
 Object.assign(s.ball,{x:0,z:z+.7,ownerId:v.id,controlled:true});
 return {s,q,v};
}
test('boot sweep considers contact order, direction, elevation and recovery frames',()=>{
 for(const type of ['slide','stand'])for(const side of [-.14,0,.14]){
  const {s,q,v}=duel(type);
  s.ball.x=side;s.ball.z=v.z-.44;
  assert(canReachBall(s,q));assert(!challenge(s,q,v));
  q.lunge=Math.PI;assert(!canReachBall(s,q));assert(!challenge(s,q,v));
  q.lunge=0;s.ball.y=1;v.jump=.52;assert(!canReachBall(s,q));assert(!challenge(s,q,v));
  q.until=s.tick+1;s.ball.y=.16;v.jump=0;
  assert(!canReachBall(s,q));assert(!challenge(s,q,v));
 }
});
test('full-speed release and cuts retain acceleration, then brake and plant',()=>{
 for(const [x,z] of [[0,0],[1,0],[0,1]]){
  const p=createState({match:true}).players[0];
  Object.assign(p,{onBall:true,z:10,yaw:Math.PI});
  for(let i=0;i<90;i++)move(p,0,-1,true,1/60);
  const start=p.z;assert(p.vz<-8);
  move(p,x,z,true,1/60);
  assert(p.brake>0&&p.vz<-6);
  if(x||z)assert(p.plant>0);
  for(let i=0;i<30;i++)move(p,x,z,true,1/60);
  assert(start-p.z<1.6);
  if(x||z)assert(p.vx*x+p.vz*z>2);else assert.equal(p.vz,0);
 }
});
function rig(){
 const joint=()=>({rotation:{}});
 return {phase:0,body:{position:{},scale:{x:1,y:1,z:1}},spine:joint(),
  legs:[0,1].map(()=>({hip:joint(),knee:joint(),ankle:joint()})),
  arms:[0,1].map(()=>({shoulder:joint(),elbow:joint()}))};
}
test('grounded ankle stays put across frames at 30, 60 and 120 Hz',()=>{
 for(const hz of [30,60,120]){
  const m=rig(),p={x:0,z:0,vx:0,vz:6,yaw:0};let contacts=0;
  for(let i=0;i<hz*2;i++){
   p.z+=6/hz;poseRunner(m,p,1/hz);
   for(const l of m.legs){
    const a=l.hip.rotation.x,b=a+l.knee.rotation.x;
    const z=p.z-.422*Math.sin(a)-.4*Math.sin(b);
    if(l.fixed&&l.last!=null){contacts++;assert(Math.abs(z-l.last)<.005);}
    l.last=l.fixed?z:null;
   }
  }
  assert(contacts>9);
 }
});
test('shorter local presentation delay keeps a carried ball paired across packets',()=>{
 const buffer=timeline();
 for(let i=0;i<=21;i++){
  if(i%3===0){
   const {s,q,v}=duel();s.tick=i;s.activeId=s.ball.ownerId=q.id;
   q.x=v.x=i/10;q.vx=v.vx=s.ball.vx=6;s.ball.x=q.x+.4;
   buffer.push(s,i*1000/60);buffer.push(s,i*1000/60);
  }
  const frame=buffer.sample(i*1000/60);
  if(i>=9){
   assert(frame.players[0].x>frame.rivals[0].x);
   assert(Math.abs(frame.ball.x-frame.players[0].x-.4)<1e-6);
  }
 }
});
test('rear and late slides never stop play or book anyone',()=>{
 for(const z of [6,17,20]){
  const {s,q,v}=duel('slide',z);
  assert.equal(challenge(s,q,v),false);
  assert.equal(s.match.phase,'live');assert.equal(s.match.restart,null);
  assert.equal(s.match.card,undefined);assert.equal(s.match.stats[q.id].fouls,undefined);
 }
});
