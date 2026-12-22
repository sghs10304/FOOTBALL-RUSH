// A low thud and a short filtered burst from the boot. No downloaded samples.
export function kickAudio(){
 let audio,noise,last;
 function enable(){
  if(!window.AudioContext)return;
  if(!audio){
   audio=new AudioContext();
   noise=audio.createBuffer(1,Math.ceil(audio.sampleRate*.09),audio.sampleRate);
   const samples=noise.getChannelData(0);
   for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
  }
  if(audio.state==='suspended')audio.resume().catch(()=>{});
 }
 function play(event){
  if(!audio||!event||event===last)return;
  last=event;
  const t=audio.currentTime,volume=(event.pass?.11:event.perfect?.4:.24)*(.5+event.power*.65);
  const bass=audio.createOscillator(),hit=audio.createBufferSource(),filter=audio.createBiquadFilter();
  function envelope(source,peak,end){
   const gain=audio.createGain();
   gain.gain.setValueAtTime(.0001,t);
   gain.gain.linearRampToValueAtTime(peak,t+.003);
   gain.gain.exponentialRampToValueAtTime(.0001,t+end);
   source.connect(gain);gain.connect(audio.destination);
  }
  bass.frequency.setValueAtTime(event.pass?185:150,t);
  bass.frequency.exponentialRampToValueAtTime(50,t+.12);
  envelope(bass,volume,.22);bass.start(t);bass.stop(t+.24);
  hit.buffer=noise;filter.type='bandpass';filter.frequency.value=1450+1050*event.power;
  hit.connect(filter);envelope(filter,volume*1.7,.085);hit.start(t);
 }
 function cheer(){
  if(!audio)return;
  const t=audio.currentTime;
  const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();
  src.buffer=noise;src.loop=true;filter.type='bandpass';
  filter.frequency.setValueAtTime(620,t);filter.frequency.linearRampToValueAtTime(1180,t+.45);
  gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.19,t+.17);
  gain.gain.exponentialRampToValueAtTime(.001,t+1.95);
  src.connect(filter).connect(gain).connect(audio.destination);src.start(t);src.stop(t+2);
  for(const [i,f] of [392,494,587,784].entries()){
   const note=audio.createOscillator(),g=audio.createGain(),at=t+i*.085;
   note.frequency.value=f;g.gain.setValueAtTime(.07,at);g.gain.exponentialRampToValueAtTime(.0001,at+.58);
   note.connect(g).connect(audio.destination);note.start(at);note.stop(at+.6);
  }
 }
 function whistle(count){
  if(!audio)return;
  for(let i=0;i<count;i++){
   const t=audio.currentTime+i*.21,end=t+(i===count-1?.31:.123);
   const note=audio.createOscillator(),gain=audio.createGain();
   note.frequency.setValueAtTime(1700,t);note.frequency.linearRampToValueAtTime(1930,t+.04);
   note.frequency.linearRampToValueAtTime(1820,end);
   gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.034,t+.014);
   gain.gain.linearRampToValueAtTime(.022,end-.035);gain.gain.linearRampToValueAtTime(0,end);
   note.connect(gain).connect(audio.destination);note.start(t);note.stop(end);
  }
 }
 function select(){
  enable();if(!audio)return;
  const t=audio.currentTime,n=audio.createOscillator(),gain=audio.createGain();
  n.frequency.setValueAtTime(620,t);n.frequency.exponentialRampToValueAtTime(940,t+.06);
  gain.gain.setValueAtTime(.025,t);gain.gain.exponentialRampToValueAtTime(.0001,t+.095);
  n.connect(gain).connect(audio.destination);n.start(t);n.stop(t+.1);
 }
 return {enable,play,cheer,whistle,select};
}
