'use strict';
const assert=require('node:assert/strict');
const {voyage,auto}=require('./voyage.cjs');
const A=Star;
const clone=s=>JSON.parse(JSON.stringify(s));
function test(name,fn){fn();console.log('PASS',name)}

test('Deterministic rolls, calibration and fork remainder',()=>{
  let s=A.fresh(1337),t=clone(s);
  assert.deepEqual(A.roll(s),A.roll(t));assert.deepEqual(s,t);
  s=A.fresh(23);
  assert.equal(A.roll(s,5).trail.at(-1).n,10);
  assert.equal(s.choice.kind,'fork');
  assert.equal(s.nav,1);A.choose(s,0);
  assert.equal(s.pos,10);assert.equal(s.phase,'board');
  const before=clone(s);assert.equal(A.roll(s,4),undefined);assert.deepEqual(s,before);
  s=A.fresh(137);s.pos=8;
  A.roll(s,4);assert.equal(s.pos,10);assert.equal(s.steps,2);
  const alt=clone(s);A.choose(alt,1);
  assert.equal(alt.pos,12);assert.equal(alt.battle.kind,'elite');
  A.choose(s,0);assert.equal(s.pos,12);assert.equal(s.choice.kind,'event');
});
test('Slips, braking, replayed tiles, mandatory guardian and final battle',()=>{
  let s=A.fresh(901);s.pos=22;A.roll(s,1);
  assert.equal(s.choice.kind,'down');
  let t=clone(s);A.choose(t,0);
  assert.equal(t.nav,0);assert.equal(t.pos,23);
  A.choose(s,1);assert.equal(s.pos,9);assert.equal(s.phase,'battle');
  assert.equal(A.tile(s,23),'salvage');
  s=A.fresh(322);s.pos=16;A.roll(s,6);assert.equal(s.pos,18);
  assert.equal(s.battle.kind,'guard');
  s=A.fresh(324);s.pos=36;A.roll(s,6);
  assert.equal(s.pos,38);assert(s.battle.boss);
});
test('Each core needs an unlock, and a form cannot be changed outside camp',()=>{
  const s=A.fresh(12);
  A.setCore(s,6);assert.equal(s.core,-1);
  s.bosses=12;A.setCore(s,11);assert.equal(s.nav,5);
  A.setCore(s,11);assert.equal(s.nav,5);
  A.setCore(s,2);assert.equal(s.nav,3);
  s.pos=22;A.setCore(s,5);assert.equal(s.core,2);A.outfit(s,2);assert.equal(s.hull,0);
  A.roll(s,1);A.choose(s,2);assert.equal(s.pos,26);assert.equal(s.choice.kind,'fork');assert.equal(s.steps,1);
});
test('Turn costs, interruption, DOT and first aid without passing time',()=>{
  const s=A.fresh(42);A.roll(s,2);const b=s.battle;
  assert.equal(b.turn,1);const m=A.intent(s);
  A.act(s,4);
  assert.equal(s.hp,A.max(s));assert.equal(b.turn,2);assert.equal(A.intent(s).k,m.k);
  assert(A.skill(s,4).disabled);
  const saved=clone(s);assert(!A.act(s,2));assert.deepEqual(saved,s);
  A.act(s,1);assert(b.energy>=2);
  A.act(s,3);assert.equal(b.burn,2);
  s.hp=Math.min(s.hp,33);
  const turns=s.turns;assert(A.use(s)>0);assert(!A.use(s));assert.equal(s.turns,turns);
});
test('Death at a boss keeps the current chapter, previous victories and permanent stats',()=>{
  let s=A.fresh(17);s.ch=6;s.bosses=6;s.pos=37;s.gear=['lens','ram'];s.archive=[...s.gear];
  A.roll(s,6);s.battle.index=s.battle.pattern.indexOf('m');s.hp=1;A.act(s,0);
  assert.equal(s.phase,'dead');assert.equal(s.runs,1);
  const guns=s.gun;A.revive(s,1);
  assert.equal(s.gun,guns+1);assert.equal(s.ch,6);assert.equal(s.pos,0);assert.equal(s.bosses,6);
  assert.equal(s.hp,A.max(s));assert.deepEqual(s.gear,[]);assert.equal(s.archive.length,2);
});
test('A complete campaign works with round-trip JSON saves at all decisions',()=>{
  let a=A.fresh(179),b=clone(a),phases=new Set(),trace=[];
  while(a.phase!=='win'){
    assert(a.turns<6000);
    phases.add(a.phase);
    if(a.phase==='cleared'){trace.push(a.ch);assert.equal(a.warp,a.ch===11)}
    if(a.phase==='home')assert(a.warp&&a.bosses===12);
    auto(a);auto(b);b=clone(b);
    assert.deepEqual(a,b);
  }
  assert.equal(trace.join(','),'0,1,2,3,4,5,6,7,8,9,10,11');
  for(const k of ['dead','battle','intro','cleared','choice','home'])assert(phases.has(k));
  const old=clone(a);
  A.next(a);A.next(a);
  assert(!a.warp&&a.loop===2&&a.ch===0&&a.gun===old.gun&&a.bio===old.bio&&a.core===11);
  while(a.phase!=='win'){assert(a.turns<10000);auto(a,2)}
  assert.equal(a.bosses,24);
});
test('All locations, shortcuts, encounters and event options remain reachable',()=>{
  const seen=new Set(),boards=new Set();
  for(let i=0;i<24;i++)voyage(781+i,i%3,s=>{
    if(s.phase==='choice'){
      seen.add(s.choice.kind);
      assert(s.choice.options.some(o=>A.can(s,o)),s.choice.title);
    }
    if(s.phase==='board'){
      assert(s.pos<38&&s.hp>0&&s.hp<=A.max(s)&&s.nav>=0&&s.coins>=0);
      boards.add(JSON.stringify(s.jumps));
      for(const [k,d] of Object.entries(s.jumps)){
        assert.equal(s.board[k],k<d?'up':'down');
        assert(!(k<18&&d>18));
      }
    }
    if(s.battle)assert(s.battle.energy>=0&&s.battle.energy<=6&&s.echo>=0&&s.echo<=8);
  });
  assert(boards.size>=12);
  for(const k of ['fork','event','shop','down','heal','chest','relic','forge','bet'])assert(seen.has(k),k);
});
test('Land and sea match their previews and award independent bonuses',()=>{
  const land=A.fresh(7),wet=A.fresh(7);
  wet.pos=8;A.roll(wet,1);A.roll(land,2);
  assert(!land.battle.wet&&wet.battle.wet);
  assert.equal(land.battle.name,'砂角兽');assert.equal(wet.battle.name,'灯笼水母');
  for(let s of [land,wet]){
    const b=s.battle;
    assert.equal(b.variant,A.species(s));assert.equal(b.pattern,A.pattern(s.ch,b.variant));
    b.pattern='aaaa';b.energy=1;A.act(s,0);
    assert.equal(b.energy,b.wet?2:3);
    // Hold the next signature turn for a separate test of its counter bonus.
    b.index=2;A.act(s,0);assert.equal(b.energy,b.wet?3:4);
    let e=s.echo;A.act(s,1);assert.equal(s.echo,e+(b.wet?3:2));
    b.hp=1;A.act(s,0);
    assert.equal(s.bestiary[b.variant],1);
  }
});
test('The monster journal tracks every victory across resets and loops',()=>{
  const {s}=voyage(338);
  assert.equal(s.bestiary.reduce((a,b)=>a+b),s.kills);
  assert(s.bestiary.filter((_,i)=>i%4===3).every(n=>n===1));
  const records=s.bestiary.slice();A.next(s);A.next(s);
  assert.deepEqual(s.bestiary,records);
});

test('All 12 trails have unique geometry, no duplicate nodes, and both fork paths rejoin',()=>{
  const shapes=new Set();
  for(const w of A.worlds){
    const s=A.fresh(17);s.ch=w.i;
    const b=Array(39).fill('chest');b[18]='guard';b[38]='boss';A.assign(s,b);
    const {a,b:alt}=A.points(1000,1000,s),all=[...a,...Object.values(alt)];
    assert.equal(a.length,39);
    shapes.add(a.map(p=>Math.round(p.x/50)+'/'+Math.round(p.y/50)).join(';'));
    for(let p of all)for(let q of all)if(q!==p)assert(Math.hypot(p.x-q.x,p.y-q.y)>70,w.name);
    const forks=Object.values(A.plan(s).forks);assert(forks.length>=2);
    for(const f of forks){
      for(const v of [0,1]){
        const t=clone(s);t.pos=f.start-1;
        A.roll(t,1);assert.equal(t.choice.kind,'fork');A.choose(t,v);
        for(let n=f.start+1;n<f.end;n++){
          assert.equal(A.branch(t,n),v);
          assert.equal(A.tile(t,n),v?t.alt[n]:t.board[n]);
        }
        assert.equal(A.branch(t,f.end),0);
        t.nav=4;A.roll(t,f.end-f.start);
        assert(t.pos===f.end||s.jumps[f.end]===t.pos);
      }
    }
    for(const [x,y] of Object.entries(s.jumps)){
      assert(!(x<18&&y>18));assert(!A.forkId(s,y));
      assert.equal(A.tile(s,+x),x<y?'up':'down');
    }
  }
  assert.equal(shapes.size,12);
});
test('All 48 named techniques telegraph, resolve, allow counters and can be interrupted',()=>{
  const names=new Set();
  for(let ch=0;ch<12;ch++)for(let v=0;v<4;v++){
    const s=A.fresh(81);A.roll(s,2);s.ch=ch;s.hp=A.max(s);
    const b=s.battle;
    Object.assign(b,{boss:v===3,heavy:v===3,variant:v%3,energy:4,index:v===3?2:1,hp:2000,max:2200,turn:3,previousHP:2060,lastMove:0});
    const m=A.intent(s);assert(m.tech);names.add(m.name);
    const skip=clone(s),res=A.act(skip,4);assert(res.stun);
    assert.equal(skip.battle.index,b.index+1);assert(!A.cast(skip));
    for(let i of [0,1,2,3,5]){
      const copy=clone(s);copy.echo=8;
      const skill=A.skill(copy,i);
      const r=A.act(copy,i);assert(r);
      assert(r.status.some(text=>text.includes(m.name)),m.name);
      assert.equal(r.status.some(text=>text.startsWith('破解')),skill.counter,m.name);
      assert(copy.battle.hp>0&&copy.battle.hp<=copy.battle.max);
      assert(copy.battle.energy>=0&&copy.battle.energy<=6);
    }
  }
  assert.equal(names.size,48);
});
test('Time, fire and silk change later turns, not just damage values',()=>{
  const s=A.fresh(81);A.roll(s,2);
  const b=s.battle;
  Object.assign(b,{hp:900,max:1000,index:1,variant:2,lastMove:0,previousHP:995});
  s.ch=11;A.act(s,0);assert.equal(b.hp,995);
  b.index=1;A.act(s,3);assert(b.hp<995);
  s.ch=10;b.variant=1;b.index=1;A.act(s,0);assert(b.seed);
  b.hp=1;A.act(s,0);assert(b.reborn&&b.hp===220);
  s.ch=8;Object.assign(b,{boss:true,heavy:true,index:2,turn:3,hp:800});
  A.act(s,0);assert.equal(A.skill(s,2).cost,4);
  A.act(s,0);A.act(s,0);assert.equal(A.skill(s,2).cost,3);
});
test('Story interludes survive reloads and never repeat on chapter retries',()=>{
  const s=A.fresh(4);s.phase='intro';
  A.prepare(s);assert.equal(s.story.key,'opening');s.story.page=2;
  const t=clone(s);A.prepare(t);assert.equal(t.story.page,2);
  A.remember(s);A.next(s);s.pos=37;A.roll(s,1);A.prepare(s);
  assert.equal(s.story.key,'gate0');
  A.remember(s);A.prepare(s);assert.equal(s.story,null);
  s.hp=1;s.battle.index=3;A.act(s,0);A.prepare(s);assert.equal(s.story.key,'rebirth');
  A.remember(s);A.revive(s,1);s.pos=37;A.roll(s,1);A.prepare(s);assert.equal(s.story,null);
});
