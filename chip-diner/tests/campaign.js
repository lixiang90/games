'use strict';
const assert=require('node:assert/strict');
const K=require('../js/engine'),C=require('../js/content');
const g=K.fresh();g.seed=Number(process.argv[2]||96);
const bonusMenu=process.argv.includes('--special');
const stats=[];
for(let d=1;d<=30;d++){
  assert.equal(g.phase,'brief');assert.equal(g.day,d);
  const n=K.night(g);
  if(d>1) {
    if(process.argv.includes('--auto'))C.machines.forEach((m,i)=>{if(!g.auto[i]&&g.cash>m[3]+100)K.automate(g,i)});
    const p=K.offers(g)[1];
    if(g.cash>=C.deals[p][2])g.deal=p;
    for(const b of [2,1,5,0,3,7,6,4])if(g.cash>400&&K.buy(g,b))break;
  }
  if(bonusMenu&&d>=2)g.feature=K.popular(g);
  const balance=g.cash,fee=K.bill(g);
  K.start(g);
  assert.equal(g.cash,balance-fee);
  let time=0;
  while(g.phase==='cook'){
    const first=K.guests(g).sort((a,b)=>a.wait-b.wait)[0];
    if(first!==g.q)assert.ok(K.select(g,first.no));
    const q=g.q;
    if(q.tutor)K.toggle(g,2);
    while(K.prep(q)!=null){
      if(K.prep(q)%2){for(let i=0;i<25;i++){K.prepare(g,-1,.05);K.tick(g,.05)}}
      else for(const n of [0,1,2]){assert.ok(K.prepare(g,n));K.tick(g,.18)}
    }
    const align=()=>{
      let best=Infinity,mask=0;
      for(let j=1;j<16;j++){
        const diff=Math.abs(K.prediction(q,q.apps.map((_,i)=>!!(j&(1<<i))))-q.targets[q.side]);
        if(diff<best){best=diff;mask=j}
      }
      for(let i=0;i<4;i++)if(!!(mask&(1<<i))!==q.apps[i])K.toggle(g,i);
    };
    align();
    let k=0;
    while(g.phase==='cook'&&++k<1600){
      K.tick(g,1/20);
      if(g.phase!=='cook')break;
      if(k%10===0)align();
      if(K.inPress(q))K.press(g);
      if(q.baste&&q.side===1&&q.sides[1]>=25)K.baste(g);
      if((K.onGold(g)||d<3)&&K.missing(q,q.side))K.season(g,q.flavors[q.side]);
      // Seat the current customer, then serve others while the main cooks.
      for(let slot=0;slot<2;slot++){
        const job=K.progress(g,slot);
        if(job){
          if(job.ready)K.station(g,slot);
          continue;
        }
        const t=[q,...g.run.queue].find(t=>t.extras[slot]&&!t.extras[slot].served);
        if(t){
          K.select(g,t.no);assert.ok(K.station(g,slot));K.select(g,q.no);
        }
      }
      if(K.inSear(q)){K.flip(g);continue}
      // When two people are waiting, plate at the start of the green band.
      const margin=g.run.queue.length===2?q.tol-.5:0;
      if(q.off||q.sides[q.side]>=q.goal[q.side]-margin){
        if(!K.cookedEnough(q))K.flip(g);
        else {
          if(!q.off)K.plate(g);
          if(K.rested(q)){
            if(!K.finishedHeat(q)){
              if(!q.torching||q.glaze>=.6)K.torch(g);
              continue;
            }
            for(const i of q.steps.slice(q.plated))assert.ok(K.topping(g,i));
            if(q.extras.every(e=>!e||e.served))K.serve(g);
          }
        }
      }
    }
    assert.equal(g.phase,'result');assert.ok(g.result.score>=78,JSON.stringify({d,q,result:g.result}));
    if(q.sear)assert.equal(q.pass,2);
    if(q.baste)assert.ok(q.basted);
    if(q.torch)assert.equal(q.crust,1);
    if(bonusMenu&&d>=2&&[1,3].includes(q.no)){
      assert.equal(q.item,g.feature);assert.equal(g.result.promotion,35);
    }else assert.equal(g.result.promotion,0);
    time+=q.elapsed;
    K.next(g);
  }
  assert.equal(g.phase,'recap');
  assert.equal(g.run.walked,0,'lost a customer on night '+d);
  assert.equal(g.cash,balance+g.run.net);
  assert.equal(g.run.win,true,JSON.stringify({d,n,r:g.run}));
  stats.push({d,orders:g.run.count,S:g.run.s,time:Math.round(time),profit:g.run.net,cash:g.cash});
  K.advance(g);
}
console.table(stats);
console.log('orders',g.totals.sold,'minutes on grill',Math.round(g.totals.play/60),'stars',g.stars,'upgrades',g.up);
assert.equal(g.phase,'ending');
K.advance(g);assert.equal(g.day,31);K.start(g);
assert.equal(g.phase,'cook');
while(K.prep(g.q)!=null){
  if(K.prep(g.q)%2)K.prepare(g,-1,1.25);
  else [0,1,2].forEach(i=>K.prepare(g,i));
}
K.toggle(g,0);K.toggle(g,1);K.toggle(g,2);
for(let i=0;i<120;i++)K.tick(g,.05);
assert.equal(g.q.trips,1);
assert.ok(K.retry(g));
for(let i=0;i<1800;i++)K.tick(g,.05);
assert.equal(g.result.timeout,true);
assert.equal(g.result.total,0);
console.log('OK');
