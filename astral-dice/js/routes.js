'use strict';
(()=>{
  // Grid A…K runs west to east, 0…7 from the ridge to the foreground.
  // Each detour lists the cells strictly between its fork and its merge.
  const layouts=[
    ['潮滩与渡口','A7 B6 C7 D7 E6 F7 G7 H7 I6 H5 F5 E5 D5 C5 B4 A3 A2 B1 C1 D2 E2 F3 G3 H3 I4 J4 K3 K2 K1 J0 I0 H1 G1 F0 E0 D0 C0 B0 A0',{"10":"E4 D4 C4","26":"J3 I2 J1"},'礁滩 渡口 浅滩 海沟',{"5":10,"14":1,"22":32,"23":9}],
    ['环形阶梯','A5 A4 A3 B2 C1 D0 E0 F0 G0 H0 I1 J2 K3 K4 K5 J6 I7 H7 G7 F7 E7 D7 C6 B5 B4 C3 D2 E2 F2 G2 H2 I3 I4 H5 G5 F5 E5 D4 F4',{"4":"D1 E1 F1 G1","12":"J4 I5","27":"F3 G3"},'内环 外环 浮石 云涡 星桥 断环',{"19":35,"26":37,"30":11,"33":17}],
    ['冰川折返','K7 J6 K5 K4 K3 J2 K1 J0 I0 H1 H2 I3 J4 I5 H6 G7 F6 G5 G4 F3 G2 F1 E0 D1 D2 E3 D4 E5 D6 C7 B6 A7 A5 B4 A3 B2 A1 B0 C0',{"10":"H3 H4 H5","22":"E1 E2","29":"C6 C5 C4 B3"},'冰拱 裂隙 蓝冰 暗潮 雪坡 鲸道',{"5":10,"14":1,"19":27,"21":9}],
    ['风眼回旋','A1 B0 C0 D1 E1 F0 G0 H1 I1 J2 K3 J4 K5 J6 I7 H7 G6 F7 E7 D6 C7 B6 A5 B4 A3 B2 C2 D3 E2 F2 G2 H3 I4 H5 G4 F5 E5 D4 F4',{"8":"I2 I3","13":"I6 H6","24":"B3 C3"},'上风口 雷云 尾流 旋涡 风墙 风眼',{"23":37,"30":34,"32":13,"35":17}],
    ['断层双桥','B7 A6 B5 C5 D6 E7 F7 G6 H6 I7 J7 K6 J5 K4 J3 I4 H5 G4 F5 E5 F4 E3 D4 C3 B4 A3 B2 A1 B0 C1 D0 E1 F0 G1 H0 I1 J0 K1 K2',{"4":"E6 F6","9":"I6 I5 J4","22":"D3 D2 C2","29":"D1 E2 F2"},'冰架 深渊 海床 裂谷 冰洞 暗礁 极昼 极夜',{"7":17,"16":8,"19":3,"20":33}],
    ['雷暴赤斑','K2 J1 I1 H0 G1 F1 E0 D0 C1 B1 A2 A3 B4 A5 B6 C7 D6 E7 F7 G6 H7 I7 J6 K5 J4 K3 I3 H2 G3 F2 E3 D2 C3 D4 E5 F4 G5 H4 I5',{"5":"E1 D1 C2 B2","12":"C5 C6","23":"J5 I4","28":"F3 E4 D3"},'云阶 闪电 峡口 风暴 晴空 雷池 风眼 磁暴',{"19":34,"27":37,"33":16,"35":28}],
    ['碎星群岛','A6 B7 C6 B5 A4 B3 A2 B1 C2 D1 E0 F1 E2 F3 E4 D3 C4 D5 E6 F5 G6 H7 I6 J7 K6 J5 K4 J3 I4 H3 G4 G2 H1 G0 I0 J1 K0 K2 I2',{"7":"C0 D0","19":"G5 H5","28":"I3 H2"},'石径 断崖 东坡 矿坑 沙洲 陨坑',{"5":15,"16":4,"22":28,"31":12}],
    ['绯沙峡谷','A0 B1 A2 B3 A4 A5 B6 C7 D6 C5 D4 C3 D2 C1 D0 E1 F2 E3 F4 E5 F6 G7 H6 I7 J6 K7 K5 J4 K3 J2 K1 J0 I1 H0 G1 H2 G3 H4 I3',{"6":"B5 B4 C4","13":"D1 E2","23":"I6 J5","30":"J1 I2 H1"},'山口 崖壁 高地 谷底 河滩 热泉 沙丘 龙道',{"11":17,"12":2,"19":10,"27":37}],
    ['晨星花冠','A4 B5 A6 B7 C6 D7 E6 F7 G6 H7 I6 J7 K6 J5 K4 K3 J2 K1 J0 I1 H0 G1 F0 E1 D0 C1 B0 A1 B2 A3 C3 D2 E3 D4 E5 F4 G5 H4 G3',{"2":"B6 C5 D5","9":"H6 H5 I4 J4","19":"H2 G2 F2","27":"B1 C2"},'花茎 刺丛 琥珀 花粉 蜜径 毒蕊 晨露 酸雨',{"23":32,"24":31,"30":1,"34":8}],
    ['晨昏之脊','A7 B7 A6 B5 A4 B3 A2 B1 C0 D1 C2 D3 C4 D5 C6 D7 E6 F7 G6 F5 E4 F3 E2 F1 G0 H1 G2 H3 G4 H5 I6 J7 K6 J5 K4 J3 K2 J1 K0',{"5":"B2 C1","10":"C3 B4 C5","21":"F2 G1","27":"I4 I5"},'暮色 日冕 月影 日照 寒流 熔流 晚霞 白昼',{"2":14,"15":1,"25":37,"35":27}],
    ['日冕漩流','F7 E7 D6 C7 B6 A5 B4 A3 B2 C1 D0 E1 F0 G0 H1 I0 J1 K2 J3 K4 J5 K6 J7 I6 H7 G6 F5 E5 D4 C5 C3 D2 E3 F2 G3 H2 I3 H4 F4',{"6":"B3 C2","11":"F1 G1","19":"J4 I4 H5 H6","27":"E4 D3"},'光阶 耀斑 日珥 日食 火环 熔核 静区 冕洞',{"26":37,"31":10,"32":11}],
    ['镜像回环','A4 A5 B6 C7 D7 E6 F6 G5 H6 I7 J6 K5 K4 J3 K2 J1 I0 H1 G2 F3 E2 D1 C0 B1 A2 B3 C2 D3 E4 D5 C4 B5 C5 D6 E5 F5 G4 H3 I4',{"7":"H5 I5 J5","13":"I2 I1","20":"D2 C1","25":"C3 D4"},'左岸 右岸 昨日 明日 影子 本体 旧梦 黎明',{"19":37,"28":36,"31":25,"34":29}]
  ];
  const path=str=>str.split(' ').map(p=>[p.charCodeAt(0)-65,+p[1]]);
  const plans=layouts.map(([name,road,detours,labels,links],id)=>{
    const a=path(road),b={},forks={},belongs={},names=labels.split(' ');
    for(const [n,v] of Object.entries(detours)){
      const k=+n,steps=path(v);
      forks[k]={start:k,end:k+1+steps.length,names:names.splice(0,2)};
      steps.forEach((p,i)=>{b[k+i+1]=p;belongs[k+i+1]=k});
    }
    const xy=([x,y],n,alt=0)=>({
      x:.067+.0866*x+.006*Math.sin(3*y+id+1.7*x),
      y:.175+.1006*y+.006*Math.sin(2*x+id+y),n,alt
    });
    const primary=a.map((v,n)=>xy(v,n)),alt={};
    for(let k of Object.keys(b))alt[k]=xy(b[k],+k,1);
    return {name,forks,belongs,links,a:primary,b:alt};
  });
  const classic={name:'旧日航迹',forks:{10:{end:14,names:['补给','突袭']},26:{end:30,names:['补给','突袭']}},
    belongs:{11:10,12:10,13:10,27:26,28:26,29:26}};
  const plan=s=>s.layout===2?plans[s.ch]:classic;
  // Branch scenery changes what each path immediately grants, in addition to its tiles.
  const benefits=[
    [['恢复 18% 生命','health'],['共鸣 +2，星砂 +18','charge']],
    [['校准 +2，星砂 +8','nav'],['强化一击，下一场首击额外造成一次攻击伤害','impact']],
    [['急救包 +1，星砂 +6','pack'],['下一场战斗开始时获得 3 能量','energy']],
    [['恢复 12% 生命，校准 +1','rest'],['共鸣 +4，星砂 +12','echo']]
  ];
  function routes(s){
    const f=plan(s).forks[s.pos],idx=Object.keys(plan(s).forks).map(Number).indexOf(s.pos);
    return benefits[s.layout===2?(s.ch+idx)%benefits.length:0].map(([text,reward],i)=>({
      title:f.names[i]+' · '+(i?'险路':'稳路'),desc:text+'。',act:'route',reward,value:i,cost:0
    }));
  }
  function assign(s,b){
    const p=plans[s.ch],alt={};
    const safe=[['heal','event','chest','shop'],['chest','heal','shop','event'],['shop','chest','event','forge'],['heal','bet','chest','shop']];
    const risk=[['fight','elite','forge','relic'],['elite','relic','fight','forge'],['bet','elite','relic','fight'],['fight','forge','elite','relic']];
    Object.values(p.forks).forEach(({start,end},j)=>{
      b[start]='fork';
      const seed=(s.ch+j+s.runs+s.loop-1)%4;
      for(let n=start+1;n<end;n++){
        b[n]=safe[seed][n-start-1];alt[n]=risk[seed][n-start-1];
      }
    });
    s.layout=2;s.alt=alt;s.jumps={};
    for(let [key,other] of Object.entries(p.links)){
      let n=+key,d=other;
      // Reverse only complete pairs within one half. Never jump over the nest.
      if((s.runs+s.loop-1)%2&&n!==5&&d!==1&&!p.forks[d]&&(n<18)===(d<18)&&d<36)[n,d]=[d,n];
      s.jumps[n]=d;b[n]=n<d?'up':'down';
    }
    s.board=b;
  }
  Object.assign(Star,{plans,plan,routes,assign});
})();
