// Shared by the Worker and editor. Reconstruct objects to discard unknown fields.
// No arbitrary styles, paths, URLs or markup are part of a saved design.
export const sponsors=['','RUSH','ORBIT','NOVA','AXIOM','KICK LAB','SPECTRA','ZENITH'];
export const kitKeys=['shirt','shorts','socks','accent','collar','sleeve','number','name'];
export const maxLayers=12;
function kit(shirt,shorts,socks,accent,number,pattern){
 return {shirt,shorts,socks,accent,collar:number,sleeve:shirt,number,name:number,pattern,sponsor:'ORBIT'};
}
export function defaultClub(){
 return {name:'RUSH FC',manager:'감독',abbr:'RSH',
  crest:{shape:0,pattern:5,base:'#172447',accent:'#225675',border:'#7affdc',width:4,layers:[
   {symbol:1,color:'#7affdc',x:50,y:40,size:48,angle:0,text:''},
   {symbol:30,color:'#ffffff',x:50,y:71,size:38,angle:0,text:'RUSH'}]},
  kits:{
   home:kit('#0ab39b','#122343','#e6fffc','#46e5b7','#f6fffa',2),
   away:kit('#f5f7ff','#ebf8ff','#ffffff','#bedff1','#172447',7),
   gk:kit('#7946ef','#32194c','#442363','#c899ff','#ffffff',6)
  }};
}
function required(valid,message='잘못된 디자인 값이 있어요.'){
 if(!valid)throw new Error(message);
}
function object(v){
 required(v!==null&&typeof v==='object'&&!Array.isArray(v));
 return v;
}
function integer(n,min,max){
 required(Number.isInteger(n)&&n>=min&&n<=max);
 return n;
}
function color(v){
 required(typeof v==='string'&&/^#[\da-f]{6}$/i.test(v));
 return v.toLowerCase();
}
function label(raw,min,max,title){
 required(typeof raw==='string'&&raw.length<=100,title+'을 확인해 주세요.');
 const value=raw.normalize('NFKC').trim().replace(/ +/g,' ');
 const count=[...value].length;
 required(count>=min&&count<=max&&/^[\p{L}\p{N} ._-]+$/u.test(value)&&/[\p{L}\p{N}]/u.test(value),
  title+'은 글자, 숫자, 공백, . _ - 조합으로 '+min+'~'+max+'자까지 가능해요.');
 const compact=value.toLowerCase().replace(/[ ._-]/g,'');
 required(!/(씨발|시발|씨팔|시팔|ㅅㅂ|ᄉᄇ|병신|개새끼|개색기|지랄|좆|꺼져|씹새|fuck|shit|bitch|cunt|nigg[ae]|asshole)/iu.test(compact),'표현을 바꿔 주세요.');
 return value;
}
export function validateCrest(v){
 object(v);required(Array.isArray(v.layers)&&v.layers.length<=maxLayers);
 return {shape:integer(v.shape,0,11),pattern:integer(v.pattern,0,15),base:color(v.base),
  accent:color(v.accent),border:color(v.border),width:integer(v.width,0,9),
  layers:v.layers.map(l=>{
   object(l);
   const symbol=integer(l.symbol,0,30);
   return {symbol,color:color(l.color),x:integer(l.x,0,100),y:integer(l.y,0,100),
    size:integer(l.size,6,100),angle:integer(l.angle,-180,180),text:symbol===30?label(l.text,1,12,'문구'):''};
  })};
}
export function validateKit(v){
 object(v);required(sponsors.includes(v.sponsor));
 return {...Object.fromEntries(kitKeys.map(k=>[k,color(v[k])])),pattern:integer(v.pattern,0,15),sponsor:v.sponsor};
}
export function validateClub(v){
 object(v);object(v.kits);
 const name=label(v.name,2,20,'구단명'),manager=label(v.manager,2,12,'감독명');
 const abbr=label(v.abbr,3,3,'약칭').toUpperCase();
 required(/^[A-Z]{3}$/.test(abbr),'약칭은 영문 3자로 입력해 주세요.');
 return {name,manager,abbr,crest:validateCrest(v.crest),
  kits:{home:validateKit(v.kits.home),away:validateKit(v.kits.away),gk:validateKit(v.kits.gk)}};
}
function rgb(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));}
// At match distance, repeated stripes resolve into one colour. Estimate the
// accent coverage of each print in renderPattern before comparing two kits.
const coverage=[0,.5,.45,.5,.19,.5,.19,.27,.22,.13,.5,.5,.4,.22,.46,.1];
function fieldColor(kit){
 const accent=rgb(kit.accent),weight=coverage[kit.pattern];
 return rgb(kit.shirt).map((v,i)=>v+(accent[i]-v)*weight);
}
function distance([r,g,bv],[x,y,z]){
 return Math.hypot((x-r)*.85,y-g,(z-bv)*.7);
}
export function resolveKits([a,b]){
 const first=a.kits.home,base=rgb(first.shirt),mixed=fieldColor(first);
 for(const candidate of [b.kits.home,b.kits.away]){
  if(distance(base,rgb(candidate.shirt))>=116&&distance(mixed,fieldColor(candidate))>=93)return [first,candidate];
 }
 const light='#ffffff',dark='#091225';
 const [shirt,trim]=distance(mixed,rgb(light))>distance(mixed,rgb(dark))?[light,dark]:[dark,light];
 return [first,kit(shirt,shirt,shirt,trim,trim,0)];
}
