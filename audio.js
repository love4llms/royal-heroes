const RoyalSound = (() => {
 let ctx, beat=0, timer, battle=false;
 const channels={}, enabled={}, notes=[62,69,74,76,69,67,64,69,62,67,69,74,76,74,69,67];
 function audio(){
  if(!ctx){try{ctx=new (window.AudioContext||window.webkitAudioContext)();for(const key of ['music','fx']){channels[key]=ctx.createGain();channels[key].connect(ctx.destination);channels[key].gain.value=enabled[key]?1:0}}catch{return}}
  if(ctx.state==='suspended')ctx.resume().catch(()=>{});
 }
 function note(key,midi,delay,len,volume,type='sine'){
  if(!ctx||!enabled[key]||document.hidden)return;
  const t=ctx.currentTime+delay,o=ctx.createOscillator(),g=ctx.createGain();
  o.type=type;o.frequency.value=440*2**((midi-69)/12);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(g);g.connect(channels[key]);o.start(t);o.stop(t+len+.02);o.onended=()=>{o.disconnect();g.disconnect()};
 }
 function tick(){if(!battle||document.hidden)return;note('music',notes[beat%16],0,.48,.055,'triangle');if(beat%4===0)note('music',beat%8?43:38,0,.8,.07);beat++}
 function stop(){battle=false;clearInterval(timer)}
 for(const [key,label] of [['music','樂'],['fx','音效']]){
  try{enabled[key]=localStorage.getItem('royal-'+key)!=='off'}catch{enabled[key]=true}
  const btn=document.getElementById(key);function display(){btn.textContent=label+(enabled[key]?'開':'關');btn.setAttribute('aria-pressed',enabled[key])}display();
  btn.onclick=()=>{enabled[key]=!enabled[key];audio();if(channels[key])channels[key].gain.value=enabled[key]?1:0;try{localStorage.setItem('royal-'+key,enabled[key]?'on':'off')}catch{}display()};
 }
 return {start(){audio();stop();battle=true;beat=0;tick();timer=setInterval(tick,340)},stop,
 cast(id){for(let i=0;i<3;i++)note('fx',55+id*2+i*3,i*.05,.19,.065,'triangle')},
 hit(heal,crit,blocked){const ns=heal?[76,81,88]:blocked?[53,47]:crit?[48,36,29]:[49,36];ns.forEach((n,i)=>note('fx',n,i*.045,heal?.26:.13,.09,heal?'sine':'triangle'))},
 end(win){stop();(win?[62,69,74,78]:[65,62,55]).forEach((n,i)=>note('fx',n,i*.13,.38,.07,'triangle'))}}
})();
