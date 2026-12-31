'use strict';
globalThis.Rush = (() => {
  const clamp = (v,l,h)=>Math.min(h,Math.max(l,v));
  function rng(seed){
    return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  }
  const date = ()=>new Date(Date.now()+8*36e5).toISOString().slice(0,10).replaceAll('-','');
  const items = {};
  // Dimensions in meters, including the axles. Positive y points down.
  function part(id,name,kind,w,h,kg,grip,strength,tip,extra={}){
    items[id]={id,name,kind,w,h,kg,grip,strength,tip,...extra};
  }
  part('cart','超市推车','车身',1.83,.82,23,.33,46,'底盘宽，能扛撞。购物筐里这位才是要送到终点的货。');
  part('chair','办公椅','车身',1.36,.5,16,.26,31,'轻巧又灵活，空中容易翻身。头顶记得留出空间。');
  part('case','行李箱','车身',1.72,.54,20,.16,38,'硬壳很滑，没了轮子也能贴地滑行。');
  part('bike','自行车轮','车轮',1.12,1.12,4,.88,23,'轻量大轮。跨坎轻松，横着落地容易掉。');
  part('tire','越野胎','车轮',1.24,1.24,8,1.04,33,'抓地牢、连接结实，适合落差大的山路。');
  part('drum','洗衣机滚筒','车轮',1.36,1.36,12,.36,40,'惯性大，抓地弱。能碾过木箱和路障。');
  part('caster','椅子脚轮','车轮',.8,.8,3,.78,18,'小轮加速快，千万别让底盘比轮子低。');
  part('rod','晾衣杆','支撑',3.5,.17,4,.21,35,'横装在底部可分担轮轴冲击，伸出去还能当保险杠。',{brace:true});
  part('bed','弹簧床垫','缓冲',2.15,.46,8,.52,44,'高弹防撞垫。装在底部或车头能把整辆车弹起。',{bounce:.84});
  part('plunger','马桶搋子','支撑',.85,.52,2,1.46,34,'装在车尾当驻车脚，触地时抓紧地面，空中不拖累。');
  part('can','灭火器','动力',1.02,.44,5,.39,21,'按住喷射，朝安装方向猛推 3 秒。偏离重心会带动车身旋转。',{power:475,fuel:3});
  part('fan','电风扇','动力',.65,1.06,6,.4,25,'按住喷射，连续送风 9 秒。斜着安装可以兼顾升力。',{power:226,fuel:9});
  part('tank','煤气罐','动力',1.15,.64,11,.33,24,'短促猛烈的喷射。只够 2 秒，起跳时点火试试。',{power:790,fuel:2});
  part('rotor','无人机旋翼','升力',1.66,.35,5,.27,19,'按住喷射朝车顶方向托举 5 秒，车身越轻效果越好。',{power:540,fuel:5,up:true});
  part('brolly','折叠伞','滑翔',1.65,.5,3,.28,16,'腾空后按住喷射展开，减缓下落。没有燃料限制。',{glider:true});
  const routes = [
    ['松针坡','松林旧车场',390,18,46,0,'宽路缓坡，第一块跳板后有一串螺帽。'],
    ['赤岩沟','红土矿区',470,23,48,1,'顶开木箱，越过红土上的连续小跳台。'],
    ['冻湖公路','雪线之上',556,26,52,2,'冰路抓地弱，进弯前留好刹车距离。'],
    ['风车海岸','海崖港口',622,30,61,2,'海风托举车辆，跨过断桥时保持速度。'],
    ['霓虹高架','不眠工地',703,34,56,3,'高架上有多处缺口，借力加速带。'],
    ['落日熔炉','火山深处',810,41,60,4,'长坡深坑，留一口气冲线。']
  ].map(([name,region,len,goal,air,level,tip],id)=>({name,region,len,goal,air,level,tip,id}));
  const paints=['#ffbd12','#34dbc7','#ff6540','#f484be','#9a90ff','#effaff','#455777'];
  const chassis=['cart','chair','case'], wheels=['bike','tire','drum','caster'], engines=['can','tank','fan','rotor'];
  const extra=['bed','plunger','brolly','rod'];
  function kit(seed,mode='run'){
    let rand=rng(seed),pick=list=>list[Math.floor(rand()*list.length)];
    for(let i=0;i<6;i++)rand();
    let base=pick(chassis), wh=pick(wheels), engine=pick(engines);
    let optional=[pick(extra.slice(0,3)),pick(wheels.filter(w=>w!==wh)),pick(engines.filter(e=>e!==engine))];
    if(!seed){base='cart';wh='bike';engine='can';optional=['brolly','tire','bed']}
    const ids=[base,wh,wh,'rod',engine,...optional];
    if(mode==='lab'){
      for(const id of Object.keys(items)){
        const n=items[id].kind==='车轮'?2:1;
        while(ids.filter(i=>i===id).length<n)ids.push(id);
      }
    }
    return ids.map((id,i)=>{
      const [x,y,a]=slot(id,i);
      return {id,x,y,a,on:i<5};
    });
  }
  function slot(id,i){ if(chassis.includes(id))return [0,0,0];
    if(items[id].kind==='车轮')return [i===1?-1.24:1.24,.52,0];
    return ({rod:[0,.26,0],bed:[.15,.44,0],plunger:[-1.82,.14,15],rotor:[0,-2,0],brolly:[0,-2,0],fan:[-1.32,-.56,0]})[id]||[-1.44,-.26,0];
  }
  function mass(kit){return kit.reduce((s,k)=>s+(k.on?items[k.id].kg:0),12)}
  function strength(k,kit){
    const braced=kit.some(b=>b.on&&b.id==='rod'&&Math.abs(b.x-k.x)<1.93&&Math.abs(b.y-k.y)<.66&&Math.abs(Math.cos(b.a*Math.PI/180))>.8);
    const v=items[k.id];
    return v.strength*(braced&&v.kind==='车轮'?1.27:1)/Math.max(1,Math.hypot(k.x,k.y)*.62);
  }
  const clone=o=>JSON.parse(JSON.stringify(o));
  function pack(rig,track,paint){
    const code=[1,track,paint,rig.filter(k=>k.on).map(k=>[Object.keys(items).indexOf(k.id),Math.round(k.x*100),Math.round(k.y*100),k.a])];
    return btoa(JSON.stringify(code)).replaceAll('/','_').replaceAll('+','-').replace(/=+$/,'');
  }
  function unpack(s){
    if(!s||s.length>1000)throw Error();
    const [v,id,color,rows]=JSON.parse(atob(s.replaceAll('_','/').replaceAll('-','+')));
    if(v!==1||!Number.isInteger(id)||!routes[id]||!Number.isInteger(color)||!paints[color]||!Array.isArray(rows)||!rows.length||rows.length>10)throw Error();
    const rig=kit(0,'lab');
    rig.forEach(k=>k.on=false);
    const mounted=[];
    rows.forEach(([idx,x,y,a],i)=>{
      const name=Object.keys(items)[idx], k=rig.find(k=>!k.on&&k.id===name);
      if(![idx,x,y,a].every(Number.isInteger)||!k||(!i)!==chassis.includes(name)||Math.abs(x)>335||y>165||y< -265||Math.abs(a)>180||a%15||(!i&&(x||y||a)))throw Error();
      Object.assign(k,{on:true,x:x/100,y:y/100,a});
      mounted.push(k);
    });
    return {rig:[...mounted,...rig.filter(q=>!q.on)],id,color};
  }
  // Optional fragment suffix. One unsigned 16-bit tick and one input mask per change.
  // Links never carry scores. Play the commands in a separate, non-interacting world.
  function challenge(record){
    if(record.tape.length>360)return '';
    let buf='';
    for(let [t,key] of record.tape)buf+=String.fromCharCode(t>>8,t&255,key);
    return '.'+record.terrainSeed.toString(36)+'.'+btoa(buf).replaceAll('/','_').replaceAll('+','-');
  }
  function friend(code){
    if(code.length>2500)throw Error();
    const parts=code.split('.');
    const {rig,id,color}=unpack(parts[0]);
    if(parts.length===1)return {rig,id,color,opponent:null};
    if(parts.length!==3||!/^[0-9a-z]{1,6}$/.test(parts[1]))throw Error();
    const terrainSeed=parseInt(parts[1],36);
    const raw=atob(parts[2].replaceAll('_','/').replaceAll('-','+'));
    if(raw.length%3||raw.length>1080||terrainSeed>99999999)throw Error();
    let tape=[];
    for(let i=0;i<raw.length;i+=3){
      let t=raw.charCodeAt(i)*256+raw.charCodeAt(i+1),key=raw.charCodeAt(i+2);
      if(t>13000||key>127||t<=(tape.at(-1)?.[0]??-1))throw Error();
      tape.push([t,key]);
    }
    return {rig,id,color,opponent:{rig:clone(mountedOnly(rig)),terrainSeed,tape,track:id,paint:color}};
  }
  function mountedOnly(v){
    return v.filter(q=>q.on);
  }
  // Stage samples are also used by the preview, the renderer and the collision mesh.
  function terrain(id,seed=0){
    const r=routes[id],rand=rng(8675+id*2401+seed), points=[], gaps=[], boosts=[], cargo=[], nuts=[], jumps=[];
    let y=0, x=0;
    function stretch(len,slope,end=slope){
      let d=Math.round(len*2);
      for(let i=0;i<d;i++){
        points.push(y);
        y+=(slope+(end-slope)*(i+.5)/d)*.5;x+=.5;
      }
    }
    stretch(5,0);stretch(9,0,.45);
    let n=0;
    while(x<r.len-42){
      let deep=(n+id)%3===0;
      let grade=.27+rand()*.16+r.level*.028;
      let len=16+rand()*12;
      const ramp=-(.14+rand()*.17+r.level*.027);
      if(n%2===0||id>=3) boosts.push(x+3);
      if(n%2===1&&id!==2)cargo.push([x+10,'cone']);
      if(n%3===1&&id>0){
        cargo.push([x+14,'box']);
        if(id===1||id>=4)cargo.push([x+15,'box'],[x+16,'box']);
      }
      if(id===1&&n%2===1){
        for(let i=0;i<3;i++){stretch(2,.43,-.14);stretch(2,-.14,.43)}
        stretch(len-12,.43,grade);
      }else if(id===2&&n%3===1){
        stretch(7,.43,-.21);stretch(4,-.21,.08);stretch(6,.08,grade);
      }else stretch(len,.43,grade);
      stretch(8+rand()*4,grade,ramp);
      stretch(2,ramp);jumps.push(x);
      const gap=id>=3&&(id===5?n%3!==0:n%2===1);
      if(gap)gaps.push([x,x+2+id]);
      const down=(deep?.8:.59)+rand()*.12;
      stretch(1.5,ramp,down);stretch(7,down);stretch(9,down,.43);
      if(n%2===0||gap) for(let i=0;i<5;i++)nuts.push({x:x-18+i*2.3,y:points[Math.round((x-18.5)*2)]-1.3-1.6*Math.sin(i*.7)});
      else for(let i=0;i<4;i++)nuts.push({x:x-11+i*2,y:points[(x-11+i*2)*2]-1.2});
      n++;
    }
    stretch(15,.43,.06);stretch(80,.06,0);
    function height(pos){
      let i=clamp(pos*2,0,points.length-1.001),j=Math.floor(i);
      return points[j]+(i-j)*(points[j+1]-points[j]);
    }
    return {r,points,gaps,boosts,cargo,nuts,jumps,height,ice:id===2};
  }
  return {clamp,rng,date,items,chassis,wheels,engines,routes,paints,kit,slot,mass,strength,clone,pack,unpack,friend,challenge,terrain};
})();
