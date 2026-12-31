'use strict';
const assert = require('node:assert/strict');
require('../js/catalog.js');
require('../js/engine.js');
require('../js/world.js');
require('../js/build.js');
require('../js/example.js');

const {Factory, Field, basic, guide, raw, recipes, items, orders, techs, machines, planRates, route, extend, copyArea, rotatePlan}=Ore;
const roundTrip=f=>Factory.restore(JSON.parse(JSON.stringify(f.snapshot())));
const belt=(x,y,d=0)=>basic(x,y,'belt',d);
function tick(f,n){
  while(n-->0){f.step();f.events.length=0}
}
function empty(){
  const f=new Factory();
  f.edit([],f.all);
  for(let k of Object.keys(techs))f.research(k,true);
  return f;
}
function build(f,...list){
  const result=f.edit(list,[],true);
  assert(result.ok>0,'Cannot construct: '+JSON.stringify(list)+' '+result.reason);
  for(let o of list)assert.equal(f.get(o.x,o.y)?.k,o.k);
}
function test(name,fn){
  fn();
  console.log('PASS',name);
}

test('World generation, stable chunks, collision rules and rotated blueprints',()=>{
  const a=new Field(22),b=new Field(22);
  for(let id of raw){
    const [x,y]=a.nearest(id,-18954,81664)[0];
    assert.equal(a.at(x,y),id);assert.equal(b.at(x,y),id);
  }
  for(let seed=0;seed<100;seed++){
    const c=new Field(seed);
    assert.equal(c.source(-13,0),'iron');
    assert.equal(c.source(-11,4),'copper');
    assert.equal(c.source(11,-4),'sand');
  }
  const f=empty();
  assert(!f.edit([belt(0,0)]).ok);
  assert(!f.edit([basic(2,1,'mine')]).ok);
  build(f,basic(5,0,'oven',0,'bar'),belt(7,1),belt(8,1));
  const bp=copyArea(f,{x:5,y:0,a:4,b:2});
  let rotated=bp;for(let i=0;i<4;i++)rotated=rotatePlan(rotated);
  assert.deepEqual(rotated,bp);
  assert(!f.edit([belt(9,1),belt(5,1)],[],true).ok);
  assert(!f.get(9,1));
  const path=[{x:8,y:-1}];extend(path,{x:8,y:3});extend(path,{x:8,y:2});
  build(f,belt(9,1));
  build(f,...route(f,path,1,true));
  assert.equal(f.get(8,1).k,'bridge');
  assert(f.undo());assert.equal(f.get(8,1).k,'belt');assert(f.undo(true));
});

test('Independent bridge lanes, splitter fairness and filtering',()=>{
  let f=empty();
  build(f,basic(11,11,'bridge'),basic(12,11,'bin'),basic(11,12,'bin'));
  assert(f.receive(11,11,'bar',0));assert(f.receive(11,11,'cu',1));
  assert(!f.receive(11,11,'iron',0));f=roundTrip(f);tick(f,10);
  assert.equal(f.get(12,11).total,1);assert.equal(f.get(11,12).total,1);
  for(let k of ['split','filter']){
    f=empty();
    build(f,basic(5,5,k,0,k==='filter'?'wire':''),basic(6,5,'bin'),basic(5,4,'bin'),basic(5,6,'bin'));
    assert(!f.receive(5,5,'wire',1));
    for(let i=0;i<12;i++){assert(f.receive(5,5,i%2?'wire':'cu',0));tick(f,8)}
    assert.deepEqual([[6,5],[5,4],[5,6]].map(p=>f.get(...p).total),k==='filter'?[6,3,3]:[4,4,4]);
  }
});
test('Underground pairing, blockage and fuel lifetimes',()=>{
  let f=empty();
  build(f,basic(-13,1,'under'),basic(-3,1,'under'));
  assert(f.receive(-13,1,'iron',0));tick(f,15);
  assert.equal(f.stock.iron,1);
  build(f,basic(-14,0,'under',1),basic(-14,11,'under',1));
  assert(!f.get(-14,0).peer);
  build(f,basic(-13,0,'mine'),basic(-11,0,'boost'));
  assert(f.receive(-11,1,'coal',0));tick(f,1);
  f=roundTrip(f);
  assert.equal(f.speed(f.get(-13,0)),1.2*1.5*1.6);
  tick(f,183);
  assert.equal(f.get(-13,0).buff,0);
  assert.equal(f.get(-13,0).out,2);
  assert.equal(f.status(f.get(-13,0)),'出口堵塞');
});
test('Stock, stored cargo, research and no double credit on recirculation',()=>{
  let f=empty();
  build(f,basic(-8,0,'dock',0,'bar'),belt(-6,1),basic(-5,0,'store'),belt(-3,1));
  for(let i=0;i<4;i++)f.receive(0,0,'bar',1);
  tick(f,55);f=roundTrip(f);tick(f,500);
  const inFlight=f.all.reduce((n,b)=>n+Number(!!b.a)+b.load.length,0);
  assert.equal(f.stock.bar+inFlight,4);
  assert.equal(f.delivered.bar,4);assert.equal(f.order,0);
  assert(f.get(-8,0).total>9);
  assert.throws(()=>Factory.restore({...f.snapshot(),cells:[]}));
  assert.throws(()=>Factory.restore({...f.snapshot(),cells:[...f.snapshot().cells,f.snapshot().cells[0]]}));
  const m=new Factory();
  assert.equal(m.research('gears'),false);
  for(let i=0;i<6;i++)m.receive(-1,0,'bar',0);
  assert(m.research('metal'));assert.equal(m.delivered.bar,6);assert.equal(m.stock.bar,0);assert.equal(m.order,1);
});
test('Planner balances every intermediate and uses upgraded machine speeds',()=>{
  for(const f of [new Factory(),empty()])for(const id of Object.keys(recipes)){
    const rows=planRates(f,id,60);
    assert.equal(rows.length,new Set(rows.map(r=>r.id)).size);
    for(const row of rows){
      assert(machines[row.at]);
      const demand=rows.reduce((n,q)=>n+q.rate*(recipes[q.id]?.need[row.id]||0)/(recipes[q.id]?.count||1),row.id===id?60:0);
      assert(Math.abs(demand-row.rate)<1e-6);
      assert.equal(row.units,Math.ceil(row.rate*f.cycle({k:row.at,r:row.id})/(recipes[row.id]?.count||1)/60-1e-10));
    }
  }
});

// One standard game, with normal costs and no injected stock or free technologies.
// All goods travel from real deposits to machines, warehouses and delivery ports.
test('Full campaign: every product, every technology, orbital deliveries',()=>{
  let f=Ore.exampleFactory();
  const until=(condition,label,seconds=240)=>{
    for(let i=0;i<seconds*2&&!condition();i++)tick(f,10);
    assert(condition(),label+' stalled: '+JSON.stringify(f.stock));
  };
  const tech=k=>{until(()=>f.canTech(techs[k]),k);assert(f.research(k))};
  const order=n=>until(()=>f.order>=n,'Order '+n);
  const lay=(...specs)=>build(f,...specs.map(args=>basic(...args)));
  assert.equal(f.order,6);
  assert(f.tech.refine);
  f=roundTrip(f);

  for(let id of raw){
    const [x,y]=f.field.nearest(id,160,200)[0];
    assert.equal(f.field.source(x,y),id);
    lay([x,y,'mine'],[x+2,y,'freight']);
  }
  for(const t of Object.values(techs)){
    if(!f.tech[t.id])for(const [k,n] of Object.entries(t.cost))f.setReserve(k,Math.max(10,n,f.reserve[k]||0));
  }
  let i=0;
  for(let id of Object.keys(recipes)){
    const r=recipes[id];
    if(!f.open(r.tech))tech(r.tech);
    const x=36+(i%7)*10,y=-28+Math.floor(i/7)*10;
    i++;
    const ports=[[x-3,y,0],[x,y-3,1],[x,y+3,3]];
    const feeds=[[x-1,y+1,0],[x,y-1,1],[x+1,y+2,3]];
    lay([x,y,r.at,0,id],[x+2,y+1,'belt'],[x+3,y,'freight']);
    Object.keys(r.need).forEach((input,j)=>{
      const [u,v,d]=ports[j];
      lay([u,v,'dock',d,input]);
      build(f,belt(...feeds[j]));
    });
    until(()=>f.stock[id]>=Math.max(f.reserve[id]||0,16),id+' in reserve',700);
  }
  for(let k of Object.keys(techs))if(!f.tech[k])tech(k);
  order(orders.length);
  assert.equal(Object.keys(f.tech).length,Object.keys(techs).length);
  for(let id of Object.keys(items)){
    assert(f.made[id]>0&&f.delivered[id]>0,id);
    assert(f.stock[id]>=0,id);
  }
  const restored=roundTrip(f);
  tick(f,319);tick(restored,319);
  assert.deepEqual(restored.snapshot(),f.snapshot());
  console.log(f.all.length,'tiles/buildings',f.tick/20,'game seconds',f.delivered.sat,'satellites');
});


test('Reserve and round-robin dispatch survive saving a free-build world',()=>{
  let f=empty();f.free=true;
  build(f,basic(10,10,'dock',0,'bar'),basic(12,11,'bin'),
    basic(10,20,'dock',0,'bar'),basic(12,21,'bin'));
  f.setReserve('bar',5);
  for(let i=0;i<5;i++)f.receive(0,0,'bar',0);
  tick(f,55);
  assert.equal(f.stock.bar,5);
  for(let i=0;i<10;i++){
    f.receive(0,0,'bar',0);tick(f,51);
    if(i===4)f=roundTrip(f);
  }
  assert.equal(f.get(10,10).total,5);
  assert.equal(f.get(10,20).total,5);
  assert.equal(f.stock.bar,5);assert.equal(f.order,0);assert(f.free);
  assert(!guide(f).length);
});
