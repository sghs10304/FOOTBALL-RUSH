import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';

test('entry, CSS and all transitive game modules use the same cache version',()=>{
 const {version}=JSON.parse(readFileSync('package.json','utf8'));
 const html=readFileSync('index.html','utf8');
 const {imports}=JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]);
 for(const file of readdirSync('src',{recursive:true}).filter(path=>path.endsWith('.js'))){
  const path='./src/'+file.replaceAll('\\','/');
  assert.equal(imports[path],path+'?v='+version);
 }
 assert(html.includes('src="'+imports['./src/main.js']+'"'));
 assert(html.includes('href="./styles.css?v='+version+'"'));
});
