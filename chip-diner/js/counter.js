'use strict';
// Front counter. Orders and running machines are always addressed by
// ticket number, even when a customer switches seats or CPUs.
const Counter=(()=>{
  const K=Kitchen,C=Content,A=Art;
  const $=id=>document.getElementById(id);
  const set=(el,v)=>{if(el.textContent!==String(v))el.textContent=v};
  const name=t=>C.people[t.who].name;
  const key=i=>'<kbd>'+i+'</kbd>';
  const keys='DS',family=['饮料','小食'];
  function pixel(body,box='0 0 32 32'){
    return '<svg aria-hidden="true" viewBox="'+box+'" shape-rendering="crispEdges">'+body+'</svg>';
  }
  function art(k,id=0){
    const color=C.extras[k][id][5];
    if(!k)return pixel(`<path fill="#221430" d="M5 6h14V1h9v3h-5v2h4v6h-2v12h-1v6H8v-6H7V12H5z"/>
      <path fill="#fff4ca" d="M20 2h7v1h-5v5h-2zM7 8h18v3H7zM9 12h14v10h-1v6H10v-6H9z"/>
      <path fill="${color}" d="M10 14h12v8h-1v5H11v-5h-1z"/><path fill="#633450" opacity=".52" d="M19 14h3v8h-1v5h-3V17h1z"/>
      <path fill="#fff" d="M11 15h2v6h-2zm3 8h2v2h-2zm2-7h2v2h-2z"/>
      <path fill="#4d2945" d="M4 4h4V2h6v2h2v5h-2v2H7V9H4z"/><path fill="${id===1?'#ec386f':id===2?'#a26336':'#aade38'}" d="M6 5h3V3h4v2h2v2h-2v3H9V8H6z"/><path fill="#fffacc" d="M9 5h3v2H9z"/>`);
    const food=[
      '<path fill="#8a4029" d="M3 8h4V3h5v6h2V1h5v7h2V4h5v5h3v11H4z"/><path fill="#ffe783" d="M5 10h2v7H5zm4-5h2v11H9zm6-2h3v13h-3zm7 3h3v10h-3zm4 5h2v6h-2z"/>',
      '<path fill="#387140" d="M2 9h6v4h3V5h4v4h5V3h7v13h-3v4H6z"/><path fill="#ffda41" d="M6 14h3V9h5V6h6V4h5v6h-3v3h-4v3H6z"/><path fill="#ffa123" d="M9 11h3v2H9zm6-2h3v2h-3zm5-3h3v2h-3z"/>',
      '<path fill="#c33938" d="M8 8V3h4v2h2v7h6V6h3V2h4v6h-2v8H6V7H3V4h3z"/><path fill="#ffab59" d="M7 10h5v3h3v5H6zm11 0h6v6h-8v-4h2z"/><path fill="#ffeac2" d="M7 12h2v3H7zm12 0h3v3h-3z"/>'
    ][id];
    return pixel(food+`<path fill="#301b36" d="M3 14h7v2h12v-2h7v8h-2v5h-2v3H7v-3H5v-5H3z"/><path fill="${id===1?'#52a369':id===2?'#7d88dc':'#dc4d40'}" d="M5 16h4v2h14v-2h4v5h-2v5h-2v2H9v-2H7v-5H5z"/><path fill="#fff1b5" d="M14 19h4v2h3v3h-3v2h-4v-2h-3v-3h3zM6 17h2v4H6z"/>`);
  }
  function topper(i){
    return pixel([
      '<path fill="#1c1023" d="M3 26l14-14V9l7-7h5v6l-7 7h-3L8 28H3z"/><path fill="#ff7850" d="M18 11l7-7h2v3l-7 6z"/><path fill="#d0eff8" d="M5 25l12-12 2 2-11 11H5zM5 28h24v2H5z"/>',
      '<path fill="#ffdda0" d="M13 2h6v5h4v3h2v18h-2v2H9v-2H7V10h2V7h4z"/><path fill="#e84a33" d="M9 10h14v17H9zM14 3h4v4h-4z"/><path fill="#ffe794" d="M9 15h14v8H9z"/><path fill="#ffb274" d="M10 11h3v4h-3z"/>',
      '<path fill="#2f642e" d="M3 10h5V6h6V2h7v5h7v6h2v6h-4v5h-6v4H8v-5H4v-6H2z"/><path fill="#7bc640" d="M5 11h6V7h5V4h4v5h6v5h2v3h-6v6h-6v2H9v-5H6z"/><path fill="#e0fb7a" d="M9 13h4v4h3V9h2v8h4v-2h3v4h-7v3h-4v-3h-4z"/>',
      '<path fill="#e99155" d="M2 13h4V8h4V5h11v2h5v4h3v5h2v7h-5v3h-7v2H7v-3H3z"/><path fill="#fff5da" d="M4 14h4V9h4V7h9v2h4v4h3v8h-4v3h-7v2H8v-3H5z"/><path fill="#ffab0e" d="M11 13h3v-2h6v2h2v7h-3v2h-5v-2h-3z"/><path fill="#fff89b" d="M14 13h4v2h-4z"/>'
    ][i]);
  }
  function garnish(q){
    const sauce="M17 41 Q15 38 24 33 L39 26 Q46 24 41 29 L27 43 Q21 50 30 47 L59 24 Q67 19 62 26 L45 43 Q38 51 48 46 L70 31 Q80 25 74 32 L63 42 Q60 46 66 44 L79 36";
    const glaze=pixel(`<g fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="${sauce}" transform="translate(0,1)" stroke="#681325" stroke-width="2.6"/>
      <path d="${sauce}" stroke="#c53d1c" stroke-width="2.4"/>
      <path d="${sauce}" transform="translate(0,-.5)" stroke="#ff9c39" stroke-width=".75"/></g>`,'0 0 100 75');
    return q.steps.slice(0,q.plated).map(i=>i===0?'':i===1?'<span class="sauce">'+glaze+'</span>':
      '<span class="garnish garnish'+i+'">'+topper(i)+(i===2?topper(2)+topper(2):'')+'</span>').join('');
  }
  const guests=g=>`<section id="guests" aria-label="点头像选客配餐">${[0,1,2].map(i=>`<button class="seat" data-action="guest:${i}" id="seat${i}"></button>`).join('')}</section>`;
  function guestList(g,locked){
    const list=K.guests(g),r=g.run;
    for(let i=0;i<3;i++){
      const el=$('seat'+i),t=list[i];
      if(!t){
        el.disabled=true;
        const soon=r.issued<r.count&&i===list.length&&i<K.capacity(g);
        el.className='seat vacancy'+(soon?' soon':'');
        set(el,soon?(g.q.running?'下一位 · '+Math.ceil(r.arrival)+'s':'开火后有人来'):'');
        el.dataset.id='';el.title='';continue;
      }
      const active=t===g.q,busy=t===r.other,queued=!active&&!busy;
      if(el.dataset.id!==String(t.no)){
        el.dataset.id=t.no;
        el.innerHTML=`<div class="bubble"><div class="customer"><strong>${name(t)}</strong><b></b></div>
         <div class="wants"><div class="miniDish">${A.dish(t.item,56)}${busy?A.dish(t.item,56):''}</div>${t.extras.map((e,j)=>e?`<span data-slot="${j}">${art(j,e.id)}</span>`:'').join('')}</div>
         <div class="waitbar"><i></i></div></div>${A.portrait(t.who,101)}
         <div class="seatLabel">${key(5+i)} <span></span>${busy?'<div class="miniMeter"><u></u><i></i></div>':''}</div>`;
      }
      el.disabled=locked;
      const secs=Math.max(0,Math.ceil(queued?t.wait:t.limit-t.elapsed));
      el.className='seat'+(active?' current':'')+(r.focus===t.no?' focused':'')+(secs<=10?' urgent':'');
      set(el.querySelector('.customer b'),(queued?t.rush?'急 ':'等位 ':t.off?'装盘 ':g.day>=5?'核'+(t.core+1)+' ':t.running?'煎制 ':'主单 ')+secs+'s');
      const pct=queued?t.wait/t.waitMax:1-t.elapsed/t.limit;
      el.querySelector('.waitbar i').style.width=(100*Math.max(0,pct))+'%';
      for(const icon of el.querySelectorAll('[data-slot]')){
        const k=+icon.dataset.slot;
        icon.className=t.extras[k].served?'served':r.jobs[k]?.no===t.no?'making':'';
      }
      const side=t.side;
      if(busy){
        const look=dishLook(t,side),[raw,cooked]=el.querySelectorAll('.miniDish .dish');
        raw.style.opacity=look.raw;cooked.style.opacity=look.cooked;cooked.style.filter=look.filter;
        const zone=el.querySelector('.miniMeter u'),marker=el.querySelector('.miniMeter i');
        zone.style.left=(t.goal[side]-t.tol)+'%';zone.style.width=2*t.tol+'%';
        marker.style.left=t.sides[side]+'%';
        if(K.inSear(t))zone.style.background='#d285ff';else zone.style.background='';
      }
      const label=busy?(t.peak>=100?'已烧焦':t.off?'已移盘':K.prep(t)!=null?'待备菜':('AB'[side]+' '+Math.floor(t.sides[side])+'/'+t.goal[side])):queued&&!g.q.running?'先做':r.focus===t.no?(active?'主单':'已选'):'选客';
      set(el.querySelector('.seatLabel span'),label);
      el.classList.toggle('needsFlip',busy&&!t.off&&(K.inSear(t)||t.sides[side]>=t.goal[side]-t.tol));
      el.title=name(t)+' · '+C.menu[t.item].name+t.extras.map((e,k)=>e?' / '+C.extras[k][e.id][0]:'').join('')+' · '+(busy?'切换 CPU':queued&&!g.q.running?'优先接这单':'为这位客人配餐');
    }
  }
  function counter(){
    return `<div class="stations">${family.map((s,i)=>`<button type="button" data-action="station:${i}" id="station${i}" class="station">
      <span class="slotArt"></span><span class="slotInfo"><strong></strong><small></small><span class="jobTrack"><u></u><i></i></span></span>${key(keys[i])}</button>`).join('')}</div>`;
  }
  function machines(g){
    return `<div class="computer"><button data-action="cpu" id="cpu"><b></b><small></small><i></i>${key('T')}</button>
      <button data-action="gpu" id="gpu" title="显卡空闲时自动加速小食。点按可切换到电脑委托。">GPU<small></small>${key('G')}</button></div>`;
  }
  function draw(g,locked){
    const r=g.run,q=g.q,t=q.task;
    if($('guests'))guestList(g,locked);
    for(let k=0;k<2;k++){
      const el=$('station'+k),job=K.progress(g,k),to=job?.target||K.guest(g),e=to.extras[k];
      const info=e?C.extras[k][e.id]:null;
      const state=!e?'empty':e.served?'served':job?.ready?'ready':job?'working':'idle';
      el.className='station '+state;
      el.disabled=!q.running||!e||e.served;
      const icon=el.querySelector('.slotArt');
      if(icon.dataset.variant!==String(e?.id)){
        icon.innerHTML=art(k,e?.id);icon.dataset.variant=String(e?.id);
      }
      set(el.querySelector('strong'),name(to)+' · '+(info?info[0]:family[k]));
      const auto=g.auto[k?4:1]===1;
      let sub=(!k&&g.day===1&&r.i<3)?'第 4 单开饮料机':k&&g.day<2?'第 2 夜开小食锅':'这位客人没点'+family[k];
      if(e)sub=e.served?'已送达  ✓':!q.running?'动手后制作  +'+info[1]+' 币':(k?'下锅':'接饮料')+'  +'+info[1]+' 币 · '+(auto?'自动送达':'成本 '+info[2]);
      if(job){
        const speed=k?K.snackRate(g):1;
        const sec=((job.ready?job.limit-job.time:info[3]-job.time)/speed).toFixed(1);
        sub=job.ready?(k?'捞起！':'停杯！')+'还剩 '+sec+'s':(k?'等绿灯捞起 ':'绿区再按 D ')+sec+'s';
        if(auto)sub='自动送达 · '+sec+'s';
        icon.style.setProperty('--fill',(100-100*job.time/job.limit)+'%');
        el.querySelector('u').style.left=info[3]/info[4]*100+'%';
        el.querySelector('.jobTrack i').style.left=100*job.time/job.limit+'%';
      }
      set(el.querySelector('small'),sub);
      el.title=info?name(to)+' 的'+info[0]+' · '+(k?'绿区捞起':'绿区停杯')+' · 等位时送达 +'+(k?8:12)+' 秒':sub;
    }
    const cpu=$('cpu'),gpu=$('gpu'),complete=t&&t.done>=t.work,owner=K.gpuOwner(g);
    cpu.disabled=!t||complete||q.lock>0||K.prep(q)!=null;
    cpu.classList.toggle('running',t?.mode==='cpu');
    set(cpu.querySelector('b'),t?t.name+(complete?' ✓':' +'+t.pay+'币'):'电脑委托');
    set(cpu.querySelector('small'),!t?'第 3 夜开放':complete?'已收款':(t.mode==='gpu'?'GPU':t.mode?'暂停':'运行')+' +'+(t.mode==='gpu'?0:t.heat)+'° · '+Math.ceil(t.work-t.done)+'s');
    cpu.querySelector('i').style.width=(t?t.done/t.work*100:0)+'%';
    gpu.disabled=g.day<7||!t||complete||!!owner&&owner!==q||K.prep(q)!=null||!!q.torching;
    gpu.classList.toggle('running',owner===q);
    set(gpu.querySelector('small'),g.day<7?'第 7 夜':owner?.torching?'炙烤中':owner?owner===q?'加速中':'占用中':'小食加速');
    const core=$('coreBtn');
    if(core){
      core.disabled=locked||!q.running||!r.other&&!r.queue.length;
      set(core.querySelector('span'),r.other?'切换核'+(r.other.core+1):'开双核');
    }
  }
  function prepTools(q){
    const op=K.prep(q);
    if(op==null)return '';
    const brush=op%2;
    return `<div class="prepTools ${brush?'brush':'cut'}">
     ${brush?'<i id="coating"></i>':[[25,54],[49,39],[72,46]].map(([x,y],i)=>`<button type="button" style="left:${x}%;top:${y}%" class="mark" data-action="mark:${i}" id="mark${i}">${i+1}</button>`).join('')}
     <button type="button" data-action="prep" id="prepBtn"><b>${q.stage+1} / ${q.prep.length}</b> ${C.prepNames[op]} · ${brush?'按住':'点标记或按'} ${key('Z')} <span id="prepPct"></span></button>
    </div>`;
  }
  function steps(g){
    const q=g.q,op=K.prep(q);
    if(op!=null){
      if(op%2){
        $('coating').style.clipPath='inset(0 '+(100-100*q.coat)+'% 0 0)';
        set($('prepPct'),Math.floor(q.coat*100)+'%');
      }else for(let i=0;i<3;i++){
        const hit=!!(q.marks&(1<<i)),el=$('mark'+i);
        el.disabled=hit;set(el,hit?'✓':i+1);
      }
    }
    const b=$('baste');
    if(b){
      b.hidden=q.off||op!=null||!q.side||q.basted;
      b.disabled=q.sides[1]<25;
      b.classList.toggle('available',!b.disabled);
    }
    $('portion').classList.toggle('basted',!!q.basted&&q.side===1);
    const v=$('torch');
    if(v){
      v.hidden=!!q.crust||!K.cookedEnough(q)||!K.rested(q);
      v.disabled=!!K.gpuOwner(g)&&!q.torching;
      set(v.querySelector('b'),v.disabled?'显卡占用':q.torching?'绿区收火':'GPU 炙烤');
      v.querySelector('i').style.left=100*q.glaze+'%';
      $('portion').classList.toggle('torching',q.torching);
      $('portion').classList.toggle('caramel',q.crust===1);
    }
  }
  return {art,topper,garnish,guests,counter,machines,draw,steps,prepTools};
})();
