'use strict';
const Sound=(()=>{
  const tracks=['neon','last'].map(f=>new Audio('assets/'+f+'.mp3'));
  const pan=new Audio('assets/sizzle.mp3');pan.loop=true;
  let index=0,context,armed=false,blocked=false,opt,rate=0;
  tracks.forEach((t,i)=>{t.preload='auto';t.onended=()=>{index=1-i;sync()}});
  function sync(){
    if(!opt)return;
    const t=tracks[index], audible=armed&&!blocked&&!opt.muted;
    t.volume=.55*opt.music/100;
    if(audible&&opt.music){if(t.paused)t.play().catch(()=>{})}else t.pause();
    pan.volume=rate*opt.effects/100;
    if(audible&&opt.effects&&rate>.03){if(pan.paused)pan.play().catch(()=>{})}else pan.pause();
  }
  function unlock(){
    if(!armed){armed=true;
      try{context=new AudioContext()}catch{}
      sync();
    }
    if(context?.state==='suspended')context.resume().catch(()=>{});
  }
  // Non-musical interface ticks and warning signals.
  function cue(name='click'){
    if(!context||!opt||opt.muted||blocked||!opt.effects)return;
    const [from,to,duration,wave]=({
      click:[520,320,.055,'square'],toggle:[340,800,.085,'triangle'],flip:[165,620,.155,'triangle'],
      miss:[240,80,.22,'sawtooth'],serve:[690,1650,.2,'sine'],gold:[1340,1560,.11,'sine'],
      warn:[520,170,.19,'square'],ready:[930,930,.15,'sine'],soft:[280,180,.09,'triangle']
    })[name]||[700,550,.04,'triangle'];
    const osc=context.createOscillator(),gain=context.createGain(),t=context.currentTime;
    osc.type=wave;osc.frequency.setValueAtTime(from,t);osc.frequency.exponentialRampToValueAtTime(to,t+duration);
    gain.gain.setValueAtTime(.001,t);gain.gain.linearRampToValueAtTime((wave==='square'||wave==='sawtooth'?.039:.105)*opt.effects/100,t+.006);
    gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
    osc.connect(gain);gain.connect(context.destination);osc.start(t);osc.stop(t+duration+.01);
  }
  return {unlock,cue,options(v){opt=v;sync()},hidden(v){blocked=v;sync()},
    heat(v){v=Math.max(0,Math.min(1,v));if(Math.abs(rate-v)>.05||(!v&&rate)){rate=v;sync()}}};
})();
