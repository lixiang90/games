'use strict';
(()=>{
  const {items,recipes,techs,machines,raw,orders,Factory,Renderer,clamp,step,arrows,port,producer,process,line,basic,descriptor,route,extend,crop,guide,copyArea,rotatePlan}=Ore;
  const {$,$$,svg,button:btn,icon,img,fill,ping,link,fmt,sound}=Ore.ui;
  const world=$('#world'),mini=$('#mini'),goal=$('#goal'),side=$('#side'),overlay=$('#overlay'),bar=$('#bar'),fly=$('#fly'),tooltip=$('#tooltip');
  const view=new Renderer(world,mini);
  const storeKey='OreFlow:1';
  const demo=new URLSearchParams(location.search).get('demo')==='1';
  const visit=demo?'<a class="soft" href="./index.html">返回我的工厂</a>':'<a class="soft" href="?demo=1">参观示例工厂</a>';
  let f,rate=1,lastRate=1,muted=false,auto=true,showHints=true,fold=false,saved=0,bad=false;
  let chosen='belt',dir=0,selected=null,config={},bp=null,modal='',previous='',bookId='bar',techId='metal',statKey='all',search='',acc=0;
  let hover=null,pos=null,drag=null,pinch=null,touches=new Map(),held=new Set(),alt=false;
  let state={preview:[],destroy:[],guide:[],selected:null,hover:null,box:null,drag:null};
  const mobile=matchMedia('(pointer: coarse)').matches;
  const tools=['cursor','belt','mine','oven','press','split','bridge','store','more','copy','remove'];
  const toolHot=['V','1','2','3','4','5','6','7','8','B','X'];
  const other=['mix','assemble','filter','under','refine','lab','boost','freight','dock','bin'];
  const toolNames={cursor:'查看',copy:'框选',remove:'拆除',more:'更多',paste:'蓝图'};
  const name=k=>machines[k]?.name||toolNames[k];
  const needFor=id=>recipes[id]?.tech;
  function loadSave(o){
    const nf=Factory.restore(o);
    f=nf;
    const ok=n=>Number.isFinite(n)&&Math.abs(n)<1e8;
    if(Array.isArray(o.view)&&o.view.length===3&&o.view.every(ok)){
      view.x=o.view[0];view.y=o.view[1];view.scale=clamp(o.view[2],6/view.base,2.7);
    }else view.focus();
    muted=!!o.muted;auto=o.auto!==false;showHints=o.hints!==false;fold=!!o.fold;
    rate=[0,1,2,4].includes(o.rate)?o.rate:1;lastRate=rate||1;saved=o.saved||0;
    chosen=!f.order&&!f.free?'belt':'cursor';dir=0;bp=null;config={};
    Ore.ui.mute(muted);
  }
  function snapshot(){return {...f.snapshot(),view:[view.x,view.y,view.scale],muted,rate,auto,hints:showHints,fold,saved:Date.now()}}
  function save(silent=false){
    if(demo){if(!silent)exportSave();return}
    if(bad&&silent)return;
    try{
      const snap=snapshot();
      localStorage.setItem(storeKey,JSON.stringify(snap));
      saved=snap.saved;bad=false;
      if(!silent)ping('工厂进度已保存到本机');
      $('#utilities [data-do=save]')?.classList.add('on');
      setTimeout(()=>$('#utilities [data-do=save]')?.classList.remove('on'),1200);
    }catch{
      if(!bad||!silent)ping('浏览器存储不可用，请在设置中导出存档',4000);
      bad=true;
    }
  }
  if(demo){f=Ore.exampleFactory();chosen='cursor';view.y=-.3}
  else try{const s=localStorage.getItem(storeKey);if(s)loadSave(JSON.parse(s))}catch{bad=true;ping('无法读取原存档。已暂时关闭自动保存。',4000)}
  if(!f)f=new Factory();
  function exportSave(){
    const blob=new Blob([JSON.stringify(snapshot())],{type:'application/json'}),a=document.createElement('a');
    a.download='矿流工坊-'+Date.now()+'.json';a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  }
  let pending=null;
  $('#upload').onchange=async e=>{
    const file=e.target.files[0];if(!file)return;
    e.target.value='';
    try{
      if(file.size>28e6)throw Error();
      const s=JSON.parse(await file.text());Factory.restore(s);pending=s;
      confirmDialog('load','载入存档','载入后会替换当前工厂，包含 '+s.cells.length+' 个建筑和物流格。');
    }catch{pending=null;ping('导入失败，请选择有效的矿流工坊存档')}
  };
  function resetWorld(load,sandbox){
    if(load)loadSave(pending);
    else{
      f=new Factory(Math.floor(Math.random()*1e9));
      if(sandbox){
        f.free=true;
        for(const t of Object.keys(techs))f.research(t,true);
        f.edit([],f.all.filter(b=>b.k!=='hub'));f.history.length=0;
        f.stock={};f.delivered={};f.made={};
      }
      rate=lastRate=1;bp=null;config={};view.focus();chosen=sandbox?'cursor':'belt';fold=false;
    }
    pending=null;view.cache='';view.fx=[];acc=0;
    close();tool(chosen);layout();save();
  }
  function speed(){
    $('#speed').innerHTML=icon('speed:0',rate?'pause':'play',rate?'暂停 · 空格':'继续 · 空格',rate?'':'paused')+[1,2,4].map(q=>btn('speed:'+q,q+'×','',rate===q?'on':'',q+' 倍速度')).join('');
  }
  function layout(){
    speed();
    $('#menus').innerHTML=btn('tech','<span>科技树</span>','tech','','科技树 · T')+btn('book','<span>图鉴</span>','book','','配方图鉴 · G');
    $('#utilities').innerHTML=icon('stats','stats','生产统计 · P')+icon('save',demo?'download':'save',demo?'导出示例存档':'保存进度 · Ctrl S')+icon('help','help','操作手册 · H')+icon('settings','settings','设置与存档');
    $('#zoom').innerHTML=icon('map','map','资源勘探 · M')+icon('minus','minus','缩小')+btn('scale',Math.round(view.scale*100)+'%','','percent','恢复缩放')+icon('plus','plus','放大')+icon('home','aim','回到集散中心 · F');
    $('#hints').innerHTML='<span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd><b>移动</b></span><span>'+svg('mouse',17)+'滚轮缩放 · 右键拆除</span><span><kbd>R</kbd>旋转 <kbd>Q</kbd>吸取 <kbd>F</kbd>回家</span>';
    $('#hints').hidden=!showHints||mobile;
    $('#hints').style.display=(!mobile&&showHints)?'':'none';
    goalStructure='';refresh();toolbar();context();
  }
  function readyTech(){
    return Object.values(techs).find(t=>f.canTech(t));
  }
  let goalStructure='';
  function refresh(){
    $('#menus [data-do=tech]')?.classList.toggle('active',!!readyTech());
    const mission=f.free?null:orders[f.order];
    state.guide=showHints&&mission?guide(f):[];
    const sig=[f.order,fold,f.tech.metal,f.tech.gears,state.guide.length,showHints].join('/');
    if(sig!==goalStructure){
      goalStructure=sig;goal.classList.toggle('collapsed',fold);
      let heading=`<div class="between"><button class="heading" data-do="orders">${svg('order')}${mission?'生产委托　'+String(f.order+1).padStart(2,'0')+' / '+orders.length:'轨道计划完成'}${svg('next',13)}</button>${icon('fold',fold?'down':'up',fold?'展开':'收起')}</div>`;
      if(f.free)heading=`<div class="between">${btn('stats','自由建造','stats','heading')}${icon('fold',fold?'down':'up',fold?'展开':'收起')}</div>`;
      let html=demo?`<div class="visit">示例工厂${visit}</div>`+heading:heading;
      if(!fold&&mission){
        html+=`<h2 class="ordername">${mission.name}</h2>`;
        for(const id in mission.need)html+=`<div class="between">${link(id)}<span class="counter"><b data-count="${id}">0</b> / ${mission.need[id]}</span></div><div class="meter"><i data-fill="${id}"></i></div>`;
        if(showHints)html+=`<p>${mission.tip}</p>`;
        html+=`<div class="row goalActions">${state.guide.length&&f.order<3?btn('guide',f.order?'按图安装':'接好示例线','bolt','soft'):f.order===3&&!f.tech.gears?btn('tech:gears','机械加工','tech','soft'):f.order===1&&!f.tech.metal?btn('tech:metal','研发成形','tech','soft'):btn('item:'+Object.keys(mission.need)[0],'查看配方','book','soft')}${btn('home','定位','aim','soft')}</div>`;
      }else if(!fold&&f.free)html+=`<p>已开放所有科技。选择矿区，建造你的第一条产线。</p><div class="row">${btn('map','定位资源','pin','soft')+btn('book','配方图鉴','book','soft')}</div>`;
      else if(!fold)html+=`<h2 class="ordername">星座已部署</h2><p>你的卫星已进入轨道。可以继续扩建、提升吞吐量或改造产线。</p>${btn('stats','查看产量','stats','soft')}`;
      fill(goal,html);
    }
    if(!fold&&mission)for(let id in mission.need){
      const n=mission.need[id],v=Math.min(n,f.delivered[id]||0);
      $('[data-count="'+id+'"]').textContent=v;
      $('[data-fill="'+id+'"]').style.width=100*v/n+'%';
    }
    if(selected&&f.set.has(selected))inspectLive();
    if(modal==='tech')techLive();
    if(modal==='book')$('#bookStock').textContent=fmt(f.stock[bookId]||0);
    if(modal==='stats')statsLive();
  }
  function toolHTML(k,hot=''){
    const lock=machines[k]&&!f.allows(k),active=chosen===k||(k==='more'&&other.includes(chosen))||k==='copy'&&chosen==='paste';
    const display=k==='more'&&other.includes(chosen)?chosen:k;
    let label=name(display),hint=machines[display]?.desc||({cursor:'拖动地图，点击查看设备',copy:'拖框选中完整建筑，再点击地图复制',remove:'按住拖动拆除，Ctrl Z 撤销',more:'其他加工和物流设备'})[k];
    if(lock)hint='科技树 · '+techs[machines[k].tech].name;
    return btn('tool:'+k,`<small>${hot}</small>${lock?'<span class="padlock">'+svg('lock',13)+'</span>':''}${machines[display]?img(display,39):svg(k,32)}<span>${label}</span>`,'','tool '+k+(active?' on':'')+(lock?' locked':''),label+'|'+hint);
  }
  function toolbar(){
    const l=bar.scrollLeft;
    fill(bar,tools.map((k,i)=>(i===1||i===9?'<i class="sep"></i>':'')+toolHTML(k,toolHot[i])).join(''));
    bar.scrollLeft=l;
  }
  function moreTools(){
    if(!fly.hidden){fly.hidden=true;return}
    fly.hidden=false;
    fill(fly,`<h3>加工与物流</h3><div class="tools">${other.map(k=>toolHTML(k)).join('')}</div><div class="row wrap" style="margin-top:10px">${btn('undo','撤销','undo','soft')+btn('redo','重做','redo','soft')+(bp?btn('paste','粘贴蓝图','copy','soft'):'')}</div>`);
  }
  function getR(k){
    if(k==='filter'||k==='dock')return config[k]||'bar';
    if(process(k))return config[k]||f.options(k)[0]?.id;
    return '';
  }
  function context(){
    let a='';
    if(chosen==='copy')a='<strong>拖框选中一组完整建筑</strong>';
    else if(chosen==='paste')a=`<strong>复制 ${bp.plan.length} 件</strong>${btn('rotate','旋转','rotate')}`;
    else if(chosen==='remove')a=`<strong>点击或拖动拆除</strong>${btn('undo','撤销','undo')}`;
    else if(chosen!=='cursor'&&machines[chosen]){
      const q=getR(chosen);
      a=`<strong>${name(chosen)}</strong>`;
      if(q)a+=btn('config',img(q,20)+items[q].name+svg('down',14),'','reverse');
      if(!['bridge','bin','boost','freight'].includes(chosen))a+=btn('rotate',`<b class="way">${arrows[dir]}</b> 旋转 <kbd>R</kbd>`);
      if(chosen==='belt')a+='<span class="sep"></span><span>拖动连续铺设</span>';
    }
    if(a)a+='<span class="sep"></span>'+icon('cancel','close','取消 · Esc');
    fill($('#context'),a);
    world.dataset.mode=chosen==='cursor'?'':chosen==='remove'?'remove':'build';
  }
  function tool(k,pick=false){
    fly.hidden=true;
    if(k==='more'){moreTools();return}
    if(machines[k]&&!f.allows(k)){openTech(machines[k].tech);return}
    if(k==='paste'&&!bp)return ping('先按 B 拖框选中建筑');
    selected=state.selected=null;side.hidden=true;
    drag=null;chosen=k;state.box=null;
    if((process(k)||k==='filter'||k==='dock')&&!pick)configure();
    toolbar();context();preview();
  }
  function infoRecipe(id){
    const r=recipes[id];
    if(!r)return '';
    return `<div class="flow wrap">${Object.entries(r.need).map(([a,n])=>link(a,n)).join('')}${svg('right',15)}${link(id,r.count)}</div>`;
  }
  function configure(change=null){
    const k=change?.k||chosen,sel=change?.r||getR(k),dock=k==='dock',mode=k==='filter'||dock;
    const list=mode?Object.keys(items).sort((a,b)=>dock?(f.stock[b]||0)-(f.stock[a]||0):0):f.options(k,true).map(r=>r.id);
    const rs=!!selected;
    side.hidden=false;
    fill(side,`<div class="between"><h2>${dock?'调拨货物':mode?'直行货物':name(k)+'配方'}</h2>${icon('hideSide','close','关闭')}</div>
      <p class="desc">${dock?'选择从中心库存取出的物品，现有库存多的排在前面。':mode?'选中的货物直行，其余送往两侧。':rs?'更换配方会清空本机缓存。':'选择产物，然后在地图上安装设备。'}</p>
      <div class="recipegrid">${list.map(id=>btn('recipe:'+id,img(id,23)+items[id].name+(!mode&&!f.open(needFor(id))?svg('lock',12):''),'','pickrecipe'+(id===sel?' on':''))).join('')}</div>
      ${!mode?infoRecipe(sel):''}`);
    side.dataset.mode='recipe';
  }
  function inspect(b){
    if(!b)return;
    if(b.k==='hub')return stats();
    tool('cursor');selected=state.selected=b;
    side.hidden=false;side.dataset.mode='inspect';
    const r=recipes[b.r],k=b.k;
    fill(side,`<div class="between"><div class="row">${img(k,35)}<h2>${name(k)}</h2></div>${icon('cancel','close','关闭')}</div>
      <p class="desc">${machines[k].desc}</p>
      <div class="between"><span class="state" id="machineState"></span><small>${b.x}, ${b.y}</small></div>
      <div class="sub">${producer(k)?`<div class="between">${link(b.r)}<b id="perMin"></b></div><div class="meter"><i id="work"></i></div>`:''}
      ${r&&process(k)?Object.entries(r.need).map(([id,n])=>`<div class="between">${link(id)}<span>缓存 <b data-in="${id}"></b> / 每批 ${n}</span></div>`).join(''):''}
      <div id="liveInv"></div>${k==='dock'?`<div class="between">此物品全厂预留 ${reserveButton(b.r)}</div>`:''}</div>
      <div class="actions">${(process(k)||k==='filter'||k==='dock'?btn('config',k==='dock'?'调拨货物':k==='filter'?'分拣规则':'更换配方','book','soft'):'')+btn('pick','吸取','pick','soft')}
      ${!['bridge','bin','boost','freight'].includes(k)?btn('rotate','旋转','rotate','soft'):''}${btn('erase','拆除','remove','danger')}</div>`);
    inspectLive();
  }
  function inspectLive(){
    if(side.hidden||side.dataset.mode!=='inspect')return;
    const b=selected,r=recipes[b.r],msg=f.status(b);
    $('#machineState').textContent=msg;
    $('#machineState').classList.toggle('warn',/等待|堵塞/.test(msg));
    if(producer(b.k)){
      $('#work').style.width=(b.work*100)+'%';
      $('#perMin').textContent='上限 '+(60*(r?.count||1)/f.cycle(b)).toFixed(1)+'/分';
      for(let id in r?.need)$('[data-in="'+id+'"]').textContent=b.inv[id]||0;
    }
    let inv=producer(b.k)?'待送 '+b.out+' 件　累计生产 '+b.total+' 件':'已通过 '+fmt(b.total)+' 件';
    if(b.k==='dock')inv=items[b.r].name+'　中心库存 '+fmt(f.stock[b.r]||0)+'　已调拨 '+fmt(b.total);
    if(b.k==='filter')inv='直行 · '+items[b.r].name;
    if(b.k==='boost')inv='余热 '+b.run.toFixed(1)+' 秒　燃料 '+b.load.length+' 件';
    if(b.k==='under'&&b.peer)inv=(b.exit?'入口':'出口')+'　'+b.peer.x+', '+b.peer.y;
    let cargo=[b.a?.id,b.b?.id,b.k==='store'?b.load[0]?.id:b.load[0]].filter(Boolean);
    if(cargo.length)inv+='　'+cargo.map(id=>items[id].name).join(' / ');
    $('#liveInv').textContent=inv;
  }
  function pipette(b){
    if(!b||b.k==='hub')return;
    if(process(b.k)||b.k==='filter'||b.k==='dock')config[b.k]=b.r;
    dir=b.d;tool(b.k,true);
  }
  function rotate(){
    if(selected){
      let b=selected;
      if(!['bridge','bin','boost','freight'].includes(b.k)){
        f.edit([{...descriptor(b),d:(b.d+1)%4}]);inspect(f.get(b.x,b.y));
      }
    }else if(chosen==='paste')bp=rotatePlan(bp);
    else if(chosen!=='cursor')dir=(dir+1)%4;
    else if(hover&&hover.k!=='hub'){
      f.edit([{...descriptor(hover),d:(hover.d+1)%4}]);hover=f.get(hover.x,hover.y);
    }
    context();preview();
  }
  function completeGuide(){
    const p=guide(f);
    if(p.length){
      f.edit(p);view.focus();sound('place');refresh();tool('cursor');
    }
  }
  function disappear(){
    fly.hidden=true;tooltip.hidden=true;held.clear();drag=pinch=null;touches.clear();alt=false;
  }
  function popup(id,title,sym,html,cls=''){
    disappear();modal=id;
    overlay.hidden=false;
    fill(overlay,`<section class="dialog ${cls}" role="dialog" aria-modal="true" aria-label="${title}"><div class="head row"><h2 class="row">${svg(sym)}${title}</h2><small>${id==='stats'||id==='book'||id==='tech'||id==='plan'?(rate?'生产中 · '+rate+'×':'已暂停'):''}</small>${icon('close','close','关闭 · Esc','close')}</div><div class="body">${html}</div></section>`);
  }
  function close(){
    modal='';previous='';overlay.hidden=true;overlay.innerHTML='';tooltip.hidden=true;fly.hidden=true;
    goalStructure='';refresh();toolbar();preview();
  }
  function openTech(id){
    techId=id||readyTech()?.id||techId;
    const t=techs[techId],sw=$('.treeArea')?.scrollLeft||0,sh=$('.treeArea')?.scrollTop||0;
    const graph=Object.values(techs);
    let links='',nodes='';
    const X=t=>20+t.x*164,Y=t=>15+t.y*91;
    for(const q of graph){
      for(const p of q.parents){
        const from=techs[p],z=f.tech[p]?'#1eb099':'#b9cad5';
        let a=X(from)+131,b=Y(from)+31,u=X(q),v=Y(q)+31;
        let path=from.x===q.x?`M${X(q)+65} ${b}V${v}`:`M${a} ${b}H${a+16}V${v}H${u}`;
        if(q.x-from.x>1)path=`M${a} ${b}H${a+15}V${b+45}H${u-15}V${v}H${u}`;
        links+=`<path d="${path}" stroke="${z}" stroke-width="2.3" fill="none"/>`;
      }
      nodes+=`<button class="node ${techId===q.id?'sel':''} ${f.tech[q.id]?'owned':''}" style="left:${X(q)}px;top:${Y(q)}px" data-do="tech:${q.id}">
        ${img(q.symbol,31)}<div>${q.name}<small data-status="${q.id}"></small></div></button>`;
    }
    popup('tech','科技树','tech',`<div class="treeArea"><div class="graph"><svg class="lines" width="994" height="365">${links}</svg>${nodes}</div></div>
      <div class="research"><div><h2>${t.name} <small>${Object.keys(f.tech).length} / ${graph.length} 项已完成</small></h2>
      <p>${t.tip}</p>
      <div class="row wrap">${t.parents.length?'前置 '+t.parents.map(k=>btn('tech:'+k,techs[k].name,f.tech[k]?'check':'lock','subbtn')).join(''):'基础科技，无前置要求'}</div></div>
      <div><h3>研发消耗 <small>从中心库存扣除</small></h3>
      <div class="row wrap">${Object.entries(t.cost).map(([k,n])=>btn('item:'+k,img(k,22)+items[k].name+' <b data-stock="'+k+'"></b> / '+n,'','product')).join('')}</div></div>
      ${btn('research','研发','tech','prime')}</div>`,'wide tech');
    const area=$('.treeArea');
    area.scrollLeft=sw;area.scrollTop=sh;
    $('.node.sel').scrollIntoView({block:'nearest',inline:'nearest'});
    techLive();
  }
  function techLive(){
    const t=techs[techId],own=f.tech[techId];
    $$('.node').forEach(el=>{
      const lbl=el.querySelector('small'),k=lbl.dataset.status,q=techs[k],ok=f.canTech(q);
      lbl.textContent=f.tech[k]?'已研发':ok?'可研发':q.parents.every(p=>f.tech[p])?'缺材料':'需前置';
      el.classList.toggle('can',ok);
    });
    $$('[data-stock]').forEach(el=>{
      const k=el.dataset.stock,n=f.stock[k]||0;
      el.textContent=fmt(n);
      el.style.color=n<t.cost[k]?'#c2682f':'#059881';
    });
    const go=$('[data-do=research]');
    go.disabled=!f.canTech(t);
    go.textContent=own?'已研发':go.disabled?'条件不足':'确认研发';
  }
  function research(){
    if(!f.research(techId))return;
    if(!side.hidden&&side.dataset.mode==='recipe')configure(selected);
    sound('done');save(true);openTech(techId);ping('研发完成 · '+techs[techId].name);
  }
  const nextOf=id=>Object.values(recipes).filter(r=>r.need[id]);
  function book(id=bookId,force=false){
    if(modal==='tech')previous='tech';
    const container=$('#entries'),st=container?.scrollTop||0;
    if(!container||force)search='';
    bookId=id;
    const v=items[id],r=recipes[id],t=needFor(id),k=r?.at||'mine';
    const next=nextOf(id);
    const sources=f.plants.filter(b=>producer(b.k)&&b.r===id);
    const req=Object.values(techs).filter(q=>q.cost[id]&&!f.tech[q.id]);
    popup('book','配方图鉴','book',`<div class="catalog">
      <section><label class="search">${svg('search')}<input type="search" id="query" placeholder="${innerWidth<576?'搜索':'搜索物品或设备'}" maxlength="32"></label><div id="entries"></div></section>
      <article><div class="row">${img(id,52)}<div><h2>${v.name}</h2><small>${r?name(k):'天然资源'}　·　中心库存 <span id="bookStock">${fmt(f.stock[id]||0)}</span></small></div></div>
      <div class="block process"><div class="row wrap">${r?Object.entries(r.need).map(([a,n])=>link(a,n)).join(''):'资源地块'}${svg('right')+img(k,35)}${svg('right')+link(id,r?.count||1)}</div>
      <p>${name(k)}　·　${(r?.time||1.05).toFixed(2)} 秒 / 批　·　基础产量 ${(60*(r?.count||1)/(r?.time||1.05)).toFixed(1)} 件 / 分</p>
      ${r?.note?'<p>'+r.note+'</p>':''}</div>
      <div class="row wrap">${r?'':btn('locate:'+id,'定位资源','pin','prime')}${t?btn('tech:'+t,techs[t].name,f.tech[t]?'check':'lock','soft'):''}
      ${f.open(t)?btn('make:'+id,'建造'+name(k),'plus',r?'prime':'soft'):''}</div>
      <div class="row wrap moreinfo">
      ${r?btn('plan:'+id,'产线规划','stats','soft'):''}
      ${sources.length?btn('find:'+id,'定位设备 × '+sources.length,'aim','soft'):''}
      ${f.allows('dock')?btn('supply:'+id,'从中心调拨','right','soft'):''}</div>
      <h3>下一步加工</h3><div class="row wrap">${next.map(q=>link(q.id)).join('')||'<small>成品可以直接交付</small>'}</div>
      ${req.length?'<h3>用于研发</h3><div class="row wrap">'+req.map(q=>btn('tech:'+q.id,q.name,'tech','soft')).join('')+'</div>':''}
      <p class="fineprint">配方仅模拟主要物料关系，省略部分辅料、能耗与工序。件数和时间为游戏设定。</p>
      </article></div>`,'book');
    const input=$('#query');input.value=search;
    const entries=()=>{
      const rows=Object.values(items).filter(q=>(q.name+name(recipes[q.id]?.at||'mine')).includes(search.trim()));
      fill($('#entries'),rows.map(q=>btn('item:'+q.id,img(q.id)+q.name+(f.open(needFor(q.id))?'':svg('lock',13)),'','entry'+(q.id===id?' on':''))).join('')||'<small>没有匹配的物品</small>');
    };
    input.oninput=()=>{search=input.value;entries()};
    entries();$('#entries').scrollTop=st;$('#entries .on')?.scrollIntoView({block:'nearest'});
  }
  let aim=10;
  function planner(id){
    bookId=id;
    const rows=Ore.planRates(f,id,aim),total=rows.reduce((n,r)=>n+r.units,0);
    popup('plan','产线规划','stats',`<div class="row wrap">目标 ${link(id)}
      ${[1,5,10,30,60].map(n=>btn('aim:'+n,n+' / 分','','soft'+(aim===n?' on':''))).join('')}</div>
      <p>从原料开始共需 ${total} 台设备。按当前科技估算连续产量，合并相同原料的需求。未计算热电站加速和物流拥堵。</p>
      <div class="numbers"><table><thead><tr><th>物料</th><th>需求 / 分</th><th>设备</th><th>台数</th><th>操作</th></tr></thead><tbody>
      ${rows.map(q=>`<tr><td>${link(q.id)}</td><td>${+q.rate.toFixed(2)}</td><td>${name(q.at)}</td><td>${q.units}</td><td>${
        f.open(needFor(q.id))?btn('make:'+q.id,'建造','plus','soft'):btn('tech:'+needFor(q.id),'研发','lock','soft')
      }</td></tr>`).join('')}</tbody></table></div>
      <div class="row wrap">${btn('item:'+id,'返回配方','back','soft')}</div>`,'stats planning');
  }
  function reserveButton(id){
    return btn('reserve:'+id,(f.reserve[id]||0)+' 件','',f.reserve[id]?'soft stockLimit on':'soft stockLimit','调拨预留|点击切换预留量，预留部分仅用于研发');
  }
  function stats(cat=statKey){
    statKey=cat;
    popup('stats','生产统计','stats',`<div class="row wrap">${[['all','有记录'],['raw','原材料'],['products','加工品']].map(([id,text])=>btn('stats:'+id,text,'','soft'+(statKey===id?' on':''))).join('')}<small id="overview"></small></div>
      <div class="numbers"><table><thead><tr><th>物品</th><th>近 60 秒产量</th><th>近 60 秒交付</th><th>中心库存</th><th>累计交付</th>${f.tech.supply?'<th>调拨预留</th>':''}</tr></thead>
      <tbody>${Object.keys(items).map(k=>`<tr data-row="${k}"><td>${link(k)}</td><td></td><td></td><td></td><td></td>${f.tech.supply?`<td>${reserveButton(k)}</td>`:''}</tr>`).join('')}</tbody></table></div>
      <small>统计本次游戏最近 60 秒。研发消耗库存，不影响累计交付。${f.tech.supply?'点击预留量切换，预留的货物只用于研发。':'点物品查看配方。'}</small>`,'stats');statsLive();
  }
  function statsLive(){
    $('#overview').textContent='设备 '+(f.plants.length-1)+'　物流 '+f.lines.length+'　运行 '+Math.floor(f.tick/1200)+' 分钟';
    for(let el of $$('[data-row]')){
      const k=el.dataset.row;
      el.hidden=statKey==='all'?!f.made[k]&&!f.delivered[k]:statKey==='raw'?!raw.includes(k):raw.includes(k);
      if(!el.hidden){
        [f.rate('made',k),f.rate('delivered',k),f.stock[k]||0,f.delivered[k]||0].forEach((n,i)=>el.cells[i+1].textContent=fmt(n));
      }
    }
  }
  function missions(){
    popup('orders','生产委托','order',`<p>按顺序交付物品，之前送到中心或货运站的物品也会计入。所有委托完成后可继续自由建造。</p>
      ${orders.map((q,i)=>`<section class="task ${i===f.order?'current':''}"><div class="row"><b>${String(i+1).padStart(2,'0')}　${q.name}</b>${i<f.order?svg('check'):''}</div>
      <div class="row wrap">${Object.entries(q.need).map(([k,n])=>link(k,n)).join('')}</div></section>`).join('')}`,'missions');
    $('.task.current')?.scrollIntoView({block:'center'});
  }
  let mapRange=120;
  function survey(){
    popup('map','资源勘探','map',`<div class="between"><small>点击地图移动视野，或选择下方资源直达矿区。</small>
    <div class="row">${icon('mapOut','minus','缩小')}${icon('mapIn','plus','放大')}</div></div>
    <canvas id="atlas" width="1350" height="678"></canvas>
    <div class="row wrap">${raw.map(id=>btn('locate:'+id,img(id)+items[id].name,'','product')).join('')}</div>`,'atlas');
    const el=$('#atlas'),c=el.getContext('2d'),s=el.width/mapRange;
    c.fillStyle='#eff4f7';c.fillRect(0,0,el.width,el.height);
    c.translate(675,339);c.scale(s,s);c.translate(-view.x,-view.y);
    let list=f.field.deposits(view.x-mapRange/2,view.y-mapRange/3,view.x+mapRange/2,view.y+mapRange/3);
    for(let [x,y,id,w,h] of list){
      c.fillStyle=items[id].color+'68';c.beginPath();c.ellipse(x,y,w,h,0,0,2*Math.PI);c.fill();
      Ore.cargo(c,id,x,y,Math.max(3,21/s));
    }
    for(let b of f.all){
      c.fillStyle=b.k==='hub'?Ore.teal:line(b.k)?'#7895a0':Ore.dark;
      c.fillRect(b.x,b.y,machines[b.k].n,machines[b.k].n);
    }
    const dw=view.width/view.s,dh=view.height/view.s;
    c.strokeStyle=Ore.teal;c.lineWidth=3/s;c.strokeRect(view.x-dw/2,view.y-dh/2,dw,dh);
    el.onclick=e=>{
      const b=el.getBoundingClientRect();
      view.focus(view.x+((e.clientX-b.left)/b.width-.5)*el.width/s,view.y+((e.clientY-b.top)/b.height-.5)*el.height/s,true);
      close();tool('cursor');
    };
  }
  function help(){
    popup('help','工坊手册','help',`<div class="guidepic">${img('mine',39)+svg('right')+img('iron',30)+svg('right')+img('oven',39)+svg('right')+img('bar',30)+svg('right')+img('logo',37)}</div>
      <div class="row wrap">${visit}<small>示例可自由修改，不会覆盖本机进度。</small></div>
      <h3>第一批铁锭</h3><p>选择传送带，从铁锭分流器向右拖过三格虚线，一直拖到集散中心。满 6 件后打开科技树研发「金属成形」。在分流器上方接出一条加工线，出口要对准下一格。加工机可以直接覆盖旧带。</p>
      <h3>搭建自己的产线</h3><p>采集机覆盖任意一格资源即可采集。青绿色三角指向出料格，按 R 旋转。加工设备其余边缘均可接入配方所需的原料。传送带从一端拖向另一端，松手铺设，可在机身上起笔。</p>
      <p>传送带侧面可以合流。用分流器把一条线分给多条产线。跨越直线带会自动架设立交带。地下带两端需同向且对齐，中间留 1 至 9 格。点机器查看缓存，遇到堵塞时从末端往回检查。</p>
      <p>研发库存调拨后，在「更多」里建造调拨站，可把总仓存货送进其他产线。在统计页按物品设置预留量，为科技研发保留库存。蓝圈标出调拨品，原样回库不会增加累计交付数。图鉴中的「产线规划」可以计算每分钟要备多少原料。</p>
      <h3>快捷操作</h3><div class="keys">${[['移动地图','WASD / 中键拖动'],['缩放','滚轮 / 双指缩放'],['取消工具','Esc / V'],['旋转方向','R'],['吸取设备和配方','Q'],['拆除','右键拖动 / X'],['框选 / 粘贴','B / Ctrl+V'],['撤销 / 重做','Ctrl+Z / Ctrl+Y'],['地图 / 回中心','M / F'],['科技树 / 图鉴','T / G'],['切换暂停','空格'],['保存','Ctrl+S']].map(([a,b])=>`<div class="between"><span>${a}</span><kbd>${b}</kbd></div>`).join('')}</div>
      <p>触屏在「查看」模式拖动地图，建造时可双指平移。拆除或改配方会丢弃机内物料，撤销仅恢复布局。</p>${btn('close','回到工厂','check','prime')}`);
  }
  function settings(){
    popup('settings','设置与存档','settings',`<div class="options">${[['audio','操作音效',!muted],['auto','拖带自动创建立交',auto],['hints','引导提示',showHints]].map(([k,t,on])=>`<div class="between">${t}${btn(k,on?'开启':'关闭',on?'check':'','soft'+(on?' on':''))}</div>`).join('')}</div>
      <div class="row wrap">${visit}<small>示例工厂的修改不会自动保存。</small></div>
      ${demo?btn('export','导出当前示例','download','soft'):`<h3>本机进度</h3><p>每 15 秒自动保存。${saved?'上次保存于 '+new Date(saved).toLocaleTimeString()+'。':''}更换设备或浏览器前可导出 JSON 存档。</p>
      <div class="row wrap">${btn('manual','保存','save','prime')+btn('export','导出存档','download','soft')+btn('import','导入存档','upload','soft')}</div>
      <h3>新建世界</h3><p>标准开局包含三条起始产线。自由模式从空地图开始，全部技术已开放。新建会替换当前存档。</p>
      <div class="row wrap">${btn('new','标准开局','plus','soft')+btn('sandbox','自由模式','more','soft')}</div>`}
      <div class="between footer"><a class="soft" href="${location.protocol==='file:'?'https://lixiang90.github.io/games/':'../'}">${svg('back')}游戏大厅</a>${btn('full','切换全屏','full','soft')}</div>`);
  }
  function confirmDialog(k,title,text){
    popup('confirm',title,'save',`<p>${text}</p><div class="row wrap">${btn('settings','取消','','soft')+btn('export','先备份','download','soft')+btn('confirm:'+k,'确认替换','','danger')}</div>`);
  }
  function action(cmd){
    const [id,k]=cmd.split(':');
    tooltip.hidden=true;
    if(id!=='tool'||k!=='more')fly.hidden=true;
    switch(id){
      case 'tool':if(k==='more')moreTools();else tool(k);break;
      case 'cancel':tool('cursor');break;
      case 'speed':rate=+k||(!rate?lastRate:0);if(rate)lastRate=rate;speed();break;
      case 'tech':openTech(k);break;
      case 'research':research();break;
      case 'book':book();break;
      case 'item':book(k,true);break;
      case 'plan':planner(k);break;
      case 'aim':aim=Number(k);planner(bookId);break;
      case 'reserve':{
        const levels=[0,5,10,20,50,100],next=levels[levels.indexOf(f.reserve[k]||0)+1]||0;
        f.setReserve(k,next);
        const el=$(`${modal?'#overlay':'#side'} [data-do="reserve:${k}"]`);
        if(el){el.textContent=next+' 件';el.classList.toggle('on',!!next)}
        break;
      }
      case 'supply':config.dock=k;close();tool('dock',true);break;
      case 'find':{
        const list=f.plants.filter(b=>producer(b.k)&&b.r===k);
        const b=list[(list.findIndex(v=>v.x+1===view.x&&v.y+1===view.y)+1)%list.length];
        close();tool('cursor');if(b){view.focus(b.x+1,b.y+1,true);inspect(b)}break;
      }
      case 'stats':stats(k);break;
      case 'orders':missions();break;
      case 'settings':settings();break;
      case 'help':help();break;
      case 'guide':completeGuide();break;
      case 'audio':muted=!muted;Ore.ui.mute(muted);settings();break;
      case 'auto':auto=!auto;settings();break;
      case 'hints':showHints=!showHints;layout();settings();break;
      case 'save':save();break;
      case 'manual':save();settings();break;
      case 'export':exportSave();break;
      case 'import':$('#upload').click();break;
      case 'new':case 'sandbox':confirmDialog(id,'新建世界','当前工厂会被新世界替换。请先导出需要保留的存档。');break;
      case 'confirm':resetWorld(k==='load',k==='sandbox');break;
      case 'full':{
        const p=document.fullscreenElement?document.exitFullscreen?.():document.documentElement.requestFullscreen?.();
        if(!p)ping('浏览器不支持全屏');else p.catch(()=>ping('请使用浏览器的全屏功能'));break;
      }
      case 'fold':fold=!fold;refresh();break;
      case 'close':if(modal==='plan')book(bookId);else if(modal==='book'&&previous==='tech'){previous='';openTech(techId)}else close();break;
      case 'map':survey();break;
      case 'mapIn':case 'mapOut':mapRange=clamp(mapRange*(id==='mapIn'?.65:1.6),45,330);survey();break;
      case 'home':view.focus();break;
      case 'scale':view.zoom(1/view.scale);break;
      case 'plus':case 'minus':view.zoom(id==='plus'?1.22:1/1.22);break;
      case 'locate':{
        const options=f.field.nearest(k,view.x,view.y);
        const p=options.find(v=>Math.hypot(v[0]-view.x,v[1]-view.y)>2)||options[0];
        close();tool('mine');view.focus(p[0]+.5,p[1]+.5,true);ping('已定位'+items[k].name+' · 选好出口方向后放置采集机');break;
      }
      case 'make':{
        const at=recipes[k]?.at||'mine';config[at]=k;close();tool(at,true);break;
      }
      case 'config':configure(selected);break;
      case 'hideSide':if(selected)inspect(selected);else side.hidden=true;break;
      case 'recipe':{
        const b=selected,at=b?.k||chosen;
        if(at!=='filter'&&at!=='dock'&&!f.open(needFor(k))){openTech(needFor(k));break}
        config[at]=k;
        if(b){f.edit([{...descriptor(b),r:k}]);inspect(f.get(b.x,b.y))}
        else{side.hidden=true;context();preview()}break;
      }
      case 'rotate':rotate();break;
      case 'pick':pipette(selected||hover);break;
      case 'erase':if(selected){f.edit([],[selected]);tool('cursor');sound('remove')}break;
      case 'paste':tool('paste');break;
      case 'undo':case 'redo':
        if(f.undo(id==='redo')){ping(id==='undo'?'已撤销布局':'已重做布局');if(selected)tool('cursor')}
        else ping('没有可'+(id==='undo'?'撤销':'重做')+'的操作');
        refresh();break;
    }
    zoomLabel();preview();
  }
  function cell(point){
    const [x,y]=view.point(point.x,point.y);
    return {x:Math.floor(x),y:Math.floor(y)};
  }
  function area(p){return crop(drag.start,p)}
  function preview(){
    const active=drag?.k||chosen;
    state.preview=[];state.destroy=[];state.box=null;state.drag=drag;
    if(!pos||modal||active==='pan'){state.hover=hover=null;return}
    const p=cell(pos);
    hover=f.get(p.x,p.y);
    state.hover=hover;
    if(active==='remove'){
      state.destroy=[...new Set((drag?.path||[p]).map(v=>f.get(v.x,v.y)).filter(b=>b&&b.k!=='hub'))];
    }else if(active==='copy'&&drag)state.box=area(p);
    else if(active==='paste'&&bp){
      state.preview=bp.plan.map(q=>({...q,x:p.x+q.x,y:p.y+q.y}));
      state.box={...p,a:bp.w,b:bp.h};
    }else if(active==='belt'){
      state.preview=route(f,drag?.path||[p],dir,auto);
    }else if(machines[active]){
      const x=p.x,y=p.y;
      const b=basic(x,y,active,dir,getR(active));
      if(active==='press'){
        const hint=state.guide.find(s=>s.r===b.r&&p.x>=s.x&&p.x<s.x+2&&p.y>=s.y&&p.y<s.y+2);
        if(hint){b.x=hint.x;b.y=hint.y}
      }
      if(active==='mine')b.r=f.field.source(x,y)||'';
      state.preview=[b];
    }
  }
  function zoomLabel(){
    let el=$('#zoom .percent');if(el)el.textContent=Math.round(view.scale*100)+'%';
  }
  function begin(e){
    if(modal)return;
    e.preventDefault();tooltip.hidden=true;fly.hidden=true;world.focus({preventScroll:true});
    world.setPointerCapture(e.pointerId);
    const pt={x:e.clientX,y:e.clientY};pos=pt;touches.set(e.pointerId,pt);
    if(touches.size>1){
      const [a,b]=touches.values();drag=null;
      pinch={dist:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),x:(a.x+b.x)/2,y:(a.y+b.y)/2};
      return;
    }
    const start=cell(pt),b=f.get(start.x,start.y),k=e.button===1||alt?'pan':e.button===2?'remove':chosen;
    drag={id:e.pointerId,pt,start,k,old:b,cam:[view.x,view.y],moved:false,path:[start]};
    if(k==='belt'&&b&&(producer(b.k)||b.k==='store'||b.k==='dock')){
      const [x,y]=port(b);drag.path=[{x,y}];
    }
    preview();
  }
  function move(e){
    if(modal)return;
    pos={x:e.clientX,y:e.clientY};
    if(touches.has(e.pointerId))touches.set(e.pointerId,pos);
    if(pinch&&touches.size>=2){
      const [a,b]=touches.values(),dist=Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),x=(a.x+b.x)/2,y=(a.y+b.y)/2;
      view.x-=(x-pinch.x)/view.s;view.y-=(y-pinch.y)/view.s;
      view.zoom(dist/pinch.dist,x,y);pinch={x,y,dist};zoomLabel();return;
    }
    if(!drag){preview();return}
    if(drag.id!==e.pointerId)return;
    const dx=pos.x-drag.pt.x,dy=pos.y-drag.pt.y;
    if(Math.hypot(dx,dy)>=4)drag.moved=true;
    if(!drag.moved)return;
    if(drag.k==='pan'||drag.k==='cursor'){
      drag.k='pan';world.dataset.mode='pan';
      view.x=drag.cam[0]-dx/view.s;view.y=drag.cam[1]-dy/view.s;
    }else if(drag.k==='remove'||drag.k==='belt')extend(drag.path,cell(pos));
    preview();
  }
  function release(e){
    if(e.type==='pointerup')move(e);
    touches.delete(e.pointerId);
    if(touches.size<2)pinch=null;
    if(!drag||drag.id!==e.pointerId)return;
    const g=drag;drag=null;
    const plan=state.preview;
    if(e.type==='pointerup'){
      if(g.k==='remove'){
        const result=f.edit([],state.destroy);
        if(result.ok){sound('remove');if(selected&&!f.set.has(selected))tool('cursor')}
      }else if(g.k==='copy'){
        const sel=copyArea(f,crop(g.start,cell(pos)));
        if(sel.plan.length){
          bp=sel;tool('paste');ping('已复制 '+bp.plan.length+' 件 · 点击空地粘贴');
        }else ping('框内没有完整设备');
      }else if(g.k==='pan'){
        if(!g.moved&&e.button===1)pipette(g.old);
      }else if(g.k==='cursor'||(!g.moved&&g.old&&!line(g.old.k)&&g.k!=='paste')){
        if(g.old)inspect(g.old);else tool('cursor');
      }else{
        if(g.k==='belt'&&plan.length)dir=plan.at(-1).d;
        let result=f.edit(plan,[],g.k==='paste');
        if(result.ok){
          sound('place');side.hidden=true;
        }else if(result.reason)ping(result.reason);
        else if(!g.moved&&g.old)inspect(g.old);
      }
    }
    if(e.pointerType==='touch')pos=null;
    context();refresh();preview();
  }
  function showTip(e){
    if(drag||e.pointerType==='touch')return;
    let el=e.target.closest('[data-tip]');
    const msg=el?.dataset.tip;
    if(!msg){tooltip.hidden=true;return}
    const [head,help]=msg.split('|');
    tooltip.textContent=head;
    if(help){let span=document.createElement('span');span.textContent=help;tooltip.append(span)}
    tooltip.hidden=false;
    const box=el.getBoundingClientRect(),w=tooltip.offsetWidth,h=tooltip.offsetHeight;
    tooltip.style.left=clamp(box.x+(box.width-w)/2,6,innerWidth-w-8)+'px';
    tooltip.style.top=(box.top>h+14?box.top-h-8:box.bottom+8)+'px';
  }
  world.addEventListener('pointerdown',begin);
  world.addEventListener('pointermove',move);
  world.addEventListener('pointerup',release);
  world.addEventListener('pointercancel',release);
  world.addEventListener('pointerleave',()=>{if(!drag){pos=null;hover=null;preview()}});
  world.addEventListener('contextmenu',e=>e.preventDefault());
  world.addEventListener('wheel',e=>{
    e.preventDefault();
    if(!modal){view.zoom(Math.exp(-clamp(e.deltaY,-140,140)*.0019),e.clientX,e.clientY);zoomLabel();preview()}
  },{passive:false});
  mini.addEventListener('pointerdown',e=>{
    const b=mini.getBoundingClientRect();
    view.x+=((e.clientX-b.left)/b.width-.5)*mini.width/view.ms;
    view.y+=((e.clientY-b.top)/b.height-.5)*mini.height/view.ms;
    view.drawMini(f);
  });
  document.addEventListener('pointerover',showTip);
  document.addEventListener('click',e=>{
    const el=e.target.closest('[data-do]');
    if(el&&!el.disabled){sound('click');action(el.dataset.do)}
    else if(e.target===overlay)action('close');
  });
  document.addEventListener('keydown',e=>{
    const k=e.code;
    if(k==='Escape'){
      if(modal)action('close');else if(!fly.hidden)fly.hidden=true;else{drag=null;tool('cursor')}
      return;
    }
    if(e.target.tagName==='INPUT'||e.altKey)return;
    if(e.metaKey||e.ctrlKey){
      const cmd={KeyZ:e.shiftKey?'redo':'undo',KeyY:'redo',KeyV:'paste',KeyS:'save',KeyC:'tool:copy'}[k];
      if(cmd&&!modal){e.preventDefault();if(!e.repeat)action(cmd)}
      return;
    }
    if(modal)return;
    if(['ArrowUp','ArrowLeft','ArrowDown','ArrowRight','Space'].includes(k))e.preventDefault();
    if(e.repeat)return;
    held.add(k);
    if(k==='ShiftLeft'||k==='ShiftRight')alt=true;
    const hot=toolHot.indexOf(e.key.toUpperCase());
    if(hot>=0){action('tool:'+tools[hot]);return}
    const cmd=({KeyR:'rotate',KeyQ:'pick',KeyT:'tech',KeyG:'book',KeyH:'help',KeyM:'map',KeyF:'home',KeyP:'stats',Delete:selected?'erase':'tool:remove',Space:'speed:0',Equal:'plus',Minus:'minus'})[k];
    if(cmd)action(cmd);
  });
  addEventListener('keyup',e=>{held.delete(e.code);if(e.key==='Shift')alt=false});
  addEventListener('blur',()=>{disappear();preview()});
  addEventListener('resize',()=>{view.resize();zoomLabel();preview()});
  addEventListener('pagehide',()=>save(true));
  setInterval(()=>{if(!document.hidden)save(true)},15000);
  let prior=performance.now(),lastUI=0,lastSound=0;
  document.addEventListener('visibilitychange',()=>{prior=performance.now();if(document.hidden)save(true)});
  function frame(now){
    const delta=clamp((now-prior)/1000,0,.18);prior=now;
    if(!document.hidden){
      if(held.size&&!modal){
        const by=(a,b)=>Number(held.has(a)||held.has(b));
        const dx=by('KeyD','ArrowRight')-by('KeyA','ArrowLeft'),dy=by('KeyS','ArrowDown')-by('KeyW','ArrowUp');
        if(dx||dy){
          view.x+=dx*delta*620/view.s;view.y+=dy*delta*620/view.s;
          if(drag?.path&&pos&&['belt','remove'].includes(drag.k))extend(drag.path,cell(pos));
          preview();
        }
      }
      const sim=delta*(modal&&!['stats','tech','book','plan'].includes(modal)?0:rate);
      acc+=sim;
      while(acc>=step){f.step();acc-=step}
      for(const e of f.events){
        if(e.kind==='mission'){
          sound('done');ping('委托完成 · '+orders[e.index].name+'  ✓');
          if(e.index===orders.length-1)popup('win','轨道计划完成','star',`<h2>第一组卫星已入轨</h2><p>你建成了 ${f.plants.length-1} 座设备，铺设了 ${f.lines.length} 格物流系统，完成全部 15 项委托。现在可以继续扩建工厂。</p>${btn('close','继续建造','check','prime')}`);
        }else{
          if(view.fx.length<30)view.fx.push({...e,t:0});
          if(now-lastSound>1450){sound('delivery');lastSound=now}
        }
      }
      f.events.length=0;
      if(now-lastUI>260){refresh();lastUI=now}
      if(!modal||sim||now-lastUI<40)view.render(f,state,sim);
    }
    requestAnimationFrame(frame);
  }
  layout();preview();requestAnimationFrame(frame);
  if(demo)ping('示例工厂 · 可自由改建，离开时不存档',3500);
})();
