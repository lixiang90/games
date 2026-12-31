'use strict';
const assert=require('node:assert/strict');
require('../js/data.js');
require('../js/routes.js');
require('../js/techniques.js');
require('../js/engine.js');
require('../js/story.js');
const A=Star;
function actionIndex(s,mode=1){
  const b=s.battle,m=A.intent(s),skills=A.actions.map((_,i)=>A.skill(s,i));
  const avail=i=>!skills[i].disabled;
  if(avail(5))return 5;
  if(mode===0)return avail(2)?2:0;
  if(avail(2)&&b.hp<=skills[2].value)return 2;
  if(b.hp+b.shield<=skills[0].value)return 0;
  if(mode>1&&m.dmg>=A.atk(s)*1.30&&avail(4)&&!b.charged)return 4;
  if(m.dmg>0&&m.dmg>=A.atk(s)*(mode>1?.84:1.04)&&b.energy<5)return 1;
  if(!b.burn&&avail(3)&&b.hp>A.atk(s)*(mode>1?2:4))return 3;
  if(avail(2))return 2;
  if(mode>1&&b.corrode&&m.dmg)return 1;
  return 0;
}
function auto(s,mode=1){
  if(s.hp<A.max(s)*.46)A.use(s);
  switch(s.phase){
    case 'board':{
      let face=0;
      if(mode>1&&s.nav>=A.navCost(s)){
        let near=[1,2,3,4,5,6].find(i=>s.pos+i<38&&A.tile(s,s.pos+i)===(s.hp<A.max(s)*.63?'heal':'relic'));
        face=near||0;
      }
      return A.roll(s,face);
    }
    case 'choice':{
      const a=s.choice.options,ok=o=>A.can(s,o);
      function pref(o,i){
        if(!ok(o))return -1;
        const hp=s.hp/A.max(s);
        if(o.act==='heal')return hp<.52?12:hp<.80?6:0;
        if(o.act==='route')return (hp<.80||mode===0)?(i===0?6:0):(i===1?6:0);
        if(o.act==='pack')return s.packs<2?8:3;
        if(o.act==='mod')return [8,4,6,5,2][o.value];
        if(o.act==='relic'){
          if(mode<2)return 7;
          return ['gun','shell','thorn','safe','hp','pad','med','force','laser','coil','echo'].includes(o.value)?10:6;
        }
        return ({brake:10,fall:1,rescue:2,risk:hp>.57?6:0,jump:3,forge:7,duel:4,draft:6,nav:1,go:1,money:3,echo:4,mine:4,bet:3})[o.act]||1;
      }
      const scores=a.map(pref),i=scores.indexOf(Math.max(...scores));
      assert(ok(a[i]),JSON.stringify(s.choice));return A.choose(s,i);
    }
    case 'battle':return A.act(s,actionIndex(s,mode));
    case 'dead':return A.revive(s,s.runs%3===1&&A.boostOptions(s)[2][2]==='armor'?2:s.runs%2);
    default:return A.next(s);
  }
}
function voyage(seed,mode=1,trace=null){
  const s=A.fresh(seed),tries=Array(12).fill(1);let count=0;
  while(s.phase!=='win'){
    if(trace)trace(s);
    if(s.phase==='dead')tries[s.ch]++;
    auto(s,mode);count++;
    assert(count<18000,'stalled at '+s.ch+' '+s.phase);
  }
  assert(s.warp&&s.bosses===12);
  return {s,tries,count};
}
if(require.main===module){
  for(let mode of [0,1,2]){
    const n=+process.argv[2]||40,all=Array.from({length:n},(_,i)=>voyage(17+i*11,mode));
    const avg=fn=>+(all.reduce((sum,r)=>sum+fn(r),0)/n).toFixed(1);
    console.log({mode,turns:avg(v=>v.s.turns),rolls:avg(v=>v.s.rolls),dead:avg(v=>v.s.deaths),kills:avg(v=>v.s.kills),choices:avg(v=>v.count-v.s.turns-v.s.rolls),tries:all[0].tries.map((_,i)=>avg(v=>v.tries[i]))});
  }
}
module.exports={auto,voyage,actionIndex};
