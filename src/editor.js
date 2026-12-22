import {defaultClub,validateClub,validateCrest,kitKeys,maxLayers,sponsors} from './core/club.js';

const shapes=[
 'M6 7H94V42Q94 78 50 97Q6 78 6 42Z',
 'M50 3A47 47 0 1 0 50 97A47 47 0 1 0 50 3Z',
 'M50 2L96 50L50 98L4 50Z',
 'M50 2L93 25V75L50 98L7 75V25Z',
 'M7 7H93V68L50 97L7 68Z',
 'M23 4H77L96 23V77L77 96H23L4 77V23Z',
 'M4 16Q25 18 50 3Q75 18 96 16L87 65L50 97L13 65Z',
 'M50 3Q92 3 92 49Q92 97 50 97Q8 97 8 49Q8 3 50 3Z',
 'M5 5L33 16L50 4L67 16L95 5L88 71L50 97L12 71Z',
 'M50 3L96 38L78 94H22L4 38Z',
 'M4 5H96L87 74Q57 81 50 97Q43 81 13 74Z',
 'M4 30Q4 4 30 4H70Q96 4 96 30V70Q96 96 70 96H30Q4 96 4 70Z'
];
const patterns=['단색','세로줄','가로줄','반반','사선','체크','브이','중앙 띠','어깨 배색','가는 줄','그라데이션','다이아','물결','투톤 십자','지그재그','도트'];
const patternPaths=[
 '','M0 0H9V20H0Z','M0 0V9H20V0Z',null,'M-5 5L5 -5M0 20L20 0M15 25L25 15',
 'M0 0H10V10H0ZM10 10H20V20H10Z',null,null,null,'M0 0H2V20H0ZM10 0H12V20H10Z',null,
 'M10 0L20 10L10 20L0 10Z','M0 8Q5 0 10 8T20 8V16Q15 24 10 16T0 16Z',null,
 'M0 0L10 8L20 0V10L10 18L0 10Z','M10 5A5 5 0 1 0 10 15A5 5 0 1 0 10 5Z'
];
const labels='별 번개 왕관 트로피 방패 공 독수리 불꽃 달 태양 다이아 하트 날개 검 닻 산 파도 화살표 체스말 소나무 혜성 마름모 사자 성벽 타깃 세줄 깃발 클로버 연꽃 고리 문구'.split(' ');
const symbols=[
 'M50 2L62 34L98 36L70 59L80 95L50 74L20 95L30 59L2 36L38 34Z',
 'M52 1H86L59 39H87L20 99L39 56H12Z',
 'M4 20L30 44L50 7L70 44L96 20L84 71H16ZM16 78H84V90H16Z',
 'M25 8H75V16H97Q96 52 69 53Q64 65 56 66V81H77V93H23V81H44V66Q36 65 31 53Q4 52 3 16H25ZM25 25H14Q15 37 27 42ZM75 25H86Q85 37 73 42Z',
 'M6 7H94V42Q94 78 50 97Q6 78 6 42ZM50 19V81Q80 64 80 39V19Z',
 'M50 3A47 47 0 1 0 50 97A47 47 0 1 0 50 3ZM50 11L81 32L69 68H31L19 32ZM50 31L69 44L62 65H38L31 44Z',
 'M0 11L42 36L39 25L55 17L72 27L60 31L59 36L100 11L87 43L64 51L84 57L59 64L67 89L50 80L33 89L41 64L16 57L36 51L13 43Z',
 'M49 2Q82 21 62 45L83 30Q104 85 57 97Q79 79 50 58Q52 75 35 76L44 98Q-13 74 34 31L33 52Q57 38 49 2Z',
 'M70 5A47 47 0 1 0 94 66A41 41 0 0 1 70 5Z',
 'M50 0L62 21L86 14L79 38L100 50L79 62L86 86L62 79L50 100L38 79L14 86L21 62L0 50L21 38L14 14L38 21ZM50 31A19 19 0 1 0 50 69A19 19 0 1 0 50 31Z',
 'M20 12H80L99 40L50 94L1 40ZM50 20L29 41L50 80L71 41Z',
 'M50 95Q-16 43 10 15Q30 -1 50 26Q70 -1 90 15Q116 43 50 95Z',
 'M0 15H98L83 34H20ZM22 41H77L65 58H37ZM40 65H62L51 85Z',
 'M50 1L64 25L57 65H79V76H57V96H43V76H21V65H43L36 25Z',
 'M50 2A16 16 0 0 0 43 33V39H22V48H43V80L21 65L28 60L1 54L12 82L15 74L50 98L85 74L88 82L99 54L72 60L79 65L57 80V48H78V39H57V33A16 16 0 0 0 50 2ZM50 11A7 7 0 1 0 50 25A7 7 0 1 0 50 11Z',
 'M0 85L37 12L55 45L74 23L100 85ZM36 31L20 62L36 51L51 62Z',
 'M2 72Q32 4 91 28Q56 36 62 63Q69 77 98 52Q74 110 33 69Q20 58 2 72Z',
 'M3 44L50 7L97 44V71L50 34L3 71ZM29 70L50 52L71 70L50 89Z',
 'M24 79Q29 63 54 47L15 54L9 40L36 16L34 2Q91 19 77 76ZM17 83H85V95H17ZM39 24L35 31L46 26Z',
 'M50 1L80 37H64L91 61H72L98 83H58V98H42V83H2L28 61H9L36 37H20Z',
 'M84 3L65 32L97 27L65 58L91 52L51 88A30 30 0 0 1 10 45L48 8L40 34Z',
 'M50 0L96 50L50 100L4 50ZM50 19L20 50L50 81L80 50ZM50 33L66 50L50 67L34 50Z',
 'M7 9L25 17L50 4L75 17L93 9L89 36L99 52L76 78L50 97L24 78L1 52L11 36ZM15 33L40 42L35 51ZM85 33L60 42L65 51ZM36 61L50 75L64 61Z',
 'M7 12H25V26H41V12H59V26H75V12H93V46H85V88H61V62A11 11 0 0 0 39 62V88H15V46H7Z',
 'M50 3A47 47 0 1 0 50 97A47 47 0 1 0 50 3ZM50 15A35 35 0 1 0 50 85A35 35 0 1 0 50 15ZM50 30A20 20 0 1 0 50 70A20 20 0 1 0 50 30Z',
 'M0 85L27 38H43L16 85ZM27 85L61 23H77L43 85ZM55 85L95 12V41L71 85Z',
 'M14 5H24V13Q41 1 57 14T92 12V54Q75 68 57 55T24 55V96H14Z',
 'M52 45C-5 -7 103 -7 52 45C107 -6 107 102 52 51C104 105 -5 105 46 51C-8 102 -8 -6 46 45Z',
 'M50 81Q15 42 50 4Q85 42 50 81ZM41 81Q3 81 3 26Q24 33 41 81ZM59 81Q76 33 97 26Q97 81 59 81ZM8 86H92L72 96H28Z',
 'M30 16A30 30 0 1 0 30 76A30 30 0 1 0 30 16ZM30 27A19 19 0 1 0 30 65A19 19 0 1 0 30 27ZM70 25A30 30 0 1 0 70 85A30 30 0 1 0 70 25ZM70 36A19 19 0 1 0 70 74A19 19 0 1 0 70 36Z'
];
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function symbol(l){
 const t=escape(l.text||'·');
 return l.symbol===30?'<text x="50" y="66" text-anchor="middle" font-family="sans-serif" font-size="47" font-weight="900" lengthAdjust="spacingAndGlyphs" textLength="'+Math.min(158,34*[...t].length)+'">'+t+'</text>':'<path fill-rule="evenodd" d="'+symbols[l.symbol]+'"/>';
}
function svg(c,selected=-1){
 const {shape,pattern:p,accent:a}=c,clip=shapes[shape];
 const geometry={3:'M50 0H100V100H50Z',6:'M0 15L50 48L100 15V40L50 73L0 40Z',7:'M31 0H69V100H31Z',8:'M0 0H100V31H0Z',13:'M39 0H61V39H100V61H61V100H39V61H0V39H39Z'};
 const layers=c.layers.map((l,i)=>'<g data-layer="'+i+'" transform="translate('+l.x+' '+l.y+') rotate('+l.angle+') scale('+l.size/100+') translate(-50 -50)" fill="'+l.color+'">'+symbol(l)+(selected===i?'<rect width="100" height="100" stroke="#ffffff" stroke-dasharray="4 3" stroke-width=".65" fill="none"/>':'')+'</g>').join('');
 return '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 100 100"><defs><clipPath id="ceMask"><path d="'+clip+'"/></clipPath><linearGradient id="ceFade" x2="0" y2="1"><stop stop-color="'+c.base+'"/><stop offset="1" stop-color="'+a+'"/></linearGradient><pattern id="ceTile" width="20" height="20" patternUnits="userSpaceOnUse"><path fill="'+a+'" '+(p===4?'stroke="'+a+'" stroke-width="8" ':'')+'d="'+(patternPaths[p]||'')+'"/></pattern></defs><g clip-path="url(#ceMask)"><rect width="100" height="100" fill="'+c.base+'"/>'+(geometry[p]?'<path d="'+geometry[p]+'" fill="'+a+'"/>':'<rect width="100" height="100" fill="url(#'+(p===10?'ceFade':'ceTile')+')"/>')+layers+'<path pointer-events="none" fill="none" stroke="'+c.border+'" stroke-width="'+c.width*2+'" d="'+clip+'"/></g></svg>';
}
const cache=new Map();
export function crestURL(crest){
 let c;
 try{c=validateCrest(crest);}catch{c=defaultClub().crest;}
 const key=JSON.stringify(c);
 if(!cache.has(key)){
  if(cache.size>=96)cache.delete(cache.keys().next().value);
  cache.set(key,'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg(c)));
 }
 return cache.get(key);
}

const tabs={info:'기본 정보',crest:'엠블럼',kit:'유니폼'};
const positions={home:'홈',away:'원정',gk:'골키퍼'};
const dyes=['상의','하의','양말','패턴','목깃','소매','등번호','이름'];
const outlines=['클래식','원형','다이아','육각','방패','팔각','아치','타원','왕관','오각','기사','라운드'];
const clip=(v,a=0,b=100)=>Math.max(a,Math.min(b,Math.round(v)));
const color=(k,label,c)=>'<label class="ce-ink">'+label+'<input type="color" data-property="'+k+'" value="'+c+'"></label>';
const slider=(k,label,value,min=0,max=100)=>'<label class="ce-slide">'+label+'<input data-property="'+k+'" type="range" min="'+min+'" max="'+max+'" value="'+value+'"><output>'+value+'</output></label>';
const select=(k,title,texts,selected,strings=false)=>'<label class="ce-select">'+title+'<select data-property="'+k+'">'+texts.map((label,i)=>'<option value="'+(strings?label:i)+'" '+(selected===(strings?label:i)?'selected':'')+'>'+(label||'없음')+'</option>').join('')+'</select></label>';
const choices=(list,current,key)=>Object.entries(list).map(([k,text])=>'<button data-'+key+'="'+k+'" aria-pressed="'+(current===k)+'">'+text+'</button>').join('');
const icons=(a,active,key,values)=>a.map((name,i)=>'<button title="'+name+'" aria-label="'+name+'" data-'+key+'="'+i+'" aria-pressed="'+(i===active)+'"><svg viewBox="0 0 100 100" aria-hidden="true">'+values(i)+'</svg></button>').join('');

export function openEditor(club,save,tab='info'){
 if(document.querySelector('#club-editor'))return;
 let draft=validateClub(club),selected=draft.crest.layers.length-1,which='home',busy=false,generation=0,preview,drag;
 const dialog=document.createElement('dialog');
 dialog.id='club-editor';dialog.setAttribute('aria-label','구단 편집');
 document.body.append(dialog);
 dialog.innerHTML=`
 <div class="ce-header">
  <div><small>MY CLUB　 /　 STUDIO</small><h2>구단 편집</h2></div>
  <nav aria-label="편집 메뉴"></nav>
  <div class="ce-history"><button data-do="undo" title="실행 취소">↶</button><button data-do="redo" title="다시 실행">↷</button></div>
 </div>
 <div class="ce-content"></div>
 <div class="ce-bottom"><button data-do="reset">초기화</button><span role="status"></span><button data-do="cancel">취소</button><button data-do="save">저장하기</button></div>`;
 const find=q=>dialog.querySelector(q),notice=find('[role="status"]'),content=find('.ce-content');
 const undo=[],redo=[];
 const snapshot=()=>JSON.stringify({draft,selected,tab,which});
 const historyButtons=()=>{
  find('[data-do="undo"]').disabled=!undo.length;
  find('[data-do="redo"]').disabled=!redo.length;
 };
 let pending=null;
 function remember(initial){
  if(!initial||initial===snapshot())return;
  if(undo.length>=60)undo.shift();
  undo.push(initial);redo.length=0;historyButtons();
 }
 function commit(){
  if(pending){remember(pending);pending=null;}
 }
 function restore(src,dst){
  commit();
  if(!src.length)return;
  dst.push(snapshot());
  ({draft,selected,tab,which}=JSON.parse(src.pop()));
  render();
 }
 function layerList(){
  const c=draft.crest,l=c.layers[selected];
  return '<div class="ce-stack"><h3>레이어 <small>'+c.layers.length+' / '+maxLayers+'</small></h3><div class="ce-list">'+c.layers.map((item,i)=>'<button data-slot-index="'+i+'" aria-pressed="'+(i===selected)+'"><span style="background:'+item.color+'"></span>'+escape(item.symbol===30?item.text||"문구":labels[item.symbol])+'</button>').reverse().join('')+
  (!c.layers.length?'<p>심볼 또는 문구를 추가하세요.</p>':'')+'</div></div>'+
  (l?'<div class="ce-row"><button data-do="up" '+(selected===c.layers.length-1?'disabled':'')+'>위로</button><button data-do="down" '+(!selected?'disabled':'')+'>아래로</button><button data-do="copy" '+(c.layers.length>=maxLayers?'disabled':'')+'>복제</button><button data-do="remove">삭제</button></div>'+
   (l.symbol===30?'<label>문구<input type="text" maxlength="12" data-property="layer.text" value="'+escape(l.text)+'"></label>':'')+
   color('layer.color','색상',l.color)+slider('layer.size','크기',l.size,6)+slider('layer.angle','회전',l.angle,-180,180)+slider('layer.x','가로',l.x)+slider('layer.y','세로',l.y):'');
 }
 function refresh(){
  const c=draft.crest;
  if(tab==='info'){
   find('.ce-title').textContent=draft.name;find('.ce-caption').textContent=draft.abbr+'　/　'+draft.manager;
  }else if(tab==='kit')preview?.update(draft.kits[which],c);
  else{
   find('.ce-canvas').innerHTML=svg(c,selected);
   const l=c.layers[selected];
   if(l){
    const name=find('[data-slot-index="'+selected+'"]');
    name.firstElementChild.style.background=l.color;
    name.lastChild.textContent=l.symbol===30?l.text||'문구':labels[l.symbol];
    for(const k of ['size','angle','x','y']){
     const f=find('[data-property="layer.'+k+'"]');
     f.value=l[k];f.nextElementSibling.textContent=l[k];
    }
   }
  }
 }
 function render(){
  const id=++generation,c=draft.crest,k=draft.kits[which];
  preview?.();preview=null;
  notice.textContent='';
  dialog.dataset.tab=tab;
  find('nav').innerHTML=choices(tabs,tab,'tab-name');historyButtons();
  const plate='<div class="ce-stage">';
  if(tab==='info'){
   content.innerHTML=plate+'<img class="ce-badge" alt="구단 엠블럼" src="'+crestURL(c)+'"><strong class="ce-title"></strong><span class="ce-caption"></span></div>'+
    '<section><h3>구단 프로필</h3><p>경기와 온라인 로비에 표시할 이름을 정하세요.</p>'+
    [['name','구단명',20],['manager','감독 닉네임',12],['abbr','영문 약칭',3]].map(([key,text,max])=>'<label>'+text+'<input type="text" autocomplete="off" data-property="'+key+'" maxlength="'+max+'" value="'+escape(draft[key])+'"><small>'+(key==='abbr'?'영문 3자':'2~'+max+'자')+'</small></label>').join('')+
    '<button class="ce-link" data-tab-name="crest">엠블럼 디자인　→</button></section>';
  }else if(tab==='crest'){
   content.innerHTML=plate+'<div class="ce-canvas" tabindex="0" aria-label="엠블럼 편집 영역"></div><span>드래그 또는 방향키로 이동</span></div>'+
    '<section class="ce-material"><h3>외곽 형태</h3><div class="ce-icons">'+icons(outlines,c.shape,'shape',i=>'<path d="'+shapes[i]+'"/>')+'</div>'+
    select('crest.pattern','배경 패턴',patterns,c.pattern)+
    '<div class="ce-dyes">'+color('crest.base','바탕',c.base)+color('crest.accent','패턴',c.accent)+color('crest.border','테두리',c.border)+'</div>'+
    slider('crest.width','두께',c.width,0,9)+'<h3>심볼 추가</h3><div class="ce-icons">'+icons(labels.slice(0,30),-1,'symbol',i=>symbol({symbol:i}))+'</div><button class="ce-link" data-symbol="30">＋ 문구 추가</button></section>'+
    '<section class="ce-properties">'+layerList()+'</section>';
   const pad=find('.ce-canvas');
   pad.onpointerdown=e=>{
    const point=e.target.closest('[data-layer]');
    if(!point||busy||drag)return;
    commit();selected=Number(point.dataset.layer);find('.ce-properties').innerHTML=layerList();
    const l=c.layers[selected];
    drag={id:e.pointerId,snapshot:snapshot(),x:e.clientX,y:e.clientY,sx:l.x,sy:l.y,scale:100/pad.getBoundingClientRect().width};
    pad.focus({preventScroll:true});pad.setPointerCapture(e.pointerId);refresh();
   };
   pad.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const l=c.layers[selected];
    l.x=clip(drag.sx+(e.clientX-drag.x)*drag.scale);
    l.y=clip(drag.sy+(e.clientY-drag.y)*drag.scale);
    refresh();
   };
   pad.onlostpointercapture=e=>{if(drag?.id===e.pointerId){remember(drag.snapshot);drag=null;}};
  }else{
   content.innerHTML=plate+'<div class="ce-orbit"></div><span>360°　/　드래그하여 회전</span></div>'+
    '<section><div class="ce-row">'+choices(positions,which,'kit-name')+'</div><h3>원단 및 배색</h3>'+
    select('kit.pattern','상의 패턴',patterns,k.pattern)+'<div class="ce-dyes">'+kitKeys.map((prop,i)=>color('kit.'+prop,dyes[i],k[prop])).join('')+'</div>'+
    select('kit.sponsor','가상 스폰서',sponsors,k.sponsor,true)+'<p>경기에서 유니폼 색이 겹치면 원정팀이 자동으로 갈아입어요.</p></section>';
   const orbit=find('.ce-orbit');orbit.textContent='모델 준비 중…';
   import('./view/uniform.js').then(({previewKit})=>{
    if(id!==generation||!dialog.open)return;
    orbit.textContent='';preview=previewKit(orbit,k,c);
   }).catch(()=>{if(id===generation)orbit.textContent='3D 미리보기를 불러오지 못했어요. WebGL 2 지원을 확인해 주세요.';});
  }
  refresh();
 }
 function change(e){
  const f=e.target,path=f.dataset.property;
  if(!path||busy)return;
  pending??=snapshot();
  const [where,key]=path.split('.');
  let value=f.value;
  if(f.type==='range'||key==='pattern')value=Number(value);
  if(f.type==='range')f.nextElementSibling.textContent=value;
  if(!key)draft[where]=where==='abbr'?value.toUpperCase():value;
  else (where==='layer'?draft.crest.layers[selected]:where==='kit'?draft.kits[which]:draft.crest)[key]=value;
  if(pending!==snapshot()){find('[data-do="undo"]').disabled=false;find('[data-do="redo"]').disabled=true;}
  refresh();
 }
 dialog.oninput=change;
 dialog.onchange=e=>{change(e);commit();};
 dialog.onclick=async event=>{
  const b=event.target.closest('button');
  if(!b||busy||drag)return;
  commit();
  const {tabName,kitName,slotIndex,symbol,shape,do:action}=b.dataset;
  if(tabName){tab=tabName;render();return;}
  if(kitName){
   which=kitName;
   if(!preview)return render();
   const current=draft.kits[which];
   for(const el of content.querySelectorAll('[data-kit-name]'))el.setAttribute('aria-pressed',el===b?'true':'false');
   for(const f of content.querySelectorAll('[data-property]'))f.value=current[f.dataset.property.split('.')[1]];
   refresh();return;
  }
  if(slotIndex!=null){selected=Number(slotIndex);find('.ce-properties').innerHTML=layerList();refresh();return;}
  if(action==='cancel')return dialog.close();
  if(action==='undo')return restore(undo,redo);
  if(action==='redo')return restore(redo,undo);
  if(action==='save'){
   try{
    const clean=validateClub(draft);busy=true;content.inert=true;notice.textContent='저장 중…';
    await save(clean);dialog.close();
   }catch(err){notice.textContent=err.message||'저장에 실패했어요.';}
   finally{busy=false;content.inert=false;}
   return;
  }
  const before=snapshot(),list=draft.crest.layers,l=list[selected];
  if(shape!=null)draft.crest.shape=Number(shape);
  else if(symbol!=null||action==='copy'){
   if(list.length>=maxLayers){notice.textContent='레이어는 최대 '+maxLayers+'개까지 추가할 수 있어요.';return;}
   const text=Number(symbol)===30;
   list.push(action==='copy'?{...l,x:clip(l.x+6),y:clip(l.y+6)}:
    {symbol:Number(symbol),text:text?draft.abbr:'',size:text?35:45,x:50,y:50,color:'#ffffff',angle:0});
   selected=list.length-1;
  }else if(action==='remove'){list.splice(selected,1);selected=Math.min(selected,list.length-1);}
  else if(action==='up'||action==='down'){
   const next=selected+(action==='up'?1:-1);
   [list[selected],list[next]]=[list[next],list[selected]];selected=next;
  }else if(action==='reset'){
   const def=defaultClub();
   if(tab==='info')for(const key of ['name','manager','abbr'])draft[key]=def[key];
   else if(tab==='kit')draft.kits[which]=def.kits[which];
   else{draft.crest=def.crest;selected=draft.crest.layers.length-1;}
  }
  const scroll=find('.ce-material')?.scrollTop;
  remember(before);render();
  if(scroll)find('.ce-material').scrollTop=scroll;
 };
 dialog.onkeydown=e=>{
  e.stopPropagation();
  if(e.isComposing||busy||drag)return;
  if(e.target.tagName!=='INPUT'&&(e.ctrlKey||e.metaKey)&&e.code==='KeyZ'){
   e.preventDefault();if(e.shiftKey)restore(redo,undo);else restore(undo,redo);
  }
  if(e.target.matches('.ce-canvas')&&e.key.startsWith('Arrow')&&selected>=0){
   e.preventDefault();commit();const before=snapshot(),l=draft.crest.layers[selected];
   l.x=clip(l.x+Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft'));
   l.y=clip(l.y+Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp'));
   remember(before);refresh();
  }
 };
 dialog.oncancel=e=>{if(busy)e.preventDefault();};
 dialog.onclose=()=>{generation++;preview?.();dialog.remove();};
 dialog.showModal();render();
}
