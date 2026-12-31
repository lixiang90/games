'use strict';
(() => {
  const {clamp,items,terrain,strength}=Rush, p=planck, V=p.Vec2;
  const dt=1/100;
  const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
  const keys={gas:1,brake:2,left:4,right:8,fire:16,hop:32,eject:64};
  function floorPart(k){
    const v=items[k.id], t=k.a*Math.PI/180;
    if(v.kind==='车轮')return k.y+v.h/2;
    return k.y+.5*(v.w*Math.abs(Math.sin(t))+v.h*Math.abs(Math.cos(t)));
  }
  function newPart(w,k,x,y,core){
    const spec=items[k.id],t=k.a*Math.PI/180,wheel=spec.kind==='车轮';
    const b=w.createDynamicBody({position:V(x,y),angle:t,angularDamping:wheel?.03:.3,linearDamping:.045});
    const shape=wheel?p.Circle(spec.h/2):p.Box(spec.w/2,spec.h/2,V(0,core?-.22:0),0);
    const area=wheel?Math.PI*spec.h**2/4:spec.w*spec.h;
    b.createFixture(shape,{density:spec.kg/area,friction:spec.grip,restitution:spec.bounce||.065,filterGroupIndex:-1});
    if(core)b.createFixture(p.Circle(V(-.1,-1.05),.51),{density:12/(Math.PI*.51**2),friction:.19,restitution:.25,filterGroupIndex:-1});
    let joint=null;
    if(!core){
      const anchor=b.getPosition();
      joint=w.createJoint(wheel?new p.WheelJoint({frequencyHz:9,dampingRatio:.79,enableMotor:true},w.cab,b,anchor,V(0,1)):
        new p.WeldJoint({},w.cab,b,anchor));
    }
    const cp={k,b,spec,wheel,joint,hits:0,shock:0,life:1,active:false,fuel:spec.fuel||0,off:false,core,impact:0};
    b.setUserData(cp);
    return cp;
  }
  function contacts(w){
    function visit(c,fn){
      const a=c.getFixtureA().getBody().getUserData(), b=c.getFixtureB().getBody().getUserData();
      if(a?.k&&!b?.k)fn(a);
      if(b?.k&&!a?.k)fn(b);
    }
    w.on('begin-contact',c=>visit(c,q=>q.hits++));
    w.on('end-contact',c=>visit(c,q=>q.hits--));
    w.on('post-solve',(c,data)=>visit(c,q=>{
      q.impact=Math.max(q.impact,...data.normalImpulses);
    }));
  }
  class Race {
    constructor(kit,id,seed=0){
      this.map=terrain(id,seed);
      this.world=new p.World(V(0,id===3?14:18));
      let w=this.world,m=this.map;
      const ground=w.createBody();
      let start=-22;
      for(const [end,next] of [...m.gaps,[m.r.len+54,0]]){
        let points=[];
        for(let x=start;x<=end;x+=.5)points.push(V(x,m.height(x)));
        ground.createFixture(p.Chain(points,false),{friction:m.ice?.24:.87});
        start=next;
      }
      this.props=m.cargo.map(([x,kind])=>{
        const b=w.createDynamicBody(V(x,m.height(x)-.7));
        b.createFixture(p.Box(.42,.46),{density:kind==='box'?5:2,friction:.9,restitution:.26});
        return {b,kind};
      });
      this.kit=kit.filter(k=>k.on);
      const drop=-Math.max(.27,...this.kit.map(floorPart))-.08;
      this.car=this.kit.map((k,i)=>{
        const cp=newPart(w,k,k.x,drop+k.y,!i);
        if(!i)w.cab=cp.b;
        cp.safe=strength(k,this.kit);
        cp.b.setLinearVelocity(V(4.2,0));
        return cp;
      });
      contacts(w);
      this.driver=this.car[0];
      this.body=w.cab;
      this.stats={speed:0,flight:0,nuts:0,flips:0,lost:0,dist:0};
      this.time=0;this.ticks=0;this.events=[];this.air=0;this.airStart=0;this.grounded=false;
      this.pads=new Set();this.cool=0;this.prev=0;this.stall=0;this.done='';this.airSpin=0;
      this.wear=0;this.tape=[];this.driverOnly=false;
    }
    get pos(){return this.body.getPosition()}
    get speed(){return this.body.getLinearVelocity().x}
    say(name,value=0,b=this.body){this.events.push({name,value,x:b.getPosition().x,y:b.getPosition().y})}
    snap(q){
      this.world.destroyJoint(q.joint);q.joint=null;q.off=true;q.active=false;
      q.b.setAngularVelocity(q.b.getAngularVelocity()+5);
      let f=q.b.getFixtureList();f.setFilterGroupIndex(0);
      if(q.spec.brace){
        const remaining=this.car.filter(p=>!p.off).map(p=>p.k);
        for(const p of this.car)if(p.wheel)p.safe=strength(p.k,remaining);
      }
      this.stats.lost++;
      this.say('snap',q.spec.name,q.b);
    }
    eject(){
      if(this.driverOnly)return;
      const b=this.body,v=b.getLinearVelocity(), pos=b.getWorldPoint(V(0,-.98));
      // Keep the released pilot above the road when ejecting from an overturned seat.
      if(!this.map.gaps.some(([a,b])=>pos.x>a&&pos.x<b))pos.y=Math.min(pos.y,this.map.height(pos.x)-.63);
      const head=this.world.createDynamicBody({position:pos,linearDamping:.062,angularDamping:.22});
      head.createFixture(p.Circle(.54),{density:13,friction:.13,restitution:.44,filterGroupIndex:-1});
      head.setLinearVelocity(V(Math.max(7,v.x+4),Math.min(-3,v.y-4)));
      head.setAngularVelocity(6);
      this.driver={k:{id:'pilot'},b:head,hits:0,impact:0};
      head.setUserData(this.driver);
      b.destroyFixture(b.getFixtureList()); // Helmet was the last fixture on the seat.
      this.car.forEach(q=>{q.active=false;if(q.wheel&&q.joint)q.joint.enableMotor(false)});
      this.driverOnly=true;this.body=head;this.airSpin=0;
      this.say('eject');this.cool=.3;
    }
    control(input){
      const pulse=input&~this.prev;
      if(pulse&keys.eject)this.eject();
      let b=this.body,v=b.getLinearVelocity(),a=angle(b.getAngle());
      const steer=!!(input&keys.right)-!!(input&keys.left), gas=input&keys.gas, brake=input&keys.brake;
      if(this.driverOnly){
        if(this.grounded)b.applyForceToCenter(V(brake?-85*Math.sign(v.x):gas?60:0,0),true);
        b.applyTorque(steer*12,true);
      }else{
        const air=this.air>.055;
        // A driver's lean is applied to the frame, not to its spinning axles.
        const I=this.car.reduce((j,q)=>j+(q.off?0:q.b.getInertia()+q.b.getMass()*(q.k.x**2+q.k.y**2)),0);
        let turn=steer*(air?10:3.6);
        if(!steer&&air)turn=clamp(-a*4.8-b.getAngularVelocity()*3.5,-11,11);
        if(steer&&air)turn-=b.getAngularVelocity()*.8;
        b.applyTorque(turn*I,true);
        if(brake&&!air)b.applyForceToCenter(V(-clamp(v.x,0,1)*290,0),true);
        for(const q of this.car){
          if(q.off)continue;
          if(q.wheel){
            let j=q.joint;
            j.enableMotor(!!(gas||brake));
            j.setMotorSpeed(brake?0:Math.max(20,v.x+1.3)/(q.spec.w/2));
            j.setMaxMotorTorque(brake?122:v.x>20?3:77);
          }
          q.active=!!(input&keys.fire)&&(q.fuel>0||q.spec.glider&&air);
          if(q.active&&q.spec.power){
            q.fuel=Math.max(0,q.fuel-dt);
            let force=q.spec.power;
            const push=q.b.getWorldVector(q.spec.up?V(0,-force):V(force,0));
            q.b.applyForceToCenter(push,true);
          }
          if(q.active&&q.spec.glider&&v.y>1)b.applyForceToCenter(V(-42,-Math.min(v.y*175,1360)),true);
        }
      }
      if(this.cool<=0&&(pulse&keys.hop)&&this.air<.19){
        const flip=Math.abs(a)>1.2;
        let impulse=V(Math.max(v.x+1.2,4),Math.min(v.y,2)-(flip?9:6.8));
        if(!this.driverOnly){
          for(const q of this.car)if(!q.off)q.b.setLinearVelocity(impulse);
          if(flip)b.setAngularVelocity(-Math.sign(a)*9);
        }else b.setLinearVelocity(impulse);
        this.cool=1.45;this.say('hop');
      }
      if(v.x>24)b.applyForceToCenter(V(-Math.min(3900,(v.x-24)*308),0),true);
      this.prev=input;
    }
    damage(){
      let impact=0;
      for(const q of this.car){
        if(q.off)continue;
        let knock=q.impact;
        if(q.joint){
          // The reaction impulse also registers hits transmitted through other parts.
          const f=q.joint.getReactionForce(1/dt);
          const load=Math.max(knock,Math.hypot(f.x,f.y)*dt*.78);
          const ratio=load/(q.safe*5.45);
          q.shock=Math.max(0,q.shock-dt);
          if(ratio>.58&&q.shock<=0){
            q.life-=(ratio-.58)*.92;q.shock=.14;
          }
          if(q.life<=0)this.snap(q);
        }
        if(q.core&&knock>320){
          this.wear+=(knock-320)/(q.safe*15);
          if(this.wear>=1)this.eject();
        }
        impact=Math.max(impact,knock);q.impact=0;
      }
      if(impact>78)this.say('hit',impact);
    }
    step(input){
      if(this.done)return;
      this.events.length=0;
      if(input!==this.prev)this.tape.push([this.ticks,input]);
      this.ticks++;this.time=this.ticks*dt;
      this.cool=Math.max(0,this.cool-dt);
      this.control(input);
      this.world.step(dt,10,5);
      if(!this.driverOnly)this.damage();
      const {x,y}=this.pos,m=this.map,s=this.stats;
      this.grounded=this.driverOnly?this.driver.hits>0:this.car.some(q=>!q.off&&q.hits>0);
      if(!this.grounded){
        if(!this.air){this.airStart=x;this.airSpin=this.body.getAngle()}
        this.air+=dt;
      }else{
        if(this.air>.28){
          let d=Math.max(0,x-this.airStart);
          s.flight=Math.max(s.flight,d);
          let spins=this.driverOnly?0:Math.floor(Math.abs(this.body.getAngle()-this.airSpin)/6.1);
          s.flips+=spins;
          if(spins)this.say('flip',spins);else if(d>7)this.say('land',d);
        }
        this.air=0;
      }
      for(let X of m.boosts){
        if(!this.pads.has(X)&&x>=X&&x<=X+5&&this.air<.08){
          this.pads.add(X);
          const delta=clamp(24-this.speed,2,7);
          if(this.driverOnly)this.body.setLinearVelocity(V(this.speed+delta,0));
          else this.car.forEach(q=>{
            if(!q.off)q.b.setLinearVelocity(V(q.b.getLinearVelocity().x+delta,q.b.getLinearVelocity().y));
          });
          this.say('pad');
        }
      }
      for(const n of m.nuts){
        if(!n.got&&Math.abs(n.x-x)<1.75&&Math.abs(n.y-y)<2.1){
          n.got=true;s.nuts++;this.say('nut');
          for(const q of this.car)if(!q.off&&q.spec.fuel)q.fuel=Math.min(q.spec.fuel,q.fuel+.24);
        }
      }
      s.speed=Math.max(s.speed,this.speed);
      s.dist=Math.max(s.dist,Math.min(m.r.len,x));
      this.stall=this.speed<.7?this.stall+dt:0;
      // Only the raccoon can finish, regardless of where the wreck ends up.
      if(x>=m.r.len&&y<m.height(x)+3)this.done='win';
      else if(y>m.height(x)+7||x< -12)this.done='fall';
      else if(this.time>=130||this.stall>=9)this.done='stop';
      if(this.done==='win'&&this.air>.28)s.flight=Math.max(s.flight,x-this.airStart);
    }
  }
  Object.assign(Rush,{Race,keys,dt,angle,floorPart});
})();
