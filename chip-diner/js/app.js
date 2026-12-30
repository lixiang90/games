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
 let lastTime=performance.now(),savedAt=lastTime,toastText='',toastTime=0,ledger=0;
 const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
 const write=(k,o)=>{try{localStorage.setItem(k,JSON.stringify(o))}catch{noStore=true}};
 const opt=Object.assign({music:48,effects:68,muted:false,reduce:false,guide:true,auto:false},read(OPT)||{});
 const found=read(SAVE);
 if(found?.version===1&&found.day>=1&&found.up?.length===8&&found.totals)game=found;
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
   turn=null;scene.classList.remove('turning');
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
   <div class="version">${I('chip',18)} CHIP DINER　/　V1.0</div>`;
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
    ${cooking?`<span>订单 <b>${pad(Math.min(r.i+1,r.count))}</b> / ${pad(r.count)}</span><em></em>
    <span class="goal">${I('star',24)} ${C.goals[n.goal]} <b class="${r[n.goal]>=n.quota?'mint':''}">${r[n.goal]}/${n.quota}</b></span>`:
    `<span>${g.day<=30?'第 '+(1+Math.floor((g.day-1)/6))+' 章　'+C.chapters[Math.floor((g.day-1)/6)]:'自由营业'}</span><em></em><span class="goal">${I('star')} 夜星 ${g.stars} / 30</span>`}
    <span class="stretch"></span>
    ${cooking?`<span title="累计营业收入，收摊时统一扣除支出">营收 ${cash(r.income)}</span>`:cash(g.cash)}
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
       <i class="needle" id="needle${i}"></i></div>
       <b id="val${i}">0%</b></div>`;
   const heatText=i=>`<div id="heat${i}" class="spec"><b>${i?'B':'A'} 面</b><span>${q.targets[i]-K.span(g)}~${q.targets[i]+K.span(g)}°C</span><small>${q.goal[i]}%</small></div>`;
   scene.innerHTML=`${bar()}
    <div class="deco">${deco[0]?'<div class="light l1"></div><div class="light l2"></div>':''}
     ${deco[3]?'<div class="garland">'+Array.from({length:16},(_,i)=>'<i style="top:'+Math.round(14*Math.sin(i*Math.PI/15))+'px"></i>').join('')+'</div>':''}
     ${deco[4]?'<div class="neon">芯 火 食 堂</div>':''}
    </div>
    <div id="glow"></div><div class="plateShadow"></div>
    <div id="guest">${portrait(q.who,166)}<div class="speech"><span id="speaker">${p.name}</span><div id="line"></div></div></div>
    <section class="machine panel">
     <div class="paneltop">${I('chip',25)} CPU 控温台 <div class="stretch"></div><i></i><i></i><i></i></div>
     <div class="screen">
       <div><strong id="temperature"></strong><span>°C</span><aside><span id="status"></span><b id="expect"></b></aside></div>
       <div class="thermal"><i id="therm"></i><u id="range"></u></div>
       <small id="safety"></small>
     </div>
     <div class="apps">${C.programs.map(([label,sym,value],i)=>btn('toggle:'+i,`${I(sym,32)}<span>${label}</span><b>${value>0?'+':''}${value}°</b><i></i>${key(i+1)}`,'program p'+i,'开关'+label+' ('+(i+1)+')')).join('')}</div>
    </section>
    <section class="ticket">
      <div class="clip"></div>
      <div class="ticketInner">
        <div class="tickethead"><b>${q.vip?'特约订单':q.tutor?'新手教学':q.featured?'主推订单':'点菜单'}</b><span>NO. ${pad(g.day)}${pad(g.run.i+1)}</span></div>
        <div class="orderDish">${dish(q.item,104)}<div><b>${f.name}</b><span>${f.roast[q.doneness]}　${cash(q.value)}</span></div></div>
        <div class="littlehead">理想温度 <span>目标熟度</span></div>
        ${heatText(0)}${heatText(1)}
        <div class="req" id="req">${q.need.map((i,j)=>`<span id="req${i}">${q.split?(j?'B ':'A '):''}${C.spices[i]}</span>`).join('')}</div>
        <div class="timeLabels">${I('clock',21)} <span>${p.name}</span><b id="remaining"></b></div>
        <div class="timebar"><i id="timeLeft"></i></div>
      </div>
    </section>
    <div id="cookfield">
     <div id="spatula"><i></i></div>
     <button id="food" data-action="food" aria-label="${q.press>=0?'压烤食材':'翻面'}">
      <span id="portion">${dish(q.item,420)}${dish(q.item,420)}
       <canvas id="turnModel" width="420" height="315" aria-hidden="true"></canvas><span id="sprinkles"></span>
      </span>
     </button>
    </div>
    <div id="pressHint"></div>
    <div class="minirow"><div id="chain">${I('bolt',22)} 连击 × ${g.run.streak}</div><div id="rate"></div>
      ${btn('retry',I('reset',18)+' 重做','tiny','更换食材，耐心不会重置',q.tutor)}</div>
    <section class="spices panel">
     <div class="sub">调味架 <span id="spiceHelp">再点撤回</span></div>
     <div>${C.spices.map((v,i)=>btn('season:'+i,A.bottle(i)+key('QWER'[i])+'<b>'+v+'</b>','spice s'+i,'添加或撤回'+v)).join('')}</div>
    </section>
    <section class="meters panel"><div class="sub">双面熟度 <span class="legend">${g.day>=3?'<i class="goldbox"></i>撒料':''}${q.press>=0?'<i class="bluebox"></i>压烤':''}<i></i>目标</span></div>
     ${row(0)}${row(1)}
    </section>
    <div class="actions">
      ${btn('flip',I('flip',41)+'<b>翻面</b>'+key('空格'),'button blue action')}
      ${btn('serve',I('serve',43)+'<b>出餐</b>'+key('回车'),'button gold action')}
    </div>
    <div id="over"></div>`;
   hotLast=false;validLast=K.inZone(q);toastTime=0;
   seasonFX();update(true);
 }
 function seasonFX(){
   const q=game.q;
   $('sprinkles').innerHTML=q.season.map((v,i)=>!v?'':Array.from({length:15},(_,j)=>{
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
   if(q.lock)return ['CPU 过热断电了，等保护结束后重新开启程序。'];
   if(q.temp>=K.cutoff(g)-3||K.prediction(q)>=K.cutoff(g))return ['要过热了！关掉一个程序，或开风扇 [4]。'];
   if(performance.now()<toastTime)return [toastText];
   if(q.peak>=100)return ['烧焦啦！点「重做」更换食材，或出餐放弃这单。','retry'];
   if(!q.running){
     if(g.run.i===0&&g.day===19)return ['到蓝区点食材或按 F 压烤，每单只有一次机会。'];
     if(g.day===1&&g.run.i===1)return ['开「光追渲染」才开始计时。这次要自己把握翻面时机！','toggle:2'];
     if(g.day===3&&g.run.i===0)return ['试试在金区撒调料。对准订单要求，每味多得 5 币。'];
     if(q.split)return ['先做 A 面。请按小票上的面别分别撒料。'];
     if(q.vip)return ['这是我的特约订单！做好就付双倍价钱。'];
     return [C.people[q.who].hello];
   }
   if(q.sides[s]>q.goal[s]+q.tol)return [q.sides[1-s]<q.goal[1-s]-q.tol?'这面火大了，快翻面！':'赶快出餐，别让食材糊了！',q.sides[1-s]<q.goal[1-s]-q.tol?'flip':'serve'];
   if(z){
     if(K.inZone(q,1-s)||q.sides[1-s]>q.goal[1-s]){
       if(!K.clean(q))return ['核对右侧调味！快补好调料，马上出餐。'];
       return ['火候正好，趁热出餐吧！','serve'];
     }
     return ['这面火候到了，快翻面！','flip'];
   }
   if(K.inPress(q)&&!q.pin)return ['现在按 F 或点食材压烤！','press'];
   const missing=q.need.find((i,j)=>!q.season[i]?.ok&&(!q.split||s===j));
   if(missing!==undefined&&K.onGold(g))return ['金区！现在撒'+C.spices[missing]+'有小费。','season:'+missing];
   const aim=q.targets[s],pre=K.prediction(q);
   if(pre<aim-K.span(g))return ['火力偏低，加开程序或关闭风扇。理想约 '+aim+'°C。'];
   if(pre>aim+K.span(g))return ['火力偏高，减一个程序或开风扇。理想约 '+aim+'°C。'];
   if(missing!==undefined&&(g.day<3||q.sides[s]>31))return [q.season[missing]?'调料撒错面了，再点撤回，翻面重撒。':'还要撒点'+C.spices[missing]+'，别忘了哦。','season:'+missing];
   if(q.press===s&&!q.pin&&q.sides[s]<K.pressBand(q)[0])return ['白针到蓝区时按 F 压烤，可以多赚 8 币。'];
   return [K.clean(q)?'调味正好。看准绿区，注意火候！':C.people[q.who].hello];
 }
 function control(key){return scene.querySelector('[data-action="'+key+'"]')}
 function update(silent=false){
   const g=game,q=g.q,s=q.side,visible=turn?.visible??s,h=q.temp,z=K.inZone(q),ready=K.inZone(q,1-s)&&z;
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
   }
   for(let i=0;i<4;i++){
     const b=control('toggle:'+i),sp=control('season:'+i),season=q.season[i];
     b.classList.toggle('on',q.apps[i]);b.disabled=freeze||q.tutor&&(i!==2||q.running);
     b.setAttribute('aria-pressed',q.apps[i]);
     sp.disabled=q.tutor&&(!q.side||i!==0);sp.setAttribute('aria-pressed',!!season);
     sp.classList.toggle('used',!!season?.ok);sp.classList.toggle('wrong',!!season&&!season.ok);
     sp.classList.toggle('bonus',!!season?.gold);
     flag('req'+i,'used',season?.ok);flag('req'+i,'wrong',season&&!season.ok);
   }
   const left=Math.max(0,q.limit-q.elapsed);
   txt('remaining',q.tutor?'不限时':Math.ceil(left)+' s');
   $('timeLeft').style.width=pct(q.tutor?100:left/q.limit*100);
   flag('timeLeft','low',!q.tutor&&left<10);
   const lifting=turn&&!turn.touching;
   control('flip').disabled=!!turn||!q.running||q.tutor&&(q.side===1||!z);
   $('food').disabled=q.press<0?control('flip').disabled:lifting||!q.running||q.pin!==0;
   control('serve').disabled=lifting||!q.running||q.tutor&&(!ready||!K.clean(q));
   control('retry').disabled=q.tutor||!q.running;
   const p=q.press;
   txt('pressHint',p<0?'':q.pin===1?'压烤成功 +8':q.pin?'没有压准':(p?'B':'A')+' 面蓝区 · 按 F 压烤');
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
   if(!silent)Sound.heat(q.running&&!freeze&&!turn?.airborne?(h-63)/61:0);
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
       <div class="pay"><div>餐费 ${cash(o.earned)}</div><div>小费 ${cash(o.bonus)}</div><div>合计 ${cash(o.total)}</div></div>
       <small>${o.promotion?'主推奖励 +'+o.promotion+'　':''}${bonus}</small>
       ${btn('next',last?'收摊结算':'下一单'+I('arrow',24),'button gold')}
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
    <div class="footbar opening">${btn('shop',I('chip',28)+'设备升级','button dark')}${btn('build',I('lamp',28)+'街区建设','button dark')}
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
       ${[['菜品及小费',r.income],['目标奖励',r.bonus],['方案及宣传',-r.cost],['食材及维修',-r.expenses],['用电',-r.power]].map(([t,v])=>`<div>${t}<b>${v>0?'+':''}${v}</b></div>`).join('')}
       <div class="net">净收益 ${cash(r.net)}</div>
      </div>
      <div class="reportInfo">
       <div class="panel goalPanel">${I('star',44)}<div><h3>${r.win?'获得一颗夜星！':'今夜目标未达成'}</h3><p>${C.goals[n.goal]}　${r[n.goal]} / ${n.quota}　${r.win?'+'+r.bonus+' 币':'仍可进入下一夜'}</p></div></div>
       <div class="summaryStats">${[['最高连击',r.chain],['金区撒料',r.gold],['精准压烤',r.press],['过热断电',r.trips]].map(([t,v])=>`<span>${t}<b>${v}</b></span>`).join('')}</div>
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
  ['开火与散热','点左边的程序，或按 1 / 2 / 3，负载会叠加。晴夜开光追渲染能到 112°C。按 4 开关风扇，可降温 34°C。','食材自动放上 CPU。启动加热才开始计时，关掉程序后仍有余热。持续超过保护线 2 秒会断电 3 秒，维修费 8 币。'],
  ['掌握双面熟度','白色指针是正在煎的一面。进入绿色区域按空格翻面，两面都在绿区时按回车出餐。可以反复翻面。','小票上的温度是理想范围，越久保持在范围内，控温得分越高。超过 54°C 才积累熟度。到 100% 烧焦，可付费重做，耐心不重置。'],
  ['调味与压烤','按 Q / W / E / R 或点调料瓶。点错可再次点击撤回。第 3 夜起，在金区撒对调料，每味额外赚 5 币。','第 13 夜起，部分调料标有 A 或 B，必须在指定面撒。第 19 夜起，有蓝区的订单在蓝区按 F 或点击食材压烤，只能试一次。'],
  ['生意经','双面各 25 分，调味 20 分，控温 20 分，速度 10 分。93 分是 S，78 分起是好评。过热或没压准会扣分。','每日目标奖励夜星和现金，前 30 夜的夜星数决定结局。好评提升好感，达到 4 点成为常客。单菜 5 个 S 级达成精通，两者都有额外收入。'],
  ['摊主备忘','Esc 暂停，H 查看手册，M 静音。切换标签页自动暂停。所有设备和温度都是游戏模拟。','进度自动保存在当前浏览器。每天收摊结算食材和电费，现金最低为零。30 夜结束后可保留设备和菜单继续自由营业。']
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
       <div class="pages">${manual.map(([label],i)=>btn('guide:'+i,'0'+(i+1)+'　'+label,page===i?'chosen':'')).join('')}</div>
       <article><h3>${I(['chip','flip','salt','coin','book'][page],32)} ${title}</h3><p>${a}</p><p>${b}</p></article></div>`;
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
   if(!type){
     popup='';modal.className='';modal.innerHTML='';scene.inert=false;
     lastTime=performance.now();if(!home&&game.phase==='result'&&opt.auto)nextAt=lastTime+3000;
     return
   }
   popup=type;backTo=from;
   Sound.heat(0);scene.inert=true;
   const title={pause:'营业暂停',book:'食堂手册',settings:'游戏设置',shop:'设备升级',build:'街区建设',special:'主推菜品',reset:'重新开档',retry:'重做这份菜？',early:'确认出餐？'}[type];
   let body='';
   if(type==='book')body=handbook();
   if(type==='special')body=specials();
   if(type==='settings')body=settings();
   if(type==='shop'||type==='build')body=shop(type==='build');
   if(type==='pause')body=`<div class="pausemenu">${portrait(0,114)}
      ${btn('close',I('play')+'继续游戏','button gold')}${btn('settings',I('gear')+'游戏设置','button dark')}${btn('book',I('book')+'食堂手册','button dark')}
      ${btn('home',I('save')+'保存并返回标题','button dark')}</div>`;
   if(['reset','retry','early'].includes(type)){
     const words=type==='reset'?'将清除当前经营进度并从第一夜重新开始。':type==='retry'?'更换食材需要 '+(game.q.cost+(game.deal===4?16:0))+' 币。顾客耐心不会重置。':'食材还没煎好或已烧焦，这单无法获得收入。';
     body=`<div class="confirm"><p>${words}</p>${btn('close','取消','button dark')}${btn('yes:'+type,type==='early'?'仍然出餐':'确定','button gold')}</div>`;
   }
   modal.className='veil';modal.innerHTML=`<section class="modal panel modal-${type}" role="dialog" aria-modal="true" aria-label="${title}">
    <div class="modalTop"><h2>${title}</h2>${ico('close','close','关闭 (Esc)')}</div>${body}</section>`;
   save();
 }

 let nextAt=0;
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
   if(name==='food')name=game.q.press>=0?'press':'flip';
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
   if(act==='shop'||act==='build'||act==='special'){if(g.phase==='brief')dialog(act);return}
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
   if(turn&&(act==='flip'||!turn.touching&&(act==='serve'||act==='press')))return;
   if(act==='yes'){
     dialog('');
     if(arg==='retry'){K.retry(g);render();return}
     if(arg==='early'&&K.serve(g)){complete();return}
   }
   if(act==='retry'&&!q.tutor&&q.running){dialog('retry');return}
   if(act==='serve'){
     if(!q.tutor&&q.running&&(q.peak>=100||q.sides.some((x,k)=>x<q.goal[k]*.55))){dialog('early');return}
     if(K.serve(g)){complete();return}
   }
   if(act==='toggle'&&K.toggle(g,i)){Sound.cue('toggle');toastTime=0}
   if(act==='season'&&K.season(g,i)){
     const v=q.season[i];
     if(v){
       A.sprinkle(i);Sound.cue(v.gold?'gold':v.ok?'soft':'miss');
       if(v.gold)hint('金区撒料！'+C.spices[i]+' +5 币');
       if(!v.ok)hint('调味不符，再点一次可以撤回。');
     }else toastTime=0;
     seasonFX();
   }
   if(act==='press'){
     if(K.press(g)){
       if(q.pin===1){Sound.cue('gold');hint('精准压烤！ +8 币');A.spark(720,438,['#fff','#ffc356','#6fdcff'])}
       else {Sound.cue('miss');hint('错过蓝区，下一单再试吧！')}
     }else if(q.pin===0)hint('压烤标记在另一面。');
   }
   if(act==='flip'&&K.flip(g)){
     if(!opt.reduce)turn=startFlip(q);
     Sound.cue('flip');toastTime=0;
   }
   update();save();
 }
 document.addEventListener('pointerdown',Sound.unlock,{once:true});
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
     const map={'1':'toggle:0','2':'toggle:1','3':'toggle:2','4':'toggle:3',q:'season:0',w:'season:1',e:'season:2',r:'season:3',' ':'flip','enter':'serve',f:'press'};
     if(map[k]&&!control(map[k])?.disabled){e.preventDefault();action(map[k])}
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
       if(!turn||turn.touching)K.tick(game,dt);
       if(turn){
         const side=turn.visible,contact=turn.touching;
         if(!turn.step(Math.min(.05,dt),opt.reduce))turn=null;
         if(!turn||turn.visible!==side||turn.touching!==contact)lastPaint=-Infinity;
       }
       if(game.phase==='result')complete();
       else if((game.q.running||toastTime)&&now-lastPaint>33){update();lastPaint=now;if(toastTime<now)toastTime=0}
       if(now-savedAt>1700&&game.q.running)save();
     }else if(game.phase==='result'&&nextAt&&now>nextAt)action('next');
   }
   A.paint(now,home,game?.q,!popup&&!home&&game.phase==='cook',opt.reduce,game?.decor.map(x=>x===1));
   requestAnimationFrame(run);
 }
 render();requestAnimationFrame(run);
})();
