'use strict';
const assert=require('node:assert/strict');
const K=require('../js/engine'),C=require('../js/content');
function open(day=3){
  const g=K.fresh();g.seed=96;g.day=day;K.start(g);prep(g);return g;
}
function prep(g){
  while(K.prep(g.q)!=null){
    if(K.prep(g.q)%2)K.prepare(g,-1,1.3);
    else for(let x=0;x<3;x++)K.prepare(g,x);
  }
}
function advance(g,seconds){
  for(let f=0;f<Math.round(seconds*20);f++)K.tick(g,.05);
}
function finish(g,k){
  for(let n=0;n<200&&!K.progress(g,k).ready;n++)K.tick(g,.05);
  assert.ok(K.station(g,k));
}
{
  const g=open(1);
  K.toggle(g,2);advance(g,12);
  assert.ok(K.flip(g));assert.ok(K.season(g,0));assert.ok(!K.season(g,0));
  advance(g,10);assert.ok(K.serve(g));K.next(g);
  assert.ok(!K.season(g,1));
  K.toggle(g,2);
  const q=g.q,s=q.flavors[0];
  assert.ok(K.flip(g));assert.ok(K.season(g,s));
  assert.ok(!K.season(g,s));assert.ok(K.wrong(q,1));
  assert.ok(K.flip(g));assert.ok(K.season(g,s));assert.ok(!K.clean(q));
  advance(g,2);const at=q.elapsed;
  assert.ok(K.retry(g));assert.equal(q.elapsed,at);assert.ok(!K.wrong(q,1));
  q.flavors=[2,2];K.season(g,2);K.flip(g);K.season(g,2);
  assert.ok(K.clean(q));assert.ok(q.season.every(row=>row[2].ok));
}
{
  const g=open(4),q=g.q;
  assert.deepEqual(q.targets,[136,88]);assert.equal(q.press,0);
  K.toggle(g,2);
  assert.ok(K.station(g,0));advance(g,.5);
  assert.ok(!K.station(g,0));assert.equal(g.run.spills,1);
  K.station(g,1);advance(g,11);assert.equal(g.run.spills,2);
  assert.ok(K.station(g,0));finish(g,0);
  assert.ok(!K.station(g,0));
  const keep=q.limit;K.retry(g);assert.equal(q.limit,keep);assert.ok(q.extras[0].served);
  assert.equal(g.run.queue.length,2);
  const waiting=g.run.queue[0];K.select(g,waiting.no);
  assert.equal(q,g.q);assert.ok(K.station(g,0));
  K.select(g,g.q.no);
  const left=waiting.wait;finish(g,0);
  assert.ok(waiting.wait>left&&waiting.extras[0].early);
  assert.equal(g.run.ahead,1);
  K.serve(g);K.next(g);assert.equal(g.q,waiting);assert.ok(g.q.extras[0].served);
  const next=g.run.queue[0];
  assert.ok(K.select(g,next.no));assert.equal(g.q,next);
  assert.equal(g.run.queue[0],waiting);
}
{
  const g=open(7);K.toggle(g,1);
  const t=g.q,base=K.prediction(t);
  assert.ok(K.work(g,'cpu'));assert.equal(K.prediction(t),base+t.task.heat);
  assert.ok(K.work(g,'gpu'));assert.equal(K.prediction(t),base);
  advance(g,5.1);
  assert.equal(g.run.queue.length,1);
  assert.ok(K.core(g));assert.equal(g.run.other,t);assert.notEqual(t.core,g.q.core);
  const second=g.q;prep(g);if(!second.apps.some(Boolean))K.toggle(g,2);
  if(K.gpuOwner(g))assert.ok(!K.work(g,'gpu'));
  const x=t.sides[0];advance(g,2);
  assert.ok(t.sides[0]>x&&second.sides[0]>0);
  assert.ok(K.plate(g));const hold=second.sides[0];K.core(g);
  assert.equal(g.q,t);advance(g,2);
  assert.equal(second.sides[0],hold);assert.ok(second.elapsed>3);
  assert.equal(g.run.computing,t.task.pay);
  assert.equal(g.run.income,t.task.pay);assert.ok(!K.work(g,'cpu'));
  assert.equal(K.snackRate(g),1.4);
  const reloaded=K.restore(JSON.parse(JSON.stringify(g)));
  assert.deepEqual(reloaded,g);
  K.serve(g);K.next(g);assert.equal(g.q,second);assert.ok(second.off);
}
{
  const g=open(3);K.toggle(g,1);advance(g,14);
  const r=g.run;assert.equal(r.queue.length,2);
  K.select(g,r.queue[0].no);K.station(g,0);
  r.queue[0].wait=.1;r.queue[1].wait=.1;
  advance(g,.2);assert.equal(r.walked,2);assert.equal(r.i,2);
  assert.equal(r.focus,g.q.no);assert.equal(r.jobs[0],null);
  assert.equal(r.count-r.i,1+r.queue.length+r.count-r.issued);
  assert.ok(!K.core(g));assert.ok(!K.work(g,'gpu'));
}
{
  const g=open(8);K.toggle(g,1);advance(g,5.5);K.core(g);prep(g);advance(g,7);
  const r=g.run;
  assert.equal(new Set(K.guests(g).map(q=>q.who)).size,3);
  r.other.elapsed=r.other.limit-.1;
  advance(g,.2);assert.equal(r.other,null);assert.equal(r.walked,1);
  assert.equal(r.i,1);assert.equal(g.phase,'cook');
  g.q.elapsed=g.q.limit-.1;advance(g,.2);
  assert.equal(g.result.total,0);assert.ok(g.result.timeout);
}
{
  const g=open(4);K.toggle(g,1);
  const q=g.q;q.sides=q.goal.slice();q.degree=q.ideal=100;
  K.season(g,q.flavors[0]);K.press(g);
  K.flip(g);K.season(g,q.flavors[1]);K.plate(g);
  assert.ok(!K.topping(g,q.steps[1]));assert.ok(K.topping(g,q.steps[0]));
  assert.ok(!K.plate(g));assert.ok(K.topping(g,q.steps[1]));
  K.serve(g);
  assert.ok(g.result.score<=75);assert.ok(g.result.notes.some(x=>x.includes(C.extras[0][q.extras[0].id][0])));
}
{
  // V1 snapshot: the saved meal stays a single dish, including its already paid cost.
  const g=open(8);g.version=1;
  const q=g.q;
  q.need=[1,3];q.split=true;q.season=[null,{side:0,ok:true,gold:true},null,null];
  delete q.flavors;delete g.run.queue;delete g.run.other;
  g.run.expenses=q.cost;g.cash=733;
  assert.equal(K.restore(g),g);assert.equal(g.cash,733);
  assert.deepEqual(q.flavors,[1,3]);assert.ok(q.season[0][1].gold);
  assert.deepEqual(q.extras,[null,null]);assert.ok(!q.steps.length);
  K.toggle(g,2);assert.equal(g.run.expenses,q.cost);
  K.flip(g);K.season(g,3);assert.ok(K.clean(q));
  K.serve(g);K.next(g);assert.ok(g.q.steps.length&&g.q.task);
}
{
  const g=K.fresh();g.day=4;g.cash=500;
  assert.ok(!K.automate(g,2));assert.ok(K.automate(g,0));
  const cash=g.cash;
  assert.ok(K.automate(g,0));assert.equal(g.auto[0],2);
  assert.ok(K.automate(g,0));assert.equal(g.cash,cash);
  K.start(g);
  assert.equal(K.prep(g.q),3);assert.ok(!K.toggle(g,2));
  assert.ok(!K.prepare(g,0));
  K.prepare(g,-1,.55);
  const saved=K.restore(JSON.parse(JSON.stringify(g)));
  assert.equal(saved.q.coat,g.q.coat);
  K.prepare(saved,-1,.8);assert.equal(K.prep(saved.q),undefined);
  assert.ok(K.toggle(saved,1));
}
{
  const g=open(16),q=g.q;
  K.toggle(g,1);q.sides=q.goal.slice();q.rested=q.rest;
  K.plate(g);
  assert.ok(K.work(g,'gpu'));assert.ok(!K.torch(g));
  assert.ok(K.work(g,'gpu'));assert.ok(K.torch(g));
  assert.ok(!K.work(g,'gpu'));assert.ok(!K.plate(g));
  advance(g,2);assert.ok(K.torch(g));assert.equal(q.crust,1);
  assert.equal(K.gpuOwner(g),undefined);
}
{
  const g=open(25),q=g.q;
  K.toggle(g,1);q.sides=q.goal.slice();
  g.auto.fill(1);K.tick(g,.1);
  assert.ok(q.off);
  advance(g,6);assert.equal(q.crust,1);assert.equal(q.plated,q.steps.length);
  assert.ok(K.station(g,0));assert.ok(K.station(g,1));advance(g,7);
  assert.ok(q.extras.every(e=>e.served));
}
console.log('Service: seasoning, serving, holding, queue, devices, timing, old saves, prep, GPU, automation OK');
