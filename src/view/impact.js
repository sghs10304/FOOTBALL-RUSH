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
  const t=audio.currentTime,volume=(event.pass?.11:.24)*(.5+event.power*.65);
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
 return {enable,play};
}
