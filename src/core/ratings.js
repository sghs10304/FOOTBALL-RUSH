import {additions} from '../players.js';
import {clamp} from './config.js';
export const groups={
 PAC:'acceleration speed',SHO:'finishing power longShot curve volley penalty',
 PAS:'shortPass longPass vision cross freeKick',DRI:'control dribble agility balance reactions',
 DEF:'intercept awareness stand slide mark',PHY:'strength endurance jump heading aggression',
 GK:'diving handling reflex position kick oneOnOne'
};
export const labels='가속력 속력 결정력 슛파워 중거리 감아차기 발리 PK 짧은패스 긴패스 시야 크로스 프리킥 볼컨트롤 드리블 민첩성 밸런스 반응 가로채기 수비인식 태클 슬라이딩 대인수비 몸싸움 체력 점프 헤딩 적극성 다이빙 핸들링 반사신경 위치선정 킥 일대일'.split(' ');
const rows={
 7:[96,89,81,92,38,76,1,4,5,{acceleration:98,finishing:94,heading:70}],
 10:[82,94,79,86,39,85,1,5,5,{power:97,jump:98,heading:97,penalty:93,endurance:77}],
 31:[88,94,72,78,43,93,-1,4,3,{acceleration:82,speed:94,finishing:98,strength:97,agility:72}],
 32:[91,90,86,92,49,76,-1,3,4,{curve:97,heading:67,balance:96}],
 33:[96,83,81,94,37,69,1,4,5,{dribble:98,agility:97,acceleration:98}],
 34:[81,84,90,89,84,87,1,4,4,{endurance:96,vision:94,intercept:88}],
 4:[78,54,79,74,93,92,1,3,2,{slide:96,stand:95,heading:92}],
 11:[88,74,89,84,69,79,-1,4,3,{cross:97,endurance:92}],
 1:[62,30,71,61,62,81,1,3,1,{}]
};
const roles={7:'ST',31:'ST',10:'FW',4:'DF',34:'CM',1:'GK'};
for(const p of additions){rows[p.id]=p.stats;roles[p.id]=p.role;}
const weights={ST:[20,40,7,18,0,15],FW:[16,40,9,20,0,15],DF:[10,0,10,5,47,28],CM:[10,10,28,22,15,15],wide:[24,21,22,28,0,5]};
export const profiles={};
for(const [id,row] of Object.entries(rows)){
 const [,,,,,,foot,weak,stars,overrides]=row,attributes={},summary={};
 const role=roles[id]||'wide';
 Object.entries(groups).forEach(([key,fields],i)=>{
  const names=fields.split(' ');
  names.forEach((k,j)=>attributes[k]=overrides[k]??clamp((i===6?(role==='GK'?86:15):row[i])+[1,-1,2,0,-2,0][j],1,99));
  summary[key]=Math.round(names.reduce((a,k)=>a+attributes[k],0)/names.length);
 });
 const rating=role==='GK'?summary.GK:Math.round(weights[role].reduce((v,w,i)=>v+w*Object.values(summary)[i],0)/100);
 profiles[id]={attributes,summary,foot,weak,stars,rating,animation:attributes.agility>=90?'quick':attributes.strength>=90?'power':'balanced'};
}
for(const [id,base] of [[2,1],[17,7],[21,10],[22,11],[24,4]])profiles[id]=profiles[base];
export const ability=p=>profiles[p?.identity||p?.id];
export const stat=(p,key)=>ability(p)?.attributes[key]??80;
export function footFor(p,b){
 const side=(b.x-p.x)*Math.cos(p.yaw)-(b.z-p.z)*Math.sin(p.yaw);
 return Math.abs(side)>.22?Math.sign(side):ability(p)?.foot||1;
}
export function precision(p,b,key){
 const a=ability(p);
 return (100-stat(p,key))*.01+(a&&footFor(p,b)!==a.foot?(5-a.weak)*.095:0);
}
