import {defaultClub,validateClub,resolveKits} from './core/club.js';
import {profile} from './cards.js';
import {shirts} from './core/match.js';
export const city=defaultClub();
Object.assign(city,{name:'NIGHT CITY',manager:'시티',abbr:'CTY'});
Object.assign(city.crest,{base:'#540b29',accent:'#972039',border:'#ff94a9'});
city.crest.layers[0].symbol=3;city.crest.layers[0].color='#ffbbaf';city.crest.layers[1].text='CITY';
Object.assign(city.kits.home,{shirt:'#df2a52',shorts:'#290d22',sleeve:'#ae1d38',accent:'#ae183a',pattern:1});
Object.assign(city.kits.gk,{shirt:'#ef7723',sleeve:'#fd8222',accent:'#b34729'});
export function readTeams(raw){
 return [defaultClub(),city].map((fallback,i)=>{try{return validateClub(raw?.[i]);}catch{return fallback;}});
}
const cache=new WeakMap();
export function fieldKits(pair){
 if(!cache.has(pair))cache.set(pair,resolveKits(pair));
 return cache.get(pair);
}
export function uniformFor(clubs,p){
 if(!clubs)return;
 const side=+(p.id===1||p.id>=17),c=clubs[side];
 return {kit:p.id<=2?c.kits.gk:fieldKits(clubs)[side],crest:c.crest,name:profile(p)?.short||c.abbr,number:shirts[p.id]||1};
}
export function teamName(s,away){
 const side=+(!!away!==!!s.guest);
 return s.clubs?.[side]?.abbr||(side?'CITY':'RUSH');
}
export function releaseModel(m){
 if(!m)return;
 for(const obj of [m.root,m.ring,m.shadow]){
  obj.removeFromParent();
  obj.traverse(o=>{
   o.userData.freeHead?.();
   if(o.geometry&&!o.geometry.userData.shared)o.geometry.dispose();
   if(o.material&&!o.material.userData.shared&&!o.material.map)o.material.dispose();
  });
 }
}
