'use strict';
(()=>{
  const {clamp,rng,date,items,routes,paints,kit,mass,clone,strength,pack,unpack,Race,keys,dt,drawPart,ink,iv,rd,yl,Scene,sound}=Rush;
  const $=q=>document.querySelector(q), $$=q=>[...document.querySelectorAll(q)];
  const canvas=$('#paint'),c=canvas.getContext('2d'),screen=$('#screen'),page=$('#page'),dialog=$('#dialog');
  const paths={
    left:'M20 12H4M12 4l-8 8 8 8',right:'M4 12h16M12 4l8 8-8 8',
    play:'M5 3l15 9-15 9Z',pause:'M5 4h4v16H5ZM15 4h4v16h-4Z',x:'M5 5l14 14M19 5 5 19',
    helmet:'M3 19A10 10 0 1 1 21 10H9l4 5h8l-1 4Z',
    sound:'M3 9h4l6-5v16l-6-5H3ZM17 9q3 3 0 6M20 5q6 7 0 14',
    mute:'M3 9h4l6-5v16l-6-5H3ZM17 10l5 5M22 10l-5 5',
    music:'M8 17V5l13-2v14M8 17a3 3 0 1 1-6 0 3 3 0 0 1 6 0M21 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0M8 9l13-2',
    silent:'M8 17V5l13-2v12M8 17a3 3 0 1 1-6 0 3 3 0 0 1 6 0M3 3l18 18',
    full:'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6',
    help:'M8 8a4 4 0 1 1 7 3l-3 2v1M12 18v.1M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
    cup:'M6 4h12v5a6 6 0 0 1-12 0ZM6 5H2q0 7 5 7M18 5h4q0 7-5 7M12 15v5M7 21h10',
    map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2ZM9 3v16M15 5v16',
    tools:'M14 5q-2 2-1 5l-10 9 2 3 10-10q8 2 7-7l-4 4-3-3 3-4q-2 0-4 3ZM3 3l7 7M13 15l6 6 2-2-6-6',
    day:'M3 5h18v16H3ZM3 10h18M8 3v4M16 3v4M8 15l3 3 5-5',
    garage:'M2 10l10-8 10 8M4 9v12h16V9M8 21V11h8v10M8 15h8',
    card:'M4 4h16v16H4ZM8 8h8v4H8ZM8 16h3M15 16h1',
    undo:'M9 4 3 10l6 6M3 10h11q7 0 6 7l-1 3',
    redo:'M15 4l6 6-6 6M21 10H10q-7 0-6 7l1 3',
    reset:'M4 10a8 8 0 1 1 1 7M4 4v6h6',
    roll:'M3 5h3q4 0 6 7t6 7h3M18 16l3 3-3 3M3 19h4l2-3M15 7l2-2h4M18 2l3 3-3 3',
    ccw:'M9 4 3 9l6 5M3 9h9a6 6 0 1 1-5 9',
    cw:'M15 4l6 5-6 5M21 9h-9a6 6 0 1 0 5 9',
    bin:'M3 6h18M9 3h6M6 6l1 15h10l1-15M10 10v7M14 10v7',
    share:'M9 12 21 3M13 3h8v8M9 5H3v16h16v-6',
    flag:'M4 22V4l16 1v11L4 15M4 10h16M10 5v10M15 5v10',
    bolt:'M11 2h8l-6 8h7L7 23l3-10H4Z',up:'M12 20V4M4 12l8-8 8 8',down:'M12 4v16M4 12l8 8 8-8',
    ok:'M3 12l6 6L21 5',plus:'M4 12h16M12 4v16',ghost:'M4 21V10a8 8 0 0 1 16 0v11l-4-3-4 3-4-3ZM9 10v2M15 10v2'
  };
  const icon=n=>n?`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[n]}" ${['play','pause','bolt'].includes(n)?'fill="currentColor"':''}/></svg>`:'';
  const btn=(id,text,i='',cls='dark',disable=false)=>`<button data-act="${id}" class="btn ${cls}" ${disable?'disabled':''}>${icon(i)}${text}</button>`;
  const ico=(id,i,title,cls='dark',disable=false)=>`<button data-act="${id}" class="ico ${cls}" title="${title}" aria-label="${title}" ${disable?'disabled':''}>${icon(i)}</button>`;
  const nut='<img src="assets/bolt.svg" alt="螺帽">';
  const maxTime=v=>v==null?'—':v.toFixed(2)+' s';
  const db='ScrapRush.v1';
  let store={nuts:0,palette:[0],paint:0,sound:true,music:true,ghost:true,garage:[],records:{},boards:{},medals:{},runs:0};
  let offline=false;
  try{Object.assign(store,JSON.parse(localStorage.getItem(db)||'{}'))}catch{offline=true}
  function save(){
    try{localStorage.setItem(db,JSON.stringify(store))}catch{
      if(!offline)notify('本机存储不足，本次记录暂存在内存中');offline=true;
    }
  }
  const modeNames={run:'山道赛',daily:'每日挑战',lab:'自由拼装'};
  let view='',mode='run',track=0,seed=0,color=store.paint,rig=[],day='',sel=0,bank=0,edits=[],future=[],drag=null;
  let modal='',returnTo='',toastId,clock=0,turn=false,zoom=1;
  let rival=null,race,ghost,scene,replay,ghostData,acc=0,countdown=0,freeze=0,goMsg=0;
  let playRate=1, input=0,buffer=0,press={},last=null,ghostCursor=0,replayCursor=0,prize=null;
  const mobile=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
  const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
  if(mobile)screen.classList.add('mobile');
  function resize(){
    turn=innerHeight>innerWidth;
    zoom=Math.min((turn?innerHeight:innerWidth)/1440,(turn?innerWidth:innerHeight)/810);
    screen.style.transform=`rotate(${turn?90:0}deg) scale(${zoom}) translate(-50%,-50%)`;
  }
  resize();addEventListener('resize',resize);
  const point=e=>{
    let x=(e.clientX-innerWidth/2)/zoom,y=(e.clientY-innerHeight/2)/zoom;
    return {x:720+(turn?y:x),y:405+(turn?-x:y)};
  };
  function notify(msg){
    clearTimeout(toastId);$('#toast').textContent=msg;
    toastId=setTimeout(()=>$('#toast').textContent='',2150);
  }
  function audio(){sound.set(store.sound,store.music,modal||view!=='race'?.18:.36)}
  function tools(){
    return `<div class="tools">${ico('music',store.music?'music':'silent','切换配乐','')}${ico('sound',store.sound?'sound':'mute','切换音效','')}${ico('help','help','游戏说明 · H','')}${ico('full','full','切换全屏 · F','')}</div>`;
  }
  function show(id,html){
    hide();view=id;screen.classList.remove('home','shop','race');
    screen.classList.add(id);page.innerHTML=html;c.clearRect(0,0,1440,810);audio();
  }
  function popup(id,title,html,cls='',back=true){
    clearInput();drag=null;modal=id;
    dialog.innerHTML=`<section role="dialog" aria-modal="true" aria-label="${title}" class="modal ${cls}"><h2>${title}</h2>${back?ico('close','x','返回',''):''}${html}</section>`;
    page.inert=true;audio();
  }
  function hide(){
    modal='';dialog.innerHTML='';page.inert=false;clearInput();audio();
  }
  function back(){
    if(modal==='report')return shop();
    if(returnTo){let a=returnTo;returnTo='';return act(a)}
    hide();
  }
  function home(){
    returnTo='';drag=null;
    show('home',`<a href="${location.protocol==='file:'?'https://lixiang90.github.io/games/':'../'}" class="btn back">${icon('left')}游戏厅</a>
      ${tools()}
      <h1 class="logo" aria-label="废品山车神"><i>SCRAP RUSH</i><span class="streak"></span><b>废品山</b><b class="second">车神</b></h1>
      <div class="playmenu">${btn('run','开始改装','play','gold big')}<div class="flex">${btn('daily','每日挑战','day','red')}${btn('lab','自由拼装','tools','')}</div></div>
      <div class="homefoot">${btn('boards','纪录榜','cup')}${btn('plans','图纸库','map')}${btn('paint','头盔','helmet')}</div>`);
    if(offline)notify('无法使用浏览器存储，本次进度只在页面内保留');
  }
  function craft(source,id=0){
    rival=null;mode=source;day=date();color=store.paint;
    seed=mode==='daily'?+day:mode==='lab'||!store.runs?0:Math.floor(Math.random()*2e8);
    track=mode==='daily'?Math.floor(rng(seed*19)()*routes.length):id;
    rig=kit(seed,mode);resetHistory();shop();
    if(mode==='daily')notify('今日同料赛 · 固定山道和 8 件废品，可反复改装');
  }
  const rankKey=()=>mode==='daily'?'d'+day:mode+track;
  const vs=()=>rival&&track===rival.track&&mode==='lab';
  function resetHistory(){sel=4;bank=0;drag=null;edits=[];future=[]}
  const snapshot=()=>({rig:clone(rig),sel,bank});
  function remember(prev=snapshot()){
    edits.push(prev);if(edits.length>50)edits.shift();
    future=[];
  }
  function undo(a,b){
    if(!a.length)return;
    b.push(snapshot());
    ({rig,sel,bank}=a.pop());renderShop();
  }
  function loadCode(code){
    try{
      let v=Rush.friend(code.trim().split('#b=').at(-1));rival=v.opponent;
      mode='lab';seed=0;day=date();track=v.id;rig=v.rig;color=v.color;returnTo='';
      resetHistory();sel=0;shop();notify(rival?'已载入对手的图纸和幽灵车，改装后也能对战':'图纸已载入自由拼装');
    }catch{notify('图纸无效，请粘贴完整的分享链接或代码')}
  }
  function shop(){
    const map=routes[track],locked=mode==='daily';
    drag=null;returnTo='';
    show('shop',`<header class="bar">${ico('home','left','返回标题','')}<h2>${modeNames[mode]}</h2>
    <button class="track tab gold" data-act="routes">${icon(locked?'day':'flag')} ${map.name} <small>${map.len} m</small> ${!locked?icon('right'):''}</button>
    <div class="nut">${nut}<span>${store.nuts}</span></div>
    ${ico('paint','helmet','更换头盔')}${ico('plans','map','图纸库')}${ico('share','share','保存或分享当前图纸')}
    ${tools()}</header>
    <div id="bench" aria-label="拖动零件改装"></div>
    <div class="shoptools" id="history"></div>
    <div id="benchTip"></div><div id="total"></div>
    <div class="shopActions flex">${btn('reset','推荐装法','reset','')}${btn('strip','拆空','bin')}</div>
    <div class="drawer"><section class="sheet" id="info"></section>${btn('drive','冲下山','play','gold big')}</div>
    <div class="rack"><div class="shelf">${mode==='lab'?`<div class="flex">${ico('prevBank','left','上一页','')}${ico('nextBank','right','下一页','')}</div>`:locked?`<div>${day.slice(4,6)} / ${day.slice(6)}</div>`:btn('random','换一批','roll','gold')}<small id="bankLabel"></small></div><div id="slots"></div></div>`);
    renderShop();
  }
  function renderShop(){
    const q=rig[sel],item=items[q.id],main=sel===0,n=rig.filter(k=>k.on).length;
    $('#history').innerHTML=ico('undo','undo','撤销 · Ctrl Z','',!edits.length)+ico('redo','redo','重做 · Ctrl Y','',!future.length);
    $('#total').innerHTML=`<span>总重 <strong>${mass(rig)} kg</strong></span><span>安装 <strong>${n}/10</strong></span>`;
    $('#info').innerHTML=`<div class="name">${item.name} <span>${item.kind}</span></div>
      <p>${item.tip}</p>
      <div class="stats"><span>重量<b>${item.kg} kg</b></span><span>摩擦<b>${item.grip.toFixed(2)}</b></span>
      <span>${main?'耐撞':'连接'}<b>${Math.round(strength(q,rig))}</b></span><span>${item.fuel?'燃料':'宽度'}<b>${item.fuel?item.fuel+' s':item.w+' m'}</b></span></div>
      <div class="edit">${main?btn('paint','更换头盔','helmet','gold'):q.on?ico('ccw','ccw','逆时针 · Q','')+q.a+'°'+ico('cw','cw','顺时针 · E','')+btn('remove','拆下','bin','red'):btn('add',Rush.chassis.includes(q.id)?'换车身':'装上','plus','gold')}</div>
      <small class="partkey">${main?'车身固定在中心，移动其他零件调整重心':q.on?'拖动定位 · Q / E 旋转 · 拖回底栏拆下':'点「装上」或直接拖到车身旁'}</small>`;
    $('#slots').innerHTML=Array.from({length:8},(_,i)=>{
      let idx=bank*8+i,k=rig[idx];
      if(!k)return '<div class="slot"></div>';
      return `<button data-item="${idx}" class="slot ${idx===sel?'selected':''} ${k.on?'on':''}" aria-label="${items[k.id].name}"><em>${i+1}</em><canvas width="254" height="202"></canvas>${k.on?'<sup>已装</sup>':''}${items[k.id].name}</button>`;
    }).join('');
    for(const el of $$('#slots button')){
      const k=rig[+el.dataset.item],v=items[k.id],g=el.querySelector('canvas').getContext('2d');
      const ratio=Math.min(2.4,1.97/v.w,1.38/v.h);
      g.translate(127,109+(v.kind==='车身'?13:0));g.scale(ratio,ratio);
      drawPart(g,k.id,0,false,paints[color],true);
    }
    const wheeled=rig.some(k=>k.on&&items[k.id].kind==='车轮');
    $('#bankLabel').textContent=mode==='lab'?`第 ${bank+1} / ${Math.ceil(rig.length/8)} 页`:mode==='run'?'随机废品箱':'今日固定材料';
    $('#benchTip').textContent=!wheeled?'无轮模式 · 试试贴地滑行':mode==='daily'?'同料挑战 · '+day:vs()?'好友对战 · 已加载对方的幽灵车':mode==='lab'?'自由组合 · 最多装 10 件':'拖动零件调整位置，或直接发车';
  }
  // Workbench coordinates are shared with the race. Every mounted item owns a strut.
  const center={x:518,y:384}, unit=99;
  function shopPaint(){
    c.clearRect(0,0,1440,810);c.save();
    c.beginPath();c.rect(0,88,1034,530);c.clip();
    c.translate(center.x,center.y);
    const {line,box,disc}=Rush.draw(c);
    for(let i=-7;i<8;i++)for(let j=-5;j<5;j++){
      let x=i*unit/2,y=j*unit/2;
      disc(x,y,1.6,'#8ae9dd77',null);
      if(i%2===0&&j%2===0){box(x-6,y-1,12,2,0,'#8ae9dd4a',null);box(x-1,y-6,2,12,0,'#8ae9dd4a',null)}
    }
    const active=rig.filter(k=>k.on), focus=active.indexOf(rig[sel]);
    c.scale(unit/100,unit/100);
    const ground=Math.max(.22,...active.map(Rush.floorPart))*100;
    c.save();c.translate(0,ground+7);
    c.setLineDash([8,9]);line('M-380 0H380','#ffedbaad',2);c.setLineDash([]);
    box(-201,1,402,14,6,'#c4b292','#111827',5);box(-180,15,360,18,4,'#705540');
    pathLift();
    function pathLift(){
      line('M-76 33L81 120M76 33L-81 120',ink,23);
      line('M-76 33L81 120M76 33L-81 120','#d56a29',13);
      disc(0,76,11,yl);
    }
    c.restore();
    Rush.car(c,active.map(k=>({...k,a:k.a*Math.PI/180,on:false})),clock,paints[color],false,focus>0?focus:-1);
    const q=rig[sel];
    if(q?.on&&sel!==0){
      c.save();c.translate(q.x*100,q.y*100);
      if(items[q.id].power){
        c.rotate((q.a-(items[q.id].up?90:0))*Math.PI/180);
        line('M15 0H128L115 -11M128 0L115 11',ink,11);
        line('M15 0H128L115 -11M128 0L115 11','#62ffda',5);
      }
      if(drag?.moved){
        c.fillStyle=iv;c.font='bold 19px "Microsoft YaHei"';c.textAlign='center';c.lineWidth=5;c.strokeStyle=ink;
        let info=items[q.id].name+' · 连接 '+Math.round(strength(q,rig));
        c.strokeText(info,0,-62);c.fillText(info,0,-62);
      }
      c.restore();
    }
    c.restore();
  }
  function getItem(pt){
    let x=(pt.x-center.x)/unit,y=(pt.y-center.y)/unit;
    let best=-1,dist=100;
    rig.forEach((q,i)=>{
      if(!q.on)return;
      const v=items[q.id],a=q.a*Math.PI/180,dx=x-q.x,dy=y-q.y;
      let X=Math.abs(dx*Math.cos(a)+dy*Math.sin(a)),Y=Math.abs(-dx*Math.sin(a)+dy*Math.cos(a));
      const d=Math.hypot(dx,dy);
      if(X<v.w/2+.1&&Y<v.h/2+.13&&d<dist){best=i;dist=d}
    });
    if(best<0&&Math.abs(x)<.7&&y<0&&y> -1.7)best=0;
    return best;
  }
  function attach(i){
    const q=rig[i];
    if(Rush.chassis.includes(q.id)&&i){
      rig[0].on=false;rig[i].on=true;
      [rig[0],rig[i]]=[rig[i],rig[0]];bank=sel=0;
    }else{
      if(!q.on&&rig.filter(k=>k.on).length>=10){notify('最多安装 10 件，先拆下一件');return false}
      q.on=true;
    }
    return true;
  }
  function pointerDown(e){
    if(e.button||modal)return;
    const key=e.target.closest('[data-hold]')?.dataset.hold;
    if(key&&view==='race'){
      e.preventDefault();e.target.setPointerCapture(e.pointerId);
      press[e.pointerId]=keys[key];buffer|=keys[key];e.target.classList.add('pressed');return;
    }
    if(view!=='shop'||drag)return;
    const isSlot=e.target.closest('[data-item]');
    if(!isSlot&&e.target.id!=='bench')return;
    const pt=point(e),i=isSlot?+isSlot.dataset.item:getItem(pt);
    if(i<0)return;
    e.preventDefault();
    screen.setPointerCapture(e.pointerId);
    const q=rig[i];
    sel=i;bank=Math.floor(i/8);
    drag={id:e.pointerId,i,moved:false,pt,slot:!!isSlot,old:snapshot(),
      dx:isSlot?0:pt.x-center.x-q.x*unit,dy:isSlot?0:pt.y-center.y-q.y*unit};
    renderShop();
  }
  function pointerMove(e){
    if(!drag||e.pointerId!==drag.id||modal)return;
    const pt=point(e),i=drag.i,q=rig[i];
    if(!i||Rush.chassis.includes(q.id))return;
    if(!drag.moved){
      if(Math.hypot(pt.x-drag.pt.x,pt.y-drag.pt.y)<7)return;
      if(!attach(i)){drag=null;return}
      drag.moved=true;$('#bench').classList.add('drag');
    }
    const snap=(v,a,b)=>clamp(Math.round(v/unit*10)/10,a,b);
    q.x=snap(pt.x-center.x-drag.dx,-3.3,3.3);
    q.y=snap(pt.y-center.y-drag.dy,-2.55,1.6);
  }
  function pointerUp(e){
    delete press[e.pointerId];e.target.classList?.remove('pressed');
    if(!drag||drag.id!==e.pointerId)return;
    let {moved,i,old}=drag,pt=point(e);drag=null;$('#bench').classList.remove('drag');
    if(e.type==='pointercancel'||moved&&pt.x>1040){rig=old.rig}
    else if(moved){
      if(pt.y>616){rig[i].on=false;Object.assign(rig[i],{x:old.rig[i].x,y:old.rig[i].y})}
      remember(old);sound.play('weld');
    }else if(!rig[i].on){
      const q=rig[i];
      if(attach(i)){
        if(items[q.id].kind==='车轮'&&rig.some(k=>k!==q&&k.on&&k.x===q.x&&k.y===q.y)){
          q.x=0;q.y=.55;
        }
        remember(old);sound.play('weld');
      }
    }else sound.play('click');
    renderShop();
  }
  function routesDialog(){
    const daily=mode==='daily';
    const cards=routes.map(a=>{
      const n=store.medals[a.id]||0;
      return `<button class="route ${track===a.id?'chosen':''}" data-act="track:${a.id}" ${daily&&track!==a.id?'disabled':''}>
        <div class="pic"><div style="background-image:url(assets/${Rush.backgrounds[a.id]}.webp)"></div><h3>0${a.id+1}　${a.name}</h3></div>
        <div class="meta">${a.len} m　${a.region}<b>${'★'.repeat(n)+'☆'.repeat(3-n)}</b></div><p>${a.tip}</p></button>`;
    }).join('');
    popup('routes',daily?'今日赛道已固定':'选择山道',`<div class="tracks">${cards}</div><p style="margin:20px 0 0">${daily?'北京时间每日零点更新，今天所有玩家的材料和山道相同。':'从左至右难度递增。每条山道有三颗星，分别奖励完赛、限时冲线和远距离飞跃。'}</p>`,'routes');
  }
  function help(){
    popup('help','下山手册',`<p>拖动下方废品到车身旁，支架会自动焊接。点零件也能快速安装。拉长轮距更稳，安装点离座位太远会削弱连接。蓝绿箭头指示推力方向。</p>
      <p>在「自由拼装」翻页换车身。横放晾衣杆可以加固附近的轮轴，低装床垫会弹跳。撞断支架后还能继续，<b>只要浣熊冲线就算赢！</b></p>
      <div class="keygrid">${[['W / ↑','加速'],['S / ↓','刹车'],['A D / ← →','抬头、压头'],['空格','喷射或撑伞'],['Shift','起跳或翻正'],['E','弹出车手，无法撤回'],['R','立即重跑'],['Esc','暂停 / 返回'],['Q E','车库旋转零件'],['Delete','车库拆卸零件']].map(([k,v])=>`<span><kbd>${k}</kbd>${v}</span>`).join('')}</div>
      <p>飞跃时放开方向键会慢慢回正。经过绿色箭头加速，捡螺帽补充喷射燃料，每次空翻多得 3 枚，完赛后可换头盔。纪录与图纸保存在本机。</p>
      <div class="flex buttons">${btn('close','知道了','ok','gold')}</div>`,'help');
  }
  function paintDialog(){
    const price=[0,15,30,50,75,105,140];
    popup('paint','头盔涂装',`<p>车库余额　${store.nuts} 枚螺帽　·　完赛收集螺帽，换装不影响性能。</p>
    <div class="swatches">${paints.map((col,i)=>`<button data-act="color:${i}" class="${color===i?'active':''}" style="--color:${col}" title="涂装 ${i+1}">${store.palette.includes(i)?icon(color===i?'ok':'helmet'):`<span>${nut} ${price[i]}</span>`}</button>`).join('')}</div>
    <div class="buttons flex">${btn('close','返回','left')}</div>`);
    $$('.swatches button').forEach((b,i)=>b.dataset.cost=price[i]);
  }
  function linkCode(){
    const base=location.protocol==='file:'?'https://lixiang90.github.io/games/scrap-rush/':location.href.split(/[#?]/)[0];
    return base+'#b='+pack(rig,track,color)+(returnTo==='report'&&prize?.win?Rush.challenge(prize.data):'');
  }
  function share(){
    const url=linkCode(),guest=url.split('#')[1].includes('.');
    popup('share',guest?'图纸与幽灵挑战':'改装图纸',`<p>${routes[track].name} · ${items[rig[0].id].name} · ${mass(rig)} kg<br>${guest?'链接附带本局驾驶操作，好友可以挑战你的幽灵车。':'朋友打开链接，就能在自由拼装模式试驾这辆车。'}</p>
      <input id="url" aria-label="分享链接" readonly value="${url}">
      <div class="buttons flex">${btn('stash','存进图纸库','card','')}${btn('copy','复制链接','share','gold')}</div>`);
  }
  function plans(){
    const rows=store.garage.map((code,i)=>{
      const q=unpack(code);
      return `<div class="row"><b>${i+1}　${items[q.rig[0].id].name}</b><small>${routes[q.id].name} · ${mass(q.rig)} kg</small>${btn('load:'+i,'载入','garage','gold')}${ico('delete:'+i,'bin','移除图纸','')}</div>`;
    });
    popup('plans','图纸库',`<p>本机保存最多 5 张。${view==='shop'?'载入将代替当前车辆，并进入自由拼装。':'在车库点分享按钮保存你的第一张图纸。'}</p>
      <div class="list garageList">${rows.join('')||'<p>还没有图纸。</p>'}</div>
      <input id="paste" placeholder="在此粘贴朋友的图纸链接或代码" aria-label="图纸链接" maxlength="2600"><div class="buttons flex">${view==='shop'?btn('share','保存当前车辆','card',''):''}${btn('import','导入图纸','map','gold')}</div>`);
  }
  function boards(type='flight'){
    const id='d'+date(),best=Object.entries(store.records);
    const rows=type==='flight'?(store.boards.flight||[]):type==='today'?(store.boards[id]||[]):best.filter(([k])=>k.startsWith('run')).sort().map(([,v])=>v);
    popup('boards','本机纪录榜',`<div class="flex">${[['flight','最远飞跃'],['best','山道最快'],['today','今日同料']].map(([k,v])=>btn('boards:'+k,v,'',type===k?'gold':'')).join('')}</div>
      <div class="list">${rows.slice(0,6).map((v,i)=>`<div class="row"><b>${i+1}　${routes[v.track].name}</b><small>${items[v.rig[0].id].name} / ${modeNames[v.mode]}</small><span>${v.flight.toFixed(1)} m</span><span>${maxTime(v.time)}</span>${btn('watch:'+i,'回放','play','gold')}</div>`).join('')||'<p>还没有完赛记录。带着浣熊过一次终点吧！</p>'}</div>
      <div class="buttons flex">${btn('ghost','幽灵对手　'+(store.ghost?'开':'关'),'ghost',store.ghost?'gold':'')}${btn('close','返回','left','')}</div>`,'routes');
    last={rows,type};
  }
  function clearInput(){
    input=buffer=0;press={};held.clear();
    $$('.pressed').forEach(b=>b.classList.remove('pressed'));
  }
  function start(playback=null){
    replay=playback;playRate=1;
    returnTo='';
    let level=replay?.track??track,mapSeed=replay?.terrainSeed??(vs()?rival.terrainSeed:mode==='daily'?+day:0);
    race=new Race(replay?.rig||rig,level,mapSeed);scene=new Scene(race,replay?.paint??color);
    ghostData=!replay&&(vs()?rival:store.ghost&&store.records[rankKey()]);
    ghost=ghostData?new Race(ghostData.rig,level,mapSeed):null;
    ghostCursor=replayCursor=0;
    clearInput();freeze=goMsg=acc=0;countdown=replay?.time?0:2.4;
    const touch=(key,s,i,cls='dark')=>`<button class="btn ${cls}" data-hold="${key}">${icon(i)}${s}</button>`;
    show('race',`<div class="hud">
      <div class="timing"><small>${replay?'回放 · ':''}${race.map.r.name} <i id="nuts"></i></small><span id="timer">00.00</span></div>
      <div class="routebar"><i id="progress"></i>${race.map.gaps.map(([a,b])=>`<u style="left:${100*a/race.map.r.len}%;width:${100*(b-a)/race.map.r.len}%"></u>`).join('')}<b id="dot"></b><em></em><span id="meters"></span></div>
      <div class="tools">${replay?btn('slow','1×','','')+ico('endWatch','x','退出回放',''):ico('retry','reset','重跑 · R','')+ico('garage','garage','回车库','')}${ico('pause','pause','暂停 · Esc','gold')}</div>
      <div class="velocity"><span id="speed"></span><small>km/h</small></div>
      <div class="power"><strong><span id="fuel"></span><small id="cool"></small></strong><div><i id="bar"></i></div></div>
      <div id="reaction" style="pointer-events:auto"></div><div id="assist"></div>
      ${replay?'<div class="commands">回放　·　点右上角倍速看慢动作</div>':`
      <div class="commands"><span><kbd>W</kbd>加速</span><span><kbd>S</kbd>刹车</span><span><kbd>A D</kbd>倾斜</span><span><kbd>空格</kbd>喷射</span><span><kbd>Shift</kbd>起跳</span><span><kbd>E</kbd>弹出</span></div>
      <div class="touch"><div class="flex">${touch('left','抬头','ccw')+touch('right','压头','cw')+touch('hop','起跳','up','')+touch('eject','弹出','helmet','red')}</div><div class="flex">${touch('brake','刹车','down')+touch('fire','喷射','bolt','red')+touch('gas','加速','right','gold')}</div></div>`}
    </div>`);
    scene.paint(c,race,ghost);hud();
    if(!replay)sound.play('ready');
  }
  function hud(){
    const {stats:s,map:m,car}=race;
    $('#timer').textContent=race.time.toFixed(2).padStart(5,'0');
    $('#nuts').textContent='⬡ '+s.nuts;
    $('#speed').textContent=Math.abs(Math.round(race.speed*3.6));
    $('#progress').style.width=$('#dot').style.left=clamp(100*race.pos.x/m.r.len,0,100)+'%';
    const gap=ghost&&!ghost.done?race.pos.x-ghost.pos.x:null;
    $('#meters').textContent=`${Math.max(0,Math.round(race.pos.x))} / ${m.r.len} m${gap!=null?'　'+(gap>=0?'领先幽灵 ':'落后幽灵 ')+Math.abs(gap).toFixed(0)+' m':''}`;
    const devices=car.filter(q=>!q.off&&q.spec.fuel);
    let f=Math.max(0,...devices.map(q=>q.fuel)), cap=Math.max(0,...devices.map(q=>q.spec.fuel));
    let brolly=car.some(q=>!q.off&&q.spec.glider);
    $('#fuel').textContent=race.driverOnly?'车手滑行':cap?'喷射 '+f.toFixed(1)+' s':brolly?'空中开伞':'无动力件';
    $('#cool').textContent=race.cool>0?'跳跃 '+race.cool.toFixed(1)+' s':'起跳就绪';
    $('#bar').style.width=(race.driverOnly?0:cap?100*f/cap:brolly?100:0)+'%';
    $('#reaction').textContent=countdown>0?Math.ceil(countdown/.8):goMsg>0?'冲！':'';
    let next=m.gaps.find(([a])=>a>=race.pos.x),remaining=next?Math.ceil(next[0]-race.pos.x):Infinity;
    $('#assist').textContent=replay?'':countdown>0?(mobile?'长按加速 · 点数字跳过':'按住 W 加速 · 空格跳过倒数'):
      race.stall>2?'动不了？'+(mobile?'点起跳翻正，或弹出车手':'按 Shift 翻正，E 弹出车手，R 重跑'):
      remaining<32?(remaining>9?'断桥还有 '+remaining+' m · 准备起跳':(mobile?'断桥 · 起跳！':'断桥 · Shift 起跳！')):race.air>.35?'腾空 '+Math.max(0,race.pos.x-race.airStart).toFixed(1)+' m':'';
  }
  function pause(){
    if(modal||view!=='race')return;
    popup('pause','中途停车',`<p>${race.map.r.name}　·　${race.stats.dist.toFixed(0)} / ${race.map.r.len} m　·　${maxTime(race.time)}</p>
      <div class="buttons flex">${replay?btn('endWatch','退出回放','x'):btn('garage','回车库','garage')+btn('retry','重跑','reset','')}${btn('close','继续','play','gold')}</div>
      <div class="buttons flex">${ico('music',store.music?'music':'silent','切换配乐','')+ico('sound',store.sound?'sound':'mute','切换音效','')+ico('help','help','游戏说明','')+ico('full','full','切换全屏','')}</div>`);
  }
  function record(){
    const r=race,s=r.stats,m=r.map.r,win=r.done==='win', key=rankKey();
    const data={track,mode,paint:color,rig:clone(rig.filter(q=>q.on)),terrainSeed:vs()?rival.terrainSeed:mode==='daily'?+day:0,time:r.time,flight:s.flight,tape:r.tape};
    const improved=win&&!vs()&&(!store.records[key]||store.records[key].time>r.time);
    const stars=[win,win&&r.time<=m.goal,win&&s.flight>=m.air].filter(Boolean).length;
    if(win){
      store.nuts+=s.nuts+s.flips*3;
      for(let category of ['flight',...(mode==='daily'?[key]:[])]){
        const arr=store.boards[category]||[];
        arr.push(data);
        arr.sort(category==='flight'?(a,b)=>b.flight-a.flight:(a,b)=>a.time-b.time);
        store.boards[category]=arr.slice(0,5);
      }
      if(improved)store.records[key]=data;
      if(mode==='run')store.medals[track]=Math.max(store.medals[track]||0,stars);
    }
    store.runs++;
    for(let obj of [store.boards,store.records])for(let k in obj)if(k[0]==='d'&&k!=='d'+day)delete obj[k];
    save();prize={r,stars,win,improved,data,rivalTicks:ghost?.done==='win'?ghost.ticks:null};
    sound.play(win?'win':'fail');
  }
  function result(){
    const {r,stars,win,improved}=prize,s=r.stats,m=r.map.r;
    let caption=!win?r.done==='fall'?'落入山谷，试试在断桥前起跳':'车辆停滞，试试拉开轮距或弹出车手':r.driverOnly?'车先放一边，浣熊到了！':s.lost?'少了 '+s.lost+' 件，照样冲线！':improved?'刷新了本机最佳时间！':'稳稳落地，完好无损！';
    if(win&&vs())caption=prize.rivalTicks?(prize.rivalTicks===r.ticks?'与好友同时冲线！':'比好友慢 '+((r.ticks-prize.rivalTicks)*dt).toFixed(2)+' 秒'):'击败好友的幽灵车！';
    popup('report',win?'冲线成功':'翻车现场',`<div class="report">
      <div class="stars">${'★'.repeat(stars)}<span>${'★'.repeat(3-stars)}</span></div>
      <h3>${caption}</h3><p>${m.name}　·　${Math.floor(s.dist)} m　·　${win?'螺帽 +'+(s.nuts+s.flips*3):'未完赛不结算螺帽'}　·　空翻 ${s.flips} 次</p>
      <section class="sum">${[['用时',r.time.toFixed(2),'s'],['最高车速',Math.round(s.speed*3.6),'km/h'],['最远飞跃',s.flight.toFixed(1),'m']].map(([k,v,u])=>`<div>${k}<b>${v}<small>${u}</small></b></div>`).join('')}</section>
      <p>星级条件　完赛　/　${m.goal} 秒内冲线　/　单次飞跃 ${m.air} 米</p>
      <div class="buttons flex">${btn('garage','改装','garage')+btn('rewatch','回放','play','')+btn('share',win?'挑战好友':'图纸','share','')+btn('retry','重跑','reset',win?'':'gold')+(mode!=='daily'&&win?btn('next','下一站','right','gold'):'')}</div></div>`,'result',false);
  }
  function raceStep(){
    let mask=input|buffer;buffer=0;
    for(let p in press)mask|=press[p];
    if(replay){
      mask=race.prev;
      if(replay.tape[replayCursor]?.[0]===race.ticks)mask=replay.tape[replayCursor++][1];
    }
    race.step(mask);
    if(ghost&&!ghost.done){
      let key=ghost.prev;
      if(ghostData.tape[ghostCursor]?.[0]===ghost.ticks)key=ghostData.tape[ghostCursor++][1];
      ghost.step(key);
    }
    for(let e of race.events){scene.fx(race,e);sound.play(e.name)}
    if(race.done){
      if(!replay)record();
      freeze=.75;sound.ambient(0);
    }
  }
  function update(delta){
    if(countdown>0){
      if(!scene.loaded&&scene.layer.naturalWidth){
        scene.loaded=true;scene.paint(c,race,ghost);
      }
      let a=Math.ceil(countdown/.8);
      countdown-=delta;
      if(countdown<=0){sound.play('go');goMsg=.57}
      else if(Math.ceil(countdown/.8)!==a)sound.play('ready');
      hud();return;
    }
    if(race.done){
      freeze-=delta;
      if(freeze<=0)replay?endWatch():result();
      return;
    }
    delta*=playRate;goMsg-=delta;acc+=delta;
    while(acc>=dt&&!race.done){raceStep();acc-=dt}
    scene.update(race,delta);
    if(reduced)scene.shake=0;
    scene.paint(c,race,ghost);hud();
    sound.ambient(race.speed,race.car.some(q=>q.active));
  }
  function endWatch(){
    replay=null;
    if(last?.watching){last.watching=false;home();boards(last.type)}
    else result();
  }
  function act(action){
    const [id,arg]=action.split(':'),i=Number(arg);
    if(id==='close')return back();
    if(id==='home')return home();
    if(modeNames[id])return craft(id);
    if(id==='help'){
      if(view==='race')returnTo='pause';
      return help();
    }
    if(id==='sound'||id==='music'){
      store[id]=!store[id];save();audio();
      for(let el of $$('button[data-act="'+id+'"]'))el.innerHTML=icon(store[id]?id:id==='sound'?'mute':'silent');
      return;
    }
    if(id==='full'){
      let change=document.fullscreenElement?document.exitFullscreen?.():document.documentElement.requestFullscreen?.();
      if(!change)notify('当前浏览器不支持全屏');else change.catch(()=>notify('请尝试浏览器全屏'));
      return;
    }
    if(id==='pause'){hide();return pause()}
    if(id==='garage'){rival=vs()?rival:null;return shop()}
    if(id==='routes')return routesDialog();
    if(id==='track'){if(mode!=='daily')track=i;return shop()}
    if(id==='paint')return paintDialog();
    if(id==='color'){
      if(!store.palette.includes(i)){
        const cost=Number($$('.swatches button')[i].dataset.cost);
        if(store.nuts<cost)return notify('还差 '+(cost-store.nuts)+' 枚螺帽');
        store.nuts-=cost;store.palette.push(i);
      }
      store.paint=color=i;save();hide();if(view==='shop')shop();return;
    }
    if(id==='plans')return plans();
    if(id==='load')return loadCode(store.garage[i]);
    if(id==='import')return loadCode($('#paste').value);
    if(id==='delete'){
      return popup('removePlan','移除图纸',`<p>从本机图纸库移除第 ${i+1} 张图纸？已分享的链接仍然有效。</p><div class="buttons flex">${btn('plans','取消')+btn('erase:'+i,'移除','bin','red')}</div>`);
    }
    if(id==='erase'){store.garage.splice(i,1);save();return plans()}
    if(id==='share'){
      if(modal==='report')returnTo='report';
      return share();
    }
    if(id==='copy'){
      const u=$('#url');u.focus();u.select();
      const fallback=()=>{try{if(document.execCommand('copy'))return notify('链接已复制')}catch{}notify('链接已选中，长按或按 Ctrl+C 复制')};
      if(navigator.clipboard?.writeText)navigator.clipboard.writeText(u.value).then(()=>notify('图纸链接已复制'),fallback);
      else fallback();return;
    }
    if(id==='stash'){
      const code=pack(rig,track,color);
      if(store.garage.includes(code))return notify('图纸库中已有这辆车');
      if(store.garage.length>=5)return notify('图纸库已满，可先移除一张旧图纸');
      store.garage.unshift(code);save();notify('已存入本机图纸库');return back();
    }
    if(id==='boards')return boards(arg);
    if(id==='ghost'){store.ghost=!store.ghost;save();return boards(last.type)}
    if(id==='watch'){last.watching=true;return start(last.rows[i])}
    if(id==='slow'){
      playRate=playRate===1?.5:playRate===.5?.25:playRate===.25?2:1;
      $('[data-act="slow"]').textContent=playRate+'×';return;
    }
    if(id==='endWatch')return endWatch();
    if(id==='report')return result();
    if(id==='rewatch'){last=null;return start(prize.data)}
    if(id==='drive'||id==='retry')return start();
    if(id==='next'){
      track=(track+1)%routes.length;
      if(mode==='run'){seed=Math.floor(Math.random()*2e8);rig=kit(seed);resetHistory()}
      return shop();
    }
    if(view!=='shop')return;
    const q=rig[sel];
    switch(id){
      case 'undo':return undo(edits,future);
      case 'redo':return undo(future,edits);
      case 'prevBank': case 'nextBank':{
        const n=Math.ceil(rig.length/8);bank=(bank+(id==='nextBank'?1:-1)+n)%n;break;
      }
      case 'strip':remember();rig.forEach((q,j)=>q.on=!j);bank=sel=0;break;
      case 'random':
        if(mode!=='run')return;
        seed=Math.floor(Math.random()*2e8);rig=kit(seed);resetHistory();sound.play('weld');break;
      case 'reset':remember();rig=kit(seed,mode);bank=0;sel=4;break;
      case 'add':remember();attach(sel);sound.play('weld');break;
      case 'remove':if(sel&&q.on){remember();q.on=false}break;
      case 'ccw':case 'cw':
        if(sel&&q.on){
          remember();q.a=(q.a+(id==='cw'?15:-15)+540)%360-180;
        }
        break;
    }
    renderShop();
  }
  addEventListener('pointerdown',e=>{sound.init();pointerDown(e)});
  addEventListener('pointermove',pointerMove);
  addEventListener('pointerup',pointerUp);
  addEventListener('pointercancel',pointerUp);
  addEventListener('click',e=>{
    const b=e.target.closest('[data-act]');
    if(b&&!b.disabled){sound.play('click');act(b.dataset.act)}
    else if(!e.detail&&e.target.closest('[data-item]')){
      sel=+e.target.closest('[data-item]').dataset.item;if(!rig[sel].on)act('add');else renderShop();
    }
    if(view==='race'&&!modal&&countdown>0&&e.target.id==='reaction')countdown=.01;
  });
  const bindings={KeyW:1,ArrowUp:1,KeyS:2,ArrowDown:2,KeyA:4,ArrowLeft:4,KeyD:8,ArrowRight:8,Space:16,ShiftLeft:32,ShiftRight:32,KeyE:64};
  const held=new Set();
  function keydown(e){
    if(e.altKey||e.metaKey)return;
    let k=e.code;
    if(k==='Escape'){
      if(e.repeat)return;
      if(modal)back();else if(view==='race')pause();else if(view==='shop')home();
      return;
    }
    if(e.target.tagName==='INPUT')return;
    if(drag)return;
    if(view==='shop'&&e.ctrlKey&&!modal&&['KeyZ','KeyY'].includes(k)){
      e.preventDefault();act(k==='KeyZ'?'undo':'redo');return;
    }
    if(e.ctrlKey)return;
    if(k==='Enter'&&e.target.closest('button,a'))return;
    if(k==='Space'&&view!=='race'&&e.target.closest('button'))return;
    if(['Space','Enter','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(k))e.preventDefault();
    if(e.repeat)return;
    sound.init();
    if(k==='KeyF')return act('full');
    if(modal){
      if(k==='Enter'&&modal==='report')start();
      else if(k==='Enter'&&modal==='pause')back();
      return;
    }
    if(k==='KeyH')return act('help');
    if(view==='home'&&k==='Enter')return craft('run');
    if(view==='shop'){
      if(k==='Enter')return start();
      if(~~e.key>=1&&~~e.key<=8&&rig[bank*8+Number(e.key)-1]){
        sel=bank*8+Number(e.key)-1;if(!rig[sel].on)act('add');else renderShop();
      }
      if(['KeyQ','KeyE','Delete','Backspace'].includes(k))act(k==='KeyQ'?'ccw':k==='KeyE'?'cw':'remove');
      if(k.startsWith('Arrow')&&sel&&rig[sel].on){
        const q=rig[sel];remember();
        q.x=clamp(Math.round(10*q.x+(k==='ArrowRight')-(k==='ArrowLeft'))/10,-3.3,3.3);
        q.y=clamp(Math.round(10*q.y+(k==='ArrowDown')-(k==='ArrowUp'))/10,-2.5,1.6);
        renderShop();
      }
    }
    if(view==='race'&&!replay){
      if(k==='KeyR')return start();
      if(k==='Space'&&countdown>0){countdown=.001;return}
      if(bindings[k]){held.add(k);input|=bindings[k];buffer|=bindings[k]}
    }
  }
  addEventListener('keydown',keydown);
  addEventListener('keyup',e=>{
    held.delete(e.code);
    input=[...held].reduce((m,k)=>m|bindings[k],0);
  });
  function lost(){
    clearInput();
    if(drag){rig=drag.old.rig;drag=null;if(view==='shop')renderShop()}
    if(view==='race'&&!modal&&!race.done)pause();
  }
  addEventListener('blur',lost);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)lost();sound.sync()});
  function hash(){
    if(location.hash.startsWith('#b=')){
      loadCode(location.hash);
      try{history.replaceState(null,'',location.href.split('#')[0])}catch{}
    }
  }
  addEventListener('hashchange',hash);
  home();hash();
  let then=performance.now();
  function frame(now){
    const delta=clamp((now-then)/1000,0,.1);then=now;
    if(!modal){
      clock+=delta;
      if(view==='shop')shopPaint();
      if(view==='race')update(delta);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
