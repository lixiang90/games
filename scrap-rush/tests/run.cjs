'use strict';
const assert=require('node:assert/strict');
global.planck=require('../vendor/planck.min.js');
require('../js/junk.js');
require('../js/race.js');
const {kit,pack,friend,challenge,angle,Race,items,keys,routes,terrain}=Rush;
const on=list=>list.filter(q=>q.on);
const simulate=(game,fn)=>{
  while(!game.done){
    game.step(fn(game));assert.ok(Number.isFinite(game.pos.x+game.pos.y));
    assert.ok(game.ticks<=13001);
  }
  return game;
};
function replay(r,track,seed){
  const code=pack(r.kit,track,3)+challenge({terrainSeed:seed,tape:r.tape});
  let {opponent}=friend(code),i=0;
  const copy=new Race(opponent.rig,track,opponent.terrainSeed);
  simulate(copy,q=>opponent.tape[i]?.[0]===q.ticks?opponent.tape[i++][1]:q.prev);
  assert.equal(copy.ticks,r.ticks);
  assert.equal(copy.done,r.done);
  assert.deepEqual(copy.stats,r.stats);
}
function driver(r,i){
  const next=r.map.gaps.find(a=>a[0]>=r.pos.x);
  const jump=next&&next[0]-r.pos.x<3+i%7||r.stall>1.5||
    (!r.driverOnly&&Math.abs(angle(r.body.getAngle()))>1.25&&r.air<.12);
  return keys.gas|(jump&&r.ticks%5===0?keys.hop:0)|
    ((r.time>i%4&&r.air<.3&&r.speed<23)||i%3===0&&r.time>i%4||r.stall>1.6?keys.fire:0)|
    (!r.driverOnly&&r.stall>3?keys.eject:0);
}
assert.equal(Object.keys(items).length,15);
for(let i=0;i<180;i++){
  let batch=kit(i*987);
  assert.equal(batch.length,8);
  assert.equal(on(batch).filter(k=>items[k.id].kind==='车轮').length,2);
  assert.deepEqual(on(friend(pack(batch,i%6,0)).rig),on(batch));
}
assert.equal(new Set(kit(0,'lab').map(q=>q.id)).size,Object.keys(items).length);
assert.throws(()=>friend(''));
assert.throws(()=>friend('A'.repeat(2501)));
assert.throws(()=>friend(pack(kit(0),0,0)+'.0.AAAA!'));
assert.throws(()=>friend(btoa(JSON.stringify([1,0,0,[[0,0,0,0],[4,10000,1,0]]]))));
assert.throws(()=>friend(btoa(JSON.stringify([1,0,0,[[3,0,0,0]]]))));
// Demonstrate a real three-star route on each stage, using only the seven inputs.
for(let stage of routes){
  const i=stage.id===3?0:33;
  const r=simulate(new Race(kit(i*7807),stage.id),q=>driver(q,i));
  assert.equal(r.done,'win');
  assert.ok(r.time<=stage.goal&&r.stats.flight>=stage.air);
  replay(r,stage.id,0);
  console.log(stage.name, r.time.toFixed(2)+' s', r.stats.flight.toFixed(1)+' m');
}
const daily=20261231;
const trial=simulate(new Race(kit(daily),4,daily),q=>driver(q,33));
assert.deepEqual(terrain(4,daily).points,trial.map.points);
assert.notDeepEqual(terrain(4).points,trial.map.points);
replay(trial,4,daily);
const noCar=simulate(new Race(kit(0),0),r=>1|(r.ticks===250?keys.eject:0));
assert.ok(noCar.driverOnly);assert.equal(noCar.done,'win');
const wreck=simulate(new Race(kit(0),0),()=>17);
assert.ok(wreck.stats.lost>0);
const fall=simulate(new Race(kit(0),3),()=>1);
assert.equal(fall.done,'fall');
assert.equal(simulate(new Race(kit(0),0),()=>keys.brake).done,'stop');
console.log('Kits, blueprints, ghosts, daily terrain, ejection, breakage, crash and timeout OK');
