'use strict';
(()=>{
 const C=Content,K=Kitchen,A=Art,{icon:I,dish,portrait}=A;
 const $=id=>document.getElementById(id),scene=$('scene'),frame=$('frame'),modal=$('dialog');
 const pad=x=>String(x).padStart(2,'0');
 const cash=x=>`<b class="money">${I('coin')} ${x.toLocaleString('en')}</b>`;
 const btn=(action,label,cl='',title='',off=false)=>`<button type="button" class="${cl}" data-action="${action}" ${title?'title="'+title+'" aria-label="'+title+'"':''} ${off?'disabled':''}>${label}</button>`;
 const ico=(action,symbol,label)=>btn(action,I(symbol,26),'square',label);
 const key=x=>`<kbd>${x}</kbd>`;
 const txt=(id,v)=>{if($(id)&&$(id).textContent!==String(v))$(id).textContent=v};
 const flag=(id,cl,v)=>$(id)?.classList.toggle(cl,!!v);
 const pct=x=>x.toFixed(2)+'%';
 const SAVE='ChipDiner:1',OPT='ChipDiner:options';
 let noStore=false,game=null,home=true,popup='',page=0,tab=0,selected=-1,backTo='',messageTimer,turn=null,validLast=false,hotLast=false;
 let lastTime=performance.now(),savedAt=lastTime,toastText='',toastTime=0,ledger=0,brushing=false;
 const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
 const write=(k,o)=>{try{localStorage.setItem(k,JSON.stringify(o))}catch{noStore=true}};
 const opt=Object.assign({music:48,effects:68,muted:false,reduce:false,guide:true,auto:false},read(OPT)||{});
 const found=read(SAVE);
 game=K.restore(found);
 const save=()=>{if(game&&!home)write(SAVE,game);savedAt=performance.now()};
 function options(){
   Sound.options(opt);frame.classList.toggle('reduce',!!opt.reduce);write(OPT,opt);
 }
 options();
 function fit(){frame.style.setProperty('--scale',Math.min(innerWidth/1440,innerHeight/810))}
 fit();window.addEventListener('resize',fit);
 function toast(s){
   clearTimeout(messageTimer);txt('toast',s);$('toast').classList.add('show');
   messageTimer=setTimeout(()=>$('toast').classList.remove('show'),1950);
 }
 function hint(s){toastText=s;toastTime=performance.now()+1950}
 function render(){
   brushing=false;turn=null;scene.classList.remove('turning');
   Sound.heat(0);popup='';modal.innerHTML='';modal.className='';scene.inert=false;
   frame.className=(home?'home':game.phase)+(opt.reduce?' reduce':'');
   document.body.classList.toggle('inside',!home);
   if(home)title();
   else {
     if(game.phase==='cook'||game.phase==='result')kitchen();
     if(game.phase==='brief')brief();
     if(game.phase==='recap')recap();
     if(game.phase==='ending')ending();
     if(game.phase==='result')result();
     save();
   }
   lastTime=performance.now();
 }
 function title(){
   const lobby=location.protocol==='file:'?'':'<a class="lobby-link tiny" href="../">← 游戏大厅</a>';
   scene.innerHTML=`${lobby}<div class="homeTools">${ico('mute',opt.muted?'mute':'sound',opt.muted?'开启声音':'静音')}${ico('full','full','全屏显示')}</div>
   <section class="titlebox">
     <div class="crown"><i>✦</i><div class="mark">${I('chip',82)}${I('fire',55)}</div><i>✦</i></div>
     <h1 aria-label="芯火食堂"><canvas id="logo"></canvas></h1>
     <div class="english"><i></i>CHIP DINER<i></i></div>
   </section>
   <nav class="menu">
    ${btn('play',I('play',28)+(game?'继续营业':'开始营业'),'button big gold')}
    ${game?`<div class="saveinfo">${I('save',18)} 第 ${pad(game.day)} 夜　${K.night(game).title}</div>`:''}
    ${btn('book',I('book',28)+'食堂手册','button dark')}
    ${btn('settings',I('gear',26)+'游戏设置','button dark')}
   </nav>
   <div class="version">${I('chip',18)} CHIP DINER　/　V2.0</div>`;
   A.logo($('logo'));
 }
 function weather(n) {
   const [label,info]=C.skies[n.sky];
   return `<span class="weather" title="${info}">${I(n.sky==='hot'?'fire':n.sky==='grid'?'bolt':n.sky==='fair'?'lamp':'moon',22)} ${label}</span>`;
 }
 function bar() {
   const g=game,r=g.run,n=K.night(g),cooking=g.phase==='cook'||g.phase==='result';
   return `<header>
   <div class="hudPanel">
    <strong>${I('fire',30)} 第 ${pad(g.day)} 夜</strong>${weather(n)}
    <em></em>
    ${cooking?`<span>订单 <b id="orderCount">${pad(Math.min(r.i+1,r.count))}</b> / ${pad(r.count)}</span><em></em>
    <span class="goal">${I('star',24)} ${C.goals[n.goal]} <b id="goalCount">${r[n.goal]}/${n.quota}</b></span>`:
    `<span>${g.day<=30?'第 '+(1+Math.floor((g.day-1)/6))+' 章　'+C.chapters[Math.floor((g.day-1)/6)]:'自由营业'}</span><em></em><span class="goal">${I('star')} 夜星 ${g.stars} / 30</span>`}
    <span class="stretch"></span>
    ${cooking?`<span title="累计营业收入，收摊时统一扣除支出">营收 <b class="money">${I('coin')}<b id="liveIncome"></b></b></span>`:cash(g.cash)}
   </div>
   ${ico('book','book','食堂手册 (H)')}${ico('mute',opt.muted?'mute':'sound','声音开关 (M)')}${ico('pause','pause','暂停 (Esc)')}
   </header>`;
 }
 function kitchen(){
   const g=game,q=g.q,f=C.menu[q.item],p=C.people[q.who],n=K.night(g);
   const deco=g.decor.map(x=>x===1);
   const row=i=>`<div class="meterRow" id="row${i}">
     <span class="ab">${i?'B':'A'}</span><div class="track">
       <i class="fill" id="prog${i}"></i>
       ${g.day>=3?`<i class="yellow-zone" style="left:${K.goldBand(g)[0]}%;width:${16+4*g.up[6]}%"></i>`:''}
       ${q.press===i?`<i class="blue-zone" style="left:${K.pressBand(q)[0]}%;width:13%"></i>`:''}
       <i class="green-zone" style="left:${q.goal[i]-q.tol}%;width:${2*q.tol}%"></i>
       ${q.sear&&i===0?'<i id="searBand" style="left:20%;width:'+(K.searBand(q)[1]-20)+'%"></i>':''}
       <i class="needle" id="needle${i}"></i></div>
       <b id="val${i}">0%</b></div>`;
   const heatText=i=>`<div id="heat${i}" class="spec"><b>${i?'B':'A'}</b><span>${q.targets[i]-K.span(g)}~${q.targets[i]+K.span(g)}°</span><small>${q.goal[i]}%</small><strong id="req${i}"></strong></div>`;
   const multi=K.capacity(g)>1;
   const tray=q.off;
   scene.innerHTML=`${bar()}
    <div class="deco">${deco[0]?'<div class="light l1"></div><div class="light l2"></div>':''}
     ${deco[3]?'<div class="garland">'+Array.from({length:16},(_,i)=>'<i style="top:'+Math.round(14*Math.sin(i*Math.PI/15))+'px"></i>').join('')+'</div>':''}
     ${deco[4]?'<div class="neon">芯 火 食 堂</div>':''}
    </div>
    <div id="glow"></div><div class="plateShadow"></div>
    ${multi?Counter.guests(g):''}
    <div id="guest" class="${multi?'compact':''}">${multi?'':portrait(q.who,166)}<div class="speech">${multi?'':'<span id="speaker">'+p.name+'</span>'}<div id="line"></div></div></div>
    <section class="machine panel">
     <div class="paneltop">${I('chip',25)} CPU ${g.day>=5?'· 核'+(q.core+1):'控温台'}<div class="stretch"></div>${g.day>=5?'<button data-action="core" id="coreBtn"><span></span> '+key('C')+'</button>':'<i></i><i></i><i></i>'}</div>
     <div class="screen">
       <div><strong id="temperature"></strong><span>°C</span><aside><span id="status"></span><b id="expect"></b></aside></div>
       <div class="thermal"><i id="therm"></i><u id="range"></u></div>
       <small id="safety"></small>
     </div>
     <div class="apps">${C.programs.map(([label,sym,value],i)=>btn('toggle:'+i,`${I(sym,32)}<span>${label}</span><b>${value>0?'+':''}${value}°</b><i></i>${key(i+1)}`,'program p'+i,'开关'+label+' ('+(i+1)+')')).join('')}</div>
      ${Counter.machines(g)}
    </section>
    <section class="ticket">
      <div class="clip"></div>
      <div class="ticketInner">
        <div class="tickethead"><b>${q.vip?'特约订单':q.tutor?'新手教学':q.featured?'主推订单':'点菜单'}</b><span>NO. ${pad(g.day)}${pad(q.no+1)}</span></div>
        <div class="orderDish">${dish(q.item,78)}<div><b>${f.name}</b><span>${f.roast[q.doneness]}　${cash(q.value)}</span></div></div>
        <div class="littlehead"><span>面</span><span>理想温度</span><span>熟度</span><span>调味</span></div>
        ${heatText(0)}${heatText(1)}
        <div class="sides">${q.extras.map((e,k)=>e?`<span id="extra${k}">${Counter.art(k,e.id)}${C.extras[k][e.id][0]}</span>`:'').join('')||'单点 · 无需配餐'}</div>
        <div class="timeLabels">${I('clock',21)} <span>${p.name}</span><b id="remaining"></b></div>
        <div class="timebar"><i id="timeLeft"></i></div>
      </div>
    </section>
    ${Counter.counter()}
    <div id="cookfield" class="${tray?'onTray':''} ${q.steps.slice(0,q.plated).includes(0)?'sliced':''} ${K.prep(q)!=null?'preparing':''}" data-plated="${q.plated}">
     <div id="spatula"><i></i></div>
     <button id="food" data-action="food" aria-label="${q.press>=0?'压烤食材':'翻面'}">
      <span id="portion">${dish(q.item,420)}${dish(q.item,420)}
       <canvas id="turnModel" width="420" height="315" aria-hidden="true"></canvas><span id="sprinkles"></span>${Counter.garnish(q)}
      </span>
     </button>
     ${Counter.prepTools(q)}
    </div>
    ${q.baste?'<button id="baste" data-action="baste">'+Counter.topper(1)+'<span>'+C.bastes[q.item]+' '+key('B')+'<small>B 面 25% 起</small></span></button>':''}
    <div id="plateNotes"></div>
    ${q.torch&&q.off?'<button id="torch" data-action="torch">'+I('fire',25)+'<b></b>'+key('V')+'<span><u></u><i></i></span></button>':''}
    <div class="minirow"><div id="chain">${I('bolt',22)} 连击 × <b id="chainCount"></b></div><div id="rate"></div>
      ${q.press>=0?btn('press','<span id="pressHint"></span>'+key('F'),'tiny pressKey'):''}
      ${btn('plate',(tray?'回炉':'移盘')+key('X'),'tiny plateKey','离开热板，暂停煎制')}
      ${btn('retry',I('reset',18)+' 重做','tiny','更换食材，耐心不会重置',q.tutor)}</div>
    <section class="spices panel">
     <div class="sub">${tray?'装盘台':'调味架'} <span id="spiceHelp"></span></div>
     <div>${(tray?C.toppings:C.spices).map((v,i)=>btn((tray?'top:':'season:')+i,(tray?Counter.topper(i):A.bottle(i))+key('QWER'[i])+'<b>'+v+'</b>','spice s'+i,tray?v:'撒'+v+'，不可撤回')).join('')}</div>
    </section>
    <section class="meters panel"><div class="sub">双面熟度 <span class="legend">${q.sear?'<i class="purplebox"></i>复煎':''}${g.day>=3?'<i class="goldbox"></i>撒料':''}${q.press>=0?'<i class="bluebox"></i>压烤':''}<i></i>目标</span></div>
     ${row(0)}${row(1)}
    </section>
    <div class="actions">
      ${btn('flip',I(tray?'serve':'flip',41)+'<b>'+(tray?'已移盘':'翻面')+'</b>'+key('空格'),'button blue action')}
      ${btn('serve',I('serve',43)+'<b>出餐</b>'+key('回车'),'button gold action')}
    </div>
    <div id="over"></div>`;
   hotLast=false;validLast=K.inZone(q);toastTime=0;
   seasonFX();update(true);
 }
 function seasonFX(){
   const q=game.q;
   const face=turn?.visible??q.side;
   $('sprinkles').dataset.face=face+':'+q.season[face].filter(Boolean).length;
   $('sprinkles').innerHTML=q.season[face].map((v,i)=>!v?'':Array.from({length:15},(_,j)=>{
     const a=j*1.8+i*.87,r=.26+.6*Math.sin(j*12.1+i)**2;
     const x=50+Math.cos(a)*30*r,y=41+Math.sin(a)*21*r;
     return `<i style="left:${x}%;top:${y}%;background:${['#fffce7','#42182a','#9cdc63','#ff4a2f'][i]};transform:rotate(${j*37}deg);width:${i>=2?10:5}px"></i>`;
   }).join('')).join('');
 }
 function advice(q){
   const s=q.side,z=K.inZone(q),g=game;
   if(q.tutor){
     if(!q.running)return ['点击左侧「光追渲染」[3]，让 CPU 升温煎牛排。','toggle:2'];
     if(!s)return z?['A 面刚好！点击「翻面」或按空格。','flip']:['看下面的熟度条，等 A 面的白针进入绿区。'];
     if(!K.clean(q))return ['现在撒上海盐 [Q]，给牛排调味。','season:0'];
     return z?['两面都到绿区了，点击「出餐」或按回车！','serve']:['B 面也要煎到绿区。第一单到点会自动停火哦！'];
   }
   if(K.prep(q)!=null){
     const op=K.prep(q);
     return [C.prepNames[op]+(op%2?' · 按住食材或 Z 键，均匀涂满。':' · 逐个点食材标记，或按 Z 三次。')];
   }
   if(q.lock)return ['CPU 正在保护，稍后重新开程序。'];
   if(q.peak>=100)return ['已经烧焦，可重做或出餐放弃这单。','retry'];
   if(q.temp>=K.cutoff(g)-3||K.prediction(q)>=K.cutoff(g))return ['负载太高！关掉程序或开风扇 [4]。'];
   const other=g.run.other,face='AB'[s],need=q.flavors[s];
   if(other&&!other.off&&!K.inSear(q)&&(!z||q.off)){
     if(other.peak>=100)return ['另一个核心烧焦了，按 C 切换重做。','core'];
     if(K.inSear(other)||other.sides[other.side]>=other.goal[other.side]-other.tol)
       return ['另一个核心到火候了，按 C 切换处理！','core'];
   }
   if(K.inSear(q))return ['紫区！现在先翻到 B 面，稍后回煎 A 面。','flip'];
   if(q.baste&&!q.basted&&s===1&&!q.off&&q.sides[1]>=25&&g.auto[6]!==1)
     return ['趁热按 B '+C.bastes[q.item]+'，增加香气。','baste'];
   if(q.running&&!q.off&&!q.apps.some(Boolean)&&!q.task?.mode&&q.temp<55){
     const a=q.targets[s]===88?1:2;
     return ['打开「'+C.programs[a][0]+'」['+(a+1)+']，目标 '+q.targets[s]+'°C。','toggle:'+a];
   }
   if(performance.now()<toastTime)return [toastText];
   if(!q.running){
     if(g.run.queue.length)return ['开火前可点等位客人，先做最着急的一单。'];
     if(q.no===1&&g.day===1)return ['这单要在 A 面调味。先开火 [3]，撒错不能撤。','toggle:2'];
     if(q.item===1)return ['吐司用小火 [2]。A 面蓝区按 F 压烤。','toggle:1'];
     if(q.item===2)return ['开电台 [1] 和渲染 [3] 煎鱼皮，翻面改小火。'];
     if(g.day===1&&q.no===2)return ['两面各调一次味。煎好后按 X 移盘静置。'];
     if(g.day===1&&q.no===3)return ['开火后按 D 倒饮料，进入绿区再按 D 送出。'];
     if(g.day>=3&&q.task)return ['左边的电脑委托也能加热，接单可多赚币。'];
     return [C.people[q.who].hello];
   }
   if(q.off){
     if(!K.cookedEnough(q))return ['主菜没煎够，按 X 回炉继续煎。','plate'];
     if(!K.rested(q))return ['让肉汁回流。静置时也可以配餐或关程序。'];
     if(!K.finishedHeat(q)){
       if(!q.torching&&K.gpuOwner(g))return ['显卡正在忙，稍等或按 G 暂停委托。'];
       return [q.torching?'留意炙烤条，进绿区按 V 收火。':'按 V 借用 GPU 炙烤，进绿区再按 V。','torch'];
     }
     if(q.plated<q.steps.length)return ['左下装盘台按顺序操作，下一步「'+C.toppings[q.steps[q.plated]]+'」。','top:'+q.steps[q.plated]];
     const i=q.extras.findIndex(e=>e&&!e.served);
     if(i>=0)return ['还差'+C.extras[i][q.extras[i].id][0]+'，选主单后按 '+('DS'[i])+' 制作。','station:'+i];
     return ['可以送餐了，按回车！','serve'];
   }
   if(K.inPress(q)&&!q.pin)return ['现在按 F 压烤，只有一次机会！','press'];
   if(q.sear&&q.pass===1&&s===1&&z)return ['B 面已到绿区，翻回 A 面完成复煎。','flip'];
   if(K.missing(q,s)&&(z||K.onGold(g)||g.day<3||q.sides[s]>31))
     return [face+' 面撒'+C.spices[need]+' ['+'QWER'[need]+']，撒下后不可撤回。','season:'+need];
   if(q.sides[s]>=q.goal[s]-q.tol){
     if(!K.cookedEnough(q))return ['这面火候到了，翻面！','flip'];
     if(q.steps.length||q.extras.some(e=>e&&!e.served))return ['两面都够火候了，按 X 移盘停止加热。','plate'];
     return ['两面都好了，按回车出餐。','serve'];
   }
   const aim=q.targets[s],pre=K.prediction(q);
   if(pre<aim-K.span(g))return ['火力偏低，加开程序或关闭风扇。目标 '+aim+'°C。'];
   if(pre>aim+K.span(g))return ['火力偏高，关闭程序或打开风扇。目标 '+aim+'°C。'];
   if(g.run.jobs[0]||g.run.jobs[1])return ['留意右侧绿区，再按对应按键送给原来的客人。'];
   if(q.press===s&&!q.pin&&q.sides[s]<K.pressBand(q)[0])return ['马上到蓝区，按 F 或点食材压烤。'];
   if(K.missing(q,s))return ['等金区撒'+C.spices[need]+'，多赚 5 币。'];
   const selected=K.guest(g);
   const k=selected.extras.findIndex(e=>e&&!e.served);
   if(k>=0)return ['按 '+('DS'[k])+' 给'+C.people[selected.who].name+'做'+C.extras[k][selected.extras[k].id][0]+'，绿区再按一次。','station:'+k];
   if(g.run.queue.length)return [g.day>=5&&!other?'还有空核。按 C 可以同时煎下一份。':'点客人头像，先给等位的客人送配餐。'];
   return [C.people[q.who].hello];
 }
 function control(key){return scene.querySelector('[data-action="'+key+'"]')}
 function update(silent=false){
   const g=game,q=g.q,s=q.side,visible=turn?.visible??s,h=q.temp,z=K.inZone(q),ready=K.inZone(q,1-s)&&z;
   const r=g.run,lifting=turn&&!turn.touching;
   if(!silent&&r.notice){
     const {msg,tone}=r.notice;r.notice=null;hint(msg);Sound.cue(tone);
     if(tone==='miss')toast(msg);
   }
   const preparing=K.prep(q)!=null;
   Counter.draw(g,!!turn);Counter.steps(g);
   if($('sprinkles').dataset.face!==visible+':'+q.season[visible].filter(Boolean).length)seasonFX();
   txt('chainCount',r.streak);txt('orderCount',pad(Math.min(r.i+1,r.count)));
   txt('goalCount',r[K.night(g).goal]+'/'+K.night(g).quota);
   flag('goalCount','mint',r[K.night(g).goal]>=K.night(g).quota);
   txt('liveIncome',r.income.toLocaleString('en'));
   const target=q.targets[visible],ideal=Math.abs(h-target)<=K.span(g),pre=K.prediction(q),cut=K.cutoff(g);
   const danger=h>cut-2,freeze=q.lock>0;
   if(!silent&&z&&!validLast)Sound.cue('ready');
   if(!silent&&danger&&!hotLast)Sound.cue('warn');
   validLast=z;hotLast=danger;
   txt('temperature',Math.round(h));txt('expect','趋向 '+pre+'°');
   txt('status',freeze?'保护中':danger?'过热！':ideal?'火力正好':h<target?'正在升温':pre<h?'正在降温':'温度偏高');
   if(!freeze&&!danger&&!ideal&&h<target-K.span(g)&&pre<=target-K.span(g))txt('status',q.running?'温度偏低':'待机');
   flag('status','mint',ideal);flag('status','red',danger||freeze);flag('temperature','red',danger);
   $('therm').style.width=pct(Math.min(100,h/180*100));
   $('range').style.left=pct((target-K.span(g))/180*100);$('range').style.width=pct(2*K.span(g)/180*100);
   txt('safety',q.sky==='grid'||q.sky==='wind'?'底温 '+K.base(q)+'°　变化倒计时 '+Math.ceil((q.sky==='grid'?10:8)-q.elapsed%(q.sky==='grid'?10:8))+'s':'基础 '+K.base(q)+'°　过热保护 '+cut+'°');
   txt('rate','控温 '+(q.degree?K.stable(q)+'%':'--'));
   flag('rate','mint',ideal);
   $('glow').style.opacity=Math.min(.93,Math.max(0,(h-52)/108));
   for(let i=0;i<2;i++){
     const x=q.sides[i];
     const current=i===visible;
     flag('row'+i,'active',current);flag('row'+i,'done',K.inZone(q,i));flag('row'+i,'past',x>q.goal[i]+q.tol);
     flag('heat'+i,'current',current);
     $('prog'+i).style.width=pct(x);$('needle'+i).style.left=pct(x);
     txt('val'+i,Math.floor(x)+'%');
     const need=q.flavors[i],bad=K.wrong(q,i),ok=need>=0&&!K.missing(q,i);
     txt('req'+i,(bad?'×':ok?'✓':'')+(C.spices[need]||'原味'));
     flag('req'+i,'used',ok);flag('req'+i,'wrong',bad);
     flag('extra'+i,'done',q.extras[i]?.served);
   }
   for(let i=0;i<4;i++){
     const b=control('toggle:'+i),sp=control((q.off?'top:':'season:')+i),season=q.season[visible][i];
     b.classList.toggle('on',q.apps[i]);b.disabled=preparing||freeze||q.tutor&&(i!==2||q.running);
     b.setAttribute('aria-pressed',q.apps[i]);
     if(q.off){
       sp.disabled=!K.rested(q)||!K.cookedEnough(q)||!K.finishedHeat(q)||q.plated>=q.steps.length;
       sp.classList.toggle('used',q.steps.slice(0,q.plated).includes(i));
       continue;
     }
     sp.disabled=preparing||lifting||!q.running||!!season||q.tutor&&(!q.side||i!==0);sp.setAttribute('aria-pressed',!!season);
     sp.classList.toggle('used',!!season?.ok);sp.classList.toggle('wrong',!!season&&!season.ok);
     sp.classList.toggle('bonus',!!season?.gold);
   }
   txt('spiceHelp',q.off?(q.plated===q.steps.length?'装盘完成':'按顺序配菜'):'AB'[visible]+' 面 · '+(g.auto[5]===1?'金区自动调味':'撒后不可撤回'));
   const path=(!K.finishedHeat(q)?'炙烤 → ':'')+q.steps.map((v,i)=>(i<q.plated?'✓':'')+C.toppings[v]).join(' → ');
   const rest=q.rest&&!K.rested(q)?'静置 '+(q.rest-q.rested).toFixed(1)+'s  ':'';
   const sear=q.sear&&q.pass!==2?(q.pass===1?'煎好 B 面后回煎 A 面':q.sides[0]>K.searBand(q)[1]?'已错过复煎':'紫区翻面 · 先煎 A → B → 回煎 A'):'';
   txt('plateNotes',preparing?'':q.off?(!K.cookedEnough(q)?'双面未熟 · X 回炉':rest+path||'保温中'):sear|| (q.steps.length?'移盘后  '+rest+path:''));
   if($('searBand'))$('searBand').hidden=!!q.pass;
   flag('plateNotes','done',q.off&&K.rested(q)&&q.plated===q.steps.length&&K.cookedEnough(q));
   const left=Math.max(0,q.limit-q.elapsed);
   txt('remaining',q.tutor?'不限时':Math.ceil(left)+' s');
   $('timeLeft').style.width=pct(q.tutor?100:left/q.limit*100);
   flag('timeLeft','low',!q.tutor&&left<10);
   control('flip').disabled=preparing||!!turn||!q.running||q.off||q.tutor&&(q.side===1||!z);
   control('plate').disabled=preparing||!!turn||q.tutor||!q.running||q.plated>0||q.torching||!!q.crust;
   $('food').disabled=control('flip').disabled;
   if(q.press>=0)control('press').disabled=preparing||lifting||q.off||!q.running||q.pin!==0;
   control('serve').disabled=preparing||lifting||!q.running||q.tutor&&(!ready||!K.clean(q));
   control('retry').disabled=q.tutor||!q.running;
   const p=q.press;
   txt('pressHint',p<0?'':q.pin===1?'压烤 +8':q.pin?'未压准':(p?'B':'A')+' 面压烤');
   flag('pressHint','pressNow',K.inPress(q)&&!q.pin);
   txt('over',freeze?'过热保护　'+Math.ceil(q.lock)+'s':danger?'过热！请立即降温':'');
   const look=dishLook(q,s),raw=$('portion').firstElementChild,cooked=raw.nextElementSibling;
   raw.style.opacity=look.raw;
   cooked.style.opacity=look.cooked;
   cooked.style.filter=look.filter;
   const [line,focus]=advice(q);
   if(visible===s)txt('line',!q.tutor&&!opt.guide&&g.deal!==7&&!danger&&!freeze&&performance.now()>=toastTime?C.people[q.who].hello:line);
   const newFocus=q.tutor||opt.guide||g.deal===7?focus:null;
   const guided=scene.querySelector('.guided');
   const nextButton=newFocus==='press'?$('food'):newFocus?control(newFocus):null;
   if(guided!==nextButton){guided?.classList.remove('guided');nextButton?.classList.add('guided')}
   if(!silent)Sound.heat(q.running&&!q.off&&!freeze&&!turn?.airborne?(h-63)/61:0);
 }

 function result() {
   const g=game,o=g.result,q=g.q,r=g.run,last=r.i+1===r.count;
   const label=({S:'绝妙火候！',A:'好评送达',B:'顺利出餐',C:'还差一点',D:'没有售出'})[o.grade];
   const note=o.notes.length?o.notes.join(' · '):o.score===100?'两面熟度、火力和调味都很完美！':'香气正好，客人满意地离开了。';
   const bonus=o.friend?C.people[q.who].name+' 成为常客！好评多得 8 币':o.mastered?'菜品精通！好评多得 6 币':o.grade==='S'?'精通进度　'+C.menu[q.item].name+'　'+Math.min(5,g.master[q.item])+' / 5':'本夜好评　'+r.nice+' / '+r.count;
   $('over').remove();
   scene.insertAdjacentHTML('beforeend',`<div class="veil resultbg">
     <div class="panel rating">
       <div class="rateTitle"><strong class="grade grade${o.grade}">${o.grade}</strong><div><h2>${label}</h2><span>${C.menu[q.item].name}　${o.score} 分</span></div>${dish(q.item,140)}</div>
       <p>${note}</p>
       <div class="pay"><div>主菜 ${cash(o.earned-(o.extraPay||0))}</div><div>配餐 ${cash(o.extraPay||0)}</div><div>小费 ${cash(o.bonus)}</div><div>合计 ${cash(o.total)}</div></div>
       <div class="servedLine">${q.extras.map((e,k)=>e?'<span>'+Counter.art(k,e.id)+C.extras[k][e.id][0]+(e.served?e.early?' · 提前送达':' ✓':' ×')+'</span>':'').join('')}${q.task?.done>=q.task?.work?'<span>委托另收 +'+q.task.pay+'</span>':''}</div>
       <small>${o.promotion?'主推奖励 +'+o.promotion+'　':''}${bonus}</small>
       ${btn('next',last?'收摊结算':(r.other?'继续核'+(r.other.core+1):'下一单')+I('arrow',24),'button gold')}
       <div class="micro">回车继续 ${!last&&opt.auto?' · 3 秒后自动接单':''}</div>
     </div></div>`);
   nextAt=opt.auto&&!last?performance.now()+3000:0;
 }
 function brief() {
   const g=game,n=K.night(g),p=C.people[n.who],fresh=C.menu.findIndex(x=>x.day===g.day);
   const offer=K.offers(g),cost=K.bill(g);
   scene.innerHTML=`${bar()}<section class="desk">
    <div class="wideHead"><div><small>NIGHT　${pad(g.day)}　/　营业准备</small><h2>${n.title}</h2></div>
    <div class="challenge">${I('star',28)} 今夜目标　${C.goals[n.goal]} × ${n.quota} <em>+${50+Math.min(30,g.day)*3} 币</em></div></div>
    <div class="story panel">${portrait(n.who,163)}
      <div><h3>${p.name} <small>${p.job}</small></h3><p>${n.story}</p></div>
      <div class="news">${fresh>=0?dish(fresh,115)+'<span>新菜上市<b>'+C.menu[fresh].name+'</b></span>':I(n.sky==='fair'?'lamp':'moon',50)+'<span>今夜天气<b>'+C.skies[n.sky][0]+'</b></span>'}</div>
    </div>
    <div class="buyHeadline"><h3>选择经营方案</h3><span>${weather(n)}　${C.skies[n.sky][1]}</span></div>
    <div class="contracts">${offer.map(i=>{
      const [name,sym,cost,desc]=C.deals[i];
      return btn('deal:'+i,`<div>${I(sym,36)}<b>${name}</b>${cost?cash(cost):'<small>免费</small>'}</div>
       <p>${desc}</p><i>${g.deal===i?I('check',18):''}</i>`,'contract panel '+(g.deal===i?'chosen':''),'',cost+(g.feature>=0?30:0)>g.cash)
    }).join('')}</div>
    <div class="footbar opening">${btn('shop',I('chip',28)+'设备升级','button dark')}${btn('machines',I('bot',28)+'自动化','button dark')}${btn('build',I('lamp',28)+'街区建设','button dark')}
    ${btn('special',g.feature>=0?dish(g.feature,59)+C.menu[g.feature].name:I('serve',28)+'主推菜品','button dark','花 30 币主推一道菜')}
    <span class="stretch"></span><span>${n.count+(g.deal===6?2:g.deal===2?1:0)} 单${cost?' · 支出 '+cost+' 币':''}</span>
    ${btn('open',I('play')+'开始营业','button gold')}</div>
   </section>`;
 }
 function recap(){
   const g=game,r=g.run,n=K.night(g);
   scene.innerHTML=`${bar()}<section class="desk recapDesk">
     <div class="wideHead"><div><small>NIGHT　${pad(g.day)}　/　营业报告</small><h2>${n.title}</h2></div>
       <span class="stamp">${r.nice} 份好评　·　${r.s} 份 S 级</span></div>
     <div class="report">
      <div class="receipt">
       <h3>芯 火 食 堂　·　日 结</h3>
       ${[['餐费及小费',r.income-r.computing],['电脑委托',r.computing],['目标奖励',r.bonus],['方案及宣传',-r.cost],['食材及维修',-r.expenses],['用电',-r.power]].map(([t,v])=>`<div>${t}<b>${v>0?'+':''}${v}</b></div>`).join('')}
       <div class="net">净收益 ${cash(r.net)}</div>
      </div>
      <div class="reportInfo">
       <div class="panel goalPanel">${I('star',44)}<div><h3>${r.win?'获得一颗夜星！':'今夜目标未达成'}</h3><p>${C.goals[n.goal]}　${r[n.goal]} / ${n.quota}　${r.win?'+'+r.bonus+' 币':'仍可进入下一夜'}</p></div></div>
       <div class="summaryStats statsNight">${[['最高连击',r.chain],['金区撒料',r.gold],['精准压烤',r.press],['过热断电',r.trips],['饮料 / 小食',r.drinks+' / '+r.sides],['等位送餐',r.ahead],['配餐浪费',r.spills],['流失客人',r.walked]].map(([t,v])=>`<span>${t}<b>${v}</b></span>`).join('')}</div>
       <div class="footnote">${portrait(0,102)}<p>${g.day<=30&&g.day%6===0?'街灯亮起！第 '+(g.day/6)+' 章完成。'+(g.day<30?'下一章「'+C.chapters[g.day/6]+'」':'今晚，一起去看灯吧。'):r.trips?'程序可以随时关闭。温度快到红线时，记得用风扇降温。':r.miss?'做坏也没关系，明天试试升级探针，或给客人加点耐心。':g.day===1?'赚到第一桶金啦！下一夜开摊前，可以升级硬件、选择进货方式。':'好评能让客人成为常客，S 级能提高菜品精通度。去食堂手册看看吧！'}</p></div>
      </div>
     </div>
     <div class="footbar">${btn('home',I('save')+'保存并返回','button dark')}<span class="stretch"></span>${btn('advance',(g.day===30?'观看结局':'下一夜')+I('arrow'),'button gold')}</div>
   </section>`;
 }
 function ending(){
   const g=game,t=g.totals;
   scene.innerHTML=`<div class="endPage panel"><div class="lamps">${I('lamp',48).repeat(5)}</div>
    <small>灯街的第 30 夜　·　尾声</small>
    <h2>${g.ending}</h2>
    <p>${g.stars>=24?'一盏，又一盏。灯光沿着云轨一路往前，直到分不清哪一颗是街灯，哪一颗是星。':g.stars>=14?'列车拐过弯，整条夜市在车窗里展开。锅铲、笑声和晚风一起钻进了车厢。':'末班车走远了，食堂还亮着。小栖把尾巴盘好，替最后一位晚归的人留了个位置。'}</p>
    <p>小焰关掉了渲染程序。主板还温着，刚好够把最后一片吐司分成两半。</p>
    <div class="summaryStats"><span>夜星<b>${g.stars}/30</b></span><span>出餐<b>${t.sold}</b></span><span>S 级<b>${t.s}</b></span><span>常客<b>${g.likes.slice(2).filter(x=>x>=4).length}</b></span></div>
    <div class="footbar">${btn('home','返回标题','button dark')}${btn('advance','自由营业'+I('arrow'),'button gold')}</div></div>`;
 }
 const manual=[
  ['备料与开火','有砧板时先处理食材。逐个点标记，或按三次 Z。涂酱时按住食材或 Z 到 100%。自动化设备会跳过对应步骤。','按 1 / 2 / 3 运行程序，4 开风扇。热量可以叠加。晴夜用 2 到 88°C，3 到 112°C，1 加 3 到 136°C。看「趋向」微调。'],
  ['翻面与复煎','白针进绿区按空格翻面。两面绿区都达标就按 X 移盘。翻面后看看目标温度，有时要改火力。100% 会烧焦。','A 面有紫条时先在紫区翻面。煎 B 面到绿区，再翻回 A 面补到绿区，复煎成功多赚 9 币。'],
  ['分面调味','对照小票当前亮起的 A 或 B 行。原味不用撒。同一面同种调料只能撒一次，撒错不能撤回。付费重做只更换主菜。','按 Q / W / E / R 撒对应调料。第 3 夜起金区每味多赚 5 币。有蓝区时按 F 压烤一次。有加料要求时，B 面到 25% 后按 B。'],
  ['静置与装盘','X 移盘可停火，双面够熟才开始静置。第 16 夜起部分订单需按 V 用空闲显卡炙烤，进绿区再按 V 收火，成功加 12 币。','按盘边的步骤，用 Q / W / E / R 切片或添加配料。炙烤或开始装盘后不能回炉。检查小票上的配餐，再按回车出餐。'],
  ['选客与等位','点头像或按 5 / 6 / 7 选客。开工前可先做等待的客人。开工后选客只改变配餐对象，橙框仍是当前主菜。','客人等位超时会离开并中断连击。提前送饮料多等 12 秒，小食多等 8 秒。入座后单独计算出餐时间，每份配餐再加 4 秒。'],
  ['饮料与小食','选客后按 D 接饮料，绿区再按 D 停杯。按 S 下小食，绿区按 S 出锅。两台机器能同时工作。做完直接送给原来的客人。','溢杯或烤焦会损失成本，可以再做。CPU 达 125°C 小食提速 20%。从第 7 夜起空闲显卡优先加速小食 40%。'],
  ['双核与委托','第 3 夜起，T 启停额外的电脑委托，运行时 CPU 更热。出餐前完成才有收入。第 7 夜起按 G 可由 GPU 接手，节省热量，速度快 60%。','第 5 夜起，有人等位时按 C 给另一核上菜。再按 C 切换。两核同时煎，注意头像旁的熟度和耐心。显卡和配餐机由两核共用。'],
  ['经营与评分','双面共 50 分、调味 20 分、控温 20 分、速度 10 分。选对火力但还没到温区，控温计一半。漏配、未装好或调味错误最高 75 分。','78 分起好评，93 分起 S。错过特殊工序或过热会扣分。营业前在自动化商店选购设备，买过的可以反复启停。'],
  ['暂停与进度','Esc 暂停，H 看手册，M 静音。离开标签页自动暂停。CPU 和电脑委托都是模拟，不会实际烤机。','开始备料或开火才计时，结果页会暂停全场。进度自动保存在本机浏览器，前 30 夜的夜星决定结局，之后可继续自由营业。']
 ];
 const tabs=['操作指南','菜谱','常客','成就','营业记录'];
 function records(g){
   const start=ledger*6,free=ledger===5;
   const rows=free?g.history.filter(x=>x.day>30).slice(-6):C.nights.slice(start,start+6).map((n,i)=>{
     const day=start+i+1;
     return g.history.find(x=>x.day===day)||{day};
   });
   const peak=Math.max(1,...rows.map(x=>Math.abs(x.net||0)));
   return `<div class="logTitle">
     ${btn('ledger:'+(ledger-1),'‹ 上一章','tiny','',ledger===0)}
     ${free?'自由营业 · 最近六夜':'第 '+(ledger+1)+' 章　'+C.chapters[ledger]}
     ${btn('ledger:'+(ledger+1),'下一章 ›','tiny','',ledger===5||g.day<=start+6)}
   </div><div class="logRows">${rows.map(row=>{
     const done=row.net!==undefined;
     return `<div><small>第 ${pad(row.day)} 夜</small><b>${row.day>g.day?'尚未开业':C.nights[row.day-1]?.title||'深夜加场'}</b>
     ${done?`<i><u style="width:${Math.abs(row.net)/peak*100}%;background:${row.net<0?'#ff785d':'#50c9aa'}"></u></i>
        <span>净收益 ${row.net}</span><span>S　${row.s} / ${row.count||C.nights[row.day-1]?.count||10}</span>
        <span class="${row.win?'':'dimmed'}">${I('star')}</span>`:`<small>${row.day===g.day?'营业中':'—'}</small>`}</div>`;
   }).join('')||'<p class="booknote">收摊后会记下这一夜的成绩。</p>'}</div>
   <p class="booknote">主线夜星 ${g.stars}/30　·　累计营收 ${g.totals.revenue} 币　·　已出餐 ${g.totals.sold} 份</p>`;
 }
 function specials(){
   const g=game,hot=K.popular(g);
   return `<div class="budget">宣传费 30 币，主推菜固定出现在第 2、4 单。<span class="stretch"></span>余额 ${cash(g.cash)}</div>
     <div class="catalog">${C.menu.map((food,i)=>btn('pick:'+i,`${dish(i,94)}<div><b>${food.name}</b>
       <small>${g.day<food.day?'第 '+food.day+' 夜解锁':(i===hot?'热门 · ':'')+'好评 +'+(i===hot?35:22)+' 币'}</small></div>`,
       'catalogItem '+(g.feature===i?'chosen ':'')+(i===hot?'popular':''),'',food.day>g.day||C.deals[g.deal][2]+30>g.cash)).join('')}</div>
     <div class="logTitle">每单好评奖励计入小费，可与经营方案叠加。${btn('pick:-1','不主推','tiny')}</div>`;
 }
 function handbook(){
   const g=game||K.fresh();
   const item=selected>=0?C.people[selected]:null;
   let body='';
   if(tab===0){
     const [title,a,b]=manual[page];
     body=`<div class="lesson">
       <div class="pages">${manual.map(([label],i)=>btn('guide:'+i,pad(i+1)+'　'+label,page===i?'chosen':'')).join('')}</div>
       <article><h3>${I(['chip','flip','salt','serve','people','clock','bot','coin','book'][page],32)} ${title}</h3><p>${a}</p><p>${b}</p></article></div>`;
   }else if(tab===1){
     body=`<div class="catalog">${C.menu.map((f,i)=>`<div class="catalogItem ${g.day<f.day?'locked':''}">${dish(i,99)}<div><b>${f.name}</b>
       <small>${g.day<f.day?'第 '+f.day+' 夜解锁':'出餐 '+g.recipes[i]+'　'+(g.master[i]>=5?'已精通':'S '+g.master[i]+'/5')}</small></div></div>`).join('')}</div><p class="booknote">每道菜获得 5 次 S 级即可精通，之后每份好评多赚 6 币。</p>`;
   }else if(tab===2){
     body=`<div class="friends">${C.people.slice(2).map((p,index)=>btn('friend:'+(index+2),portrait(index+2,79)+'<b>'+p.name+'</b><small>'+I('heart',16)+' '+Math.min(4,g.likes[index+2])+'/4</small>',selected===index+2?'chosen':'')).join('')}</div>
       <p class="memo">${item?'<b>'+item.name+'　·　'+item.job+'　</b>'+(g.likes[selected]>=4?item.memo:'「'+item.hello+'」'):'点击头像了解客人。好感达到 4 点会解锁一段故事，之后每次好评多赚 8 币。'}</p>`;
   }else {
     body=tab===4?records(g):`<div class="badges">${K.awards(g).map(([name,symbol,v,max,info])=>`<div class="${v>=max?'obtained':''}">${I(symbol,33)}<span><b>${name}</b><small>${info}</small></span><em>${v>=max?'已达成':v+'/'+max}</em></div>`).join('')}</div>`;
   }
   return `<div class="tabs">${tabs.map((label,i)=>btn('tab:'+i,label,tab===i?'chosen':'')).join('')}</div>${body}`;
 }
 function shop(build){
   const g=game;
   return `<div class="budget">${build?'购置后可随时切换显示。':'每级效果叠加，购入后永久生效。'}<span class="stretch"></span>余额 ${cash(g.cash)}</div>
   <div class="goods ${build?'projects':''}">${(build?C.decor:C.upgrades).map(([name,sym,desc,prices],i)=>{
     const lv=build?g.decor[i]:g.up[i],cost=build?desc:prices[lv],paid=build&&lv!==0;
     return btn((build?'decor:':'buy:')+i,`${I(sym,36)}<div><b>${name} ${build?'':'<small>Lv.'+lv+'</small>'}</b>
        <p>${build?prices:desc}</p></div><em>${paid?(lv===1?'已点亮':'已关闭'):cost?cash(cost):'满级'}</em>`,
        'good '+(paid||!cost?'bought':''),'',!paid&&(!cost||g.cash<cost))
   }).join('')}</div>`;
 }
 function machines(){
   const g=game;
   return `<div class="budget">永久设备 · 点击已购设备可暂停或启用 <span class="stretch"></span>余额 ${cash(g.cash)}</div>
     <div class="machines">${C.machines.map(([name,sym,day,price,desc],i)=>{
       const status=g.auto[i],locked=day>g.day;
       return btn('install:'+i,`<div>${I(locked?'lock':sym,27)}<b>${name}</b><em>${locked?day+' 夜':status?status===1?'已启用':'已暂停':cash(price)}</em></div><p>${desc}</p>`,
         'device '+(status===1?'installed':''),'',locked||!status&&g.cash<price);
     }).join('')}</div><p class="booknote">自动设备照看两个核心。开火、复煎翻面、选择顾客和启动配餐仍由你负责。</p>`;
 }
 function settings(){
   const slider=(name,t)=>`<label>${t}<input type="range" min="0" max="100" data-key="${name}" value="${opt[name]}"><span id="${name}Num">${opt[name]}</span></label>`;
   const toggle=(name,t)=>btn('option:'+name,t+'<i class="'+(opt[name]?'enabled':'')+'">'+(opt[name]?'开':'关')+'</i>','opt');
   return `<div class="settings">
     ${slider('music','背景音乐')}${slider('effects','操作音效')}
     ${toggle('guide','操作提示')}${toggle('auto','3 秒后自动接下一单')}${toggle('reduce','减少动态效果')}
     <div class="optionbar">${btn('mute',I(opt.muted?'mute':'sound',20)+(opt.muted?' 恢复声音':' 静音'),'tiny')}${btn('full',I('full',20)+' 全屏','tiny')}
     ${home&&game?btn('reset','重新开档','tiny caution'):''}</div>
     <p>${noStore?'当前浏览器无法保存进度':'进度自动保存在本机浏览器'}</p>
   </div>`;
 }
 function dialog(type,from=''){
   brushing=false;
   if(!type){
     popup='';modal.className='';modal.innerHTML='';scene.inert=false;
     lastTime=performance.now();if(!home&&game.phase==='result'&&opt.auto)nextAt=lastTime+3000;
     return
   }
   popup=type;backTo=from;
   Sound.heat(0);scene.inert=true;
   const title={pause:'营业暂停',book:'食堂手册',settings:'游戏设置',shop:'设备升级',machines:'厨房自动化',build:'街区建设',special:'主推菜品',reset:'重新开档',retry:'重做这份菜？',early:'确认出餐？'}[type];
   let body='';
   if(type==='book')body=handbook();
   if(type==='special')body=specials();
   if(type==='settings')body=settings();
   if(type==='shop'||type==='build')body=shop(type==='build');
   if(type==='machines')body=machines();
   if(type==='pause')body=`<div class="pausemenu">${portrait(0,114)}
      ${btn('close',I('play')+'继续游戏','button gold')}${btn('settings',I('gear')+'游戏设置','button dark')}${btn('book',I('book')+'食堂手册','button dark')}
      ${btn('home',I('save')+'保存并返回标题','button dark')}</div>`;
   if(['reset','retry','early'].includes(type)){
     const words=type==='reset'?'将清除当前经营进度并从第一夜重新开始。':type==='retry'?'更换主菜需要 '+(game.q.cost+(game.deal===4?16:0))+' 币。保留配餐，耐心不会重置。':shortfall(game.q);
     body=`<div class="confirm"><p>${words}</p>${btn('close','取消','button dark')}${btn('yes:'+type,type==='early'?'仍然出餐':'确定','button gold')}</div>`;
   }
   modal.className='veil';modal.innerHTML=`<section class="modal panel modal-${type}" role="dialog" aria-modal="true" aria-label="${title}">
    <div class="modalTop"><h2>${title}</h2>${ico('close','close','关闭 (Esc)')}</div>${body}</section>`;
   save();
 }

 let nextAt=0;
 function shortfall(q){
   if(q.peak>=100||q.sides.some((x,k)=>x<q.goal[k]*.55))return '主菜严重欠火或已烧焦，这单无法获得餐费。';
   const list=[];
   if(!K.clean(q))list.push('调味不符');
   if(q.steps.length>q.plated)list.push('未完成装盘');
   q.extras.forEach((e,k)=>{if(e&&!e.served)list.push('缺'+C.extras[k][e.id][0])});
   return list.length?list.join('、')+'。现在出餐最高 75 分，拿不到好评。':'';
 }
 function start(){
   home=false;game=K.fresh();K.start(game);render();
   if(noStore)toast('浏览器限制了本机存档，本次只能临时游玩。');
 }
 function complete(){
   render();
   Sound.cue(game.result.score>=78?'serve':'miss');
   if(game.result.grade==='S')A.coinBurst();
 }
 function action(name){
   if(name==='food')name=K.inPress(game.q)&&!game.q.pin?'press':'flip';
   const [act,arg]=name.split(':'),i=Number(arg);
   const g=game;
   if(act==='full'){
     if(!document.fullscreenElement)document.documentElement.requestFullscreen?.().catch(()=>toast('浏览器未能开启全屏'));
     else document.exitFullscreen?.();
     return;
   }
   if(act==='mute'||act==='option'){
     const k=act==='mute'?'muted':arg;
     opt[k]=!opt[k];options();
     if(control('mute')){
       control('mute').innerHTML=I(opt.muted?'mute':'sound',26);
       control('mute').title=opt.muted?'打开声音':'静音';
       control('mute').setAttribute('aria-label',control('mute').title);
     }
     if(popup==='settings')dialog('settings',backTo);
     return;
   }
   if(act==='close'){dialog(backTo,backTo==='settings'&&!home?'pause':'');return}
   if(act==='book'){page=tab=0;selected=-1;ledger=Math.min(5,Math.floor(((g?.day||1)-1)/6));dialog('book',popup==='pause'?'pause':'');return}
   if(act==='settings'){dialog('settings',home?'':'pause');return}
   if(act==='ledger'){ledger=i;dialog('book',backTo);return}
   if(act==='tab'||act==='friend'||act==='guide'){
     if(act==='tab')tab=i;
     if(act==='friend')selected=i;
     if(act==='guide')page=i;
     dialog('book',backTo);return;
   }
   if(act==='yes'&&arg==='reset'){start();return}
   if(act==='reset'){dialog('reset','settings');return}
   if(act==='home'){save();home=true;render();return}
   if(act==='play'&&home){
     if(!game)start();
     else{home=false;render()}
     return;
   }
   if(home)return;
   if(act==='pause'){dialog('pause');return}
   if(act==='pick'&&g.phase==='brief'){g.feature=i;dialog('');brief();save();return}
   if(['shop','build','special','machines'].includes(act)){if(g.phase==='brief')dialog(act);return}
   if(act==='install'&&K.automate(g,i)){Sound.cue('serve');brief();dialog('machines');return}
   if(act==='buy'&&g.phase==='brief'){
     if(K.buy(g,i)){Sound.cue('serve');brief();dialog('shop')}
     return;
   }
   if(act==='decor'&&g.phase==='brief'){
     const cost=C.decor[i][2];
     if(g.decor[i])g.decor[i]=g.decor[i]===1?2:1;
     else if(g.cash>=cost){g.cash-=cost;g.decor[i]=1;Sound.cue('serve')}
     K.balance(g);
     brief();dialog('build');return;
   }
   if(act==='deal'&&g.phase==='brief'){g.deal=i;brief();save();return}
   if(act==='open'&&g.phase==='brief'){K.start(g);render();return}
   if(act==='advance'){K.advance(g);render();return}
   if(act==='next'&&g.phase==='result'){
     K.next(g);render();
     if(g.phase==='recap'&&g.run.win){Sound.cue('serve');A.coinBurst()}
     return;
   }
   if(g.phase!=='cook')return;
   const q=g.q;
   if((act==='prep'||act==='mark')&&K.prep(q)!=null){
     if(K.prep(q)%2)return;
     const old=q.stage;
     if(K.prepare(g,act==='mark'?i:[0,1,2].find(n=>!(q.marks&(1<<n))))){
       Sound.cue('soft');
       if(old!==q.stage){render();return}
     }
   }
   if(act==='torch'&&K.torch(g))Sound.cue('toggle');
   if(act==='baste'&&!turn&&K.baste(g)){Sound.cue('gold');A.sprinkle(3);hint(C.bastes[q.item]+'完成，额外 +6 币。')}
   if(turn&&(['flip','guest','plate','core'].includes(act)||!turn.touching&&['serve','press','season'].includes(act)))return;
   if(act==='yes'){
     dialog('');
     if(arg==='retry'){K.retry(g);render();return}
     if(arg==='early'&&K.serve(g)){complete();return}
   }
   if(act==='retry'&&!q.tutor&&q.running){dialog('retry');return}
   if(act==='serve'){
     if(!q.tutor&&q.running&&shortfall(q)){dialog('early');return}
     if(K.serve(g)){complete();return}
   }
   if(act==='guest'){
     const t=K.guests(g)[i];
     if(t&&K.select(g,t.no)){
       if(q!==g.q){render();return}
       hint('已选'+C.people[t.who].name+' · D 做饮料，S 做小食。');
     }
   }
   if(act==='core'&&K.core(g)){Sound.cue('toggle');render();return}
   if(act==='cpu'||act==='gpu'){
     if(K.work(g,act)){Sound.cue('toggle');hint(q.task.mode==='gpu'?'委托转到显卡，CPU 不再额外发热。':q.task.mode?'委托运行中，注意 CPU 温度。':'委托已暂停。')}
   }
   if(act==='station'&&K.station(g,i))Sound.cue('toggle');
   if(act==='plate'&&K.plate(g)){Sound.cue('soft');render();return}
   if(act==='top'){
     if(K.topping(g,i)){
       Sound.cue('gold');$('portion').insertAdjacentHTML('beforeend',Counter.garnish({...q,steps:[i],plated:1}));
       $('cookfield').dataset.plated=q.plated;
       if(i===0)$('cookfield').classList.add('sliced');
       toastTime=0;
     }else if(q.steps[q.plated]!=null)hint('先做「'+C.toppings[q.steps[q.plated]]+'」。');
   }
   if(act==='toggle'&&K.toggle(g,i)){Sound.cue('toggle');toastTime=0}
   if(act==='season'&&K.season(g,i)){
     const v=q.season[q.side][i];
     A.sprinkle(i);Sound.cue(v.gold?'gold':v.ok?'soft':'miss');
     if(v.gold)hint('金区撒料！'+C.spices[i]+' +5 币');
     if(!v.ok)hint('撒错了，无法撤回。可付费重做主菜。');
     seasonFX();
   }
   if(act==='press'){
     if(K.press(g)){
       if(q.pin===1){Sound.cue('gold');hint('精准压烤！ +8 币');A.spark(720,438,['#fff','#ffc356','#6fdcff'])}
       else {Sound.cue('miss');hint('错过蓝区，下一单再试吧！')}
     }else if(q.pin===0)hint('压烤标记在另一面。');
   }
   if(act==='flip'&&K.flip(g)){
     if(!opt.reduce)turn=startFlip(q);else seasonFX();
     Sound.cue('flip');toastTime=0;
   }
   update();save();
 }
 document.addEventListener('pointerdown',Sound.unlock,{once:true});
 document.addEventListener('pointerdown',e=>{
   if(!home&&!popup&&game.phase==='cook'&&K.prep(game.q)%2===1&&e.target.closest('.prepTools')){
     brushing=true;e.preventDefault();
   }
 });
 for(const type of ['pointerup','pointercancel','blur'])window.addEventListener(type,()=>{brushing=false});
 document.addEventListener('keyup',e=>{if(e.key.toLowerCase()==='z')brushing=false});
 document.addEventListener('click',ev=>{
   const b=ev.target.closest('button[data-action]');
   if(!b||b.disabled||popup&&!modal.contains(b))return;
   Sound.unlock();
   if(!b.matches('.spice,.program,.action'))Sound.cue();
   action(b.dataset.action);
   if(ev.detail)b.blur();
 });
 document.addEventListener('input',e=>{
   const k=e.target.dataset.key;if(!k)return;
   opt[k]=Number(e.target.value);txt(k+'Num',opt[k]);options();
 });
 document.addEventListener('keydown',e=>{
   if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
   const k=e.key.toLowerCase();
   Sound.unlock();
   if((k==='enter'||k===' ')&&document.activeElement.matches('button,a'))return;
   if(k==='m'){action('mute');return}
   if(popup){if(k==='escape'||k==='h'&&popup==='book')action('close');return}
   if(k==='h'){action('book');return}
   if(home){if(k==='enter')action('play');return}
   if(k==='escape'||k==='p'){action('pause');return}
   if(game.phase==='cook'){
     if(k==='z'&&K.prep(game.q)!=null){
       e.preventDefault();
       if(K.prep(game.q)%2)brushing=true;else action('prep');
       return;
     }
     const map={'1':'toggle:0','2':'toggle:1','3':'toggle:2','4':'toggle:3','5':'guest:0','6':'guest:1','7':'guest:2',
       ' ':'flip','enter':'serve',f:'press',d:'station:0',s:'station:1',x:'plate',c:'core',t:'cpu',g:'gpu',b:'baste',v:'torch'};
     if('qwer'.includes(k)&&k.length===1)map[k]=(game.q.off?'top:':'season:')+'qwer'.indexOf(k);
     if(map[k]&&control(map[k])&&!control(map[k]).disabled){e.preventDefault();action(map[k])}
   }else if(k==='enter'){action(game.phase==='result'?'next':game.phase==='brief'?'open':'advance')}
 });
 document.addEventListener('visibilitychange',()=>{
   Sound.hidden(document.hidden);
   if(document.hidden&&!home){save();if(!popup&&['cook','result'].includes(game.phase))dialog('pause')}
   lastTime=performance.now();
 });
 window.addEventListener('pagehide',save);
 let lastPaint=0;
 function run(now){
   const dt=Math.min(.25,(now-lastTime)/1000);lastTime=now;
   if(!home&&!popup&&!document.hidden){
     if(game.phase==='cook'){
       // No heat or patience penalty while the food is off the plate.
       const before=game.q.stage;
       if(brushing)K.prepare(game,-1,dt);
       if(!turn||turn.touching)K.tick(game,dt);
       if(turn){
         const side=turn.visible,contact=turn.touching;
         if(!turn.step(Math.min(.05,dt),opt.reduce))turn=null;
         if(!turn||turn.visible!==side||turn.touching!==contact)lastPaint=-Infinity;
       }
       if(game.phase==='result')complete();
       else if(before!==game.q.stage||game.q.off!==$('cookfield').classList.contains('onTray')||
         game.q.plated!==Number($('cookfield').dataset.plated)){
         Sound.cue('soft');render();
       }
       else if((game.q.running||toastTime)&&now-lastPaint>33){update();lastPaint=now;if(toastTime<now)toastTime=0}
       if(now-savedAt>1700&&game.q.running)save();
     }else if(game.phase==='result'&&nextAt&&now>nextAt)action('next');
   }
   A.paint(now,home,game?.q,!popup&&!home&&game.phase==='cook',opt.reduce,game?.decor.map(x=>x===1));
   requestAnimationFrame(run);
 }
 render();requestAnimationFrame(run);
})();
