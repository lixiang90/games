'use strict';
(()=>{
  const {worlds,relics,relic,forms,tiles,moves,actions,mods}=Star;
  const clamp=(v,min,max)=>Math.max(min,Math.min(v,max));
  const push=(s,t)=>{s.log.unshift(t);s.log.length=Math.min(9,s.log.length)};
  function random(s){
    let a=s.rng=(s.rng+0x6D2B79F5)>>>0;
    a=Math.imul(a^(a>>>15),a|1);a^=a+Math.imul(a^(a>>>7),a|61);
    return ((a^(a>>>14))>>>0)/4294967296;
  }
  const pick=(s,a)=>a[Math.floor(random(s)*a.length)];
  const sample=(s,a,n)=>{
    a=a.slice();let out=[];
    while(a.length&&out.length<n)out.push(...a.splice(Math.floor(random(s)*a.length),1));
    return out;
  };
  const has=(s,k)=>s.gear.includes(k);
  const world=s=>worlds[s.ch];
  const max=s=>Math.round((116+s.ch*9+s.bio*6+s.runs*14)*[1,.86,1.2][s.hull]*(has(s,'hp')?1.22:1));
  const atk=s=>Math.round((17+s.ch*2+s.gun+s.runs*1.65)*[1,1.18,.92][s.hull]*(has(s,'force')?1.22:1)*(s.ch===10?1.12:1));
  const armor=s=>Math.floor(s.ch/3)+s.armor;
  const critical=s=>.09+(has(s,'lens')?.18:0)+(s.hull===1?.08:0);
  const hullOK=(s,i)=>i===0||s.loop>1||(i===1?(s.deaths>0||s.ch>=1):s.ch>=4);
  const repairs=s=>Math.round(max(s)*((has(s,'pot')?.60:.35)+(s.core===4?.15:0)));
  const navCost=s=>has(s,'map')?1:2;
  const level=s=>1+s.ch+s.deaths+11*(s.loop-1);
  const forkId=(s,n)=>Star.plan(s).belongs[n]||0;
  const jump={5:10,19:30,23:9,31:17};
  const jumps=s=>s.jumps||jump;
  const branch=(s,n)=>s.routes[forkId(s,n)]||0;
  const tile=(s,n,alt=branch(s,n))=>s.cleared[n]?'salvage':(alt?s.alt[n]:s.board[n])||s.board[n];
  function points(w,h,s){
    const ch=s.ch;
    if(s.layout===2){
      const P=Star.plan(s),scale=p=>({...p,x:p.x*w,y:p.y*h});
      return {a:P.a.map(scale),b:Object.fromEntries(Object.entries(P.b).map(([k,v])=>[k,scale(v)]))};
    }
    // A previously started board keeps its geometry until the next chapter or revival.
    const a=[],b={};
    const form=ch%3;
    const nudge=(n,f)=>Math.sin(n*1.23+form*2)*f;
    const add=(x,y,i)=>a.push({x:x*w*.01,y:y*h*.01,n:i});
    for(let i=0;i<39;i++){
      if(i<8)add(7.5+i*11.12,89+nudge(i,1.7),i);
      else if(i%8===0)add(i%16?93.5:6.5,89-18.45*(i/8-.5),i);
      else{
        const row=Math.floor(i/8),j=i%8-1;
        const x=row===4?20+j*12.8:row%2?85-11.66*j:15+11.66*j;
        const fork=forkId(s,i);
        const y=89-row*18.45+nudge(i,fork?.55:1.4)+(i===33?1.6:0)+(i===38?1:0);
        add(x,y+(fork?5:0),i);
        if(fork)b[i]={x:x*w*.01,y:(y-5.35)*h*.01,n:i,alt:1};
      }
    }
    if(ch%3===1)for(const p of [...a,...Object.values(b)])p.x=w-p.x;
    return {a,b};
  }
  // Shared coastline for the board renderer and combat. Positive heights are solid land.
  const terrainNames=[['琥珀沙洲','甲烷湖'],['浮石岛','碎环云海'],['逆行冰原','冰裂深海'],['苍蓝浮礁','风暴云海'],['寒冰陆架','冰下海洋'],['赤色云礁','雷暴云海'],['谷神石林','陨石尘流'],['绯红台地','流沙河'],['晨星花谷','酸蚀湖'],['黑铁山脊','熔岩河'],['日冕石坛','等离子海'],['永夜雪原','氮冰河']];
  function height(x,y,id){
    // Curving channels, wide bays and reefs. Shore detail is added at render time.
    const a=x*11+id*7,b=y*12+id*3;
    const h=.49*Math.sin(a*.87+b*.3)+.34*Math.sin(b*1.41-a*.47)+
      .26*Math.sin(a*.89+b*1.8+Math.sin(a))+.18*Math.cos(a*2.5-b)+.07*Math.sin(a*5.3+b*5.2);
    const sea=[.08,.14,-.18,.27,.19,.21,-.28,-.24,-.12,-.18,.2,-.22][id];
    const shore=h-sea+(y-.5)*.34+Math.max(0,y-.77)*2-Math.max(0,.29-y)*11;
    const u=x-.5,v=y-.55,r=Math.sqrt(u*u+v*v*1.4);
    switch(id){
      case 0:return shore-1.36*Math.exp(-((x-.68)**2*98+(y-.68)**2*84));
      case 1:return .56*shore+.5*Math.sin(26*r-2.7);
      case 2:return shore*.66+.38*Math.cos(x*19+y*5);
      case 3:return shore*.42-.38*Math.sin(33*r+2*Math.atan2(v,u))-.09;
      case 4:return shore*.7+.48*Math.cos(32*(y-x*.32)+Math.sin(x*9));
      case 5:return .66*shore+.51*Math.cos(29*Math.sqrt(u*u*.66+v*v*2));
      case 6:return .52*shore+.57*Math.cos(27*x)*Math.sin(27*y);
      case 7:return shore*.52+.4-Math.max(0,1.53-Math.abs(v+.31*u+.07*Math.sin(18*u))*11);
      case 8:return .68*shore+.38*Math.cos(7*Math.atan2(v,u)+3*r);
      case 9:return .42*shore+.44*Math.sin(26*x+5*y);
      case 10:return .44*shore+.52*Math.cos(38*r);
      case 11:return .38*shore+.54*Math.sin(20*Math.abs(u)+19*Math.abs(v));
      default:return shore;
    }
  }
  // The distant ridge is solid. Each guardian has its own arena beyond it.
  const arena=[true,false,true,true,true,true,false,false,false,false,true,false];
  const nodes=worlds.map(w=>points(1,1,{ch:w.i}));
  function ground(s,n=s.pos,alt=branch(s,n)){
    const list=s.layout===2?Star.plan(s):nodes[s.ch],p=alt&&list.b[n]||list.a[n],wet=n===38?arena[s.ch]:p.y>=.212&&height(p.x,p.y,s.ch)<0;
    return {wet,name:terrainNames[s.ch][wet?1:0],effect:wet?'精准防御额外获得 1 共鸣。':'每场首次流星拳额外获得 1 能量。'};
  }
  function species(s,n=s.pos,alt=branch(s,n)){
    const v=(n*5+s.ch*3+s.runs+s.loop+alt)%7;
    return v<2?2:ground(s,n,alt).wet?1:0;
  }
  function map(s){
    let b=Array(39),pool=['fight','fight','event','event','chest','fight','heal','forge','shop','bet','relic','fight','fight','elite','event','chest'];
    let shuffle=sample(s,pool,pool.length);
    for(let n=0;n<=38;n++)b[n]=shuffle[n%shuffle.length];
    Object.assign(b,{0:'base',1:'chest',2:'fight',3:'event',4:'fight',5:'up',6:'relic',8:'shop',9:'fight',10:'fork',11:'heal',12:'event',13:'chest',15:'fight',16:'heal',18:'guard',19:'up',21:'event',22:'shop',23:'down',24:'fight',26:'fork',27:'chest',28:'heal',29:'shop',30:'fight',31:'down',32:'relic',33:'elite',34:'forge',35:'heal',36:'fight',37:'chest',38:'boss'});
    if(s.ch||s.runs||s.loop>1){
      const bag=sample(s,['fight','elite','event','fight','chest','relic','fight','bet','forge','shop','fight','heal','event','fight'],14);
      [1,2,3,4,6,7,8,14,15,17,20,21,25,32].forEach((n,i)=>b[n]=bag[i]);
      if(s.ch>=4)b[14]='elite';
    }
    Object.assign(b,{5:'bet',10:'event',19:'forge',23:'chest',26:'fight',31:'event'});
    Star.assign(s,b);
  }
  function heal(s,n){const v=Math.min(max(s)-s.hp,Math.round(n));s.hp+=v;return v}
  function nav(s,n){s.nav=clamp(s.nav+n,0,9)}
  function packs(s,n){s.packs=clamp(s.packs+n,0,5)}
  function start(s){
    s.pos=0;s.routes={};s.cleared={};s.gear=[];s.skills=[];s.echo=0;s.hp=max(s);s.nav=2+(s.ch===0?1:0)+(s.core===11?2:0);s.packs=1+(s.ch===11&&s.runs>0?1:0);
    s.phase='board';s.battle=null;s.choice=null;s.last=0;s.boon='';s.steps=0;s.events=[];s.log=[];s.used={};
    map(s);push(s,world(s).intro);
  }
  function fresh(seed=Math.floor(Math.random()*4294967296)){
    const s={ver:1,rng:seed>>>0,loop:1,ch:0,deaths:0,runs:0,gun:0,bio:0,armor:0,hull:0,core:-1,coins:35,archive:[],bestiary:Array(48).fill(0),rolls:0,kills:0,turns:0,seconds:0,bosses:0,warp:false};
    start(s);return s;
  }
  function outfit(s,i){
    if(!hullOK(s,i)||s.pos!==0||s.phase!=='board')return;
    s.hull=i;s.hp=max(s);
  }
  function setCore(s,i){
    if(s.pos!==0||s.phase!=='board'||!Number.isInteger(i)||i<0||i>=Math.min(12,s.bosses))return;
    if(s.core===11)nav(s,-2);
    s.core=i;if(i===11)nav(s,2);
  }
  function gain(s,k){
    if(!k||has(s,k)){s.coins+=30;return}
    const hp=max(s);
    s.gear.push(k);if(!s.archive.includes(k))s.archive.push(k);
    s.hp+=max(s)-hp;
    if(k==='map')nav(s,2);
    if(k==='pot')packs(s,1);
    push(s,'装配遗物 · '+relic(k).name);
  }
  const pool=s=>relics.filter(r=>!has(s,r.id)).map(r=>r.id);
  const choice=(s,kind,title,desc,options)=>{s.phase='choice';s.choice={kind,title,desc,options}};
  const opt=(title,desc,act,value=0,cost=0)=>({title,desc,act,value,cost});
  const give=(id,cost=0)=>opt(relic(id).name,relic(id).desc,'relic',id,cost);
  const repair=(s,n,cost=0)=>opt('疗伤','恢复 '+Math.round(max(s)*n)+' 点生命','heal',n,cost);
  function draft(s,title='遗迹',msg='选一件随身携带。持续到本章胜利或战败。'){
    let a=sample(s,pool(s),3).map(id=>give(id));
    if(!a.length)a.push(repair(s,.55),opt('收集星砂','获得 30 星砂','money',30));
    choice(s,'relic',title,msg,a);
  }
  function workshop(s){
    const a=sample(s,[0,1,2,3,4].filter(i=>!s.skills.includes(i)),3);
    if(!a.length)return draft(s);
    choice(s,'forge','战技工坊','可以强化一项战技，持续本次冒险。',a.map(i=>opt(actions[i]+' · 改',mods[i],'mod',i)));
  }
  function shop(s){
    const price=n=>Math.round(n*(s.ch===6?.75:1)*(s.core===6?.7:1));
    choice(s,'shop','旅人交易站','可以连续购买。离站后不会再次补货。',[
      ...sample(s,pool(s),2).map(id=>give(id,price(49))),
      repair(s,.40,price(23)),opt('急救包','获得 1 个急救包','pack',1,price(26)),opt('校准器','增加 2 次校准','nav',2,price(19)),opt('离开交易站','继续向前冒险','go')]);
  }
  const signals=[
    ['坠落的驮兽','一头驮兽滑下断崖。你救起它时，只来得及捞起一件货物。','pack','money'],
    ['逆行的向导','她知道一条更快的小路，条件是你得闭上眼睛。','jump','nav'],
    ['刻痕','石头上刻着失传的拳法。落款竟是你自己的名字。','risk','forge'],
    ['求救浮标','浮标上趴着一只戴太空头盔的猫，正用前爪护着半块星石。','rescue','pack'],
    ['无人的帐篷','帐篷里亮起两盏灯。一盏照着药箱，另一盏露出一排尖牙。','heal','duel'],
    ['无名墓园','你找到了一块刻着自己名字的碑。脚边的泥土还是湿的。','risk','nav'],
    ['群星的赌局','一台老旧的六面骰机亮起灯光。最高赔率的灯泡已经烧坏。','bet','money'],
    ['留声机','电台里有人哼着地球上的小调。尽头是一段温柔的倒计时。','echo','heal'],
    ['沉睡的哨兵','一只酣睡的巨兽挡住去路。也许能踩着它的脊背跳过去。','duel','jump'],
    ['补给请求','营地里有个孩子受了伤。家长想用祖传的东西换些药品。','rescue','echo'],
    ['蓝色冰尘','冰晶会在皮肤上留下伤痕，但融化后却是珍贵的药物。','risk','heal'],
    ['旧物拍卖','货架上摆着一盏又一盏旧灯。灯光越暗，价钱越高。','mystery','forge'],
    ['陨星雨','陨星组成一面不断变化的墙。背后传来急促的低吼。','jump','duel'],
    ['过期的家书','信封里夹着一张家庭合影，背面写着下一座营地的方位。','nav','echo'],
    ['能源潮汐','星风吹过你的围巾。你可以把捕获的能量注入掌心。','pack','forge'],
    ['孤独的守灯人','他擦了四十年透镜。今天他想用最后一点光帮你翻过山岭。','mystery','jump'],
    ['追踪足迹','脚印延伸到岩壁背后。身后传来重重的喘息。','duel','nav'],
    ['流浪的工匠','工匠收集了很多用兽骨打磨的护符。他说，带上就能回家。','mystery','heal']
  ];
  function signal(s){
    if(s.events.length>=signals.length)s.events=[];
    const i=pick(s,signals.map((_,i)=>i).filter(i=>!s.events.includes(i)));s.events.push(i);
    const [title,desc,a,b]=signals[i],dict={
      money:opt('收集星砂','获得 24 星砂','money',24),pack:opt('保留物资','获得 1 个急救包','pack',1),
      nav:opt('标记路径','增加 3 次校准','nav',3),forge:opt('练习战技','选择一项战技强化','forge'),
      heal:repair(s,.33),jump:opt('踏星飞跃','前进 4 格，仍会触发岔路和兽巢','jump',4),
      echo:opt('记录共鸣','共鸣 +5，获得 12 星砂','echo'),duel:opt('迎击精英','战胜后必得遗物','duel'),
      risk:opt('冒险搜寻','损失 16% 最大生命，任选一件遗物','risk'),
      mystery:opt('购入旧物','从三件遗物中选一件','draft',0,25),rescue:opt('送出急救包','交出 1 个急救包，任选一件遗物','rescue'),
      bet:opt('赌一把','投一次矿脉骰，最高获得 72 星砂','bet')};
    const options=[dict[a],dict[b],opt('静默通过','回收 8 星砂','money',8)];
    choice(s,'event',title,desc,options);
  }
  function bet(s){
    choice(s,'bet','星砂矿脉','普通开采获得 18 星砂。深挖可投一次骰子，1 或 2 点会损失少量生命，3 至 6 点按点数获得星砂。',[
      opt('深挖一次','每点 12 星砂，低点数损失 12% 生命','mine'),opt('浅层开采','安全获得 18 星砂','money',18)]);
  }

  function landing(s,trail){
    const n=s.pos,k=tile(s,n);
    s.steps=0;s.phase='board';s.cleared[n]=true;
    push(s,'抵达 '+n+' 号 · '+tiles[k][0]);
    switch(k){
      case 'salvage':s.coins+=6;push(s,'沿路拾取 · 星砂 +6');break;
      case 'up':if(s.core===11)heal(s,max(s)*.25);s.pos=jumps(s)[n];trail.push({jump:true,n:s.pos});if(Star.plan(s).forks[s.pos]&&s.routes[s.pos]===undefined)fork(s);else landing(s,trail);break;
      case 'down':choice(s,'down','引力漩涡','脚下失稳！可以消耗一次校准，或跟随引力流滑回旧路。',[
        opt('稳住脚步','消耗 1 校准，停留在本格','brake'),opt('随波下滑','退至 '+jumps(s)[n]+' 号格，重新结算落点','fall',jumps(s)[n]),...(s.core===2?[opt('逆转引力','消耗核心能量，免费前进 4 格','jump',4)]:[])]);break;
      case 'shop':shop(s);break;
      case 'relic':draft(s);break;
      case 'event':signal(s);break;
      case 'forge':workshop(s);break;
      case 'bet':bet(s);break;
      case 'heal':choice(s,k,'疗愈泉','泉水里闪烁着星光。急救包也可以在战斗中使用，不消耗回合。',[repair(s,.52),opt('带走物资','获得 1 个急救包','pack',1),opt('校准星盘','增加 3 次校准','nav',3),opt('打捞星石','获得 18 星砂','money',18)]);break;
      case 'chest':s.coins+=18;choice(s,k,'补给箱','回收了 18 星砂，箱内还能带走一份物资。',[opt('战技秘卷','选择一项战技升级','forge'),opt('校准器','获得 2 次校准','nav',2),opt('急救包','获得 1 个急救包','pack',1),opt('兑换星砂','再获得 20 星砂','money',20)]);break;
      default:fight(s,k);
    }
  }
  function fork(s){
    s.cleared[s.pos]=true;
    const f=Star.plan(s).forks[s.pos];
    choice(s,'fork',Star.plan(s).name+' · 岔路','两条路在第 '+f.end+' 格汇合。'+(s.steps?'选好后继续前进 '+s.steps+' 格。':'选好后停在这里，等待下次掷骰。'),Star.routes(s));
  }
  function advance(s,n,trail){
    s.steps=n;
    while(s.steps>0&&s.pos<38){
      s.pos++;s.steps--;trail.push({n:s.pos});
      if(Star.plan(s).forks[s.pos]&&s.routes[s.pos]===undefined){fork(s);return}
      if(s.pos===18&&!s.cleared[18])break;
    }
    landing(s,trail);
  }
  function roll(s,face=0){
    if(s.phase!=='board'||!Number.isInteger(face)||face<0||face>6||face&&s.nav<navCost(s))return;
    if(face)nav(s,-navCost(s));
    const n=face||1+Math.floor(random(s)*6),trail=[];
    s.last=n;s.rolls++;
    if(!face&&n>=5&&has(s,'luck'))heal(s,max(s)*.08);
    push(s,(face?'定点':'掷骰')+' · 前进 '+n+' 格');
    advance(s,n,trail);return {trail,dice:n,from:s.pos};
  }
  function can(s,o){
    if(!o||o.sold||s.coins<o.cost)return false;
    if(o.act==='pack'&&s.packs>=5||o.act==='nav'&&s.nav>=9||o.act==='heal'&&s.hp>=max(s))return false;
    if(o.act==='rescue'&&s.packs===0||o.act==='brake'&&s.nav===0)return false;
    return true;
  }
  function choose(s,index){
    if(s.phase!=='choice')return;
    const c=s.choice,o=c.options[index];if(!can(s,o))return;
    const v=o.value,trail=[];
    if(c.kind!=='shop'||o.act==='go'){s.choice=null;s.phase='board'}else o.sold=true;
    s.coins-=o.cost;push(s,o.title);
    switch(o.act){
      case 'heal':heal(s,max(s)*v);break;
      case 'money':s.coins+=v;break;
      case 'pack':packs(s,v);break;
      case 'nav':nav(s,v);break;
      case 'relic':gain(s,v);break;
      case 'mod':s.skills.push(v);break;
      case 'forge':workshop(s);break;
      case 'bet':bet(s);break;
      case 'echo':s.echo=Math.min(8,s.echo+5);s.coins+=12;break;
      case 'duel':fight(s,'elite');break;
      case 'draft':draft(s);break;
      case 'rescue':packs(s,-1);draft(s);break;
      case 'risk':s.hp-=Math.round(max(s)*.16);if(s.hp<=0)die(s,'落石撞击');else draft(s);break;
      case 'jump':advance(s,v,trail);break;
      case 'route':s.routes[s.pos]=v;if(!v)heal(s,max(s)*.18);else{s.coins+=18;s.echo=Math.min(8,s.echo+2)}
        if(s.steps)advance(s,s.steps,trail);break;
      case 'brake':nav(s,-1);break;
      case 'fall':if(s.ch===2)nav(s,2);s.pos=v;trail.push({n:v,jump:true});landing(s,trail);break;
      case 'mine':{
        const d=1+Math.floor(random(s)*6),dmg=d<=2?Math.round(max(s)*.12):0;
        s.coins+=d*12;s.hp-=dmg;
        const note='星砂 +'+d*12+(dmg?'，生命 −'+dmg:'');push(s,note);
        if(!s.hp||s.hp<0)die(s,'矿脉坍塌');
        return {trail,dice:d,note};
      }
    }
    return {trail};
  }
  function use(s){
    if(!['battle','board'].includes(s.phase)||s.packs<=0||s.hp>=max(s))return 0;
    const v=heal(s,repairs(s));if(s.core===4&&s.battle)s.battle.energy=Math.min(6,s.battle.energy+2);s.packs--;push(s,'应急治疗 · 生命 +'+v);return v;
  }
  const patterns=['amhga','camsa','dmaha','sgmah','hmsam','lacem','edmgm','dmsch','eamhg','mahle','msdgm','emchm'];
  const pattern=(ch,variant,heavy=false)=>patterns[(ch+variant+(heavy?4:0))%patterns.length];
  function fight(s,kind){
    const w=world(s),boss=kind==='boss',heavy=kind!=='fight',guard=kind==='guard';
    const variant=species(s);
    const name=boss?w.boss:(guard?'巢主 · ':heavy?'精英 · ':'')+w.foes[variant];
    const scale=1+.33*(s.loop-1);
    const hp=Math.round((17+2*s.ch)*(boss?20+s.ch*1.25:guard?11.3+s.ch*.21:heavy?9.6+s.ch*.13:6+variant*.7+s.ch*.10)*scale);
    const power=Math.round((15+s.ch*2.5)*(boss?1.47:guard?1.14:heavy?1.1:.82+variant*.05)*(s.ch===3?1.08:s.ch===10?1.12:1)*scale);
    s.battle={name,kind,boss,heavy,hp,max:hp,power,variant,turn:1,pattern:boss?w.a:pattern(s.ch,variant,heavy),index:0,angry:false,
      firstFist:true,wet:ground(s).wet,shield:boss&&s.ch===0?Math.round(hp*.16):0,burn:s.ch===8?1:0,cd:0,corrode:s.ch===8?1:0,charged:false,rails:0,strikes:0,broken:0,
      energy:clamp(2+(s.hull===0?1:0)+(s.ch===3?1:0)+(has(s,'bat')?2:0)-(has(s,'force')?1:0),0,6)};
    if(s.boon==='energy')s.battle.energy=Math.min(6,s.battle.energy+3);
    s.battle.impact=s.boon==='impact';s.boon='';
    s.phase='battle';s.echo=Math.min(8,s.echo+([10,11].includes(s.ch)?2:0)+(has(s,'nova')?3:0)+(s.core===10?2:0));push(s,'交战 · '+name);
  }
  function intent(s){
    const b=s.battle,tech=Star.cast(s),k=tech?'x':b.pattern[b.index%b.pattern.length];
    const p=b.power*(b.angry?1.18:1)*(1+(b.boss&&b.angry&&s.ch===7?b.index*.04:0)+Math.max(0,b.turn-15)*.10);
    const raw=Math.round((tech?(b.heavy?.96:.83):moves[k][1])*p*(b.charged?1.5:1));
    const dmg=raw===0?0:Math.max(1,Math.round(raw*(has(s,'shell')?.84:1)*(has(s,'pad')&&b.turn<3?.65:1)*(s.core===0&&b.turn===1?.5:1))-(!b.broken?Math.min(armor(s),Math.floor(raw*.32)):0));
    const guard=Math.round(p*1.6);
    const note=({s:'获得 '+guard+' 护盾',g:'下次命中伤害 +50%',l:'命中后吸取生命',e:'命中后破甲 2 回合',c:'命中后附加腐蚀',d:'命中后抽取能量'})[k]||'';
    return {k,tech,name:tech?tech.name:moves[k][0],dmg,guard,note:tech?tech.hint:note};
  }
  const fistCharge=s=>1+(has(s,'flux')?1:0)+(s.battle.firstFist&&!s.battle.wet?1:0);
  function skill(s,i){
    const b=s.battle,plus=s.skills.includes(i),base=atk(s),turn=b.turn,cost=[0,0,s.core===9&&b.rails<2?2:3,2,2,0][i]+(b.web&&[2,3,4].includes(i)?1:0);
    const power=[(has(s,'laser')?1.4:1)*(plus?1.35:1)*(s.ch===9&&turn%2?1.25:1),
      (1.42+(has(s,'plate')?.65:0)+(s.hull===2?.55:0))*(plus?1.45:1)*(s.ch===9&&turn%2===0?1.25:1),
      2.65*(has(s,'gun')?1.42:1)*(plus?1.4:1),plus?1.4:1,.65,3.35*(s.hull===1?1.35:1)][i];
    const mult=i===1?1:(has(s,'cross')&&b.hp<=b.max*.5?1.32:1)*(has(s,'coil')&&b.burn?1.4:1)*(s.core===7&&s.hp<=max(s)*.4?1.35:1);
    const value=Math.round(base*power*mult);
    const desc=['能量 +'+fistCharge(s),'能量 +2 · 反击','无视护盾','灼烧 '+(plus?5:3)+' 回合',Star.cast(s)?'打断招牌技':'推迟敌方行动','穿盾 · 消耗共鸣'][i];
    const tech=Star.cast(s),counter=!!tech&&(i===4||Star.meets(s,i,cost,tech));
    return {i,value,cost,desc,plus,counter,name:actions[i],disabled:b.energy<cost||i===4&&b.cd>0||i===5&&s.echo<8};
  }
  function die(s,by){
    s.hp=0;s.deaths++;s.runs++;s.phase='dead';s.cause=by;s.battle=null;s.choice=null;
    push(s,'倒在 '+s.pos+' 号格');
  }
  function victory(s,b){
    const money=(b.boss?56:b.heavy?26:12)+(has(s,'mint')?12:0)+(s.ch===1?4:0)+(s.core===6&&!b.heavy?6:0);
    s.coins+=money;s.kills++;s.bestiary[s.ch*4+(b.boss?3:b.variant)]++;s.battle=null;s.phase='board';
    if(has(s,'mint'))nav(s,1);
    const v=heal(s,max(s)*(.025+(has(s,'med')?.09:0)+(s.ch===4?.04:0)));
    const msg='战胜 '+b.name+'　星砂 +'+money+' · 恢复 +'+v;
    push(s,msg);
    if(b.boss){
      s.bosses++;s.phase='cleared';
      if(s.ch===11)s.warp=true;
    }else if(b.heavy){
      if(has(s,'key')&&!s.used.key){s.used.key=true;gain(s,pick(s,pool(s)))}
      draft(s,'精英战利品',msg);
    }else{
      const a=sample(s,pool(s),2).map(k=>give(k));if(!a.length)a.push(opt('收集星砂','获得 30 星砂','money',30));a.push(repair(s,.17));
      choice(s,'relic','战斗胜利',msg,a);
    }
  }

  function act(s,i){
    const b=s.battle;
    if(s.phase!=='battle'||!Number.isInteger(i)||i<0||i>5||skill(s,i).disabled)return;
    const a=skill(s,i),m=intent(s),p=atk(s),id=b.boss?s.ch:-1,def=i===1,stun=i===4,ult=i===5;
    const r={i,attack:0,taken:0,block:0,dot:0,crit:false,stun,k:m.k,enemy:m.name,status:[],title:actions[i]};
    const hpBefore=b.hp,shieldBefore=b.shield;
    const note=t=>r.status.push(t);
    const energy=n=>b.energy=clamp(b.energy+n,0,6);
    const dmg=(x,pierce=false)=>{
      let v=Math.round(x);
      if(!pierce){const blocked=Math.min(v,b.shield);v-=blocked;b.shield-=blocked;r.absorb=(r.absorb||0)+blocked}
      b.hp=Math.max(0,b.hp-v);r.attack+=v;
    };
    s.turns++;
    energy(-a.cost);
    if(!i){energy(fistCharge(s));b.firstFist=false}
    if(def){energy(2);b.corrode=0;b.broken=0;b.ember=0}
    if(b.web)b.web--;
    if(b.ember){r.dot+=Math.round(b.power*.33);b.ember--;note('余烬')}
    if(stun)b.cd=has(s,'pulse')?3:4;
    s.echo=ult?0:Math.min(8,s.echo+1+(stun&&a.plus?2:0));
    if(!def){
      r.crit=random(s)<critical(s);b.strikes++;
      if(r.crit&&has(s,'drain'))heal(s,max(s)*.04);
      const bonus=(b.strikes===1&&b.impact?1:0)+(b.strikes===1&&has(s,'ram')?1:0)+(has(s,'echo')&&b.strikes%4===0?.9:0);
      dmg(a.value*(r.crit?1.6:1)+bonus*p,i===2||ult);
      if(i===2){
        b.rails=(b.rails||0)+1;
        if(s.core===1&&b.shield){b.shield=0;energy(1);note('碎环')}
      }
      if(s.core===8&&!i&&b.burn)b.burn++;
      if(i===3)b.burn=a.plus?5:3;
      if(ult){
        if(s.hull===0)heal(s,max(s)*.16);
        if(has(s,'sun'))energy(3);
        if(s.core===10){energy(2);b.corrode=0}
      }
    }
    const fire=b.burn>0;
    if(fire){
      const heat=Math.round(p*.49*(has(s,'salt')?1.65:1)*(s.ch===7?1.4:1));
      b.burn--;dmg(heat,true);note('灼烧 '+heat);
    }
    if(b.broken)b.broken--;
    if(b.hp>0&&!stun){
      if(m.k==='s'){b.shield+=m.guard;note('敌盾 +'+m.guard)}
      if(m.k==='g'){b.charged=true;note('敌方蓄力')}
      if(m.dmg){
        if(s.core===5&&m.k==='h')energy(3);
        if(id===6&&m.k==='a')b.shield+=Math.round(p*.65);
        b.charged=false;
        r.block=def?Math.min(a.value,m.dmg):0;
        r.taken=m.dmg-r.block;
        if(def){
          const perfect=!r.taken;
          if(perfect){
            s.echo=Math.min(8,s.echo+1);
            if(has(s,'ice'))heal(s,max(s)*.06);
            if(s.ch===5)energy(1);
            if(b.wet)s.echo=Math.min(8,s.echo+1);
            if(s.core===3)s.echo=Math.min(8,s.echo+2);
            note('精准防御');
          }
          dmg(p*((perfect?.72:.3)+(s.hull===2?.32:0)+(has(s,'thorn')?1:0)+(a.plus?.35:0)));
        }
        if(r.taken){
          if(m.k==='d'||id===2&&m.k==='h'){
            energy(-1);if(id===9)b.shield+=Math.round(b.power*.83);note('能量 −1');
          }
          if(m.k==='e'){b.broken=2;note('破甲')}
          if(m.k==='l'&&b.hp>0){b.hp=Math.min(b.max,b.hp+Math.round(r.taken*.67));note('吸收')}
          if(m.k==='c'||id===3){b.corrode=3;note('腐蚀')}
        }
      }
      if(b.hp>0&&m.tech)Star.resolve(s,r,m,a,p,dmg,energy,note);
      if(b.hp>0&&b.boss){
        if(id===1&&b.turn%3===0)b.shield+=b.power;
        if(id===4&&!fire&&b.hp<b.max){b.hp=Math.min(b.max,b.hp+Math.ceil(b.max*.035));note('再生')}
        if(id===8&&b.turn%3===0&&!def)b.corrode=3;
        if((id===10&&b.turn%3===0&&!def)||(id===5&&b.turn%4===0)){r.dot+=Math.round(b.power*.55);note('风暴')}
      }
      b.index++;
    }else if(stun){
      if(m.tech){b.index++;note('打断 · '+m.name)}else note('阻断');
    }
    b.previousHP=hpBefore;b.previousShield=shieldBefore;b.lastMove=i;
    if(b.hp<=0&&b.seed&&!b.reborn){
      b.hp=Math.ceil(b.max*.22);b.seed=false;b.reborn=true;b.burn=0;note('火种复燃');
    }
    if(b.corrode>0&&b.hp>0){b.corrode--;r.dot+=Math.round(max(s)*.035)}
    s.hp-=r.taken+r.dot;
    if(b.hp>0&&b.boss&&b.hp<=b.max/2&&!b.angry){
      b.angry=true;b.pattern=world(s).b;b.index=0;r.phase=true;
      if(id===11){b.burn=0;b.shield+=Math.round(b.max*.17)}
      note('第二阶段');
    }
    if(s.hp<=0&&has(s,'safe')&&!s.used.safe){s.used.safe=true;s.hp=Math.round(max(s)*.35);note('不死鸟羽复生')}
    r.result='第 '+b.turn+' 回合 · '+a.name+'　造成 '+r.attack+'　承伤 '+(r.taken+r.dot);
    b.cd=Math.max(0,b.cd-1);b.turn++;
    push(s,r.result);
    if(b.hp<=0){s.hp=Math.max(1,s.hp);victory(s,b)}
    else if(s.hp<=0)die(s,b.name);
    return r;
  }
  const boostOptions=s=>[
    ['体魄强化','永久 +6 最大生命','bio'],['力量强化','永久 +1 基础攻击','gun'],
    s.armor<Math.min(7,Math.floor(s.ch/2)+1)?['钢铁之躯','永久 +1 护甲','armor']:['应急物资','永久 +3 生命，获得 1 个急救包','supply']
  ];
  function revive(s,i){
    if(s.phase!=='dead'||!boostOptions(s)[i])return;
    const k=boostOptions(s)[i][2];
    if(k==='supply')s.bio+=.5;else s[k]++;
    s.coins=Math.min(120,Math.ceil(s.coins*.5)+12);start(s);
    if(k==='supply')packs(s,1);
  }
  function next(s){
    if(s.phase==='cleared'){
      if(s.ch===11){s.phase='home';return}
      s.core=s.ch;s.ch++;s.runs=0;s.coins=Math.min(s.coins,110);start(s);
      s.phase='intro';return;
    }
    if(s.phase==='intro'){s.phase='board';return}
    if(s.phase==='home'&&s.warp){s.phase='win';return}
    if(s.phase==='win'){
      s.ch=0;s.core=11;s.runs=0;s.loop++;s.warp=false;s.coins=45;start(s);s.phase='intro';
    }
  }
  Object.assign(Star,{fistCharge,pattern,points,height,ground,species,clamp,random,pick,world,max,atk,armor,critical,repairs,hullOK,navCost,level,forkId,jump,jumps,setCore,branch,tile,fresh,outfit,roll,can,choose,use,intent,skill,act,boostOptions,revive,next,has});
})();
