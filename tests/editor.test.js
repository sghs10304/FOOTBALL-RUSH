import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultClub,validateClub,resolveKits,maxLayers} from '../src/core/club.js';
import {crestURL} from '../src/editor.js';

test('club fields and designs are canonical, bounded and copied',()=>{
 const base=defaultClub();
 const v=validateClub({...base,abbr:'rsh',name:'  ＲＵＳＨ   FC ',xp:999999});
 assert.deepEqual(v,base);
 v.kits.gk.shirt='#ffffff';
 assert.notEqual(v.kits.gk.shirt,base.kits.gk.shirt);
 for(const patch of [{name:'A'},{name:'a'.repeat(21)},{name:'Ｆ.Ｕ-ＣＫ'},{manager:'시 발'},{name:'<img src=x>'},{abbr:'한글팀'},{manager:'a'.repeat(13)}])
  assert.throws(()=>validateClub({...base,...patch}));
 for(const patch of [{shape:12},{pattern:16},{width:10},{layers:Array(maxLayers+1).fill(base.crest.layers[0])},{border:'url(x)'}])
  assert.throws(()=>validateClub({...base,crest:{...base.crest,...patch}}));
 for(const patch of [{symbol:31},{x:NaN},{angle:181},{y:101},{color:'#112233"'},{size:0},{text:'<script>'}]){
  const c=defaultClub();
  Object.assign(c.crest.layers[1],patch);
  assert.throws(()=>validateClub(c));
  assert.equal(crestURL(c.crest),crestURL(base.crest));
 }
 for(const patch of [{pattern:16},{pattern:1.5},{sponsor:'bad'},{name:'red'}]){
  const c=defaultClub();
  Object.assign(c.kits.away,patch);assert.throws(()=>validateClub(c));
 }
});
test('each crest component produces distinct SVG artwork',()=>{
 const {crest}=defaultClub();
 for(const [key,count] of [['shape',12],['symbol',30],['pattern',16]]){
  const urls=new Set();
  for(let i=0;i<count;i++){
   const c=structuredClone(crest);
   (key==='symbol'?c.layers[0]:c)[key]=i;
   const url=decodeURIComponent(crestURL(c));
   assert.match(url,/^data:image\/svg\+xml;charset=utf-8,<svg /);
   assert.doesNotMatch(url,/undefined|null/);
   urls.add(url);
  }
  assert.equal(urls.size,count);
 }
});
test('home, away, contrast fallback preserve saved kits',()=>{
 const a=defaultClub(),b=defaultClub();
 assert.equal(resolveKits([a,b])[1],b.kits.away);
 b.kits.home.shirt='#ff0033';
 assert.equal(resolveKits([a,b])[1],b.kits.home);
 for(const [same,contrast] of [['#fafafa','#091225'],['#000000','#ffffff']]){
  a.kits.home.shirt=b.kits.home.shirt=b.kits.away.shirt=same;
  const [home,away]=resolveKits([a,b]);
  assert.equal(home,a.kits.home);
  assert.equal(away.shirt,contrast);assert.equal(away.pattern,0);
  assert.equal(b.kits.away.shirt,same);
 }
});
test('opposite combinations of the same stripes trigger away colours',()=>{
 const a=defaultClub(),b=defaultClub();
 Object.assign(a.kits.home,{shirt:'#ffffff',accent:'#000000',pattern:1});
 Object.assign(b.kits.home,{shirt:'#000000',accent:'#ffffff',pattern:1});
 Object.assign(b.kits.away,{shirt:'#800000',pattern:0});
 assert.equal(resolveKits([a,b])[1],b.kits.away);
});
