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
    const p=K.offers(g)[1];
    if(g.cash>=C.deals[p][2])g.deal=p;
    for(const b of [1,5,0,3,7,6,2,4])if(g.cash>400&&K.buy(g,b))break;
  }
  if(bonusMenu&&d>=2)g.feature=K.popular(g);
  const balance=g.cash,fee=K.bill(g);
  K.start(g);
  assert.equal(g.cash,balance-fee);
  let time=0;
  while(g.phase==='cook'){
    const q=g.q;
    if(q.tutor)K.toggle(g,2);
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
      if(K.onGold(g)||d<3)q.need.forEach((v,i)=>{
        if((!q.split||i===q.side)&&!q.season[v])K.season(g,v);
      });
      if(q.sides[q.side]>=q.goal[q.side]){
        if(!q.side)K.flip(g);
        else K.serve(g);
      }
    }
    assert.equal(g.phase,'result');assert.ok(g.result.score>=78,JSON.stringify({d,q,result:g.result}));
    if(bonusMenu&&d>=2&&[1,3].includes(g.run.i)){
      assert.equal(q.item,g.feature);assert.equal(g.result.promotion,35);
    }else assert.equal(g.result.promotion,0);
    time+=q.elapsed;
    K.next(g);
  }
  assert.equal(g.phase,'recap');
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
K.toggle(g,0);K.toggle(g,1);K.toggle(g,2);
for(let i=0;i<120;i++)K.tick(g,.05);
assert.equal(g.q.trips,1);
assert.ok(K.retry(g));
for(let i=0;i<1400;i++)K.tick(g,.05);
assert.equal(g.result.timeout,true);
assert.equal(g.result.total,0);
console.log('OK');
