import {createState} from '../src/core/simulation.js';
// Browser integration exercise. From the game console run
// await (await import('./tests/players.browser.js')).checkPlayers()
import * as T from 'three';
import {buildPlayer,animatePlayer} from '../src/view/models.js';
import {celebration} from '../src/view/celebrate.js';
import {releaseModel} from '../src/teams.js';
import {additions} from '../src/players.js';
import {cards} from '../src/cards.js';
import {GOAL_SECONDS} from '../src/core/match.js';

export async function checkPlayers(){
 const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
 renderer.setSize(200,220);
 const camera=new T.PerspectiveCamera(27,200/220,.01,10);
 const scene=new T.Scene();scene.background=new T.Color(0x223344);
 scene.add(new T.HemisphereLight(0xffffff,0x999999,2));
 const sheet=document.createElement('canvas');
 sheet.width=1000;sheet.height=660;
 const ctx=sheet.getContext('2d');
 const groups=additions.map(({id,keeper})=>[buildPlayer(scene,id,true),buildPlayer(scene,keeper?2:7,false,id)]);
 try{
  await Promise.all(additions.map(async({id},i)=>{
   const card=new Image();card.src=cards[id].portrait;
   await card.decode();
   const [m,lod]=groups[i].map(m=>m.root.getObjectByName('head-'+id));
   if(!m||m.material!==lod.material||m.geometry===lod.geometry)throw Error('LOD '+id);
   const start=performance.now();
   while(!m.material.map.image?.width){
    if(performance.now()-start>10000)throw Error('atlas '+id);
    await new Promise(r=>setTimeout(r,30));
   }
  }));
  for(const [i,group] of groups.entries()){
   const {id,keeper}=additions[i];
   for(const m of group){
    const s=createState({match:true});
    const p={...(keeper?s.homeKeeper:s.players[0]),identity:id,x:0,z:0,yaw:0,vx:5,vz:0,stamina:100};
    for(let t=0;t<60;t++)animatePlayer(m,p,1/60);
    if(!m.joints.every(j=>j.quaternion.toArray().every(Number.isFinite)))throw Error('rig '+id);
    m.root.visible=m.ring.visible=m.shadow.visible=false;
   }
  }
  for(const [i,[m]] of groups.entries()){
   m.root.visible=true;
   for(const j of m.joints)j.rotation.set(0,0,0);
   m.body.position.set(0,0,0);
   camera.position.set(0,(1.69+(m.legs[0].hip.position.y-.91))*m.body.scale.y,.78);
   renderer.render(scene,camera);
   ctx.drawImage(renderer.domElement,i%5*200,Math.floor(i/5)*220);
   m.root.visible=false;
  }
  const play=celebration(scene,camera);
  for(const {id,keeper} of additions){
   const player={id:keeper?2:7,identity:id};
   const goal={id:player.id,tick:10};
   const state={score:1,awayScore:0,players:keeper?[]:[player],match:{phase:'goal',goalLog:[goal],stats:{[player.id]:player}}};
   for(const t of [0,.34,1,2.7]){
    state.goalTimer=GOAL_SECONDS-.89-t;
    if(!play(state,false))throw Error('celebration '+id);
    scene.traverseVisible(n=>{if(!n.quaternion.toArray().every(Number.isFinite))throw Error('pose '+id);});
    renderer.render(scene,camera);
   }
  }
  play({clubs:[],match:{phase:'restart',goalLog:[]}},false);
 }finally{
  groups.flat().forEach(releaseModel);
  const {geometries,textures}=renderer.info.memory;
  renderer.dispose();renderer.forceContextLoss();
  if(geometries||textures)throw Error('resident assets '+JSON.stringify({geometries,textures}));
 }
 return sheet;
}
