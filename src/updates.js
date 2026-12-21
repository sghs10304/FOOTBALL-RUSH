export function newer(remote,current){
 if(!/^\d+\.\d+\.\d+$/.test(remote))return false;
 const a=remote.split('.'),b=current.split('.');
 for(let i=0;i<3;i++)if(+a[i]!==+b[i])return +a[i]>+b[i];
 return false;
}
export function monitorUpdates(safe){
 const current=new URL(import.meta.url).searchParams.get('v');
 const el=id=>document.getElementById(id),dialog=el('update');
 let latest,dismissed,busy=false;
 function show(){
  if(!latest||latest.version===dismissed||dialog.open||document.hidden||!safe())return;
  el('release-id').textContent='V'+latest.version+'　 /　 GAME UPDATE';
  el('release-notes').replaceChildren(...latest.notes.slice(0,3).map(note=>{
   const li=document.createElement('li');li.textContent=note;return li;
  }));
  dialog.showModal();
 }
 async function check(){
  if(busy||document.hidden)return;
  busy=true;
  try{
   const res=await fetch('./version.json?at='+Math.floor(Date.now()/60000),{cache:'no-store',signal:AbortSignal.timeout(15000)});
   const data=await res.json();
   if(newer(data.version,current)&&Array.isArray(data.notes)){latest=data;show();}
  }catch{}finally{busy=false;}
 }
 el('later').onclick=()=>dialog.close();
 dialog.onclose=()=>{dismissed=latest?.version;};
 el('upgrade').onclick=()=>{
  const url=new URL(location.href);
  url.searchParams.set('v',latest.version);url.searchParams.set('refresh',Date.now());
  location.replace(url.href);
 };
 document.addEventListener('visibilitychange',check);
 setInterval(check,180000);setInterval(show,2000);check();
}
