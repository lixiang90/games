'use strict';
(()=>{
  const {items,recipes,machines,techs,dirs,raw,orders,key,clamp,clone}=Ore;
  const step=.05;
  function hash(x,y,s=0){
    let a=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,19409927)|0;
    a=Math.imul(a^(a>>>13),1274126177);
    return ((a^(a>>>16))>>>0)/4294967296;
  }
  const home=[
    [-13,0,'iron',3.2,2.5],[-11,5,'copper',3.45,2.15],[12,-4,'sand',3,2.5],
    [-4,-6,'coal',2.55,1.65],[9,5,'water',3.3,2.33],[4.2,-6.1,'lime',2.45,1.55],
    [-19,-10,'lime',3.4,2.4],[5,-13,'iron',2.9,2.35],[18,1,'copper',3.4,2.6],
    [-21,9,'oil',4,2.6],[20,12,'bauxite',3.6,2.7],[-2,-18,'copper',3.2,2.2],
    [-12,-16,'water',3.5,2.7],[14,-17,'oil',4,3],[-18,17,'coal',3.8,2.8],
    [-5,17,'sand',3.3,2.2],[9,18,'lime',2.9,2.4],[23,-12,'bauxite',3.7,2.6],
    [-23,-2,'iron',3.3,2.4],[0,-29,'bauxite',3.4,2.5]
  ];
  class Field{
    constructor(seed){this.seed=seed;this.cache=new Map()}
    deposits(x1,y1,x2,y2){
      let result=home.filter(([x,y])=>x>=x1-6&&x<=x2+6&&y>=y1-6&&y<=y2+6);
      for(let i=Math.floor((x1-6)/13);i<=Math.floor((x2+6)/13);i++)
        for(let j=Math.floor((y1-6)/13);j<=Math.floor((y2+6)/13);j++){
          const f=n=>hash(i,j,this.seed+n);
          let x=i*13+3+Math.floor(f(0)*7),y=j*13+3+Math.floor(f(1)*7);
          if((Math.abs(x)<28&&Math.abs(y)<22)||f(2)<.18||Math.abs(x)<8&&y< -21&&y> -36)continue;
          result.push([x,y,raw[Math.floor(f(3)*raw.length)],2+f(4)*2,1.7+f(5)*1.5]);
        }
      return result;
    }
    chunk(i,j){
      let k=key(i,j),v=this.cache.get(k);
      if(v)return v;
      v=new Map();
      const X=i*16,Y=j*16;
      for(let [cx,cy,id,w,h] of this.deposits(X,Y,X+15,Y+15)){
        for(let x=Math.max(X,Math.floor(cx-w*1.23));x<=Math.min(X+15,cx+w*1.23);x++)
          for(let y=Math.max(Y,Math.floor(cy-h*1.23));y<=Math.min(Y+15,cy+h*1.23);y++){
            const n=hash(x,y,this.seed);
            if(((x-cx)/w)**2+((y-cy)/h)**2<.63+n*.72)v.set((x-X)*16+y-Y,{x,y,id,n});
          }
      }
      if(this.cache.size>360)this.cache.clear();
      this.cache.set(k,v);return v;
    }
    at(x,y){
      const i=Math.floor(x/16),j=Math.floor(y/16);
      return this.chunk(i,j).get((x-i*16)*16+y-j*16)?.id;
    }
    source(x,y){
      return this.at(x,y)||this.at(x+1,y)||this.at(x,y+1)||this.at(x+1,y+1);
    }
    nearest(id,cx,cy){
      let list=this.deposits(cx-145,cy-145,cx+145,cy+145).filter(v=>v[2]===id);
      const dist=([x,y])=>(cx-x)**2+(cy-y)**2;
      list.sort((a,b)=>dist(a)-dist(b));
      return list.length?list:[[...home.find(v=>v[2]===id)]];
    }
  }
  const descriptor=b=>({x:b.x,y:b.y,k:b.k,d:b.d,r:b.r});
  function port(b){
    let n=machines[b.k].n-1;
    return [b.x+(b.d===0||b.d===3?n:0),b.y+(b.d<=1?n:0)];
  }
  function target(b,d=b.d){
    const [x,y]=port(b);
    return [x+dirs[d][0],y+dirs[d][1]];
  }
  function tiles(s,doIt){
    const n=machines[s.k].n;
    for(let x=s.x;x<s.x+n;x++)for(let y=s.y;y<s.y+n;y++)doIt(x,y);
  }
  const line=k=>machines[k].n===1;
  const process=k=>['oven','press','mix','refine','assemble','lab'].includes(k);
  const producer=k=>k==='mine'||process(k);
  const basic=(x,y,k,d=0,r='')=>({x,y,k,d,r});
  function fixture(s){
    return {...descriptor(s),a:null,b:null,inv:{},out:0,work:0,busy:false,rr:0,load:[],run:0,buff:0,total:0};
  }
  class Factory{
    constructor(seed=121,newGame=true){
      this.field=new Field(seed);this.free=false;
      this.grid=new Map();this.set=new Set();
      this.tech={};this.stock={};this.reserve={};this.dockIndex={};this.delivered={};this.made={};this.order=0;this.tick=0;
      this.history=[];this.future=[];this.events=[];this.rates=[];this.revision=0;
      if(newGame)this.starter();
    }
    get(x,y){return this.grid.get(key(x,y))}
    open(t){return !t||!!this.tech[t]}
    allows(k){return this.open(machines[k].tech)}
    options(k,all=false){
      return Object.values(recipes).filter(r=>r.at===k&&(all||this.open(r.tech)));
    }
    output(b){return b.k==='mine'?this.field.source(b.x,b.y):b.r}
    speed(b){
      let mul=this.tech.solar?1.2:1;
      if(this.tech.steel&&b.k==='oven')mul*=1.25;
      if(this.tech.auto&&['lab','assemble'].includes(b.k))mul*=1.5;
      if(this.tech.cable&&b.k==='mine')mul*=1.5;
      return mul*(b.buff?1.6:1);
    }
    cycle(b){return (b.k==='mine'?1.05:recipes[b.r]?.time||1)/this.speed(b)}
    flow(){return this.tech.sorting?4.2:3}
    valid(s){
      if(!machines[s.k]||!this.allows(s.k))return '需先研发相关科技';
      if((s.k==='filter'||s.k==='dock')&&!Object.hasOwn(items,s.r))return '请先选择货物';
      if(s.k==='mine'&&!this.field.source(s.x,s.y))return '请让采集机覆盖资源格';
      if(process(s.k)&&(!recipes[s.r]||recipes[s.r].at!==s.k||!this.open(recipes[s.r].tech)))return '请先指定已解锁的配方';
      let reason='';
      tiles(s,(x,y)=>{
        const b=this.get(x,y);
        if(!b)return;
        if(b.k==='hub')reason='不能覆盖集散中心';
        else if(!line(b.k)&&!(s.x===b.x&&s.y===b.y&&s.k===b.k))reason='这里已有设备，请先拆除';
      });
      return reason;
    }
    add(s){
      const b=fixture(s);
      this.set.add(b);tiles(b,(x,y)=>this.grid.set(key(x,y),b));
      if(b.k==='mine')b.r=this.field.source(b.x,b.y);
      return b;
    }
    remove(b){
      this.set.delete(b);tiles(b,(x,y)=>this.grid.delete(key(x,y)));
    }
    // Change only edited cells. Undoing a belt stroke never rewinds the rest of the world.
    edit(build=[],destroy=[],strict=false){
      if(strict){
        const reason=build.map(s=>this.valid(s)).find(Boolean);
        if(reason)return {reason,ok:0};
      }
      const old=new Set(),fresh=new Set();
      let reason='';
      const erase=b=>{
        if(!b||b.k==='hub'||!this.set.has(b))return;
        if(!fresh.delete(b))old.add(b);
        this.remove(b);
      };
      for(const b of destroy)erase(b);
      for(let s of build){
        let why=this.valid(s);
        if(why){reason=why;continue}
        const was=this.get(s.x,s.y);
        if(was&&was.k===s.k&&was.d===s.d&&(!s.r||s.r===was.r))continue;
        tiles(s,(x,y)=>erase(this.get(x,y)));
        const b=this.add(s);fresh.add(b);
        if(was&&was.k===s.k&&was.r===b.r&&!line(b.k)){
          Object.assign(b,was,descriptor(s));if(b.k==='mine')b.r=was.r;
        }
      }
      if(old.size||fresh.size){
        this.history.push({before:[...old].map(descriptor),after:[...fresh].map(descriptor)});
        if(this.history.length>80)this.history.shift();
        this.future.length=0;this.relink();
      }
      return {ok:old.size+fresh.size,reason};
    }
    undo(redo=false){
      const a=redo?this.future:this.history,b=redo?this.history:this.future,e=a.pop();
      if(!e)return false;
      for(const s of redo?e.before:e.after){
        const was=this.get(s.x,s.y);
        if(was&&was.k!=='hub')this.remove(was);
      }
      for(const s of redo?e.after:e.before)this.add(s);
      b.push(e);this.relink();return true;
    }
    relink(){
      this.revision++;this.all=[...this.set];this.lines=[];this.plants=[];this.under=[];this.towers=[];this.docks={};
      for(let b of this.all){
        b.buff=0;
        if(b.k==='under'){b.peer=null;b.exit=false;this.under.push(b)}
        if(b.k==='dock')(this.docks[b.r]??=[]).push(b);
        if(b.k==='boost')this.towers.push(b);
        if(line(b.k))this.lines.push(b);
        else this.plants.push(b);
      }
      this.under.sort((a,b)=>a.d-b.d||((a.d>=2?-1:1)*(a.x+a.y-b.x-b.y)));
      for(let b of this.under){
        if(b.exit)continue;
        for(let i=1;i<=10;i++){
          const other=this.get(b.x+dirs[b.d][0]*i,b.y+dirs[b.d][1]*i);
          if(other?.k!=='under'||other.d!==b.d)continue;
          if(i>1&&!other.peer){b.peer=other;other.peer=b;other.exit=true}
          break;
        }
      }
      for(const p of this.towers){
        p.zone=this.plants.filter(b=>producer(b.k)&&(p.x-b.x)**2+(p.y-b.y)**2<=49);
        if(p.run>0)for(let b of p.zone)b.buff++;
      }
    }
    starter(){
      const place=(x,y,k,d,r)=>this.add(basic(x,y,k,d,r));
      place(-2,-2,'hub');
      place(-13,0,'mine',0);place(-8,-2,'oven',0,'bar');place(-6,-1,'split',0);
      place(-11,4,'mine',0);place(-7,3,'oven',0,'cu');place(-4,4,'split',0);
      place(11,-4,'mine',2);place(5,-1,'oven',2,'glass');
      const belt=(x,y,d)=>place(x,y,'belt',d);
      belt(-11,1,0);belt(-10,1,0);belt(-9,1,3);belt(-9,0,3);belt(-9,-1,0);
      belt(-9,5,0);belt(-8,5,3);belt(-8,4,0);belt(-5,4,0);
      for(let x=-3;x<=0;x++)belt(x,4,x===0?3:0);
      belt(0,3,3);belt(0,2,3);
      belt(10,-4,2);belt(9,-4,2);belt(8,-4,1);belt(8,-3,1);belt(8,-2,1);belt(8,-1,2);belt(7,-1,2);
      belt(4,-1,2);belt(3,-1,2);belt(2,-1,2);
      this.relink();
      for(let i=0;i<169;i++)this.step();
      this.events.length=0;this.tick=0;this.rates=[];
    }
    canTech(t){
      return !this.tech[t.id]&&t.parents.every(p=>this.tech[p])&&Object.entries(t.cost).every(([id,n])=>(this.stock[id]||0)>=n);
    }
    research(id,free=false){
      const t=techs[id];
      if(!t||this.tech[id]||!free&&!this.canTech(t))return false;
      if(!free)for(let [k,n] of Object.entries(t.cost))this.stock[k]-=n;
      this.tech[id]=true;this.revision++;return true;
    }
    count(stat,id,n=1){
      this[stat][id]=(this[stat][id]||0)+n;
      const second=Math.floor(this.tick/20);
      let sample=this.rates.at(-1);
      if(!sample||sample.t!==second){
        sample={t:second,made:{},delivered:{}};
        this.rates.push(sample);if(this.rates.length>61)this.rates.shift();
      }
      sample[stat][id]=(sample[stat][id]||0)+n;
    }
    rate(stat,id){
      let n=0;
      for(let row of this.rates)if(row.t>this.tick/20-60)n+=row[stat][id]||0;
      return n;
    }
    milestone(){
      if(this.free)return;
      while(this.order<orders.length&&Object.entries(orders[this.order].need).every(([id,n])=>(this.delivered[id]||0)>=n)){
        this.events.push({kind:'mission',index:this.order++});
      }
    }
    receive(x,y,id,d,used=false){
      const b=this.get(x,y);
      if(!b)return false;
      const k=b.k;
      if(k==='hub'||k==='freight'){
        this.stock[id]=(this.stock[id]||0)+1;
        b.total++;
        // A trip out of stock and back must never count as a second delivery.
        if(used)return true;
        this.count('delivered',id);this.milestone();
        if(this.events.length<24)this.events.push({kind:'delivered',id,x,y});
        return true;
      }
      if(k==='bin'){b.total++;return true}
      if(k==='mine'||k==='dock')return false;
      if(line(k)){
        if(k==='bridge'){
          const lane=d%2?'b':'a';
          if(b[lane])return false;
          b[lane]={id,d,p:0,used};return true;
        }
        if(b.a||k==='under'&&b.exit||k==='belt'&&b.d===(d+2)%4||k!=='belt'&&d!==b.d)return false;
        b.a={id,d,p:0,used};return true;
      }
      if(k==='boost'){
        if(!['coal','fuel'].includes(id)||b.load.length>=6)return false;
        b.load.push(id);return true;
      }
      const [px,py]=port(b);
      if(x===px&&y===py&&d===(b.d+2)%4)return false;
      if(k==='store'){
        if(b.load.length>=120)return false;
        b.load.push({id,used});return true;
      }
      const need=recipes[b.r]?.need[id];
      if(!need||(b.inv[id]||0)>=need*3)return false;
      b.inv[id]=(b.inv[id]||0)+1;return true;
    }
    move(b,slot){
      const a=b[slot];
      if(!a||a.p<1)return;
      let ok=false;
      if(b.k==='under'&&!b.exit){
        if(b.peer&&!b.peer.a){b.peer.a={...a,p:0};ok=true}
      }else if(b.k==='split'||b.k==='filter'&&a.id!==b.r){
        const list=b.k==='split'?[0,1,3]:[1,3];
        for(let i=0;i<list.length;i++){
          const n=(b.rr+i)%list.length,d=(list[n]+b.d)%4;
          if(this.receive(b.x+dirs[d][0],b.y+dirs[d][1],a.id,d,a.used)){ok=true;b.rr=(n+1)%list.length;break}
        }
      }else{
        const d=b.k==='bridge'?a.d:b.d;
        ok=this.receive(b.x+dirs[d][0],b.y+dirs[d][1],a.id,d,a.used);
      }
      if(ok){b[slot]=null;b.total++}
    }
    setReserve(id,n){
      if(!Object.hasOwn(items,id)||!Number.isSafeInteger(n)||n<0)return;
      if(n)this.reserve[id]=n;else delete this.reserve[id];
    }
    dispatch(){
      for(const id in this.docks){
        const group=this.docks[id],n=group.length,first=(this.dockIndex[id]||0)%n;
        for(let i=0;i<n;i++){
          const j=(first+i)%n,b=group[j];
          b.work=Math.min(1,b.work+step/2.5);
          if(b.work>=1&&(this.stock[id]||0)>(this.reserve[id]||0)&&this.receive(...target(b),id,b.d,true)){
            this.stock[id]--;b.work=0;b.total++;
            this.dockIndex[id]=(j+1)%n;
          }
        }
      }
    }
    step(){
      this.tick++;
      const delta=this.flow()*step;
      for(let b of this.lines){
        if(b.a)b.a.p=Math.min(1,b.a.p+delta);
        if(b.b)b.b.p=Math.min(1,b.b.p+delta);
      }
      // Alternating sweep plus a second pass lets waiting cargo follow a freed slot.
      const n=this.lines.length;
      for(let pass=0;pass<2;pass++){
        const reverse=(this.tick+pass)%2;
        for(let u=0;u<n;u++){
          const b=this.lines[reverse?n-u-1:u];
          if(b.a)this.move(b,'a');
          if(b.b)this.move(b,'b');
        }
      }
      for(let b of this.towers){
        const was=b.run>0;
        if(b.run>0)b.run=Math.max(0,b.run-step);
        if(!b.run&&b.load.length)b.run=b.load.shift()==='coal'?9:18;
        if(was!==(b.run>0))for(let q of b.zone)q.buff+=was?-1:1;
      }
      this.dispatch();
      let len=this.plants.length;
      for(let i=0;i<len;i++){
        const b=this.plants[(i+this.tick)%len];
        if(b.k==='store'){
          const a=b.load[0];
          if(a&&this.receive(...target(b),a.id,b.d,a.used)){b.load.shift();b.total++}
          continue;
        }
        if(!producer(b.k))continue;
        const r=recipes[b.r];
        if(b.out&&this.receive(...target(b),b.r,b.d))b.out--;
        if(!b.busy&&b.out<2*(r?.count||1)){
          if(b.k==='mine')b.busy=true;
          else if(r&&Object.entries(r.need).every(([id,n])=>b.inv[id]>=n)){
            for(const id in r.need)b.inv[id]-=r.need[id];
            b.busy=true;
          }
        }
        if(b.busy){
          b.work+=step/this.cycle(b);
          if(b.work>=1-1e-8){
            b.work=0;b.busy=false;b.out+=r?.count||1;
            this.count('made',b.r,r?.count||1);b.total+=r?.count||1;
          }
        }
      }
    }
    status(b){
      if(b.k==='hub'||b.k==='freight')return '正在收货';
      if(b.k==='boost')return b.run?'供能中':'等待煤炭或燃油';
      if(b.k==='dock')return !this.stock[b.r]?'等待中心库存':this.stock[b.r]<=this.reserve[b.r]?'已达预留量':b.work>=1?'出口堵塞':'调拨中';
      if(b.k==='bin')return '回收中';
      if(b.k==='store')return b.load.length+' / 120 件';
      if(b.k==='under'&&!b.peer)return '等待另一端';
      if(line(b.k))return b.a?.p===1||b.b?.p===1?'下游堵塞':b.a||b.b?'运转中':'等待来料';
      if(b.busy)return b.buff?'热电加速':'生产中';
      if(b.out>=2*(recipes[b.r]?.count||1))return '出口堵塞';
      return b.k==='mine'?'采集中':'等待原料';
    }
    snapshot(){
      const cells=this.all.map(b=>{
        const {peer,zone,buff,exit,...rest}=b;
        return rest;
      });
      return {version:1,free:this.free,seed:this.field.seed,cells,tech:this.tech,stock:this.stock,reserve:this.reserve,dockIndex:this.dockIndex,delivered:this.delivered,made:this.made,order:this.order,tick:this.tick};
    }
    static restore(o){
      const check=v=>{if(!v)throw Error('存档格式有误')};
      const nat=v=>Number.isSafeInteger(v)&&v>=0;
      check(o?.version===1&&Array.isArray(o.cells)&&o.cells.length<=100000&&nat(o.seed)&&nat(o.order)&&o.order<=orders.length&&nat(o.tick));
      const f=new Factory(o.seed,false);
      for(const k of ['stock','delivered','made']){
        check(o[k]&&Object.entries(o[k]).every(([id,n])=>Object.hasOwn(items,id)&&nat(n)));
        f[k]={...o[k]};
      }
      for(const k of ['reserve','dockIndex']){
        for(let [id,n] of Object.entries(o[k]||{})){check(Object.hasOwn(items,id)&&nat(n));f[k][id]=n}
      }
      for(let k of Object.keys(o.tech)){check(Object.hasOwn(techs,k));f.tech[k]=true}
      f.tick=o.tick;f.order=o.order;f.free=!!o.free;
      let hubs=0;
      for(const s of o.cells){
        check(Object.hasOwn(machines,s.k)&&[s.x,s.y].every(v=>Number.isSafeInteger(v)&&Math.abs(v)<1e8)&&nat(s.d)&&s.d<4);
        check(typeof s.r==='string'&&(!s.r||Object.hasOwn(items,s.r))&&!f.valid(s));
        if(s.k==='hub'){hubs++;check(s.x===-2&&s.y===-2)}
        tiles(s,(x,y)=>check(!f.get(x,y)));
        const b=f.add(s);
        for(const lane of ['a','b']){
          let a=s[lane];
          if(a){check(line(s.k)&&Object.hasOwn(items,a.id)&&nat(a.d)&&a.d<4&&Number.isFinite(a.p)&&a.p>=0&&a.p<=1);b[lane]={id:a.id,d:a.d,p:a.p,used:!!a.used}}
        }
        for(let n of ['out','rr','total']){check(nat(s[n]));b[n]=s[n]}
        check(Number.isFinite(s.work)&&s.work>=0&&s.work<=1&&Number.isFinite(s.run)&&s.run>=0&&s.run<=18);
        check(Array.isArray(s.load)&&s.load.length<=120);
        const load=s.load.map(a=>{
          if(s.k==='store'){
            let id=typeof a==='string'?a:a.id;
            check(Object.hasOwn(items,id));return {id,used:!!a.used};
          }
          check(s.k==='boost'&&(a==='coal'||a==='fuel'));return a;
        });
        check(Object.entries(s.inv).every(([id,n])=>Object.hasOwn(items,id)&&nat(n)));
        Object.assign(b,{inv:{...s.inv},load,busy:!!s.busy,work:s.work,run:s.run});
      }
      check(hubs===1);f.relink();return f;
    }
  }
  // Expand rates, merging ingredients used by multiple subassemblies before rounding.
  function planRates(f,id,rate){
    const demands=new Map();
    function add(k,amount,depth){
      const r=recipes[k];
      const node=demands.get(k)||{id:k,at:r?.at||'mine',rate:0,depth};
      node.depth=Math.max(depth,node.depth);node.rate+=amount;demands.set(k,node);
      if(r)for(const [input,n] of Object.entries(r.need))add(input,amount*n/r.count,depth+1);
    }
    add(id,rate,0);
    for(let q of demands.values()){
      const cycle=f.cycle({k:q.at,r:q.id});
      q.units=Math.ceil(q.rate*cycle/60/(recipes[q.id]?.count||1)-1e-10);
    }
    return [...demands.values()].sort((a,b)=>a.depth-b.depth);
  }
  Object.assign(Ore,{planRates,step,hash,Field,Factory,port,target,tiles,basic,descriptor,producer,process,line});
})();
