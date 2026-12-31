'use strict';
Rush.sound=(()=>{
  const track=document.querySelector('#tune');
  let ctx,noise,wind,filter,enabled=true,music=true,started=false;
  function init(){
    started=true;
    if(!ctx&&window.AudioContext){
      ctx=new AudioContext();noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
      let a=noise.getChannelData(0);
      for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
      const s=ctx.createBufferSource();s.buffer=noise;s.loop=true;
      filter=ctx.createBiquadFilter();wind=ctx.createGain();wind.gain.value=0;
      s.connect(filter).connect(wind).connect(ctx.destination);s.start();
    }
    if(ctx?.state==='suspended')ctx.resume().catch(()=>{});
    sync();
  }
  function sync(){
    if(!started)return;
    if(music&&!document.hidden&&track.paused)track.play().catch(()=>{});
    else if(!music||document.hidden)track.pause();
  }
  function tone(f,to,len,amp,mode='sine'){
    if(!ctx||!enabled)return;
    const now=ctx.currentTime;
    let src=mode==='noise'?ctx.createBufferSource():ctx.createOscillator();
    if(mode==='noise')src.buffer=noise;else src.type=mode;
    const gain=ctx.createGain(),node=mode==='noise'?ctx.createBiquadFilter():src;
    if(node!==src)src.connect(node);
    node.frequency.setValueAtTime(f,now);node.frequency.exponentialRampToValueAtTime(to,now+len);
    gain.gain.setValueAtTime(amp,now);gain.gain.exponentialRampToValueAtTime(.0001,now+len);
    node.connect(gain).connect(ctx.destination);src.start(now);src.stop(now+len);
  }
  function play(n){
    if(!enabled)return;
    if(n==='nut')tone(1260,2350,.17,.085);
    if(n==='click'){tone(500,175,.07,.07,'square');tone(2900,190,.08,.17,'noise')}
    if(n==='weld'){tone(260,100,.15,.09,'square');tone(6000,340,.3,.4,'noise');tone(1840,1630,.19,.08)}
    if(n==='hop'||n==='eject')tone(125,750,.24,.15,'triangle');
    if(n==='hit'||n==='land')tone(410,47,.24,.55,'noise');
    if(n==='snap'){tone(4600,390,.45,.46,'noise');tone(870,128,.29,.11,'sawtooth')}
    if(n==='pad'||n==='flip')tone(180,1380,.35,.065,'triangle');
    if(n==='ready')tone(740,680,.17,.083,'square');
    if(n==='go'||n==='win'){tone(1200,1230,.37,.12);tone(360,65,.39,.3,'noise')}
    if(n==='fail')tone(225,48,.75,.12,'triangle');
  }
  function ambient(speed,boost){
    if(!ctx)return;
    filter.frequency.setTargetAtTime(boost?2900:110+Math.max(0,speed)*22,ctx.currentTime,.07);
    wind.gain.setTargetAtTime(enabled?(boost?.13:Math.max(0,speed)*.004):0,ctx.currentTime,.08);
  }
  function set(s,m,volume){enabled=s;music=m;track.volume=volume;sync();ambient(0)}
  return {init,set,play,ambient,sync};
})();
