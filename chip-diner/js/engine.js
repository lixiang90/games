'use strict';
const Kitchen = ((C) => {
  const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
  const empty=n=>Array(n).fill(0);
  function rng(seed) {
    return () => {seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
  }
  function fresh() {
    return {version:2,seed:Math.floor(Math.random()*2147483647),day:1,cash:100,phase:'brief',
      stars:0,likes:empty(12),recipes:empty(12),master:empty(12),up:empty(8),auto:empty(C.machines.length),decor:empty(5),deal:0,feature:-1,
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
      trips:0,miss:0,bonus:0,prev:-1,...serviceState(0)};
    order(g);
  }
  function automate(g,i){
    const spec=C.machines[i];
    if(g.phase!=='brief'||!spec||g.day<spec[2])return false;
    if(g.auto[i]){g.auto[i]=g.auto[i]===1?2:1;return true}
    if(g.cash<spec[3])return false;
    g.cash-=spec[3];g.auto[i]=1;balance(g);return true;
  }
  function serviceState(issued){
    return {issued,queue:[],jobs:[null,null],focus:0,arrival:5,walked:0,spills:0,
      sides:0,drinks:0,ahead:0,combo:0,notice:null,other:null,pc:0,computing:0};
  }
  // Grandfather the active ticket, including its paid cost and seasoning.
  function restore(g){
    if(!g||![1,2].includes(g.version)||!(g.day>=1)||g.up?.length!==8||!g.totals)return null;
    if(g.version===2)return g;
    g.version=2;g.auto=empty(C.machines.length);
    if(!g.run||!g.q)return g;
    const q=g.q,r=g.run,old=q.season;
    Object.assign(r,serviceState(r.i+1),{focus:r.i});
    q.flavors=[-1,-1];
    q.season=[empty(4),empty(4)];
    q.need.forEach((spice,index)=>{
      let face=q.tutor?1:q.split?index:old[spice]?.side??index;
      if(q.flavors[face]>=0)face=1-face;
      q.flavors[face]=spice;
    });
    old.forEach((s,i)=>{
      if(!s)return;
      const side=s.ok?q.flavors.indexOf(i):s.side;
      q.season[side][i]={...s,side};
    });
    Object.assign(q,{no:r.i,extras:[null,null],paid:true,rest:0,rested:0,off:false,wait:35,waitMax:35,
      core:0,steps:[],plated:0,task:null,prep:[],stage:0,marks:0,coat:0,pass:0});
    delete q.need;delete q.split;
    return g;
  }
  const temps=[88,112,136];
  function ticket(g) {
    const r=g.run,d=g.day,n=night(g),i=r.issued++;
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
    let who=(i===0||vip)?n.who:2+pick(Math.min(10,Math.floor(2+d*.85)));
    const present=[g.phase==='cook'?g.q:null,r.other,...r.queue].map(t=>t?.who);
    for(let tries=0;tries<10&&present.includes(who);tries++)who=2+(who-1)%10;
    const doneness=(tutor||i===0)?1:pick(3);
    let heat=food.heat;
    if(d>=7 && rand()<.3)heat=pick(3);
    const targets=[temps[heat],temps[heat]];
    if(d>=7&&(i===0||vip||rand()<.58))targets[1]=temps[(heat+1+pick(2))%3];
    if(item===2){targets[0]=136;targets[1]=88}
    const two=d===1?[2,5].includes(i):d===2?i%2===1:i===0||vip||d===13||rand()<(d>=7?.85:.55);
    const a=tutor?0:pick(d===1?2:4);
    const flavors=two?[a,(a+1+pick(d<2?1:3))%(d<2?2:4)]:tutor||i>1&&rand()<.5?[-1,a]:[a,-1];
    if(two&&d>=5&&rand()<.2)flavors[1]=flavors[0];
    const sear=d>=6&&([3,9,11].includes(item)||d>=9&&item===0||d>=13&&item===5);
    const baste=d>=5&&(i===0||vip||d>=10||item>=3);
    const press=item===1||item===2?0:n.goal==='press'||d>=19&&(vip||rand()<.65)||[3,9].includes(item)?(sear?1:pick(2)):-1;
    const rest=item===0&&(d>=3||d===1&&i===2)?2:[5,9,11].includes(item)?3:0;
    const combo=vip||d>=3&&(i%3===0||i===2||d>=10&&rand()<.32);
    const drink=combo||(d===1?i>=3:d===2?i%2===1:i%3===1||n.goal==='ahead');
    const snack=combo||d===2&&i!==1||d>=3&&i%3===2;
    const extra=id=>({id,served:false,early:false});
    const extras=[drink?extra(pick(d<3?1:d<6?2:3)):null,snack?extra(pick(d<4?1:d<8?2:3)):null];
    const aim=[51,65,79][doneness];
    const goal=[aim,aim];
    if(d>=10&&(vip||rand()<.48))goal[1]=clamp(aim+(rand()<.5?10:-10),46,84);
    const width=(d<=2?10:d<7?8:d<19?7:6)+(vip?-1:0);
    const tol=width*(g.deal===5?.75:1)+g.up[1]*1.5+(g.deal===7?3:0);
    const limit=Math.max(22,Math.ceil((goal[0]+goal[1])*food.time/65+(d<4?28:d<13?20:16)
      +g.up[2]*3+(g.deal===2?-7:g.deal===3?10:0)-(vip?3:0)+rest));
    const value=Math.round(food.price*(vip?2:1)*(g.deal===2?1.25:1));
    const cost=Math.round(food.price*.25*(g.deal===4?.5:1));
    const rush=d>=5&&!vip&&(i===2||rand()<.2);
    const waitMax=(rush?23:34)+(r.queue.length?(rush?10:18):0)+g.up[2]*3+(g.deal===3?10:0);
    const prep=d<2||d===2&&item===0?[]:C.preparation[item].filter(op=>g.auto[op%2?2:0]!==1);
    const steps=d===1&&i<2?[]:C.recipes[item].slice(0,d===1?1:d>=8&&vip?3:2);
    if(d>=8&&vip&&steps.length<3)steps.push([2,1,3].find(x=>!steps.includes(x)));
    const [name,load,work,pay]=C.tasks[pick(3)];
    const task=d>=3?{name,heat:load,work,pay,done:0,mode:''}:null;
    const q={no:i,item,who,tutor,vip,featured,doneness,goal,tol,targets,flavors,press,limit:limit+prep.length*2,value,cost,elapsed:0,
      core:0,steps,task,prep,baste,sear,torch:d>=16&&(vip||i===0||item>=8||d>=24&&i%2===0),
      rest,extras,rush,waitMax,wait:waitMax,paid:false,
      temp:42+C.skies[n.sky][2],running:false,trips:0,tries:0,sky:n.sky};
    resetPlate(q);
    r.prev=item;return q;
  }
  function order(g){
    const r=g.run;
    g.q=r.other||r.queue.shift()||ticket(g);
    r.other=null;
    r.focus=g.q.no;r.notice=null;r.arrival=5;
    g.phase='cook';g.result=null;
  }
  function resetPlate(q) {
    Object.assign(q,{sides:[0,0],side:0,apps:[false,false,false,false],season:[empty(4),empty(4)],
      stage:0,marks:0,coat:0,basted:false,pass:0,off:false,rested:0,plated:0,pin:0,hot:0,lock:0,degree:0,ideal:0,peak:0,
      torching:false,crust:0,glaze:0});
  }
  function retry(g) {
    if(g.phase!=='cook'||g.q.tutor||!g.q.running)return false;
    g.run.expenses+=g.q.cost+(g.deal===4?16:0);g.q.tries++;
    const temp=g.q.temp;
    if(g.q.task)g.q.task.mode='';
    resetPlate(g.q);
    g.q.temp=Math.min(85,temp);return true;
  }
  function base(q) {
    if(q.sky==='grid')return 42+16*(Math.floor(q.elapsed/10)%2);
    if(q.sky==='wind')return 42-14*(Math.floor(q.elapsed/8)%2);
    return 42+C.skies[q.sky][2];
  }
  function prediction(q,apps=q.apps) {
    return Math.max(24,base(q)+(q.task?.mode==='cpu'?q.task.heat:0)+apps.reduce((s,a,i)=>s+(a?C.programs[i][2]:0),0));
  }
  const cutoff=g=>150+g.up[4]*5;
  const span=g=>12+g.up[7]*2;
  const missing=(q,side)=>q.flavors[side]>=0&&!q.season[side][q.flavors[side]]?.ok;
  const wrong=(q,side)=>q.season[side].some(s=>s&&!s.ok);
  const clean=q=>[0,1].every(side=>!missing(q,side)&&!wrong(q,side));
  const inZone=(q,i=q.side)=>Math.abs(q.sides[i]-q.goal[i])<=q.tol+.0001;
  const stable=q=>q.degree?Math.round(100*q.ideal/q.degree):0;
  const goldBand=g=>[15-g.up[6]*2,31+g.up[6]*2];
  const onGold=g=>g.day>=3&&g.q.sides[g.q.side]>=goldBand(g)[0]&&g.q.sides[g.q.side]<=goldBand(g)[1];
  const pressBand=q=>[q.goal[q.press]-q.tol-16,q.goal[q.press]-q.tol-3];
  const inPress=q=>!q.off&&q.press===q.side&&q.sides[q.side]>=pressBand(q)[0]&&q.sides[q.side]<=pressBand(q)[1];
  const prep=q=>q.prep[q.stage];
  const searBand=q=>[20,Math.min(39,q.goal[0]-q.tol-1)];
  const inSear=q=>q.sear&&!q.pass&&!q.side&&q.sides[0]>=20&&q.sides[0]<=searBand(q)[1];
  function prepare(g,point,dt=0){
    const q=g.q,op=prep(q);
    if(g.phase!=='cook'||op===undefined)return false;
    if(op%2){
      if(point!==-1||!(dt>0))return false;
      q.coat=Math.min(1,q.coat+dt/1.25);
    }else{
      if(![0,1,2].includes(point)||q.marks&(1<<point))return false;
      q.marks|=1<<point;
    }
    ignite(g,q);
    if(q.marks===7||q.coat>=1){q.stage++;q.marks=0;q.coat=0}
    return true;
  }
  function baste(g,q=g.q){
    if(g.phase!=='cook'||q.off||!q.baste||q.basted||q.side!==1||q.sides[1]<25)return false;
    q.basted=true;
    q.temp=Math.max(base(q),q.temp-7);
    return true;
  }
  function toggle(g,i) {
    const q=g.q;
    if(g.phase!=='cook'||prep(q)!=null||q.lock||i<0||i>3||q.tutor&&(i!==2||q.running))return false;
    q.apps[i]=!q.apps[i];if(q.apps.some((v,j)=>j!==3&&v))ignite(g,q);
    return true;
  }
  function season(g,i,q=g.q) {
    if(g.phase!=='cook'||!q.running||q.off||prep(q)!=null||!Number.isInteger(i)||i<0||i>3||q.season[q.side][i]||
      q.tutor&&(i!==0||q.side===0))return false;
    const ok=q.flavors[q.side]===i;
    q.season[q.side][i]={ok,gold:ok&&onGold(g),side:q.side};
    return true;
  }
  function press(g) {
    const q=g.q;
    if(g.phase!=='cook'||q.press!==q.side||!q.running||q.off||prep(q)!=null||q.pin)return false;
    q.pin=inPress(q)?1:-1;
    return true;
  }
  function flip(g) {
    const q=g.q;
    if(g.phase!=='cook'||!q.running||q.off||prep(q)!=null||q.tutor&&(q.side!==0||!inZone(q)))return false;
    if(inSear(q))q.pass=1;
    else if(q.pass===1&&q.side===1&&q.sides[1]>=q.goal[1]-q.tol)q.pass=2;
    q.side=1-q.side;return true;
  }
  function ignite(g,q){
    q.running=true;
    if(!q.paid){q.paid=true;g.run.expenses+=q.cost}
  }
  const guests=g=>[g.q,g.run.other,...g.run.queue].filter(Boolean);
  const capacity=g=>g.day===1&&g.run.i<3?1:g.day<3?2:3;
  const guest=(g,no=g.run.focus)=>guests(g).find(t=>t.no===no);
  function select(g,no){
    if(g.phase!=='cook')return false;
    const r=g.run,t=guest(g,no);
    if(!t)return false;
    const index=r.queue.indexOf(t);
    if(t===r.other){
      r.other=g.q;g.q=t;
    }else if(index>=0&&!g.q.running){
      r.queue[index]=g.q;g.q=t;
    }
    r.focus=no;return true;
  }
  // The second CPU is a real plate with its own apps, thermal inertia,
  // timers and score. The selected plate is always g.q.
  function core(g){
    const r=g.run;
    if(g.phase!=='cook'||g.day<5||!g.q.running)return false;
    if(r.other)return select(g,r.other.no);
    if(!r.queue.length)return false;
    const next=r.queue.includes(guest(g))?guest(g):r.queue[0];
    r.queue.splice(r.queue.indexOf(next),1);
    r.other=g.q;g.q=next;r.focus=next.no;
    next.core=1-r.other.core;
    const mask=[2,4,5][temps.indexOf(next.targets[0])];
    if(prep(next)==null)next.apps=next.apps.map((_,i)=>!!(mask&(1<<i)));
    ignite(g,next);
    return true;
  }
  const rested=q=>q.rested>=q.rest;
  const cookedEnough=q=>q.sides.every((v,i)=>v>=q.goal[i]-q.tol);
  function plate(g){
    const q=g.q;
    if(g.phase!=='cook'||!q.running||q.tutor||q.plated||q.torching||q.crust||prep(q)!=null)return false;
    q.off=!q.off;
    if(!q.off)q.rested=0;
    return true;
  }
  function topping(g,i){
    const q=g.q;
    if(g.phase!=='cook'||!q.off||!rested(q)||!finishedHeat(q)||q.steps[q.plated]!==i||!cookedEnough(q))return false;
    q.plated++;return true;
  }
  const gpuOwner=g=>[g.q,g.run.other].find(t=>t?.task?.mode==='gpu'||t?.torching);
  const finishedHeat=q=>!q.torch||!!q.crust;
  function torch(g,q=g.q){
    if(g.phase!=='cook'||finishedHeat(q)||!q.off||!rested(q)||!cookedEnough(q))return false;
    if(!q.torching){
      if(gpuOwner(g))return false;
      q.torching=true;
    }else{
      q.torching=false;
      q.crust=q.glaze>=.56&&q.glaze<=.91?1:-1;
      notify(g,q.crust===1?'脆壳炙得刚好！+12 币':'炙烤偏离绿区，仍可装盘。',q.crust===1?'gold':'miss');
    }
    return true;
  }
  function work(g,mode){
    const q=g.q,t=q.task;
    if(g.phase!=='cook'||!t||t.done>=t.work||prep(q)!=null||!['cpu','gpu'].includes(mode))return false;
    if(t.mode===mode){t.mode='';return true}
    if(mode==='gpu'&&(g.day<7||gpuOwner(g))||mode==='cpu'&&q.lock)return false;
    ignite(g,q);t.mode=mode;return true;
  }
  function notify(g,msg,tone='soft'){g.run.notice={msg,tone}}
  function progress(g,k){
    const j=g.run.jobs[k];
    if(!j)return null;
    const info=C.extras[k][j.id];
    return {target:guest(g,j.no),info,ready:j.time>=info[3],time:j.time,limit:info[4]};
  }
  // Stations are bound to ticket numbers, never to positions in the queue.
  function station(g,k){
    const r=g.run;
    if(g.phase!=='cook'||!g.q.running||![0,1].includes(k))return false;
    const j=progress(g,k),t=j?j.target:guest(g);
    const e=t?.extras[k];
    if(!e||e.served)return false;
    const [name,,cost]=C.extras[k][e.id];
    if(!j){
      r.jobs[k]={no:t.no,id:e.id,time:0};
      r.expenses+=cost;
      return true;
    }
    if(!j.ready){
      if(k===1){notify(g,'小食还没熟，等绿灯再捞。');return false}
      r.jobs[k]=null;r.spills++;
      notify(g,'这杯没倒够，重新接一杯吧。','miss');return false;
    }
    r.jobs[k]=null;
    e.served=true;e.early=r.queue.includes(t);
    const plus=e.early?(k?8:12):4;
    if(e.early){t.wait+=plus;t.waitMax+=plus;r.ahead++}
    else t.limit+=plus;
    if(k===0)r.drinks++;else r.sides++;
    notify(g,C.people[t.who].name+' 收到'+name+'，'+(e.early?'等位':'耐心')+' +'+plus+' 秒','gold');
    if(t.extras.every(v=>!v||v.served))r.focus=g.q.no;
    return true;
  }
  function clearJobs(r,no){
    for(let k=0;k<2;k++)if(r.jobs[k]?.no===no)r.jobs[k]=null;
  }
  function leave(g,t){
    const r=g.run;
    clearJobs(r,t.no);
    if(r.focus===t.no)r.focus=g.q.no;
    if(t===r.other)r.other=null;
    else r.queue.splice(r.queue.indexOf(t),1);
    r.i++;r.walked++;r.miss++;r.streak=0;
    notify(g,C.people[t.who].name+' 等太久，带着空肚子走了。','miss');
  }
  const snackRate=g=>g.day>=7&&!gpuOwner(g)?1.4:Math.max(g.q.temp,g.run.other?.temp||0)>=125?1.2:1;
  function serviceTick(g,dt){
    const r=g.run;
    for(const t of [...r.queue]){
      t.wait-=dt;
      if(t.wait<=0)leave(g,t);
    }
    if(r.issued<r.count&&guests(g).length<capacity(g)&&(r.arrival-=dt)<=0){
      const t=ticket(g);r.queue.push(t);r.arrival=g.day>=5?6:8;
      notify(g,C.people[t.who].name+' 来了，点头像可先做配餐。');
    }
    r.jobs.forEach((job,k)=>{
      if(!job)return;
      const [, , ,green,end]=C.extras[k][job.id],before=job.time;
      job.time+=dt*(k?snackRate(g):1);
      if(job.time>=green&&g.auto[k?4:1]===1){
        station(g,k);
      }else if(job.time>end){
        r.jobs[k]=null;r.spills++;
        notify(g,k?'小食烤焦了，请重新下锅。':'饮料溢出了，请重新接一杯。','miss');
      }else if(before<green&&job.time>=green)notify(g,k?'小食出锅啦！按 S 捞起。':'水位刚好！按 D 停杯。','ready');
    });
  }
  function tick(g,dt){
    if(g.phase!=='cook'||!g.q.running||dt<=0)return;
    const q=g.q;
    if(q.tutor&&q.sides[q.side]>=q.goal[q.side])return;
    g.totals.play+=dt;
    serviceTick(g,dt);
    if(g.run.other)heatPlate(g,g.run.other,dt);
    heatPlate(g,q,dt);
  }
  function heatPlate(g,q,dt){
    const side=q.side;
    q.elapsed+=dt;
    if(!q.tutor&&q.elapsed>=q.limit){
      if(q===g.q)serve(g,true);else leave(g,q);
      return;
    }
    if(prep(q)!=null)return;
    const task=q.task;
    if(task?.mode){
      const gpu=task.mode==='gpu';
      g.run.power+=dt*(gpu?.74:.21);
      task.done=Math.min(task.work,task.done+dt*(gpu?1.6:1));
      if(task.done>=task.work){
        task.mode='';g.run.pc++;g.run.computing+=task.pay;
        g.run.income+=task.pay;g.totals.revenue+=task.pay;
        notify(g,task.name+' 完成，委托费 +'+task.pay+' 币！','gold');
      }
    }
    const target=prediction(q),rate=.74*(1+.25*g.up[0])*(q.lock?1.7:1);
    q.temp+=(target-q.temp)*(1-Math.exp(-dt*rate));
    q.lock=Math.max(0,q.lock-dt);
    q.hot=q.temp>=cutoff(g)?q.hot+dt:0;
    if(q.hot>=2){
      q.trips++;g.run.trips++;g.run.expenses+=8;
      q.apps.fill(false);q.hot=0;q.lock=3;
      if(task?.mode==='cpu')task.mode='';
    }
    const watts=q.apps.reduce((t,v,i)=>t+(v?[.09,.17,.26,.1][i]:0),.025);
    g.run.power+=dt*watts*(1-g.up[3]*.2);
    if(q.off){
      if(cookedEnough(q))q.rested=Math.min(q.rest,q.rested+dt);
      if(!finishedHeat(q)){
        if(g.auto[9]===1&&!q.torching)torch(g,q);
        if(q.torching){
          q.glaze=Math.min(1,q.glaze+dt/3);
          g.run.power+=dt*1.2;
          if(q.glaze>=1||g.auto[9]===1&&q.glaze>=.56)torch(g,q);
        }
      }
      if(g.auto[7]===1&&cookedEnough(q)&&rested(q)&&finishedHeat(q)&&q.plated<q.steps.length){
        q.plated=q.steps.length;notify(g,'摆盘台完成了'+C.menu[q.item].name+'。','gold');
      }
      return;
    }
    const t=q.targets[side];
    const speed=clamp((q.temp-54)/(t-54),0,1.45);
    const add=dt*speed*65/C.menu[q.item].time;
    q.degree+=add;
    // Give partial credit for a correct program while the metal is still
    // heating/cooling, especially on the second face in rain or wind.
    if(Math.abs(q.temp-t)<=span(g))q.ideal+=add;
    else if(Math.abs(target-t)<=span(g))q.ideal+=add*.5;
    q.sides[side]=Math.min(q.tutor?q.goal[side]:100,q.sides[side]+add);
    q.peak=Math.max(...q.sides);
    if(g.auto[3]===1&&!q.pin&&inPress(q))q.pin=1;
    if(g.auto[5]===1&&missing(q,side)&&onGold(g))season(g,q.flavors[side],q);
    if(g.auto[6]===1)baste(g,q);
    if(g.auto[8]===1&&cookedEnough(q)&&!q.tutor){
      q.off=true;notify(g,C.menu[q.item].name+' 已自动移盘。');
    }
  }
  function serve(g,timeout=false) {
    const q=g.q,r=g.run;
    if(g.phase!=='cook'||(!timeout&&!q.running)||q.tutor&&(!inZone(q,0)||!inZone(q,1)||!clean(q)))return false;
    const cooked=q.sides.map((v,i)=>Math.max(0,25-Math.max(0,Math.abs(v-q.goal[i])-q.tol)*1.6));
    const seasoning=clean(q);
    const gold=q.season.flat().filter(v=>v?.gold).length;
    const omitted=q.extras.filter(e=>e&&!e.served).length;
    const plated=q.plated===q.steps.length;
    const heat=stable(q),goodHeat=heat>=80;
    let score=Math.round(cooked[0]+cooked[1]+(seasoning?20:0)+Math.min(20,heat*.25)
      +Math.min(10,Math.ceil((q.limit-q.elapsed)*1.3))-(q.press>=0&&q.pin!==1?9:0)-q.trips*4);
    score-=omitted*16+(!plated?15:0)+(!rested(q)?8:0)+(q.baste&&!q.basted?12:0)+(q.sear&&q.pass!==2?14:0);
    if(q.torch&&q.crust!==1)score-=12;
    if(!seasoning||omitted||!plated)score=Math.min(score,75);
    const fail=timeout||q.peak>=100||q.sides.some((x,i)=>x<q.goal[i]*.55);
    score=fail?0:clamp(score,1,100);
    const grade=score>=93?'S':score>=78?'A':score>=60?'B':score>0?'C':'D';
    const nice=score>=78;
    let notes=[];
    if(timeout) notes.push('客人等太久了');
    else if(q.peak>=100) notes.push('食材烧焦了');
    else {
      q.sides.forEach((x,i)=>{if(!inZone(q,i))notes.push((i?'B':'A')+' 面'+(x<q.goal[i]?'偏生':'过火'))});
      for(const side of [0,1]){
        const label=side?'B 面':'A 面';
        if(wrong(q,side))notes.push(label+'多了'+q.season[side].map((v,i)=>v&&!v.ok?C.spices[i]:'').filter(Boolean).join('、'));
        if(missing(q,side))notes.push(label+'少了'+C.spices[q.flavors[side]]);
      }
      q.extras.forEach((e,k)=>{if(e&&!e.served)notes.push('少了'+C.extras[k][e.id][0])});
      if(!rested(q))notes.push('静置不足');
      if(!plated)notes.push('装盘未完成');
      if(q.torch&&q.crust!==1)notes.push(q.crust?'炙烤没收准':'缺少炙烤');
      if(q.baste&&!q.basted)notes.push('漏了'+C.bastes[q.item]);
      if(q.sear&&q.pass!==2)notes.push('没有按紫区复煎');
      if(q.press>=0&&q.pin!==1)notes.push('错过压烤');
      if(!goodHeat)notes.push('控温 '+heat+'%');
      if(q.trips)notes.push('触发过热');
    }
    const extraPay=fail?0:q.extras.reduce((sum,e,k)=>sum+(e?.served?C.extras[k][e.id][1]:0),0);
    const earned=Math.round(q.value*({S:1.24,A:1,B:.72,C:.42,D:0})[grade])+extraPay;
    r.streak=nice?r.streak+1:0;
    const promotion=q.featured&&nice?(popular(g)===q.item?35:22):0;
    const bonus=fail?0:gold*5+(q.pin===1?8:0)+(q.basted?6:0)+(q.pass===2?9:0)+(q.crust===1?12:0)+promotion+(nice?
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
        if(q.extras.every(e=>e?.served))r.combo++;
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
    clearJobs(r,q.no);
    g.result={score,grade,earned,bonus,total,notes,friend,mastered,heat,timeout,promotion,extraPay};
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
    restore,guests,capacity,guest,select,core,rested,cookedEnough,plate,topping,gpuOwner,work,progress,station,snackRate,missing,wrong,
    automate,prep,prepare,baste,inSear,searBand,finishedHeat,torch,
    prediction,cutoff,span,clean,inZone,stable,goldBand,onGold,pressBand,inPress,base,awards};
})(typeof module!=='undefined'?require('./content.js'):Content);
if(typeof module!=='undefined') module.exports=Kitchen;
