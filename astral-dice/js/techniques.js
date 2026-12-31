'use strict';
(()=>{
  // The response is resolved against the player's move and the state before the attack.
  // Countering a cast cancels its secondary effect. A time lock skips the whole cast.
  const counter={
    guard:['架起防御',1],flame:['点燃对手',3],pierce:['穿盾攻击',2],fist:['使用流星拳',0],
    vary:['换一招',null],hold:['保留 2 能量',null],spend:['消耗能量',null],low:['能量降至 2 以下',null],
    echo:['积攒 4 共鸣',null],active:['主动进攻',null],cool:['不用烈焰掌',null]
  };
  // Each chapter has three local species and a guardian. The final string is the consequence.
  const list=[
    [
      ['碎角冲锋','guard','rush','冲撞击碎护甲。格挡使它失衡。'],
      ['荧光放电','fist','sap','卷走 2 能量。用拳击碎发光触须。'],
      ['薄雾茧','flame','mend','结茧回复生命，灼烧会烧穿茧丝。'],
      ['合钳锁潮','pierce','shell','双钳重铸护盾。穿盾攻击可震碎旧盾。']
    ],[
      ['滚甲反弹','pierce','thorns','甲壳反弹伤害。穿盾攻击能挑开甲片。'],
      ['侧风翻卷','hold','steal','卷走 3 共鸣。留 2 能量可稳住重心。'],
      ['地脉重组','flame','plate','岩块凝成厚盾，着火的岩层无法重组。'],
      ['碎环坠落','guard','quake','三块碎岩依次坠落。防御会反震巨像。']
    ],[
      ['霜痕追猎','vary','frost','重复上一动作会被冻伤，再失去 1 能量。'],
      ['冰海突刺','guard','bite','穿刺并吸取生命。举盾压住背鳍。'],
      ['极光汲取','spend','sap','吸走 2 能量，先用耗能招式能打乱磁场。'],
      ['白夜冰封','flame','freeze','冰封能量并给时空锁结霜，灼烧能化冰。']
    ],[
      ['钴毒夹击','fist','toxin','毒钳叠加腐蚀。用拳打断。'],
      ['离子短路','low','current','用你剩余的能量导电，每点造成额外伤害。'],
      ['俯冲雷翼','guard','break','俯冲撕裂护甲并蓄力。格挡能折翼。'],
      ['逆向风眼','vary','whirl','同招会被风暴卷回，令你损失能量和共鸣。']
    ],[
      ['寒鳞蜕变','flame','molt','幼龙换鳞，恢复生命并生出护盾。'],
      ['潜海虹吸','pierce','drain','吸取生命和能量，用穿盾招击中鳃部。'],
      ['幽灯诱惑','active','steal','若躲在盾后，幽灯会抽走 3 共鸣。'],
      ['深渊换气','flame','regrow','深吸一口气并再生。连续灼烧可阻止再生。']
    ],[
      ['避雷角','guard','surge','蓄积雷电并强化下次攻击，接地防御可充能。'],
      ['吞云吐电','spend','current','雷云引爆剩余能量。耗能技可撕开云层。'],
      ['赤瞳凝视','vary','curse','重复招式使时空锁进入冷却，并被破甲。'],
      ['千眼齐鸣','low','storm','余能越多落雷越强。耗尽能量可反射落雷。']
    ],[
      ['拆骨','guard','loot','夺取 12 星砂炼成护盾。防御可截住它。'],
      ['吞石修补','fist','molt','咬碎矿石修复外壳。用拳把矿石打碎。'],
      ['合金反震','pierce','rebound','金属外壳震伤你并反射共鸣。'],
      ['吞星熔炉','pierce','forge','把已有护盾吞下转为生命。穿盾可炸开熔炉。']
    ],[
      ['猎血嚎叫','active','hunt','若只顾防守，狼会回血并蓄力。'],
      ['沙下伏击','flame','dive','从地下破甲突袭。火焰能把流沙烧成玻璃。'],
      ['熔岩沐浴','cool','absorb','这回合使用烈焰掌会令巨人吸收火焰回血。'],
      ['龙息倒灌','guard','ember','喷吐炽沙，附加两回合余烬。防御可清除。']
    ],[
      ['酸壳爆裂','pierce','toxin','甲壳迸出酸液。用穿盾攻击安全剥离。'],
      ['蜜语','echo','lure','共鸣不足时陷入诱惑，耗尽能量并让它回血。'],
      ['织金孢子','flame','spore','孢子造成腐蚀并吸收共鸣。灼烧可引爆孢子。'],
      ['晨星丝网','spend','web','黏丝使接下来两次行动中耗能招式更贵。']
    ],[
      ['昼侧灼光','guard','ember','留下两回合余烬。防御可以避开高温。'],
      ['日珥倒影','vary','mirror','复制重复动作。改用其他招式能击碎倒影。'],
      ['灼目封印','fist','curse','封锁时空锁并破甲。用拳击向独眼。'],
      ['晨昏双斩','vary','duality','重复的招式让昼夜双刃合击，削尽你的共鸣。']
    ],[
      ['恒星爆燃','low','flare','能量过高会引爆并点燃你。'],
      ['焚心蜕鳞','pierce','phoenix','凝成一枚火种。带火种时可复活一次。'],
      ['日轮反转','echo','eclipse','吞没共鸣来补充护盾。共鸣充足可逆转日轮。'],
      ['正午审判','guard','judgement','天火绕过护甲，举盾可反射天火。']
    ],[
      ['记忆撕咬','vary','erase','预判你的惯用招式。重复招式会失去共鸣。'],
      ['零点静电','hold','freeze','能量太低会被冻结，延长时空锁冷却。'],
      ['彼岸召回','flame','rewind','回到上回合的生命值。用灼烧锚定时间。'],
      ['昨日之我','vary','loop','重复招式会让她回到上回合的生命与护盾。']
    ]
  ].map(row=>row.map(([name,check,code,desc])=>({name,check,code,desc,hint:counter[check][0]})));
  function trait(ch,v,boss=false){return list[ch][boss?3:v]}
  function cast(s,offset=0){
    const b=s.battle;
    // Ordinary attacks keep their cadence when interrupted. Bosses telegraph an immediate new cast at half health.
    const period=b.boss?(b.angry?4:5):b.heavy?4:5;
    const first=b.angry?0:b.boss?2:1;
    return (b.index+offset)%period===first?trait(s.ch,b.variant,b.boss):null;
  }
  function meets(s,i,cost,tech){
    if(!tech)return false;
    const b=s.battle;
    switch(tech.check){
      case 'vary':return b.lastMove!==i;
      case 'flame':return b.burn>0||i===3;
      case 'pierce':return i===2||i===5;
      case 'hold':return b.energy-cost+(i===0?Star.fistCharge(s):i===1?2:0)>=2;
      case 'low':return b.energy-cost+(i===0?Star.fistCharge(s):i===1?2:0)<=2;
      case 'spend':return cost>0;
      case 'echo':return s.echo>=4;
      case 'active':return i!==1;
      case 'cool':return i!==3;
      default:return counter[tech.check][1]===i;
    }
  }
  function resolve(s,r,m,a,p,damage,energy,note){
    const b=s.battle,tech=m.tech;
    const hurt=scale=>{const n=Math.round(b.power*scale);r.dot+=n;note('追加伤害 '+n)};
    const mend=n=>{const old=b.hp;b.hp=Math.min(b.max,b.hp+Math.round(n));note('再生 +'+(b.hp-old))};
    const cover=k=>{let n=Math.round(b.power*k);b.shield+=n;note('敌盾 +'+n)};
    const drain=n=>{let k=Math.min(n,s.echo);s.echo-=k;note('共鸣 −'+k)};
    const slow=()=>{b.cd=Math.max(4,b.cd);note('时空锁冻结')};
    if(a.counter){
      note('破解 · '+tech.name);
      if(['shell','forge'].includes(tech.code))b.shield=0;
      if(['surge','storm','judgement','rush','quake','mirror','break','spore'].includes(tech.code)){
        damage(.8*p,true);note('反震');
      }else energy(1);
      if(tech.code==='surge')energy(1);
      return;
    }
    note(tech.name);
    switch(tech.code){
      case 'rush':b.broken=3;break;
      case 'sap':energy(-2);note('能量 −2');break;
      case 'mend':mend(b.power*1.6);break;
      case 'shell':cover(1.8);break;
      case 'thorns':hurt(.56);break;
      case 'steal':drain(3);break;
      case 'plate':cover(2);break;
      case 'quake':hurt(.75);break;
      case 'frost':hurt(.6);energy(-1);break;
      case 'bite':mend(r.taken);break;
      case 'freeze':energy(-2);slow();break;
      case 'toxin':b.corrode=3;break;
      case 'current':hurt(b.energy*.17);break;
      case 'break':b.broken=3;b.charged=true;break;
      case 'whirl':energy(-2);drain(3);break;
      case 'molt':mend(b.power);cover(.85);break;
      case 'drain':mend(r.taken);energy(-1);break;
      case 'regrow':mend(b.power*2.1);break;
      case 'surge':b.charged=true;break;
      case 'curse':slow();b.broken=3;break;
      case 'storm':hurt(b.energy*.22);energy(-1);break;
      case 'loot':{const take=Math.min(s.coins,12);s.coins-=take;cover(take/10);note('星砂 −'+take);break}
      case 'rebound':hurt(.51);drain(2);break;
      case 'forge':mend(b.power+b.shield*.86);b.shield=0;break;
      case 'hunt':mend(b.power*1.5);b.charged=true;break;
      case 'dive':b.broken=3;hurt(.4);break;
      case 'absorb':b.burn=0;mend(b.power*2);break;
      case 'ember':b.ember=2;break;
      case 'lure':b.energy=0;mend(b.power);break;
      case 'spore':b.corrode=3;drain(2);break;
      case 'web':b.web=2;note('缠绕 2');break;
      case 'mirror':hurt(a.i===1?.45:.88);break;
      case 'duality':hurt(.78);drain(8);break;
      case 'flare':hurt(.42);b.ember=2;break;
      case 'phoenix':if(!b.reborn)b.seed=true;break;
      case 'eclipse':cover(.68+s.echo*.33);drain(8);break;
      case 'judgement':hurt(1.04);break;
      case 'erase':drain(8);break;
      case 'rewind':case 'loop':
        if(b.previousHP>b.hp)mend(b.previousHP-b.hp);
        if(tech.code==='loop')b.shield=Math.max(b.shield,b.previousShield||0);
        break;
    }
  }
  Object.assign(Star,{trait,cast,meets,resolve});
})();
