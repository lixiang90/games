'use strict';
(()=>{
  const paths={
    tech:'M8 3h8M10 3v7L3 20q0 1 2 1h14q2 0 2-1l-7-10V3M7 15h10M10 18h1',
    book:'M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15M6 9l3 1M6 13l3 1',
    stats:'M3 19V9h4v10zM10 19V3h4v16zM17 19v-7h4v7z',
    save:'M4 3h12l5 5v13H3V3zM7 3v6h9V3M7 20v-7h10v7',
    home:'M3 11l9-8 9 8M5 10v11h5v-7h4v7h5V10',
    help:'M9 8a3 3 0 1 1 5 3l-2 2v1M12 17v.1M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
    settings:'M10 2h4l.6 2.7 2 .9 2.4-1.3 2.7 3-1.4 2.2.7 2.1 2 1v3l-3.1.6-1.1 2.2.6 2-3.8 1.6-1.8-2H10l-1.9 2-3.6-2 .9-2.1-1-2-2.9-.7v-4l2.7-1L5 8.4 4 6l3.3-2.4 1.8 1L10 2ZM16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
    pause:'M8 5v14M16 5v14',play:'M6 4l13 8-13 8Z',close:'M6 6l12 12M18 6 6 18',plus:'M5 12h14M12 5v14',minus:'M5 12h14',
    aim:'M19.5 12a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M12 2v5M12 17v5M2 12h5M17 12h5M12 12v.1',
    order:'M7 5H4v16h16V5h-3M8 3h8v5H8zM8 12h8M8 16h5',
    next:'M9 6l6 6-6 6',right:'M4 12h16M14 6l6 6-6 6',down:'M6 9l6 6 6-6',up:'M6 15l6-6 6 6',back:'M20 12H4M10 6l-6 6 6 6',
    cursor:'M4 3l16 10-7 1-4 7Z',pick:'M14 4l6 6M16 6l3-3 2 2-3 3M15 8 4 18l-1 3 3-1L17 10',
    remove:'M6 20l-4-5L14 3q1-1 2 0l5 5q1 1 0 2L11 20H6ZM8 9l7 7M9 20h13',
    lock:'M5 11h14v10H5zM8 10V7a4 4 0 0 1 8 0v3M12 15v2',
    undo:'M8 4 3 9l5 5M3 9h11q7 0 7 6t-7 6h-3',
    redo:'M16 4l5 5-5 5M21 9H10q-7 0-7 6t7 6h3',
    rotate:'M4 8a9 9 0 1 1-1 7M4 3v6h6',
    copy:'M10 10h11v11H10ZM6 16H3V3h13v3',
    map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2ZM9 3v16M15 5v16',
    clock:'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0',
    check:'M4 12l5 5L20 6',search:'M16 10a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0M15 15l6 6',
    more:'M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z',
    mouse:'M5 9a7 7 0 0 1 14 0v6a7 7 0 0 1-14 0ZM12 6v4',
    download:'M12 2v13m-5-5 5 5 5-5M4 16v5h16v-5',upload:'M12 16V3M6 9l6-6 6 6M4 16v5h16v-5',
    pin:'M19 10q0 5-7 12Q5 15 5 10a7 7 0 1 1 14 0M14 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
    sound:'M3 9h4l6-5v16l-6-5H3ZM17 9q3 3 0 6M20 5q6 7 0 14',
    full:'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6',
    star:'M12 2l3 7h7l-5 5 1 7-6-4-6 4 1-7-5-5h7Z',
    bolt:'M12 2 4 14h7l-1 8 10-13h-8Z',eye:'M2 12Q12-3 22 12 12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0'
  };
  const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)];
  const svg=(id,size=19)=>`<svg aria-hidden="true" viewBox="0 0 24 24" width="${size}" height="${size}"><path d="${paths[id]||paths.more}" ${id==='pause'?'stroke-width="3.6"':id==='play'?'fill="currentColor"':''}/></svg>`;
  const button=(cmd,label,icon,cls='',tip='',disable=false)=>`<button data-do="${cmd}" class="${cls}" ${tip?'aria-label="'+tip+'" data-tip="'+tip+'"':''} ${disable?'disabled':''}>${icon?svg(icon):''}${label}</button>`;
  const icon=(cmd,sym,tip,cls='')=>button(cmd,'',sym,'square '+cls,tip);
  const img=(id,size=25)=>`<canvas aria-hidden="true" width="${size*2}" height="${size*2}" style="width:${size}px;height:${size}px" data-draw="${id}"></canvas>`;
  function drawImages(el=document){
    for(const a of el.querySelectorAll('canvas[data-draw]')){
      const c=a.getContext('2d'),k=a.dataset.draw,s=a.width;
      if(Ore.items[k])Ore.cargo(c,k,s/2,s/2,s);
      else if(Ore.machines[k])Ore.machine(c,k,s/2,s/2,s*.97);
      else Ore.logo(c,s/2,s/2,s);
      a.removeAttribute('data-draw');
    }
  }
  function fill(el,html){el.innerHTML=html;drawImages(el)}
  function ping(msg,ms=2250){
    const node=$('#alerts');node.textContent=msg;clearTimeout(ping.timer);
    ping.timer=setTimeout(()=>node.textContent='',ms);
  }
  const fmt=v=>v>=1000000?(v/1e6).toFixed(1)+'M':v>=10000?(v/1000).toFixed(1)+'k':String(v);
  const link=(id,n='',cls='')=>button('item:'+id,img(id,25)+Ore.items[id].name+(n!==''?' <b>× '+n+'</b>':''),'','product '+cls);
  let ctx,enabled=true;
  function sound(type){
    if(!enabled||!window.AudioContext)return;
    if(!ctx&&type==='delivery')return;
    ctx??=new AudioContext();
    if(ctx.state==='suspended')ctx.resume().catch(()=>{});
    const [from,to,amp,len]=({place:[570,150,.07,.09],remove:[230,76,.06,.12],click:[510,390,.045,.055],done:[700,1520,.052,.29],delivery:[920,650,.012,.06]})[type];
    const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;
    o.type='sine';o.frequency.value=from;o.frequency.exponentialRampToValueAtTime(to,t+len);
    g.gain.value=amp;g.gain.exponentialRampToValueAtTime(.0001,t+len);
    o.connect(g).connect(ctx.destination);o.start();o.stop(t+len);
  }
  Ore.ui={$, $$,svg,button,icon,img,drawImages,fill,ping,link,fmt,sound,mute:v=>enabled=!v};
})();
