import {additions} from './players.js';
import {profiles} from './core/ratings.js';
import {roster} from './core/roster.js';
import {shirts} from './core/match.js';

const bio={
 7:['Kylian Mbappé','프랑스',10,'fold',['LW']],
 10:['Cristiano Ronaldo','포르투갈',7,'turn',['ST']],
 31:['Erling Haaland','노르웨이',9,'calm'],
 32:['Mohamed Salah','이집트',11,'salute'],
 33:['Vinícius Júnior','브라질',7,'run'],
 34:['Jude Bellingham','잉글랜드',5,'wide'],
 11:['Rush Winger','',11,'jump'],4:['Rush Defender','',4,'slide']
};
for(const p of additions)bio[p.id]=[p.english,p.nation,p.number,p.celebration,p.secondary];
export const cards={};
for(const id of [31,32,33,34,7,10,11,4,1,2,17,21,22,24,...additions.map(p=>p.id)]){
 const club=id===1||id>=17?'CITY':'RUSH';
 const [name,short,position,height]=roster[id]||[id<=2?club+' GK':club+' '+id,club,id<=2?'GK':({17:'ST',21:'LM',22:'RM',24:'DF'})[id]];
 const [english,nation,number,celebration,secondary=[]]=bio[id]||[name,'',shirts[id],id%2?'punch':'group'];
 cards[id]={id,model:id,name,short,english,nation,number,position,secondary,height,celebration,
  portrait:'./art/faces/'+id+(id>=35?'.svg':'.webp'),design:'night',edition:'night-'+id,...profiles[id],traits:[]};
}
export const profile=p=>cards[p.identity||p.id];
export function card(id,role,number,tag='',slot){
 const c=cards[id];
 return '<div class="face '+c.design+'"><small><b>'+c.rating+'</b> '+(role||c.position)+' <i>#'+(number||c.number)+'</i></small><img alt="" src="'+portrait(id,slot)+'"><strong>'+c.name+'</strong>'+(tag?'<em>'+tag+'</em>':'')+'</div>';
}

export function portrait(id,slot){
 return slot>=17&&id<35&&roster[id]?'./art/faces/city-'+id+'.webp':cards[id].portrait;
}
