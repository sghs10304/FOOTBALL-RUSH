// On the local game page, run await (await import('./tests/editor.browser.js')).testEditor().
// This exercises the shipped dialog and real player renderer without writing to a user's account.
import {defaultClub,validateClub} from '../src/core/club.js';
import {openEditor} from '../src/editor.js';
import {renderPattern} from '../src/view/uniform.js';

const assert=(ok,description)=>{if(!ok)throw Error(description);};
const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
async function waitFor(condition){
 const deadline=performance.now()+10000;
 while(!condition()){
  assert(performance.now()<deadline,'editor did not reach expected state');
  await frame();
 }
}
export async function testEditor(){
 const club=defaultClub(),renders=new Set();
 const surface=document.createElement('canvas');
 surface.width=surface.height=64;
 const ctx=surface.getContext('2d');
 for(let pattern=0;pattern<16;pattern++){
  renderPattern(ctx,{...club.kits.home,pattern},64);
  renders.add(surface.toDataURL());
 }
 assert(renders.size===16,'duplicate kit print');
 let saved,calls=0;
 const save=value=>{saved=validateClub(value);calls++;};
 const dialog=()=>document.querySelector('#club-editor');
 assert(!dialog(),'close editor before test');
 const button=sel=>dialog().querySelector(sel).click();
 const set=(key,value)=>{
  const el=dialog().querySelector('[data-property="'+key+'"]');
  el.value=value;
  for(const type of ['input','change'])el.dispatchEvent(new Event(type,{bubbles:true}));
 };
 const close=()=>waitFor(()=>!dialog());
 try{
  openEditor(club,save);
  set('name','A');button('[data-do=save]');
  assert(dialog().open&&!calls,'invalid club saved');
  set('name','NORTH 01');button('nav [data-tab-name=crest]');
  assert(dialog().querySelectorAll('[data-shape]').length===12,'missing outlines');
  assert(dialog().querySelectorAll('[data-symbol]').length===31,'missing symbols or lettering');
  button('[data-shape="8"]');button('[data-symbol="14"]');
  set('layer.angle',35);button('[data-do=copy]');button('[data-do=down]');
  button('[data-do=undo]');button('[data-do=redo]');button('[data-do=remove]');
  button('[data-symbol="30"]');set('layer.text','NORTH');set('layer.x',43);
  button('nav [data-tab-name=kit]');
  await waitFor(()=>dialog().querySelector('.ce-orbit canvas:not([aria-busy])'));
  for(const [index,key] of ['home','away','gk'].entries()){
   button('[data-kit-name='+key+']');set('kit.pattern',12+index);set('kit.shorts','#11000'+index);
   await frame();
  }
  dialog().querySelector('.ce-orbit canvas').dispatchEvent(new MouseEvent('dblclick'));
  await frame();
  button('[data-do=save]');await close();
  assert(calls===1&&saved.name==='NORTH 01'&&club.name==='RUSH FC','commit or draft isolation');
  assert(saved.crest.shape===8&&saved.crest.layers.length===4,'shape or layer count');
  const [,,symbol,text]=saved.crest.layers;
  assert(symbol.angle===35&&symbol.x===50&&symbol.symbol===14,'transforms / history');
  assert(text.x===43&&text.text==='NORTH','lettering');
  for(const [index,key] of ['home','away','gk'].entries()){
   assert(saved.kits[key].pattern===12+index&&saved.kits[key].shorts==='#11000'+index,'kit isolation');
  }
  openEditor(saved,save,'crest');button('[data-do=reset]');button('[data-do=cancel]');await close();
  assert(calls===1&&saved.crest.shape===8,'cancel altered club');
  return 'PASS | prints, layers, history, validation, WebGL preview, save, cancel';
 }finally{dialog()?.close();}
}
