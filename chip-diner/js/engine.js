'use strict';
const Kitchen = ((C) => {
  const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
  const empty=n=>Array(n).fill(0);
  function rng(seed) {
    return () => {seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
  }
  function fresh() {
    return {version:1,seed:Math.floor(Math.random()*2147483647),day:1,cash:100,phase:'brief',
      stars:0,likes:empty(12),recipes:empty(12),master:empty(12),up:empty(8),decor:empty(5),deal:0,feature:-1,
      totals:{sold:0,s:0,chain:0,revenue:0,play:0,press:0,perfect:0},history:[],ending:null};
  }
  function night(g) {
    if(g.day<=30) return C.nights[g.day-1];
    const random=rng(g.seed+g.day*54321);
    const src=C.nights[18+Math.floor(random()*12)];
    return {...src,title:'深夜加场',count:10,story:'灯街又亮起来了。今天也一起守着这锅热气吧！'};
  }
  function offers(g) {
    const x=(g.day*3+g.seed)%7, y=(x+1+g.day%6)%7;
    return g.day===1?[0]:[0,x+1,y+1];
  }
  const popular=g=>(g.seed+g.day*7)%C.menu.filter(x=>x.day<=g.day).length;
  const bill=g=>C.deals[g.deal][2]+(g.feature>=0?30:0);
  function balance(g) {
    if(bill(g)>g.cash)g.feature=-1;
    if(bill(g)>g.cash)g.deal=0;
  }
  function buy(g,i) {
    if(g.phase!=='brief')return false;
    const cost=C.upgrades[i]?.[3][g.up[i]];
    if(!cost||g.cash<cost)return false;
    g.cash-=cost;g.up[i]++;
    balance(g);
    return true;
  }
  function start(g) {
    if(g.phase!=='brief')return;
    if(!offers(g).includes(g.deal)||C.deals[g.deal][2]>g.cash)g.deal=0;
    balance(g);
    const n=night(g),cost=bill(g);
    g.cash-=cost;
    g.run={count:n.count+(g.deal===6?2:g.deal===2?1:0),i:0,cost,income:0,
      expenses:0,power:0,nice:0,s:0,chain:0,streak:0,clean:0,gold:0,press:0,heat:0,
      trips:0,miss:0,bonus:0,prev:-1};
    order(g);
  }
  const temps=[88,112,136];
  function order(g) {
    const r=g.run,d=g.day,n=night(g),i=r.i;
    const rand=rng(g.seed+Math.imul(907*d+113*i,7841));
    const pick=n=>Math.floor(rand()*n);
    const vip=n.sky==='fair'&&i===r.count-1;
    const tutor=d===1&&i===0;
    const max=C.menu.filter(x=>x.day<=d).length;
    let item=(i===0||vip)?max-1:pick(max);
    if(item===r.prev&&max>1&&!vip)item=(item+1+pick(max-1))%max;
    const featured=g.feature>=0&&(i===1||i===3);
    if(featured)item=g.feature;
    const food=C.menu[item];
    const who=(i===0||vip)?n.who:2+pick(Math.min(10,Math.floor(2+d*.85)));
    const doneness=(tutor||i===0)?1:pick(3);
    let heat=food.heat;
    if(d>=7 && rand()<.3)heat=pick(3);
    const targets=[temps[heat],temps[heat]];
    if(d>=7&&(i===0||vip||rand()<.58))targets[1]=temps[(heat+1+pick(2))%3];
    const two=d>=5&&(i===0||vip||rand()<(d>=13?.82:.5));
    const a=tutor?0:pick(d===1?2:4);
    const need=two?[a,(a+1+pick(3))%4]:[a];
    const split=d>=13&&two&&(i===0||vip||rand()<.8);
    const press=d>=19&&(n.goal==='press'||vip||rand()<.65)?(i===0?1:pick(2)):-1;
    const aim=[51,65,79][doneness];
    const goal=[aim,aim];
    if(d>=10&&(vip||rand()<.48))goal[1]=clamp(aim+(rand()<.5?10:-10),46,84);
    const width=(d<=2?10:d<7?8:d<19?7:6)+(vip?-1:0);
    const tol=width*(g.deal===5?.75:1)+g.up[1]*1.5+(g.deal===7?3:0);
    const limit=Math.max(22,Math.ceil((goal[0]+goal[1])*food.time/65+(d<4?28:d<13?20:16)
      +g.up[2]*3+(g.deal===2?-7:g.deal===3?10:0)-(vip?3:0)));
    const value=Math.round(food.price*(vip?2:1)*(g.deal===2?1.25:1));
    const cost=Math.round(food.price*.25*(g.deal===4?.5:1));
    g.q={item,who,tutor,vip,featured,doneness,goal,tol,targets,need,split,press,limit,value,cost,elapsed:0,
      temp:42+C.skies[n.sky][2],running:false,trips:0,tries:0,sky:n.sky};
    resetPlate(g);
    r.prev=item;r.expenses+=cost;
    g.phase='cook';g.result=null;
  }
  function resetPlate(g) {
    Object.assign(g.q,{sides:[0,0],side:0,apps:[false,false,false,false],season:[null,null,null,null],
      pin:0,hot:0,lock:0,degree:0,ideal:0,peak:0});
  }
  function retry(g) {
    if(g.phase!=='cook'||g.q.tutor||!g.q.running)return false;
    g.run.expenses+=g.q.cost+(g.deal===4?16:0);g.q.tries++;
    const temp=g.q.temp;
    resetPlate(g);
    g.q.temp=Math.min(85,temp);return true;
  }
  function base(q) {
    if(q.sky==='grid')return 42+16*(Math.floor(q.elapsed/10)%2);
    if(q.sky==='wind')return 42-14*(Math.floor(q.elapsed/8)%2);
    return 42+C.skies[q.sky][2];
  }
  function prediction(q,apps=q.apps) {
    return Math.max(24,base(q)+apps.reduce((s,a,i)=>s+(a?C.programs[i][2]:0),0));
  }
  const cutoff=g=>150+g.up[4]*5;
  const span=g=>12+g.up[7]*2;
  const clean=q=>q.need.every(i=>q.season[i]?.ok)&&q.season.every((s,i)=>!s||q.need.includes(i));
  const inZone=(q,i=q.side)=>Math.abs(q.sides[i]-q.goal[i])<=q.tol+.0001;
  const stable=q=>q.degree?Math.round(100*q.ideal/q.degree):0;
  const goldBand=g=>[15-g.up[6]*2,31+g.up[6]*2];
  const onGold=g=>g.day>=3&&g.q.sides[g.q.side]>=goldBand(g)[0]&&g.q.sides[g.q.side]<=goldBand(g)[1];
  const pressBand=q=>[q.goal[q.press]-q.tol-16,q.goal[q.press]-q.tol-3];
  const inPress=q=>q.press===q.side&&q.sides[q.side]>=pressBand(q)[0]&&q.sides[q.side]<=pressBand(q)[1];
  function toggle(g,i) {
    const q=g.q;
    if(g.phase!=='cook'||q.lock||i<0||i>3||q.tutor&&(i!==2||q.running))return false;
    q.apps[i]=!q.apps[i];if(q.apps.some((v,j)=>j!==3&&v))q.running=true;return true;
  }
  function season(g,i) {
    const q=g.q;
    if(g.phase!=='cook'||q.tutor&&(i!==0||q.side===0))return false;
    const need=q.need.indexOf(i);
    if(q.season[i])q.season[i]=null;
    else {
      const ok=need>=0&&(!q.split||q.side===need);
      q.season[i]={ok,gold:ok&&onGold(g),side:q.side};
    }
    return true;
  }
  function press(g) {
    const q=g.q;
    if(g.phase!=='cook'||q.press!==q.side||!q.running||q.pin)return false;
    q.pin=inPress(q)?1:-1;
    return true;
  }
  function flip(g) {
    const q=g.q;
    if(g.phase!=='cook'||!q.running||q.tutor&&(q.side!==0||!inZone(q)))return false;
    q.side=1-q.side;return true;
  }
  function tick(g,dt) {
    if(g.phase!=='cook'||!g.q.running||dt<=0)return;
    const q=g.q,side=q.side;
    if(q.tutor&&q.sides[side]>=q.goal[side])return;
    q.elapsed+=dt;g.totals.play+=dt;
    if(!q.tutor&&q.elapsed>=q.limit){serve(g,true);return;}
    const target=prediction(q),rate=.74*(1+.25*g.up[0])*(q.lock?1.7:1);
    q.temp+=(target-q.temp)*(1-Math.exp(-dt*rate));
    q.lock=Math.max(0,q.lock-dt);
    q.hot=q.temp>=cutoff(g)?q.hot+dt:0;
    if(q.hot>=2){
      q.trips++;g.run.trips++;g.run.expenses+=8;
      q.apps.fill(false);q.hot=0;q.lock=3;
    }
    const watts=q.apps.reduce((t,v,i)=>t+(v?[.09,.17,.26,.1][i]:0),.025);
    g.run.power+=dt*watts*(1-g.up[3]*.2);
    const t=q.targets[side];
    const speed=clamp((q.temp-54)/(t-54),0,1.45);
    const add=dt*speed*65/C.menu[q.item].time;
    q.degree+=add;
    if(Math.abs(q.temp-t)<=span(g))q.ideal+=add;
    q.sides[side]=Math.min(q.tutor?q.goal[side]:100,q.sides[side]+add);
    q.peak=Math.max(...q.sides);
  }
  function serve(g,timeout=false) {
    const q=g.q,r=g.run;
    if(g.phase!=='cook'||(!timeout&&!q.running)||q.tutor&&(!inZone(q,0)||!inZone(q,1)||!clean(q)))return false;
    const cooked=q.sides.map((v,i)=>Math.max(0,25-Math.max(0,Math.abs(v-q.goal[i])-q.tol)*1.6));
    const seasoning=clean(q);
    const gold=q.season.filter(v=>v?.gold).length;
    const heat=stable(q),goodHeat=heat>=80;
    let score=Math.round(cooked[0]+cooked[1]+(seasoning?20:0)+Math.min(20,heat*.25)
      +Math.min(10,Math.ceil((q.limit-q.elapsed)*1.3))-(q.press>=0&&q.pin!==1?9:0)-q.trips*4);
    const fail=timeout||q.peak>=100||q.sides.some((x,i)=>x<q.goal[i]*.55);
    score=fail?0:clamp(score,1,100);
    const grade=score>=93?'S':score>=78?'A':score>=60?'B':score>0?'C':'D';
    const nice=score>=78;
    let notes=[];
    if(timeout) notes.push('客人等太久了');
    else if(q.peak>=100) notes.push('食材烧焦了');
    else {
      q.sides.forEach((x,i)=>{if(!inZone(q,i))notes.push((i?'B':'A')+' 面'+(x<q.goal[i]?'偏生':'过火'))});
      if(!seasoning)notes.push('调味未对上');
      if(q.press>=0&&q.pin!==1)notes.push('错过压烤');
      if(!goodHeat)notes.push('控温 '+heat+'%');
      if(q.trips)notes.push('触发过热');
    }
    const earned=Math.round(q.value*({S:1.24,A:1,B:.72,C:.42,D:0})[grade]);
    r.streak=nice?r.streak+1:0;
    const promotion=q.featured&&nice?(popular(g)===q.item?35:22):0;
    const bonus=fail?0:gold*5+(q.pin===1?8:0)+promotion+(nice?
      g.up[5]*5+Math.min(5,r.streak-1)*2+(g.deal===1?16:0)
      +(g.master[q.item]>=5?6:0)+(g.likes[q.who]>=4?8:0)+(g.deal===5&&grade==='S'?35:0):0);
    const total=earned+bonus;
    r.income+=total;
    let friend=false,mastered=false;
    if(!fail){
      r.gold+=gold;
      r.heat+=goodHeat?1:0;
      r.clean+=seasoning?1:0;
      if(q.pin===1){r.press++;g.totals.press++}
      g.totals.sold++;
      g.totals.revenue+=total;
      g.recipes[q.item]++;
      if(nice){
        r.nice++;
        let old=g.likes[q.who];
        g.likes[q.who]+=g.deal===6?2:1;
        friend=q.who>=2&&old<4&&g.likes[q.who]>=4;
      }
      if(grade==='S'){r.s++;g.totals.s++;mastered=++g.master[q.item]===5}
      if(score===100)g.totals.perfect++;
    } else r.miss++;
    r.chain=Math.max(r.chain,r.streak);
    g.totals.chain=Math.max(g.totals.chain,r.chain);
    g.result={score,grade,earned,bonus,total,notes,friend,mastered,heat,timeout,promotion};
    g.phase='result';return true;
  }
  function next(g) {
    if(g.phase!=='result')return;
    const r=g.run,n=night(g);
    if(++r.i<r.count){order(g);return}
    r.power=Math.round(r.power);
    r.win=r[n.goal]>=n.quota;
    r.bonus=r.win?50+Math.min(30,g.day)*3:0;
    r.net=r.income+r.bonus-r.cost-r.expenses-r.power;
    g.cash=Math.max(0,g.cash+r.income+r.bonus-r.expenses-r.power);
    if(r.win&&g.day<=30)g.stars++;
    g.history.push({day:g.day,net:r.net,win:r.win,s:r.s,count:r.count});
    if(g.history.length>60)g.history.splice(30,1);
    g.phase='recap';
  }
  function advance(g) {
    if(g.phase!=='recap'&&g.phase!=='ending')return;
    if(g.phase==='recap'&&g.day===30){
      g.phase='ending';
      g.ending=g.stars>=24?'万家灯火':g.stars>=14?'不眠夜市':'一盏暖灯';return
    }
    g.day++;g.phase='brief';g.run=null;g.q=null;g.result=null;g.deal=0;g.feature=-1;
  }
  function awards(g) {
    const t=g.totals;
    return [
      ['第一炉火','fire',t.sold,1,'完成出餐'],['分毫不差','aim',t.perfect,10,'满分出餐'],
      ['一气呵成','bolt',t.chain,8,'连续好评'],['夜市传奇','star',t.s,100,'S 级订单'],
      ['铁铲大师','flip',t.press,30,'精准压烤'],['高朋满座','people',g.likes.slice(2).filter(x=>x>=4).length,10,'结识常客'],
      ['满汉全席','book',g.master.filter(x=>x>=5).length,12,'精通菜品'],['硬件狂人','chip',g.up.reduce((a,b)=>a+b,0),24,'升级设备'],
      ['日进斗金','coin',t.revenue,10000,'累计营收'],['灯街守护人','lamp',g.stars,24,'主线夜星']
    ];
  }
  return {fresh,night,offers,buy,start,toggle,season,flip,press,retry,tick,serve,next,advance,bill,balance,popular,
    prediction,cutoff,span,clean,inZone,stable,goldBand,onGold,pressBand,inPress,base,awards};
})(typeof module!=='undefined'?require('./content.js'):Content);
if(typeof module!=='undefined') module.exports=Kitchen;
