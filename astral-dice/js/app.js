'use strict';
(()=>{
  const A=Star,{PI,cores,worlds,world,tiles,forms,mods,actions,relics,relic,svg,clamp,atk,armor,max,critical,level,navCost,repairs}=A;
  const $=sel=>document.querySelector(sel),$$=sel=>[...document.querySelectorAll(sel)];
  const game=$('#game'),el=$('#space'),scene=new A.Scene(el),overlay=$('#overlay'),tip=$('#tooltip'),die=$('#die');
  const key='astral-dice.game.1';
  const saveKey='astral-dice.preferences';
  let s,prefs={fast:false,sound:true},modal='',busy=false,bad=false,selected=0,ctx,pending=null,flashMsg='',noticeTimer,awake=0;
  const btn=(doit,text,cls='',disabled=false,title='')=>`<button data-do="${doit}" class="${cls}" ${disabled?'disabled':''} ${title?'aria-label="'+title+'" title="'+title+'"':''}>${text}</button>`;
  const sq=(doit,ic,title)=>btn(doit,svg(ic,20),'square',false,title);
  const fmt=n=>String(n).padStart(2,'0');
  const time=()=>Math.floor(s.seconds/3600)+' 时 '+fmt(Math.floor(s.seconds/60)%60)+' 分';
  const icon=(id,sz,col)=>`<span style="display:inline-flex;color:${col}">${svg(id,sz)}</span>`;
  const arrow=svg('arrow',15);
  const colors={blue:'#82aaff',green:'#73e4b0',cyan:'#6ee4ff',red:'#ff8594',gold:'#ffd06e'};
  function gem(id,small=false){
    const r=relic(id),ic=['crit','nav','bolt','rail','fire','atk','armor','echo','burst','heal','retry','guard','hp','relic','armor','pack','bolt','pulse','disrupt','echo','dice','orbit','money','map','lock','dice','burst','forge'][r.i];
    return `<span class="gem" style="--c:${colors[r.color]}">${svg(ic,small?19:24)}</span>`;
  }
  function notice(msg,ms=2300){
    const el=$('#toast');clearTimeout(noticeTimer);el.textContent=msg;
    noticeTimer=setTimeout(()=>el.textContent='',ms);
  }
  function effect(id){
    if(!prefs.sound||!window.AudioContext)return;
    try{
      ctx??=new AudioContext();if(ctx.state==='suspended')ctx.resume().catch(()=>{});
      const [start,end,dur,gain,type]=({
        tap:[510,280,.055,.043,'sine'],move:[620,930,.056,.034,'sine'],roll:[1620,92,.065,.046,'triangle'],
        shot:[610,47,.23,.052,'sawtooth'],beam:[1320,62,.34,.058,'triangle'],block:[195,320,.19,.06,'sine'],
        hit:[136,26,.26,.135,'triangle'],jump:[98,1250,.55,.056,'sine'],death:[227,27,.77,.076,'triangle'],
        win:[385,1370,.47,.053,'sine']
      })[id];
      const osc=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;
      osc.type=type;osc.frequency.setValueAtTime(start,t);osc.frequency.exponentialRampToValueAtTime(end,t+dur);
      g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
      osc.connect(g).connect(ctx.destination);osc.start();osc.stop(t+dur);
    }catch{}
  }
  // Validate all strings and array fields a save can feed into the interface.
  function validate(o){
    const ok=v=>{if(!v)throw Error('Invalid game save')};
    const walk=(v,depth=0)=>{
      ok(depth<8);
      if(typeof v==='string')ok(v.length<1024&&!/[<>&"'`]/.test(v));
      else if(v&&typeof v==='object')for(let k of Object.keys(v)){ok(/^[a-z0-9]+$/i.test(k));walk(v[k],depth+1)}
    };
    walk(o);
    ok(o.ver===1&&['battle','choice','cleared','home','win','intro','dead','board'].includes(o.phase));
    for(const k of ['loop','rng','ch','deaths','runs','gun','armor','hull','hp','nav','packs','pos','coins','steps','last','echo','turns','rolls','kills','bosses','seconds'])ok(Number.isSafeInteger(o[k])&&o[k]>=0);
    o.bestiary??=Array(48).fill(0);
    ok(Array.isArray(o.bestiary)&&o.bestiary.length===48&&o.bestiary.every(n=>Number.isInteger(n)&&n>=0));
    if(o.core===undefined)o.core=-1;
    ok(Number.isInteger(o.core)&&o.core>=-1&&o.core<Math.min(12,o.bosses));
    if(o.jumps)for(const [from,to] of Object.entries(o.jumps))ok(Number.isInteger(+from)&&+from>0&&+from<38&&Number.isInteger(to)&&to>0&&to<38&&to!==+from&&o.board[from]===(to>+from?'up':'down'));
    ok(o.board.every((k,n)=>!['up','down'].includes(k)||Number.isInteger(A.jumps(o)[n])));
    ok(o.loop>0&&worlds[o.ch]&&forms[o.hull]&&o.pos<=38&&Number.isFinite(o.bio)&&o.bio>=0);
    for(const k of ['gear','archive','skills','log','events','board'])ok(Array.isArray(o[k]));
    for(const k of ['alt','routes','cleared','used'])ok(o[k]&&typeof o[k]==='object');
    ok(o.gear.every(relic)&&o.archive.every(relic)&&o.board.length===39&&o.board.every(t=>Object.hasOwn(tiles,t)));
    ok(o.log.every(z=>typeof z==='string')&&o.skills.every(i=>Number.isInteger(i)&&mods[i]));
    ok([11,12,13,27,28,29].every(i=>Object.hasOwn(tiles,o.alt[i])));
    if(o.phase==='battle'){
      const b=o.battle;ok(b&&Number.isInteger(b.variant)&&b.variant>=0&&b.variant<3&&typeof b.pattern==='string'&&/^[amhsgdlec]+$/.test(b.pattern)&&Number.isInteger(b.index)&&b.hp>0&&b.max>0);
      ok(A.intent(o).name&&A.skill(o,0).value>0);
    }
    if(o.phase==='choice')ok(o.choice&&Array.isArray(o.choice.options)&&o.choice.options.length&&o.choice.options.every(c=>c&&typeof c.title==='string'&&typeof c.act==='string'&&(c.act!=='relic'||relic(c.value))));
    ok(!(o.phase==='board'&&o.pos===38));
    return o;
  }
  function save(manual=false){
    if(bad&&!manual)return;
    try{
      localStorage.setItem(key,JSON.stringify(s));localStorage.setItem(saveKey,JSON.stringify(prefs));bad=false;
      if(manual)notice('冒险进度已保存');
    }catch{bad=true;notice('本机存储不可用，请在设置中导出存档',4200)}
  }
  function download(){
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([JSON.stringify(s)],{type:'application/json'}));a.download='星骰归途-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2500);
  }
  try{
    const str=localStorage.getItem(key),p=localStorage.getItem(saveKey);
    if(str)s=validate(JSON.parse(str));if(p){const q=JSON.parse(p);prefs.fast=!!q.fast;prefs.sound=q.sound!==false}
  }catch{bad=true;notice('未能读取旧存档。已暂停自动覆盖，请导入存档或手动保存。',5500)}
  s??=A.fresh();
  $('#import').onchange=async e=>{
    const f=e.target.files[0];if(!f)return;
    e.target.value='';
    try{
      if(f.size>400000)throw Error();
      pending=validate(JSON.parse(await f.text()));
      confirmDialog('load','导入存档','第 '+pending.loop+' 周目 · '+world(pending).name+' · '+pending.pos+' 号格');
    }catch{notice('存档无效，当前进度不受影响')}
  };
  function paint(){
    for(const e of $$('canvas[data-ship]')){
      const [k,i,id]=e.dataset.ship.split('-'),c=e.getContext('2d');
      c.clearRect(0,0,e.width,e.height);
      A.actor(c,e.width*(k==='hero'?.54:.5),e.height*.52,e.height*1.04,k,+i,+id,.14);
    }
    for(const e of $$('canvas[data-planet]')){
      const c=e.getContext('2d'),i=Number(e.dataset.planet);
      c.clearRect(0,0,e.width,e.height);A.planet(c,i,e.width*.5,e.height*.5,e.height*.41);
    }
  }
  const thumb=(k='hero',i=s.hull,id=s.ch)=>`<canvas data-ship="${k}-${i}-${id}" width="300" height="193"></canvas>`;
  const glob=i=>`<canvas class="planet" data-planet="${i}" width="340" height="200"></canvas>`;
  const bar=(v,n,kind='')=>`<div class="bar ${kind} ${v<n*.3?'low':''}"><i style="--n:${100*clamp(v/n,0,1)}%"></i></div>`;
  const hp=()=>`<div class="hull"><div class="meta"><span>${icon('hp',16,'#66e3b0')} 生命值</span><span><b>${s.hp}</b> / ${max(s)}</span></div>${bar(s.hp,max(s))}</div>`;
  function header(){
    $('#nav').innerHTML=[['atlas','orbit','星图'],['ship','relic','角色'],['book','book','图鉴'],['help','help','指南']].map(([cmd,ic,text])=>btn(cmd,svg(ic,19)+'<span>'+text+'</span>',cmd==='atlas'?'active':'',false,text)).join('');
    $('#top').innerHTML=btn('stats',icon('money',21,'#ffd170')+s.coins+'<small>星砂</small>','kv gold')+btn('stats',icon('retry',18,'#88caff')+s.loop+'<small>周目</small>','kv')+'<i class="sep"></i>'+sq('sound',prefs.sound?'sound':'mute','操作音效')+sq('settings','settings','设置与存档');
  }
  function profile(){
    return `<div class="profile">
      ${btn('ship',`<div><h2>${forms[s.hull].name}</h2><span class="level">Lv.${level(s)}</span><small>${forms[s.hull].type}</small></div>${thumb()}`,'shipBanner')}
      ${hp()}
      <div class="status">${[['atk','攻击',atk(s),'#ffa079'],['armor','护甲',armor(s),'#76c9ff'],['crit','暴击',Math.round(critical(s)*100)+'%','#ffda86']].map(([k,t,v,col])=>`<div class="stat">${icon(k,16,col)}${t}<b>${v}</b></div>`).join('')}</div>
    </div>`;
  }
  function cargo(){
    const r=s.gear;
    const last=r.length>5;
    return `<div class="hold"><div class="between"><h3>冒险遗物 <small>${r.length}</small></h3>${btn('ship',(s.core>=0?cores[s.core].name:'查看角色')+' '+arrow,'link')}</div>
    <div class="cargo">${Array.from({length:5},(_,i)=>i===4&&last?btn('ship','+'+(r.length-4),'gem more'):i<r.length?btn('gear:'+r[i],gem(r[i]),'held',false,relic(r[i]).name):btn('ship',svg('plus',15),'gem empty',false,'查看遗物')).join('')}</div></div>`;
  }
  const kit=()=>btn('use',icon('pack',17,'#79ebba')+'急救包 <b>×'+s.packs+'</b>','action',s.hp>=max(s)||!s.packs,'恢复 '+repairs(s)+' 生命，不消耗回合 · Q');
  function controls(){
    const w=world(s),combat=s.phase==='battle';
    let msg=s.log.slice(0,3);
    const info=btn('stats',svg('log',16)+'冒险记录','link');
    let out=`<div class="orders"><div class="between">${info}${btn('weather',w.weather+svg('downArrow',13),'link ice')}</div>
      <p>${msg[0]||''}</p>${msg.length>1?'<div class="short">'+msg.slice(1).join('<br>')+'</div>':''}</div>`;
    if(combat){
      const b=s.battle;
      out=`<div class="orders"><div class="between">${btn('stats',svg('log',16)+'战斗记录','link')}${btn('weather',w.weather+svg('downArrow',13),'link ice')}</div>
      <p>${msg[0]}</p><div class="short">${A.ground(s).name} · ${A.ground(s).effect}<br>${b.boss?w.trait:w.effect}</div></div>
      <div class="ops fighting"><div class="tools">${kit()}${btn('enemy',svg('crit',17)+'敌情','action')}</div></div>`;
    }else{
      out+=`<div class="ops"><div class="tools">${kit()}${btn('calibrate',icon('crit',17,'#74dcff')+'校准 <b>×'+s.nav+'</b>','action',false,'指定前进点数 · C')}</div>
      ${btn('roll','<img src="assets/mark.svg" alt="">掷骰前进 <kbd>空格</kbd>','prime roll')}
      <div class="meta"><span>${s.last?'上次点数 <b>'+s.last+'</b>':'随机前进 1 – 6 格'}</span><span>本章第 ${s.runs+1} 次挑战</span></div></div>`;
    }
    const target=btn('weather',thumb('boss',0)+`<div><small>本章首领　/　38</small><b>${w.boss}</b></div>`+arrow,'target');
    $('#console').innerHTML=profile()+cargo()+out.replace('<div class="ops">',target+'<div class="ops">');
  }
  function labels(){
    const w=world(s),combat=s.phase==='battle',fin=['win','home'].includes(s.phase);
    $('#where').innerHTML=combat||fin?'':`<div><div class="eyebrow">CH.${fmt(s.ch+1)}　${w.en}</div>
      <div class="title"><h1>${w.name}</h1><i></i><span>${w.area}</span></div></div>${btn('atlas',svg('nav',16)+'进度 <strong>'+fmt(s.pos)+' / 38</strong>','way')}`;
    $('#legend').innerHTML=combat||fin?'':['fight','elite','heal','shop','chest','event','relic','up','down'].map(k=>btn('info:'+k,icon(k,15,'#'+tiles[k][1])+({fight:'战斗',elite:'精英',heal:'治疗',shop:'交易',chest:'补给',event:'事件',relic:'遗物',up:'天梯',down:'回退'})[k])).join('');
    $('#battle').hidden=!combat;
    game.classList.toggle('combat',combat);
    if(combat)battlePanel();
  }

  function battlePanel(){
    const b=s.battle,m=A.intent(s),w=world(s),note=m.note?' · '+m.note:'';
    const tags=[b.shield?'护盾 '+b.shield:'',b.burn?'灼烧 '+b.burn:'',b.angry?'阶段 II':'',b.charged?'蓄力中':''].filter(Boolean);
    const me=[b.broken?'破甲 '+b.broken:'',b.corrode?'腐蚀 '+b.corrode:''].filter(Boolean);
    const energy=Array.from({length:6},(_,i)=>'<i class="'+(i<b.energy?'lit':'')+'"></i>').join('');
    $('#battle').innerHTML=`<div class="duelhead"><div class="side">
      <div class="between"><h3>${forms[s.hull].name}</h3><small>${s.hp} / ${max(s)}</small></div>${bar(s.hp,max(s))}
      <div class="conditions">${me.join('　')}</div></div>
      <div class="round"><small>${b.boss?(s.ch===11?'隐藏首领':'首领战'):b.heavy?'精英战':A.ground(s).name}</small><b>回合 ${fmt(b.turn)}</b></div>
      <button class="side opponent" data-do="enemy"><div class="between"><h3>${b.name}</h3><small>${b.hp} / ${b.max}</small></div>${bar(b.hp,b.max,'enemy')}
      <div class="conditions">${tags.join('　')}</div></button></div>
      <div class="telegraph">${btn('enemy',icon(m.dmg?'atk':'armor',18,m.dmg?'#ff7e86':'#91caff')+'敌方意图　<b>'+m.name+'</b>'+(m.dmg?' <em>−'+m.dmg+'</em>':'')+note,'intent')}</div>
      <div class="command">
      <div class="powerrow"><span>${icon('bolt',16,'#5ee8ff')}能量 <b>${b.energy}/6</b></span><div class="charge">${energy}</div><span>${icon('burst',16,'#ffd883')}共鸣 <b>${s.echo}/8</b></span>
      ${btn('weather',w.weather+svg('help',15),'link')}</div>
      <div class="skills">${actions.map((name,i)=>{
        const a=A.skill(s,i),price=a.cost?'−'+a.cost:'',cl=['#8bdfff','#63ecce','#c5a4ff','#ff9a64','#98baff','#ffcf6d'][i];
        return btn('act:'+i,`<div class="between">${icon(['atk','armor','rail','fire','disrupt','burst'][i],21,cl)}<small>${i===4&&b.cd?'冷却 '+b.cd:price?price+' 能量':i===5?'共鸣':'免费'}</small><kbd>${i+1}</kbd></div><strong>${name}${a.plus?'+':''}</strong>
          <div class="effect"><b>${a.value}</b> ${i===1?'抵挡':'伤害'}</div><small>${a.desc}</small>`,'skill s'+i,a.disabled);
      }).join('')}</div>
      <div class="feedback">${flashMsg||'地形 · '+A.ground(s).name+'　'+A.ground(s).effect}</div></div>`;
  }
  function dialog(title,body,cls='',closable=true,eyebrow=''){
    tip.hidden=true;modal=closable?'menu':'event';overlay.hidden=false;
    overlay.innerHTML=`<article class="dialog ${cls}" role="dialog" aria-modal="true" aria-label="${title}"><div class="dialogTop"><div>${eyebrow?'<div class="eyebrow">'+eyebrow+'</div>':''}<h2>${title}</h2></div>${closable?sq('close','close','返回 · Esc'):''}</div><div class="body">${body}</div></article>`;
    paint();overlay.querySelector('.body').scrollTop=0;
  }
  const option=(cmd,ic,title,desc,disabled=false,last=arrow)=>btn(cmd,ic+`<div><h3>${title}</h3><p>${desc}</p></div>${last}`,'option',disabled);
  const token=(k,col='#87dcff')=>`<span class="gem" style="--c:${col}">${svg(k,24)}</span>`;
  const wide=(cmd,txt,ic='arrow')=>btn(cmd,txt+svg(ic),'prime wide');
  function showChoice(){
    const c=s.choice;
    let cards=c.options.map((o,i)=>{
      const k=({heal:'heal',mod:'forge',nav:'crit',fall:'down',brake:'crit',pack:'pack',money:'money',duel:'elite',rescue:'hp',draft:'relic',risk:'bolt',route:o.value?'fight':'heal',go:'arrow',mine:'bet',jump:'up'})[o.act]||o.act;
      const ic=o.act==='relic'?gem(o.value):token(k,tiles[k]?'#'+tiles[k][1]:o.act==='money'?'#ffcf6a':'#87dcff');
      const ok=A.can(s,o);
      const last=o.sold?'已购':o.cost?icon('money',15,'#ffcf67')+' '+o.cost:ok?'<kbd>'+(i+1)+'</kbd>':o.act==='heal'||o.act==='pack'||o.act==='nav'?'已满':'不足';
      let desc=o.desc;
      if(o.act==='route')desc+='<br>'+[1,2,3].map(z=>preview(s.pos+z,i)).join(' → ');
      return option('choose:'+i,ic,o.title,desc,!ok,`<span class="price">${last}</span>`);
    }).join('');
    dialog(c.title,`<p class="story">${c.desc}</p><div class="rows">${cards}</div>
      <div class="between foot"><span>${icon('hp',16,'#63ecaa')} ${s.hp}/${max(s)}</span><span>${icon('pack',16,'#63ecaa')} ${s.packs}</span><span>${icon('crit',16,'#6acfff')} ${s.nav}</span><span>${icon('money',16,'#ffcf67')} ${s.coins}</span>${btn('ship',svg('relic',15)+'角色','link')}</div>`,'choices',false,world(s).name+'　/　格子 '+fmt(s.pos));
  }
  function statusDialog(){
    const w=world(s);
    if(s.phase==='choice')return showChoice();
    if(s.phase==='dead')return dialog('星火重燃 · 第 '+s.runs+' 次重生',`<p class="story">岚在第 ${fmt(s.pos)} 格倒下了。败因是${s.cause}。已通关的章节保留，岚将在${w.name}起点满血复活。本次遗物和战技强化清空。</p>
      <div class="callout">本章累积适应　生命 +${s.runs*14}　基础攻击 +${Math.round(s.runs*1.65)}</div>
      <h3>再选择一项永久强化</h3><div class="rows">${A.boostOptions(s).map(([title,text,k],i)=>option('revive:'+i,token(k),title,text)).join('')}</div>
      <p class="fine">保留一半星砂和 12 重生补贴，合计最多 120。可在起点的「角色」切换已解锁形态。</p>`,'lost',false,world(s).name+'　/　REBIRTH');
    if(s.phase==='cleared'||s.phase==='intro'){
      const win=s.phase==='cleared';
      const title=win?(s.ch===10?'隐藏航线 · 冥王星':s.ch===11?'曲速引擎已取得':'已击败 '+w.boss):w.name+' · '+w.area;
      return dialog(title,`<div class="storyArt">${glob(win&&s.ch===10?11:s.ch)}</div><p class="story">${win?w.outro:w.intro}</p>
        <div class="callout">${win?'获得核心 · '+cores[s.ch].name+'　'+cores[s.ch].text:w.weather+'　'+w.effect}</div>
        ${win&&s.ch<11?'<p class="fine">下一章自动装备新核心，可在起点通过「角色」切换。当前遗物和战技强化仅在本章生效。</p>':''}
        ${wide('next',win?(s.ch===11?'接入曲速引擎':'前往'+worlds[s.ch+1].name):'开始冒险')}`,'narrative',false,(win?'章节完成':'新章开启')+'　/　'+w.en);
    }
    if(s.phase==='home'||s.phase==='win'){
      const end=s.phase==='win';
      return dialog(end?'欢迎回家，岚':'最后一次跃迁',`<div class="storyArt">${glob(12)}</div><p class="story">${end?'海面上天刚亮。窗台的小电台响了一下，接着，一个和记忆里一模一样的声音说，「晚饭还热着。」你摘下头盔。时钟终于向前走了一秒。':'冥王星在身后消失。曲速引擎里，十二盏星灯依次点亮。一条蓝色的线从银河尽头延伸到你脚下。'}</p>
        <div class="callout">第 ${s.loop} 周目　·　${s.kills} 次胜利　·　${s.deaths} 次重生　·　${time()}</div>
        ${end?`<p class="fine">下个周目保留永久属性、形态与图鉴，怪兽强度继续提升。进度已自动保存。</p>
        <div class="row wrap">${btn('stats','查看记录','action')+btn('export','导出存档','minor')}${btn('newloop','进入第 '+(s.loop+1)+' 周目 '+arrow,'prime')}<a class="minor" href="${lobby()}">游戏大厅</a></div>`:wide('next','启动曲速 · 返回地球','burst')}`,'narrative',false,end?'END　/　EARTH':'WARP DRIVE　/　ONLINE');
    }
    modal='';overlay.hidden=true;overlay.innerHTML='';
  }
  function render(){
    tip.hidden=true;header();labels();controls();scene.refresh(s);paint();statusDialog();
  }
  const lobby=()=>location.protocol==='file:'?'https://lixiang90.github.io/games/':'../';
  function atlas(){
    const reveal=s.ch===11||s.phase==='cleared'&&s.ch===10||s.loop>1;
    dialog('太阳系星图',`<canvas id="atlas"></canvas><div class="row wrap starlist">${worlds.slice(0,reveal?12:11).map((w,i)=>btn('system:'+i,fmt(i+1)+' '+w.name,'minor '+(i===selected?'on':''))).join('')}</div>
      <div class="callout"><h3>${worlds[selected].area}　·　${worlds[selected].boss}</h3><p>${worlds[selected].effect} ${selected===s.ch?world(s).intro:''}</p></div>`,'big',true,'SOLAR SYSTEM　/　第 '+s.loop+' 周目');
    A.atlas($('#atlas'),s);
  }
  function shipMenu(){
    const swap=s.pos===0&&s.phase==='board';
    const list=forms.map((v,i)=>{
      const open=A.hullOK(s,i);
      return option('hull:'+i,thumb('hero',i),v.name+' · '+v.type,open?v.desc:i===1?'首次战败或通过土卫六后解锁。':'通过海王星后解锁。',!(swap&&open)&&i!==s.hull,i===s.hull?svg('check'):!open?svg('lock'):swap?arrow:'');
    }).join('');
    const coreList=cores.slice(0,Math.min(12,s.bosses)).map(core=>option('core:'+core.i,token(core.icon,worlds[core.i].color),core.name+' · '+worlds[core.i].name,core.text,!swap&&s.core!==core.i,s.core===core.i?svg('check'):swap?arrow:'')).join('');
    const items=s.gear.map(id=>`<div class="record">${gem(id,true)}<div><h3>${relic(id).name}${s.used[id]?' · 已触发':''}</h3><p>${relic(id).desc}</p></div></div>`).join('');
    dialog('形态与星核',`<p>${swap?'现在可以切换已解锁的形态。':'只在每章起点可以切换形态。'}本章适应增加 ${s.runs*14} 生命和约 ${Math.round(1.65*s.runs)} 攻击。</p>
      <div class="rows hangar">${list}</div><div class="callout">永久强化　生命 +${s.bio*6}　攻击 +${s.gun}　护甲 +${s.armor}</div>
      <h3>首领核心</h3><p>击败首领后永久解锁。出发前可选用一个核心。</p><div class="rows">${coreList||'<small>尚未解锁</small>'}</div>
      <h3>战技强化</h3><p>${s.skills.map(i=>mods[i]).join('　·　')||'抵达工坊或打开补给箱后可强化战技。'}</p><h3>已装备遗物</h3>${items||'<p>战斗胜利或发现遗迹，可获得本次冒险的遗物。</p>'}`,'large');
  }
  function book(){
    dialog('遗物图鉴',`<div class="row">${btn('bestiary','怪兽图鉴','minor')+btn('relicBook','遗物图鉴','minor on')}</div><p>已发现 ${s.archive.length} / ${relics.length} 件。遗物效果持续到本章胜利或战败。</p>
      <div class="catalog">${relics.map(r=>`<div class="record ${s.archive.includes(r.id)?'':'dim'}">${gem(r.id)}<div><h3>${r.name} ${s.archive.includes(r.id)?icon('check',14,'#60e9bf'):''}</h3><p>${r.desc}</p></div></div>`).join('')}</div>`,'big');
  }

  function bestiary(){
    const last=s.loop>1?11:s.ch;
    const cards=worlds.slice(0,last+1).reverse().map(w=>{
      const rows=[...w.foes,w.boss].map((name,i)=>{
        const count=s.bestiary[4*w.i+i],boss=i===3;
        const moves=pat=>[...pat].slice(0,3).map(k=>A.moves[k][0]).join(' → ');
        return `<div class="record">${thumb(boss?'boss':'enemy',boss?0:i,w.i)}
        <div><h3>${boss?'首领 · ':''}${name} ${count?icon('check',15,'#6beaba'):''}</h3>
        <p>击败 ${count} 次${boss?'　'+w.title:''}</p>
        <p>${boss?w.trait:'开场　'+moves(A.pattern(w.i,i))+'<br>精英　'+moves(A.pattern(w.i,i,true))}</p></div></div>`;
      }).join('');
      return `<h3>${fmt(w.i+1)}　${w.name} · ${w.area}</h3><div class="catalog">${rows}</div>`;
    }).join('');
    dialog('怪兽图鉴',`<div class="row">${btn('bestiary','怪兽图鉴','minor on')+btn('relicBook','遗物图鉴','minor')}</div>
      <p>已战胜 ${s.bestiary.filter(n=>n>0).length} / ${(last+1)*4} 种已探索地区的怪兽。巢主使用精英招式，重生后保留记录。</p>${cards}`,'big');
  }
  function preview(n,alt=0){
    const k=A.tile(s,n,alt);
    if(k==='boss')return world(s).boss;
    if(['fight','elite','guard'].includes(k))return (k==='fight'?'':k==='elite'?'精英·':'巢主·')+world(s).foes[A.species(s,n,alt)];
    return tiles[k][0];
  }
  function info(k,n,alt=0){
    const fight=n!==undefined&&['fight','elite','guard','boss'].includes(k);
    const ground=fight?A.ground(s,n,alt):null;
    const sight=fight?`<div class="record">${thumb(k==='boss'?'boss':'enemy',A.species(s,n,alt))}<div><h3>${preview(n,alt)}</h3><p>${ground.name} · ${ground.effect}</p></div></div>`:'';
    let at=n!==undefined?'格子 '+fmt(n)+'　/　':'';
    const jumpTo=A.jumps(s)[n]?'<div class="callout">引力通道　'+n+' → '+A.jumps(s)[n]+'</div>':'';
    dialog(tiles[k][0],`<div class="record">${token(k,'#'+tiles[k][1])}<p>${tiles[k][2]}</p></div>${jumpTo}${sight}${k==='boss'?'<h3>'+world(s).boss+'</h3><p>'+world(s).trait+'</p>':''}
    ${n>s.pos&&n<=s.pos+6?btn('calibrate','校准前进 '+(n-s.pos)+' 格','action'):''}${btn('close','返回路线','action')}`,'',true,at+world(s).name);
  }
  function calibrate(){
    const need=navCost(s);
    dialog('定点校准',`<p>指定骰子点数，每次消耗 ${need} 次校准，当前剩余 ${s.nav} 次。经过分岔会先选路，巢主与首领会拦住你。</p><div class="rows">
      ${Array.from({length:6},(_,j)=>{
        let i=j+1,n=Math.min(38,s.pos+i);
        if(s.pos<18&&!s.cleared[18])n=Math.min(n,18);
        const k=A.tile(s,n),fork=A.forkId(n),multi=fork&&s.routes[fork]===undefined;
        return option('fix:'+i,`<span class="pips">${pip(i)}</span>`,i+' 点　·　'+fmt(n)+' 号',preview(n,A.branch(s,n))+(multi?' / '+preview(n,1):''),s.nav<need,icon(k,22,'#'+tiles[k][1]));
      }).join('')}</div>${btn('close','取消','action')}`,'calibration');
  }
  function stats(){
    dialog('冒险记录',`<div class="record">${thumb()}<div><h3>第 ${s.loop} 周目 · ${world(s).area}</h3><p>累计冒险 ${time()}</p></div></div>
      <div class="callout">掷骰 ${s.rolls} 次　胜利 ${s.kills} 次　回合 ${s.turns}　重生 ${s.deaths} 次　首领 ${s.bosses}</div>
      <h3>最近消息</h3><div class="history">${s.log.map(m=>'<p>'+m+'</p>').join('')}</div>`);
  }
  function help(){
    dialog('冒险指南',`<p class="story">你是星行者岚，能在星球间飞行、踏浪和挥出流星拳。从土卫六出发，击败每一片大陆与海洋上的怪兽首领，追踪地球的信标。</p>
      <h3>掷骰与路线</h3><p>空格投骰，每次前进 1 至 6 格。点击格子可查看事件，按 C 使用校准精准落子。经过分岔口时先选择路线，继续走完余下点数。第 18 格首次经过要击败巢主，第 38 格无需正好落点。</p>
      <div class="helpgrid">${Object.entries(tiles).filter(([k])=>!['base','salvage'].includes(k)).map(([k,v])=>`<div class="record">${token(k,'#'+v[1])}<div><h3>${v[0]}</h3><p>${v[2]}</p></div></div>`).join('')}</div>
      <h3>地形影响战斗</h3><p>岛屿、岩地和雪原上，每场第一次流星拳额外获得 1 能量。海面、云海和流沙中，精准防御额外获得 1 共鸣。点击怪兽格可查看对手与地形。</p><h3>看懂对手，再行动</h3><p>每回合先手一次，随后敌人执行预告。键盘 1 至 6 使用战技。流星拳和防御充能，能量上限为 6。防御挡住全部伤害就会精准反击，还能解除腐蚀和破甲。暴击造成 1.6 倍伤害。破空斩可穿透敌盾，烈焰掌会持续灼烧，时空锁能让本回合敌人停止行动，下一回合仍将执行原有意图。</p>
      <p>共鸣随行动累积，满 8 点可发动终结技。战后共鸣保留，能量重置。敌人在第 16 回合起逐步增伤。Q 使用急救包，不消耗回合。首领半血后进入第二阶段。</p>
      <h3>重生与成长</h3><p>每次战败会回到当前章节的起点，获得本章适应与一项永久强化，保留部分星砂。先前通关的章节保持完成。战技强化和遗物需要重新收集。击败每章首领后获得永久核心，起点可在角色切换形态和已获得的核心。过关后保留最多 110 星砂。当前进度在本机自动保存。</p>
      ${wide('close','明白了','check')}`,'large');
  }
  function settings(){
    dialog('设置与存档',`<div class="between"><h3>操作音效</h3>${btn('audio',prefs.sound?'开启':'关闭','minor')}</div>
      <div class="between"><h3>快速动画</h3>${btn('fast',prefs.fast?'开启':'关闭','minor')}</div>
      <div class="between"><h3>游戏全屏</h3>${btn('full',svg('expand',16)+'切换','minor')}</div>
      <hr><h3>冒险存档</h3><p>每次操作自动保存。关闭网页再打开会回到当前回合。不同设备和浏览器可用 JSON 转移存档。</p>
      <div class="row wrap">${btn('save',svg('save',16)+'保存','action')+btn('export',svg('download',16)+'导出','action')+btn('import',svg('upload',16)+'导入','action')}</div>
      <div class="row wrap">${btn('help','冒险指南','minor')}${btn('stats','冒险记录','minor')}<a href="${lobby()}" class="minor">游戏大厅</a></div>
      <hr>${btn('new','清空进度并重新开始','danger')}`);
  }
  function confirmDialog(cmd,title,text){
    dialog(title,`<p>${text}</p><p>确认后将替换当前进度，可先导出备份。</p><div class="row wrap">${btn('close','取消','action')+btn('export','导出备份','action')+btn('confirm:'+cmd,'确认','danger')}</div>`);
  }
  const pip=n=>Array.from({length:9},(_,i)=>'<i class="'+(['','4','08','048','0268','02468','023568'][n].includes(''+i)?'dot':'')+'"></i>').join('');
  const rotations=[[0,0],[-90,0],[0,-90],[0,90],[90,0],[180,0]];
  die.innerHTML=rotations.map((u,i)=>`<div class="face f${i}">${pip(i+1)}</div>`).join('');
  const pause=ms=>new Promise(r=>setTimeout(r,ms));
  const speed=()=>(prefs.fast||matchMedia('(prefers-reduced-motion: reduce)').matches) ? .31 : 1;
  function animate(ms,fn){
    return new Promise((resolve,reject)=>{
      const start=performance.now();
      function tick(t){let v=clamp((t-start)/ms,0,1);try{fn(v)}catch(e){reject(e);return}if(v<1)requestAnimationFrame(tick);else resolve()}
      requestAnimationFrame(tick);
    });
  }
  async function rolling(n){
    const el=$('#rolling');el.hidden=false;el.querySelector('strong').textContent='';
    const [x,y]=rotations[n-1],d=620*speed();
    effect('roll');let clicks=0;
    await animate(d,t=>{
      const f=1-(1-t)**2.8;
      if(t>clicks*.23){clicks++;effect('roll')}
      die.style.transform=`translateY(${-Math.sin(PI*t)*52}px) rotateX(${(720+x)*f}deg) rotateY(${(720+y)*f}deg)`;
    });
    el.querySelector('strong').textContent='掷出 '+n+' 点';effect('move');await pause(315*speed());el.hidden=true;
  }
  async function travel(old,result){
    if(!result)return;
    if(result.dice)await rolling(result.dice);
    let from=old;
    for(const move of result.trail){
      const a=scene.point(from),b=scene.nodes.b[move.n]&&A.branch(s,move.n)?scene.nodes.b[move.n]:scene.nodes.a[move.n];
      const rise=scene.r*(move.jump?1.9:.62);
      effect(move.jump?'jump':'move');
      await animate((move.jump?540:160)*speed(),v=>{
        scene.motion={x:a.x+(b.x-a.x)*v,y:a.y+(b.y-a.y)*v-Math.sin(PI*v)*rise};
      });
      from=move.n;
    }
    scene.motion=null;
    if(result.note)notice(result.note);
  }
  async function execute(cmd){
    if(busy)return;
    const [k,q]=cmd.split(':'),v=Number(q),old=s.pos;
    if(!k)return;
    if(k==='close'){statusDialog();return}
    effect('tap');
    switch(k){
      case 'atlas':selected=s.ch;atlas();return;
      case 'system':selected=v;atlas();return;
      case 'gear':case 'ship':shipMenu();return;
      case 'core':A.setCore(s,v);save();render();return;
      case 'hull':A.outfit(s,v);save();render();return;
      case 'help':help();return;
      case 'book':case 'bestiary':bestiary();return;
      case 'relicBook':book();return;
      case 'settings':settings();return;
      case 'stats':stats();return;
      case 'weather':dialog(world(s).weather,`<p>${world(s).effect}</p><h3>首领 · ${world(s).boss}</h3><p>${world(s).trait}</p>${wide('close','继续冒险')}`);return;
      case 'enemy':{
        const b=s.battle,m=A.intent(s);
        dialog(b.name,`<div class="record">${thumb(b.boss?'boss':'enemy',b.variant)}<p>${b.boss?world(s).trait:'当地怪兽会按固定顺序使用招式。'}</p></div><h3>${A.ground(s).name}</h3><p>${A.ground(s).effect}</p><h3>当前与后续 2 次行动</h3><p>${[0,1,2].map(i=>A.moves[b.pattern[(b.index+i)%b.pattern.length]][0]).join('　→　')}</p><div class="callout">${m.name}　预计伤害 ${m.dmg}　${m.note}</div><p>预计伤害已扣除当前护甲与减伤，不含腐蚀或环境伤害。首领进入第二阶段会切换行动顺序。</p>${wide('close','返回战斗')}`);return;
      }
      case 'info':info(q);return;
      case 'sound':case 'audio':prefs.sound=!prefs.sound;header();if(k==='audio')settings();save();return;
      case 'fast':prefs.fast=!prefs.fast;settings();save();return;
      case 'full':try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{notice('可使用浏览器全屏功能')}return;
      case 'save':save(true);return;
      case 'export':download();return;
      case 'import':$('#import').click();return;
      case 'new':confirmDialog('new','重新开始','将从第一周目的土卫六开始，移除所有强化和遗物记录。');return;
      case 'newloop':confirmDialog('loop','进入新周目','回到土卫六，保留永久强化和遗物图鉴，敌人强度继续提高。');return;
      case 'confirm':if(q==='loop')A.next(s);else s=q==='load'?pending:A.fresh();pending=null;bad=false;flashMsg='';save();render();return;
      case 'calibrate':calibrate();return;
      case 'use':{
        const n=A.use(s);if(n){notice('生命恢复 +'+n);save();render()}return;
      }
    }
    busy=true;game.classList.add('busy');tip.hidden=overlay.hidden=true;modal='';
    try{
      switch(k){
        case 'roll':case 'fix':case 'choose':{
          flashMsg='';
          let result=k==='choose'?A.choose(s,v):A.roll(s,k==='fix'?v:0);
          save();await travel(old,result);break;
        }
        case 'revive':A.revive(s,v);effect('jump');break;
        case 'next':
          if(s.phase==='home'){effect('jump');scene.warp=performance.now();await pause(2120);scene.warp=0}
          A.next(s);break;
        case 'act':{
          const r=A.act(s,v);if(!r)break;
          save();const duration=(s.phase==='battle'?755:900)*speed();
          scene.fx={start:performance.now(),duration,result:r};
          effect(v===1?'block':v===0?'shot':'beam');
          flashMsg=(r.crit?'暴击　':'')+r.title+' −'+r.attack+(r.absorb?'　敌盾吸收 '+r.absorb:'')+(r.block?'　格挡 '+r.block:'')+'　承伤 '+(r.taken+r.dot)+'　'+r.status.join(' · ');
          $('.feedback').textContent=flashMsg;
          await pause(duration*.27);effect('hit');await pause(duration*.73);scene.fx=null;
          if(r.phase&&s.phase==='battle')notice('首领进入第二阶段 · 攻击强化');
          break;
        }
      }
      if(s.phase==='dead')effect('death');
      if(s.phase==='cleared'||s.phase==='win')effect('win');
    }finally{$('#rolling').hidden=true;scene.motion=null;scene.fx=null;busy=false;game.classList.remove('busy');save();render()}
  }

  document.addEventListener('click',e=>{
    if(busy)return;
    const b=e.target.closest('[data-do]');
    if(b&&!b.disabled)execute(b.dataset.do);
    else if(e.target===overlay&&modal==='menu')statusDialog();
  });
  function hover(e){
    if(busy||modal||s.phase!=='board'||e.pointerType==='touch')return;
    const p=scene.hover=scene.hit(e.clientX,e.clientY);
    el.style.cursor=p?'pointer':'default';
    tip.hidden=!p;if(!p)return;
    const k=p.kind,data=tiles[k],j=A.jumps(s)[p.n];
    tip.innerHTML=`<div class="row">${icon(k,17,'#'+data[1])}<b>${fmt(p.n)} · ${data[0]}</b>${j&&k!=='salvage'?'→ '+fmt(j):''}</div>${data[2]}${['boss','fight','elite','guard'].includes(k)?'<br>'+preview(p.n,p.alt||0)+' · '+A.ground(s,p.n,p.alt||0).name:''}`;
    tip.style.left=clamp(e.clientX-tip.offsetWidth*.5,8,innerWidth-tip.offsetWidth-10)+'px';
    tip.style.top=(e.clientY>tip.offsetHeight+50?e.clientY-tip.offsetHeight-32:e.clientY+30)+'px';
  }
  el.onpointermove=hover;
  el.onpointerleave=()=>{tip.hidden=true;scene.hover=null};
  el.onclick=e=>{if(!busy&&!modal){let p=scene.hit(e.clientX,e.clientY);if(p)info(p.kind,p.n,p.alt||0)}};
  addEventListener('keydown',e=>{
    if(busy||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.code==='Escape'){if(modal==='menu')statusDialog();else if(!modal)settings();return}
    if(modal==='menu')return;
    const n=Number(e.key)-1;
    if(e.code==='Space'){e.preventDefault();if(!modal&&s.phase==='board')execute('roll');return}
    if(Number.isInteger(n)&&n>=0&&n<6){
      if(s.phase==='battle')execute('act:'+n);
      else if(s.phase==='choice'&&A.can(s,s.choice.options[n]))execute('choose:'+n);
      return;
    }
    if(modal)return;
    const cmd={KeyQ:'use',KeyM:'atlas',KeyI:'ship',KeyH:'help',KeyC:s.phase==='board'?'calibrate':null}[e.code];
    if(cmd)execute(cmd);
  });
  addEventListener('pagehide',()=>save());
  document.addEventListener('visibilitychange',()=>{if(document.hidden)save();awake=performance.now()});
  document.addEventListener('pointerdown',()=>awake=performance.now());
  document.addEventListener('keydown',()=>awake=performance.now());
  setInterval(()=>{if(!document.hidden&&performance.now()-awake<120000)s.seconds++},1000);
  setInterval(()=>{if(!document.hidden&&!busy)save()},30000);
  let delay,last=0;
  const measure=()=>{clearTimeout(delay);delay=setTimeout(()=>scene.resize(),85)};
  new ResizeObserver(measure).observe($('#field'));
  function frame(t){
    if(!document.hidden&&(busy||t-last>(modal?88:30))){last=t;scene.draw(t/1000)}
    requestAnimationFrame(frame);
  }
  scene.s=structuredClone(s);scene.resize();render();scene.draw(0);requestAnimationFrame(frame);
})();
