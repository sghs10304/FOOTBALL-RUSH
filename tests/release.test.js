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

test('home exposes the four playable tiles and disables all upcoming modes',()=>{
 const html=readFileSync('index.html','utf8');
 for(const id of ['start-btn','friendly','free','trial'])assert.equal(html.split('id="'+id+'"').length,2);
 const soon=html.split('<div class="soon"')[1].split('</div>')[0];
 const buttons=[...soon.matchAll(/<button([^>]*)>(.*?)<\/button>/g)];
 assert.equal(buttons.length,4);assert.match(buttons[0][1],/squad-btn/);
 for(const [,attrs,label] of buttons.slice(1)){
  assert.match(attrs,/\bdisabled\b/);assert.match(label,/준비 중/);
 }
 assert.match(readFileSync('art/captain.svg','utf8'),/<svg/);
});
