'use strict';
const Art=(()=>{
  // 16×16 pictograms. Fill paths keep the bezels sharp as the game is resized.
  const paths={
    play:'M4 1h2v1h2v2h2v1h2v2h2v2h-2v2h-2v1H8v2H6v1H4z',
    pause:'M3 2h4v12H3zm6 0h4v12H9z',
    check:'M1 8h2V7h1v2h2V7h2V5h2V3h2V1h2v2h1v2h-2v2h-2v2H9v2H7v2H5v-1H3v-2H1z',
    close:'M2 1h2v2h2v2h1v1h2V5h1V3h2V1h2v1h1v2h-2v2h-2v1h-1v2h1v1h2v2h2v2h-1v1h-2v-2h-2v-2H9v-1H7v1H6v2H4v2H2v-1H1v-2h2v-2h2V9h1V7H5V6H3V4H1V2h1z',
    full:'M1 1h6v2H3v4H1zm8 0h6v6h-2V3H9zM1 9h2v4h4v2H1zm12 0h2v6H9v-2h4z',
    sound:'M0 6h3V5h1V4h1V3h1V2h2v12H6v-1H5v-1H4v-1H3v-1H0zm10-1h1v1h1v4h-1v1h-1zm2-3h1v1h1v2h1v6h-1v2h-1v1h-1v-2h1v-2h1V6h-1V4h-1z',
    mute:'M0 6h3V5h1V4h1V3h1V2h2v12H6v-1H5v-1H4v-1H3v-1H0zm10-1h1v1h1v1h1V6h1V5h1v2h-1v2h1v2h-1v-1h-1V9h-1v1h-1v1h-1V9h1V7h-1z',
    arrow:'M7 2h2v2h2v1h1v1h2v1h1v2h-1v1h-2v1h-1v1H9v2H7v-3h2v-1h1V9H1V7h9V6H9V5H7z',
    gear:'M6 0h4v2h2V1h2v1h1v2h-1v2h2v4h-2v2h1v2h-1v1h-2v-1h-2v2H6v-2H4v1H2v-1H1v-2h1v-2H0V6h2V4H1V2h1V1h2v1h2zM6 5v1H5v4h1v1h4v-1h1V6h-1V5z',
    book:'M0 2h6v1h4V2h6v11h-6v1H6v-1H0zm2 2v7h4v1h1V5H6V4zm12 0h-4v1H9v7h1v-1h4z',
    coin:'M4 0h8v1h2v2h1v2h1v6h-1v2h-1v1h-2v1H4v-1H2v-1H1v-2H0V5h1V3h1V1h2z',
    star:'M7 0h2v2h1v2h1v1h5v2h-2v2h-2v2h1v4h-2v-1H9v-1H7v1H5v1H3v-4h1V9H2V7H0V5h5V4h1V2h1z',
    aim:'M2 0h4v2H2v4H0V0zm8 0h6v6h-2V2h-4zM0 10h2v4h4v2H0zm14 0h2v6h-6v-2h4zM7 4h2v3h3v2H9v3H7V9H4V7h3z',
    heart:'M2 2h4v1h1v1h2V3h1V2h4v1h1v1h1v5h-2v2h-2v1h-2v2H9v1H7v-1H6v-2H4v-1H2V9H0V4h1V3h1z',
    bolt:'M9 0h4v2h-1v2h-1v2h4v1h-1v1h-1v1h-1v1h-1v1h-1v1H9v1H8v1H7v1H6v1H4v-2h1v-2h1V9H1V8h1V7h1V6h1V5h1V4h1V3h1V2h1V1h1z',
    lamp:'M7 0h2v1h3v1h1v1H3V2h1V1h3zM3 4h10v1h1v1h1v5h-1v1h-1v1H3v-1H2v-1H1V6h1V5h1zM4 6v5h1V6zm7 0v5h1V6zm-7 8h8v1H9v1H7v-1H4z',
    moon:'M5 1h5v1H8v2H7v4h1v2h2v1h4v-1h1v2h-1v1h-1v1h-2v1H5v-1H3v-1H2v-2H1V5h1V3h1V2h2zm7 1h1v2h2v1h-2v2h-1V5h-2V4h2z',
    clock:'M5 1h6v1h2v1h1v2h1v6h-1v2h-1v1h-2v1H5v-1H3v-1H2v-2H1V5h1V3h1V2h2zm0 2v1H4v1H3v6h1v1h1v1h6v-1h1v-1h1V5h-1V4h-1V3zm2 1h2v4h2v2H7z',
    chip:'M3 0h2v2h2V0h2v2h2V0h2v2h1v1h2v2h-2v2h2v2h-2v2h2v2h-2v1h-1v2h-2v-2H9v2H7v-2H5v2H3v-2H2v-1H0v-2h2V9H0V7h2V5H0V3h2V2h1zm1 4v8h8V4zm1 1h6v6H5z',
    music:'M5 2h4V1h6v12h-1v1h-4v-1H9v-3h1V9h3V5H9v1H7v8H6v1H2v-1H1v-3h1v-1h3z',
    pad:'M3 3h4v1h2V3h4v1h1v2h1v3h1v5h-3v-1h-1v-1h-1v-1H5v1H4v1H3v1H0V9h1V6h1V4h1zm1 2v2H2v1h2v2h1V8h2V7H5V5zm7 0v2h2V5zm-2 3v2h2V8z',
    cube:'M7 0h2v1h2v1h2v1h2v1h1v8h-2v1h-2v1h-2v1H9v1H7v-1H6v-1H4v-1H2v-1H0V4h1V3h2V2h2V1h2zM2 6v5h2v1h2v1h1V8H6V7H4V6zm12 0h-2v1h-2v1H9v5h1v-1h2v-1h2z',
    fan:'M6 0h5v1h1v3h-1v1h-1v1H7V4H6zm5 7h2V6h3v5h-1v1h-3v-1h-1v-1h-1V7zM6 10h3v2h1v4H5v-1H4v-3h1v-1h1zM1 4h3v1h1v1h1v3H3v1H0V5h1zm6 3h2v2H7z',
    flip:'M8 0h5v1h1v1h1v1h1v5h-1v2h-2v1h-2v-1h-1V9H9V8H7V7H6V6H5V4h1V2h1V1h1zM5 8h2v1h1v2H7v1H6v1H5v1H4v1H3v1H0v-3h1v-1h1v-1h1v-1h1V9h1zm4-5v2h2V3zm3 3v2h2V6z',
    serve:'M7 1h2v2h2v1h2v2h1v2h1v3H1V8h1V6h1V4h2V3h2zM5 5v1H4v2h1V7h1V6h1V5zM0 12h16v1h-1v1H1v-1H0z',
    box:'M0 3h16v4h-1v8H1V7H0zm2 2v1h12V5zm1 3v5h10V8zm3 1h4v2H6z',
    people:'M5 1h4v1h1v5H9v1H5V7H4V2h1zM3 9h8v1h1v1h1v4H1v-4h1v-1h1zm9-6h3v4h-1v1h-2zm1 6h2v1h1v4h-2v-4h-1z',
    bot:'M6 0h4v2H9v1h5v2h1v2h1v4h-1v2h-1v1H2v-1H1v-2H0V7h1V5h1V3h5V2H6zM3 6v6h10V6zm2 1h2v3H5zm4 0h2v3H9z',
    shield:'M1 1h5V0h4v1h5v8h-1v2h-2v2h-2v1H9v1H7v-1H6v-1H4v-2H2V9H1zm2 2v5h1v2h2v2h2V2H6v1z',
    salt:'M5 0h6v1h1v3H4V1h1zm-1 5h8v3h1v4h1v3H2v-3h1V8h1zm2 2H5v5h1z',
    save:'M1 1h12v1h1v1h1v12H1zm3 1v5h7V2zM3 9v5h10V9zM8 3h2v3H8z',
    reset:'M5 1h6v1h2v1h1v2h1v6h-1v2h-1v1h-2v1H5v-1H3v-1H2v-2h3v1h6v-1h1V5h-1V4H6v1H5v1h2v2H0V1h2v2h1V2h2z',
    lock:'M5 1h6v1h1v1h1v4h1v8H2V7h1V3h1V2h1zm1 2v1H5v3h6V4h-1V3zm1 6v3h2V9z'
  };
  function icon(k,size=24) {
    if(k==='fire')return `<img class="ico" width="${size}" height="${size}" src="assets/flame.svg" alt="">`;
    let extra=k==='coin'?'<path fill="#e38a2d" d="M4 3h8v1h1v7h-1v1H4v-1H3V4h1z"/><path fill="#fff39c" d="M6 3h4v1H8v7H6zM3 2h3v1H3z"/>':'';
    return `<svg class="ico ${k}" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 16 16"><path fill="currentColor" fill-rule="evenodd" d="${paths[k]||paths.star}"/>${extra}</svg>`;
  }
  const portrait=(p,size=120)=>`<i class="portrait" style="width:${size}px;height:${size}px;--x:${p%4*100/3}%;--y:${Math.floor(p/4)*50}%"></i>`;
  const dish=(p,size=120)=>`<i class="dish" style="width:${size}px;height:${size*.75}px;--x:${p%3*50}%;--y:${Math.floor(p/3)*100/3}%"></i>`;

  function bottle(i) {
    const [light,mid,dark]=[['#fffdeb','#b6def0','#6283c4'],['#d09767','#8f5442','#492940'],['#c6fa7e','#62b15d','#276361'],['#ffb04c','#eb5945','#903050']][i];
    const body=i===3?'M9 1h6v3h1v5h2v2h2v18H4V11h2V9h2V4h1z':'M6 3h12v7h2v4h1v14H3V14h1v-4h2z';
    const food=['M12 17v1h-2v2H8v2h8v-2h-2v-2h-1v-1z','M9 17h2v2H9zm4 1h2v2h-2zm-3 3h2v2h-2z','M9 22h1v-3h1v-1h2v-1h3v3h-2v1h-2v1h-1v1H9z','M8 21h3v-1h1v-2h3v3h-1v1h-2v1H9v-1H8z'][i];
    return `<svg class="bottle" width="48" height="64" viewBox="0 0 24 32" aria-hidden="true">
    <path d="${body}" fill="${mid}" stroke="#150f28" stroke-width="2"/>
    <path d="M6 12h12v14H6z" fill="${dark}"/><path d="M6 12h10v12H6z" fill="${light}"/>
    <path d="M4 15h16v10H4z" fill="${mid}"/><path d="M6 15h11v9H6z" fill="#fff1c8"/>
    <path d="${food}" fill="${i===0?'#6897d1':dark}"/>
    <path d="M5 4h14v6H5z" fill="${dark}"/><path d="M5 3h14v4H5z" fill="${mid}"/>
    <path d="M6 3h9v1H6zM7 4h2v3H7zM6 11h2v4H6zM5 15h1v9H5zM6 26h5v1H6z" fill="#fff" opacity=".78"/></svg>`;
  }

  function logo(canvas) {
    // Four custom display glyphs on a coarse grid, with inset lighting and a stepped shadow.
    canvas.width=99;canvas.height=28;
    const ctx=canvas.getContext('2d');
    const glyphs=[
      [[1,3,19,3],[5,1,3,6],[14,1,3,6],[9,8,3,2],[11,10,3,2],[2,11,3,4],[1,14,3,3],[6,10,3,8],[7,17,10,3],[15,14,3,5],[16,9,3,3],[17,11,3,3],[18,13,3,3]],
      [[9,0,3,10],[9,7,3,5],[2,5,3,4],[3,8,3,3],[16,4,3,3],[15,6,3,3],[14,8,3,2],[8,10,5,3],[7,12,4,2],[6,13,4,3],[4,15,4,3],[2,16,4,3],[1,17,3,3],[11,12,4,2],[12,13,4,3],[14,15,4,3],[16,16,4,3],[18,17,3,3]],
      [[9,0,4,2],[7,1,8,2],[5,2,4,2],[13,2,4,2],[3,3,4,2],[15,3,4,2],[1,4,4,2],[17,4,4,2],[9,4,3,2],[4,6,14,2],[4,8,3,11],[15,8,3,5],[6,9,10,1],[6,11,10,2],[7,17,4,2],[4,18,3,2],[9,13,4,2],[11,14,4,2],[13,15,4,3],[15,17,5,3],[18,13,3,2],[16,14,3,2]],
      [[9,0,3,5],[3,1,3,2],[4,2,3,2],[16,1,3,2],[15,2,3,2],[1,4,19,2],[1,5,3,4],[17,5,3,4],[5,7,11,2],[5,8,3,4],[13,8,3,4],[5,10,11,2],[9,11,3,8],[3,13,15,2],[1,17,19,3]]
    ];
    const layer=(color,y,pad)=>{
      ctx.fillStyle=color;
      glyphs.forEach((g,i)=>g.forEach(([x,v,w,h])=>ctx.fillRect(4+i*23+x-pad,2+v+y-pad,w+pad*2,h+pad*2)));
    };
    layer('#20132e',3,2);layer('#401834',1,2);layer('#7b292c',3,1);
    layer('#ad3922',2,1);layer('#8d301f',1,1);layer('#eb6928',1,0);
    const grad=ctx.createLinearGradient(0,2,0,22);
    for(const [v,c] of [[0,'#fffcdf'],[.48,'#fff5b4'],[.5,'#ffdf84'],[1,'#ffb94a']])grad.addColorStop(v,c);
    layer(grad,0,0);
  }

  let particles=[],prev=0,empty=false;
  const ctx=document.querySelector('#fx').getContext('2d');
  const spark=(x,y,colors,n=16,fall=false)=>{
    for(let i=0;i<n;i++)particles.push({x:x+Math.random()*(fall?180:16)-(fall?90:8),y,
      vx:(Math.random()-.5)*(fall?60:280),vy:fall?160:-50-Math.random()*200,age:0,
      size:Math.floor(2+Math.random()*5),t:fall?.51:.68,gravity:fall?420:470,color:colors[i%colors.length]});
  };
  const sprinkle=i=>spark(720,292,[['#fff','#cdedff'],['#2f172c','#72473c'],['#79bf36','#67ed6c'],['#ed3e29','#ffa829']][i],32,true);
  const coinBurst=()=>spark(730,406,['#ffd050','#fff391','#ff752c','#fff'],38);
  function paint(now,cover,q,live,reduce,decor=[]) {
    if(now-prev<32)return;
    const idle=reduce||(!particles.length&&!cover&&(!live||!q||q.temp<58&&!['rain','wind'].includes(q.sky)&&!decor[1]&&!decor[2]));
    if(empty&&idle){particles.length=0;return}
    empty=idle;
    const dt=Math.min(.06,(now-prev)/1000);prev=now;
    ctx.clearRect(0,0,1440,810);
    if(reduce){particles.length=0;return}
    const t=now/1000;
    if(cover){
      for(let i=0;i<54;i++){
        const h=(i*71+t*(11+i%35))%490;
        ctx.globalAlpha=.8*Math.sin(Math.PI*h/490)**2;
        ctx.fillStyle=i%3?'#ffc264':'#fff9bc';
        ctx.fillRect(1040+200*Math.sin(i*117)+38*Math.sin(t*.7+i),650-h,i%3+1,i%3+2);
      }
      for(let i=0;i<35;i++){
        ctx.globalAlpha=(Math.sin(t*1.4+i*78)+1)*.28;ctx.fillStyle='#fff6cd';
        ctx.fillRect(15+(i*257)%514,24+(i*57)%328,2+i%3,2+i%3);
      }
    } else if(q&&live) {
      ctx.save();ctx.beginPath();ctx.rect(375,55,690,221);ctx.clip();
      if(q.sky==='rain'||q.sky==='wind'||decor[1]){
        for(let i=0;i<64;i++){
          const y=(t*(q.sky==='rain'?460:51)+i*123)%260;
          ctx.globalAlpha=.38;ctx.fillStyle=q.sky==='rain'?'#92cfff':'#ffada8';
          ctx.fillRect(365+(i*127-y*.28)%760,y+28,q.sky==='rain'?2:6,q.sky==='rain'?17:4);
        }
      }
      if(decor[2]){
        const x=1085-(t*86)%960;
        ctx.globalAlpha=.86;ctx.fillStyle='#221542';ctx.fillRect(x,222,200,17);
        ctx.fillStyle='#ff9757';ctx.fillRect(x,235,200,2);
        for(let i=0;i<16;i++){ctx.fillStyle=i%3?'#ffe19c':'#52fff0';ctx.fillRect(x+i*12+6,225,8,5)}
      }
      ctx.restore();
      if(q.temp>58&&!q.off&&q.prep?.[q.stage]==null) {
        const heat=Math.min(1,(q.temp-58)/66);
        for(let i=0;i<26;i++){
          const y=(t*(63+i%5*14)+i*21)%134;
          ctx.globalAlpha=.31*heat*Math.sin(y/134*Math.PI);
          ctx.fillStyle=q.peak>92?'#37223d':'#fffceb';
          const x=565+(i*73)%308+Math.sin(t*2+i)*14,sz=4+Math.floor(y/15);
          ctx.fillRect(x,377-y,sz,sz*1.6);ctx.fillRect(x+4,387-y,sz,sz*.9);
        }
        for(let i=0;i<26;i++){
          const y=(t*130+i*71)%70;
          ctx.globalAlpha=heat*(1-y/70);ctx.fillStyle=i%2?'#ffde73':'#fff5a8';
          const a=i*5.8;
          ctx.fillRect(720+(201+y/2)*Math.sin(a),456+91*Math.cos(a)-y,4,4);
        }
      }
    }
    for(const p of particles){
      p.age+=dt;p.vy+=dt*p.gravity;p.x+=dt*p.vx;p.y+=dt*p.vy;
      ctx.globalAlpha=Math.max(0,1-(p.age/p.t)**3);ctx.fillStyle=p.color;
      ctx.fillRect(Math.round(p.x),Math.round(p.y),p.size,p.size);
    }
    particles=particles.filter(p=>p.age<p.t);
    ctx.globalAlpha=1;
  }
  return {icon,dish,portrait,bottle,logo,paint,sprinkle,coinBurst,spark};
})();
