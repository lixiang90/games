'use strict';
globalThis.Ore = (()=>{
  const items={},recipes={},machines={},techs={};
  const raw=['iron','copper','coal','sand','lime','water','oil','bauxite'];
  const dirs=[[1,0],[0,1],[-1,0],[0,-1]],arrows=['→','↓','←','↑'];
  const key=(x,y)=>x+','+y;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const clone=v=>JSON.parse(JSON.stringify(v));
  function item(id,name,color,shape){
    items[id]={id,name,color:'#'+color,shape};
  }
  item('iron','铁矿石','6b8cba','ore');
  item('copper','铜矿石','e97e46','ore');
  item('coal','煤炭','475060','ore');
  item('sand','石英砂','e6b149','sand');
  item('lime','石灰石','9c9a87','ore');
  item('water','水','37bfe3','water');
  item('oil','原油','9061ba','oil');
  item('bauxite','铝土矿','be5949','ore');
  function machine(id,name,size,color,tech,desc){
    machines[id]={id,name,n:size,color:'#'+color,tech,desc};
  }
  machine('hub','集散中心',4,'09aa97','','四面的每一格都能收货。交付累计计入委托，库存可用于研发。');
  machine('belt','传送带',1,'647e93','','朝箭头方向运送。按住拖动可连续铺设，拐弯与合流会自动连接。');
  machine('mine','采集机',2,'269c9a','','覆盖矿脉或水域即可采集。地表资源不会耗尽。');
  machine('oven','熔炼炉',2,'f1853c','','熔炼矿石、玻璃与合金。箭头处出料，其他边缘都能进料。');
  machine('press','加工机',2,'4285da','metal','用轧制、拉丝或切削的方式加工金属和精密零件。');
  machine('split','分流器',1,'129eae','','从后面进料，自动轮流分给前、左、右三条畅通线路。');
  machine('bridge','立交带',1,'6676a5','','两条直线独立通过，互不混料。输入方向由来料决定。');
  machine('store','缓冲仓',2,'be8848','','存放 120 件货物，按入库顺序自动发出。');
  machine('mix','混合机',2,'34a77b','mixer','混合多种原料，生产建材、粉末和电池材料。');
  machine('assemble','装配厂',2,'8163bc','join','把零件组合为机械、电气设备与整机。');
  machine('filter','分拣器',1,'358ed8','sorting','从后面进料。选中的货物直行，其余货物由两侧送出。');
  machine('under','地下带',1,'53718c','sorting','成对放置同向端口，直线距离 2 至 10 格。两端之间可穿过其他建筑。');
  machine('refine','精炼厂',2,'b45a92','refine','处理原油、矿浆与高纯化学材料。');
  machine('lab','精密厂',2,'298eac','silicon','生产晶片、电路、传感器和高精密装备。');
  machine('freight','货运站',2,'139e93','freight','在远处的产线旁建立收货点，从任意一侧直接交付总仓。');
  machine('dock','调拨站',2,'4779cf','supply','每 2.5 秒从中心库存取出一件指定货物。下游堵塞时停止取货，原样送回不重复计数。');
  machine('boost','热电站',2,'e4972e','power','消耗煤炭或燃油，半径 7 格内的采集与生产速度提升 60%。范围重叠不叠加。');
  machine('bin','回收箱',1,'c87664','','销毁送入的货物，避免多余产物堵塞产线。');
  function recipe(id,name,color,shape,at,need,time,count,tech='',note=''){
    item(id,name,color,shape);
    recipes[id]={id,at,need,time,count,tech:tech||machines[at].tech,note};
  }
  recipe('bar','铁锭','879db6','bar','oven',{iron:1},1.6,1,'','将选矿、还原和浇铸合并成一次电炉加工。');
  recipe('cu','铜锭','e77e42','bar','oven',{copper:1},1.6,1);
  recipe('glass','玻璃','51bfc1','sheet','oven',{sand:2},2.5,2,'','以石英砂为主要原料。助熔剂和退火工序由炉内处理。');
  recipe('plate','铁板','8da5bd','sheet','press',{bar:1},1.25,2);
  recipe('wire','铜线','dc742e','wire','press',{cu:1},1.1,3);
  recipe('gear','齿轮','7a92b7','gear','press',{plate:2},1.8,1,'gears');
  recipe('coil','电磁线圈','ec7233','coil','press',{wire:3},1.6,1,'gears');
  recipe('steel','钢锭','536b88','bar','oven',{bar:2,coal:1},3,2,'steel','模拟含碳铁料的精炼和调碳。煤炭代表炼焦后的碳源。');
  recipe('pipe','钢管','607a91','pipe','press',{steel:1},1.7,2,'steel');
  recipe('cement','水泥','959887','bag','oven',{lime:2,sand:1},2.6,3,'mixer','窑烧熟料后研磨。黏土和石膏等辅料在工厂内补充。');
  recipe('concrete','混凝土','9b9b90','brick','mix',{cement:1,sand:1,water:1},2.2,3,'','水泥浆包裹砂石骨料，养护硬化后成为混凝土。');
  recipe('frame','结构架','627998','frame','assemble',{steel:1,plate:2},2.3,1);
  recipe('motor','电动机','3888b2','motor','assemble',{coil:1,bar:1,gear:1},3,1);
  recipe('pump','离心泵','5199ae','pump','assemble',{motor:1,pipe:2},2.8,1);
  recipe('fuel','燃油','db9737','can','refine',{oil:1},1.8,2);
  recipe('resin','树脂','cd80b3','drop','refine',{oil:2,water:1},2.8,3);
  recipe('plastic','塑料板','da8dbc','sheet','press',{resin:1},1.2,2,'refine');
  recipe('rubber','合成橡胶','526078','roll','refine',{oil:1,coal:1},2.6,2,'refine');
  recipe('cable','绝缘电缆','358278','wire','assemble',{wire:2,rubber:1},1.6,2,'cable');
  recipe('oxide','氧化铝','acbccb','bag','refine',{bauxite:2,water:1},3,2,'alu','铝土矿经提纯得到氧化铝，再送入电解工序制铝。');
  recipe('al','铝锭','adc4d4','bar','oven',{oxide:1,coal:1},2.2,2,'alu','以电解工序代替普通熔炼，碳源代表消耗的阳极。');
  recipe('alloy','轻合金','6ac4b8','bar','oven',{al:2,cu:1},3,3,'alu');
  recipe('silicon','工业硅','867897','crystal','oven',{sand:2,coal:1},2.8,2,'silicon');
  recipe('wafer','硅片','6b6fc5','wafer','lab',{silicon:1,water:1},2.4,2,'','纯化、长晶、切片和抛光都在精密厂内完成。');
  recipe('pcb','电路板','21a780','pcb','lab',{plastic:1,cu:1},2.5,2,'circuit');
  recipe('chip','控制芯片','414d8a','chip','lab',{wafer:1,pcb:1,wire:2},3.5,2,'circuit');
  recipe('cell','光伏板','3e79cf','solar','lab',{wafer:2,glass:2,wire:1},3.4,2,'solar');
  recipe('acid','电解液','b5bd41','drop','mix',{water:1,resin:1},2,2,'battery','以水和树脂表示凝胶电解质基料，电解盐由厂内补给。');
  recipe('battery','蓄电池','6caa50','battery','assemble',{acid:1,plate:1,coal:1},2.5,2,'battery','煤炭抽象表示工厂处理过的碳电极材料。');
  recipe('lens','光学镜头','49a6d2','lens','lab',{glass:2,al:1},2.5,2,'optic');
  recipe('sensor','视觉传感器','456b8a','sensor','lab',{lens:1,chip:1},3,1,'optic');
  recipe('robot','机械臂','e29633','robot','assemble',{motor:1,chip:1,frame:1},4,1,'auto');
  recipe('drone','无人机','3a9f9a','drone','assemble',{motor:2,battery:1,sensor:1},5,1,'flight');
  recipe('core','导航单元','8b78c2','core','lab',{chip:2,sensor:1,cable:1},4.8,1,'flight');
  recipe('sat','人造卫星','3787ce','sat','lab',{core:1,alloy:2,cell:2},7,1,'space','组装轻合金结构、导航单元与太阳能阵列，完成轨道载荷。');
  function tech(id,name,x,y,parents,cost,tip,symbol){
    techs[id]={id,name,x,y,parents,cost,tip,symbol};
  }
  tech('metal','金属成形',0,1,[],{bar:6},'开放加工机，可制造铁板与铜线。','plate');
  tech('sorting','分拣物流',0,0,[],{cu:10},'新增分拣器、地下带，全网传送带提速 40%。','wire');
  tech('mixer','建筑材料',0,2,[],{glass:8},'开放混合机，可制造水泥与混凝土。','concrete');
  tech('gears','机械加工',1,1,['metal'],{plate:12,wire:12},'可切削齿轮、绕制电磁线圈。','gear');
  tech('steel','钢铁工业',1,2,['metal'],{bar:20,plate:8},'解锁钢锭与钢管，所有熔炉提速 25%。','steel');
  tech('freight','远程货运',1,0,['sorting'],{concrete:12,gear:4},'解锁货运站，远端产线就地交付。','frame');
  tech('power','热能联供',2,0,['freight'],{pipe:12,concrete:20},'建造热电站，为附近产线提供超频加成。','fuel');
  tech('join','机电装配',2,1,['gears','steel'],{gear:6,coil:6,steel:8},'开放装配厂，可制造结构架、电动机、离心泵。','motor');
  tech('refine','石油化工',2,2,['steel','mixer'],{pipe:8,concrete:10},'开放精炼厂与燃油、树脂、塑料板、合成橡胶。','resin');
  tech('supply','库存调拨',2,3,['gears','steel'],{gear:4,coil:4,pipe:6},'解锁调拨站。跨矿区取货，把中心的半成品送回产线。','pipe');
  tech('silicon','半导体',3,0,['join'],{motor:4,glass:18},'开放精密厂，可制造工业硅与硅片。','wafer');
  tech('cable','绝缘技术',3,1,['refine','join'],{rubber:10,wire:20},'解锁绝缘电缆，采集机提速 50%。','cable');
  tech('alu','铝冶金',3,2,['refine'],{fuel:12,resin:10},'解锁氧化铝、电解铝和轻合金。','al');
  tech('battery','储能工程',3,3,['refine'],{plastic:10,resin:12},'解锁电解液与蓄电池。','battery');
  tech('solar','太阳能',4,0,['silicon'],{wafer:16,glass:20},'解锁光伏板，所有生产设备永久提速 20%。','cell');
  tech('circuit','集成电路',4,1,['silicon','cable'],{wafer:8,cable:10,plastic:12},'制造电路板与控制芯片。','chip');
  tech('optic','光学系统',4,2,['alu','circuit'],{al:16,chip:8},'可制造光学镜头与视觉传感器。','sensor');
  tech('auto','柔性制造',5,0,['circuit'],{chip:12,frame:8},'解锁机械臂，装配厂与精密厂提速 50%。','robot');
  tech('flight','飞行控制',5,2,['optic','battery'],{sensor:6,battery:10,motor:8},'可制造无人机与导航单元。','drone');
  tech('space','轨道工程',5,1,['auto','flight','solar'],{robot:5,drone:3,cell:12},'解锁最终产品人造卫星，完成轨道计划。','sat');
  const orders=[
    ['第一炉铁',{bar:6},'沿三格虚线向右拖动传送带，把分流器接到中心。'],
    ['轧制铁板',{plate:20},'研发金属成形。在分流器上方放向右的铁板加工机，再接两格传送带。'],
    ['引出铜线',{wire:12},'铜线加工机放在下方分流器上面，旋转到朝上。把出口向右连到中心。'],
    ['机械零件',{gear:8,coil:8},'研发机械加工。在铁板、铜线的出口各串联一台向右的加工机，可直接盖住传送带。'],
    ['矿物窑炉',{cement:12,steel:12},'开采石灰石和煤。两条不同原料线可从不同方向送进同一炉。'],
    ['土建工程',{concrete:16,pipe:12},'水泥、石英砂与水在混合机汇合。研发库存调拨可从中心取出半成品。'],
    ['动力系统',{motor:6,frame:8},'用分流器分配原料，分别接入两座装配厂。'],
    ['液体输送',{pump:4,fuel:12},'打开图鉴定位原油，用采集机采油，再精炼成燃油。'],
    ['聚合材料',{plastic:16,cable:12},'原油加水产出树脂。绝缘电缆还需要合成橡胶。'],
    ['轻量化',{al:16,alloy:12},'找到铝土矿，先精炼成氧化铝，再电解出铝锭。'],
    ['晶圆基地',{wafer:20,pcb:12},'工业硅与水制成硅片，电路板需要塑料板和铜锭。'],
    ['电力矩阵',{cell:14,battery:12},'将硅片分流给光伏产线，电解液、铁板和煤用于储能。'],
    ['控制中枢',{chip:20,sensor:10},'精密厂生产芯片，再与镜头组装成视觉传感器。'],
    ['无人生产线',{robot:8,drone:6},'用机械臂和无人机验证新的控制系统。'],
    ['轨道计划',{core:6,sat:5},'组装导航单元并交付五颗卫星，建立第一组轨道星座。']
  ].map(([name,need,tip])=>({name,need,tip}));
  return {items,recipes,machines,techs,raw,dirs,arrows,key,clamp,clone,orders};
})();
