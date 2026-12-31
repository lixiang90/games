'use strict';
(()=>{
  const {basic,descriptor,key,dirs,port,machines,line,clamp}=Ore;
  const direction=(a,b)=>b.x>a.x?0:b.x<a.x?2:b.y>a.y?1:3;
  function extend(path,end){
    const p={...path.at(-1)};
    if(Math.abs(p.x-end.x)>500||Math.abs(p.y-end.y)>500)return;
    const horizontal=Math.abs(p.x-end.x)>=Math.abs(p.y-end.y);
    for(let axis of horizontal?['x','y']:['y','x']){
      const dist=Math.abs(end[axis]-p[axis]),sign=Math.sign(end[axis]-p[axis]);
      for(let i=0;i<dist;i++){
        p[axis]+=sign;
        let prev=path.findIndex(q=>p.x===q.x&&p.y===q.y);
        if(prev!==-1)path.length=prev+1;else if(path.length<1500)path.push({...p});
      }
    }
  }
  function route(f,path,d,auto=true){
    const plan=[];
    path.forEach((p,i)=>{
      const next=path[i+1],last=path[i-1],b=f.get(p.x,p.y);
      const turn=next?direction(p,next):last?direction(last,p):d;
      if(b&&!line(b.k))return;
      if(b&&b.k!=='belt')return;
      if(b&&i>0&&!next)return;
      const cross=auto&&b&&i>0&&next&&turn===direction(last,p)&&turn%2!==b.d%2&&
        Ore.inputFrom(f,b,b.d)&&f.get(p.x+dirs[b.d][0],p.y+dirs[b.d][1]);
      plan.push(basic(p.x,p.y,cross?'bridge':'belt',turn));
    });
    return plan;
  }
  function crop(a,b){return {x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),a:Math.abs(b.x-a.x)+1,b:Math.abs(b.y-a.y)+1}}
  function copyArea(f,r){
    const result=[];
    for(let s of f.all){
      const n=machines[s.k].n;
      if(s.k!=='hub'&&s.x>=r.x&&s.y>=r.y&&s.x+n<=r.x+r.a&&s.y+n<=r.y+r.b){
        result.push({...descriptor(s),x:s.x-r.x,y:s.y-r.y});
      }
    }
    return {w:r.a,h:r.b,plan:result};
  }
  function rotatePlan(bp){
    const plan=bp.plan.map(s=>({...s,x:bp.h-s.y-machines[s.k].n,y:s.x,d:(s.d+1)%4}));
    return {w:bp.h,h:bp.w,plan};
  }
  function guide(f){
    const out=[];
    if(f.free)return out;
    const belt=(x,y,d=0)=>{
      const b=f.get(x,y);
      if(!b||b.k==='belt'&&b.d!==d)out.push(basic(x,y,'belt',d));
    };
    const press=(x,y,d,r)=>{
      const placed=f.get(x,y);
      if(placed?.r===r&&placed.x===x&&placed.y===y){
        if(placed.d!==d)out.push(basic(x,y,'press',d,r));
        return;
      }
      if(f.plants.some(b=>b.r===r))return;
      const s=basic(x,y,'press',d,r);
      if(!f.valid(s)&&f.get(x,y)?.k!=='press')out.push(s);
    };
    if(!f.order){
      for(let x=-5;x<=-3;x++)belt(x,-1);
    }else if(f.order===1&&f.tech.metal){
      press(-6,-3,0,'plate');
      if(!f.get(-6,-3)||f.get(-6,-3).r==='plate'){belt(-4,-2);belt(-3,-2)}
    }else if(f.order===2&&f.tech.metal){
      press(-5,2,3,'wire');
      if(!f.get(-5,2)||f.get(-5,2).r==='wire'){belt(-4,1);belt(-3,1)}
    }else if(f.order===3&&f.tech.gears){
      if(f.get(-6,-3)?.r==='plate')press(-4,-3,0,'gear');
      if(f.get(-5,2)?.r==='wire')press(-4,0,0,'coil');
    }
    return out;
  }
  Object.assign(Ore,{direction,extend,route,crop,copyArea,rotatePlan,guide});
})();
