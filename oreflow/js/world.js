'use strict';
(()=>{
  const {dirs,items,machines,orders,port,target,pen,tint,key,clamp,ink,dark,gold,ice,paper,teal,cargo,machine,hub,producer,line}=Ore;
  const tau=Math.PI*2;
  function badge(c,x,y,label,color,scale=1){
    c.save();c.translate(x,y);c.scale(scale,scale);c.textAlign='center';
    c.font='bold 12px system-ui,"Microsoft YaHei",sans-serif';
    const w=c.measureText(label).width+17;
    pen(c).box(-w/2,-11,w,22,7,'#ffffffee',color+'99',1);
    c.fillStyle=color;c.fillText(label,0,4);c.restore();
  }
  function arrow(c,x,y,d,size,color){
    c.save();c.translate(x,y);c.rotate(d*Math.PI*.5);c.scale(size/10,size/10);
    pen(c).path('M-4 -5L4 0 -4 5Z',color,null);c.restore();
  }
  function inputFrom(f,b,d){
    const [dx,dy]=dirs[d],other=f.get(b.x-dx,b.y-dy);
    if(!other||['bin','hub','freight','boost'].includes(other.k))return false;
    if(other.k==='bridge')return true;
    if(['split','filter'].includes(other.k))return other.d!==(d+2)%4;
    if(other.k==='under'&&!other.exit)return false;
    const [x,y]=target(other);
    return b.x===x&&b.y===y;
  }
  function belt(c,f,b,s,t,ghost=false){
    const d=b.d;
    let incoming=[];
    for(let i of [d,(d+1)%4,(d+3)%4])if(inputFrom(f,b,i))incoming.push(i);
    if(!incoming.length)incoming=[d];
    const path=new Path2D();
    let [dx,dy]=dirs[d];
    for(let i of incoming){
      const [ax,ay]=dirs[i];
      path.moveTo(-ax*51,-ay*51);
      if(i!==d)path.quadraticCurveTo(0,0,dx*51,dy*51);
      else path.lineTo(dx*51,dy*51);
    }
    c.lineCap='butt';c.lineJoin='round';
    const band=(width,color)=>{c.lineWidth=width;c.strokeStyle=color;c.stroke(path)};
    band(76,ghost?'#058776':'#8295a6');band(69,ghost?'#60e4c6':'#d1dce4');
    band(55,ghost?'#12a991':'#94a8b7');
    if(s>17){
      c.setLineDash([2.5,22.5]);c.lineDashOffset=-(t*100*f.flow())%25;
      band(54,'#49657942');c.setLineDash([]);
      c.save();c.rotate(d*Math.PI/2);
      pen(c).line('M5 -14L20 0 5 14','#ffffffc9',6);
      c.restore();
    }
  }
  class Renderer{
    constructor(canvas,mini){
      this.el=canvas;this.c=canvas.getContext('2d',{alpha:false});this.mini=mini;
      this.floor=document.createElement('canvas');this.fg=this.floor.getContext('2d');
      this.scale=1;this.x=innerWidth<576?-2.6:0;this.y=.23;this.fx=[];this.t=0;this.mark=null;this.lastMini=0;
      this.resize();
    }
    resize(){
      this.width=innerWidth;this.height=innerHeight;
      this.ratio=Math.min(2,devicePixelRatio||1);
      this.el.width=this.floor.width=Math.round(this.width*this.ratio);
      this.el.height=this.floor.height=Math.round(this.height*this.ratio);
      this.base=clamp(Math.min(this.width/33.3,this.height/19.5),24,64);
      if(innerWidth<740)this.base=innerWidth<innerHeight?clamp(innerWidth/14.4,21,32):clamp(innerHeight/16,19,26);
      if(innerHeight<=550)this.base=clamp(innerHeight/20.5,16,26);
      this.cache='';
    }
    get s(){return this.base*this.scale}
    get ox(){return this.width/2-this.x*this.s}
    get oy(){return this.height/2-this.y*this.s}
    point(x,y){return [(x-this.ox)/this.s,(y-this.oy)/this.s]}
    coords(x,y){return [x*this.s+this.ox,y*this.s+this.oy]}
    zoom(amount,px=this.width/2,py=this.height/2){
      const [x,y]=this.point(px,py);
      this.scale=clamp(this.scale*amount,Math.max(.16,6/this.base),2.7);
      this.x=x-(px-this.width/2)/this.s;this.y=y-(py-this.height/2)/this.s;
    }
    focus(x=innerWidth<576?-2.6:0,y=.23,mark=false){
      this.x=x;this.y=y;this.scale=1;
      this.mark=mark?{x,y,time:performance.now()+2900}:null;
    }
    background(f){
      const {width:w,height:h,s,ox,oy,fg:c,ratio}=this;
      const sig=[this.x,this.y,s,ratio,f.field.seed,f.revision].join('/');
      if(sig===this.cache)return;
      this.cache=sig;
      c.setTransform(ratio,0,0,ratio,0,0);c.fillStyle='#edf2f5';c.fillRect(0,0,w,h);
      const X=Math.floor(-ox/s)-1,Y=Math.floor(-oy/s)-1,X2=Math.ceil(X+w/s)+3,Y2=Math.ceil(Y+h/s)+3;
      const {box}=pen(c);
      for(let i=0;i<2;i++){
        c.beginPath();
        for(let x=X;x<=X2;x++){
          if(i?x%5!==0:s<13)continue;
          const u=Math.round(x*s+ox)+.5;c.moveTo(u,0);c.lineTo(u,h);
        }
        for(let y=Y;y<=Y2;y++){
          if(i?y%5!==0:s<13)continue;
          const v=Math.round(y*s+oy)+.5;c.moveTo(0,v);c.lineTo(w,v);
        }
        c.lineWidth=1;c.strokeStyle=i?'#cdd9e179':'#dce5ebae';c.stroke();
      }
      if(s>15){
        c.strokeStyle='#b8cad6';c.lineWidth=1;c.beginPath();
        for(let x=X;x<=X2;x++)if(x%5===0)for(let y=Y;y<=Y2;y++)if(y%5===0){
          const u=Math.round(x*s+ox)+.5,v=Math.round(y*s+oy)+.5;
          c.moveTo(u-3,v);c.lineTo(u+3,v);c.moveTo(u,v-3);c.lineTo(u,v+3);
        }
        c.stroke();
      }
      for(let i=Math.floor(X/16);i<=Math.floor(X2/16);i++)for(let j=Math.floor(Y/16);j<=Math.floor(Y2/16);j++){
        for(let p of f.field.chunk(i,j).values()){
          if(p.x<X||p.x>X2||p.y<Y||p.y>Y2)continue;
          const x=p.x*s+ox,y=p.y*s+oy,v=items[p.id];
          if(s<13){
            c.fillStyle=v.color+'a9';c.fillRect(x,y,s+.5,s+.5);
            continue;
          }
          box(x+.6,y+.6,s-1.2,s-1.2,s*.11,v.color+(p.n>.64?'49':'2c'),null);
          c.save();c.translate(x+s*.5,y+s*.5);
          if(p.id!=='water'&&p.id!=='oil')c.rotate((p.n-.5)*1.1);
          cargo(c,p.id,0,0,s*(.45+.39*p.n));
          c.restore();
        }
      }
      for(let [x,y,id,,hh] of f.field.deposits(X,Y,X2,Y2)){
        const col=tint(items[id].color,-42);
        let u=(x+.5)*s+ox;
        let v=(y+.43)*s+oy-(s>13?s*(hh+.42):0);
        if(x===-13&&y===0&&u<300&&v<314&&s>=20&&s<65){v=oy+s*3.33;u-=1.05*s}
        // Keep resource tags legible as the factory grows over a deposit.
        if(s>=16){
          const clear=(a,b)=>{
            for(let i=Math.floor((a-25-ox)/s);i<=Math.floor((a+25-ox)/s);i++)
              for(let j=Math.floor((b-11-oy)/s);j<=Math.floor((b+11-oy)/s);j++)
                if(f.get(i,j))return false;
            return true;
          };
          if(!clear(u,v)){
            const next=[[u,v-s],[u-2*s,v],[u+2*s,v],[u,oy+(y+hh+1.1)*s]].find(([a,b])=>clear(a,b));
            if(!next)continue;
            [u,v]=next;
          }
        }
        badge(c,u,v,items[id].name,col,s<17?.86:1);
      }
    }
    building(c,f,b,s,mini,preview=false){
      const m=machines[b.k],n=m.n;
      if(b.k==='hub'){
        let need=orders[f.order]?.need||{sat:5},id=Object.keys(need).find(q=>(f.delivered[q]||0)<need[q])||Object.keys(need)[0];
        c.scale(2,2);hub(c,f.free?'gear':id,f.free?'∞':Math.min(f.delivered[id]||0,need[id])+' / '+need[id],this.t);
        return;
      }
      if(mini&&s<10){
        pen(c).box(-49*n,-49*n,98*n,98*n,8,m.color,ink,6);return;
      }
      const {box,dot,line:stroke}=pen(c);
      if(b.k==='belt')return belt(c,f,b,s,this.t,preview);
      if(n===1){
        machine(c,b.k,0,0,92,b.d);
        if(b.k==='filter')cargo(c,b.r,0,0,56);
        if(b.k==='under'&&s>18){
          dot(26,-26,12,b.peer?teal:gold,ink,4);
          if(b.exit)arrow(c,35,0,b.d,32,teal);
        }
        return;
      }
      box(-92,-80,185,185,25,'#223a502b',null);
      machine(c,b.k,0,0,192,b.d,b.busy?this.t*1.55:0);
      if(b.r&&s>10){
        const mode=b.k==='mine'?f.field.source(b.x,b.y):b.r;
        box(21,18,66,63,14,ink,ink,3);
        box(24,19,60,55,12,paper,'#c9dae3',2);
        cargo(c,mode,54,46,51);
      }
      if(producer(b.k)){
        const blocked=!b.busy&&b.out>=2*(recipesCount(b.r));
        box(-68,51,74,13,5,ink,null);
        if(b.busy)box(-65,54,Math.max(5,68*b.work),7,3,b.buff?'#ffbc48':'#38e6b8',null);
        if(blocked){dot(-53,57,8,gold,ink,2);dot(-29,57,8,gold,ink,2)}
        if(b.k==='oven'&&b.busy){
          c.globalAlpha=.35+.5*Math.sin(this.t*7)**2;
          dot(-1,-10,16,'#ffde6b',null);c.globalAlpha=1;
        }
      }
      if(b.k==='dock'){
        box(-68,51,74,13,5,ink,null);
        if(f.stock[b.r])box(-65,54,Math.max(5,68*b.work),7,3,'#9bd8ff',null);
      }
      if(b.k==='boost'&&b.run>0)dot(57,51,15,'#3debb7');
      if(b.k==='freight'||b.k==='boost')return;
      c.rotate(b.d*Math.PI/2);
      box(78,24,28,52,8,teal,ink,4);
      arrow(c,92,50,0,23,paper);
      function recipesCount(id){return Ore.recipes[id]?.count||1}
    }
    render(f,state,dt){
      const {c,s,ox,oy,width:w,height:h,ratio}=this;
      const mini=s<14;
      this.t+=dt;
      this.background(f);
      c.setTransform(1,0,0,1,0,0);c.drawImage(this.floor,0,0);
      c.setTransform(ratio,0,0,ratio,0,0);
      const vis=b=>b.x*s+ox>-5*s&&b.y*s+oy>-5*s&&b.x*s+ox<w+s&&b.y*s+oy<h+s;
      const draw=(b,preview=false)=>{
        if(!vis(b))return;
        const n=machines[b.k].n;
        c.save();c.translate((b.x+n/2)*s+ox,(b.y+n/2)*s+oy);c.scale(s/100,s/100);
        this.building(c,f,b,s,mini,preview);c.restore();
      };
      for(let b of f.lines)draw(b);
      for(let b of f.lines)if(vis(b)){
        for(let a of [b.a,b.b]){
          if(!a)continue;
          let dx=dirs[a.d][0],dy=dirs[a.d][1];
          const p=b.exit?1:a.p;
          let x=(b.x+.5-dx*(1-p))*s+ox,y=(b.y+.5-dy*(1-p))*s+oy;
          if(mini){c.fillStyle=items[a.id].color;c.fillRect(x-s*.23,y-s*.23,s*.46,s*.46)}
          else{
            pen(c).dot(x,y,s*.27,'#f9fcffbd',a.used?'#527fc4':null,1.35);
            cargo(c,a.id,x,y,s*.58);
          }
        }
      }
      for(let b of f.plants)draw(b);
      for(let q of this.fx){
        q.t+=dt;
        if(q.t<.52&&!mini){
          const [x,y]=this.coords(q.x+.5,q.y+.5);
          c.globalAlpha=1-q.t*1.9;
          c.font='bold 14px system-ui';c.fillStyle='#148276';c.fillText('+1',x-10,y-s*q.t*2);
        }
      }
      c.globalAlpha=1;this.fx=this.fx.filter(q=>q.t<.52);
      const rect=(b,z=teal,wash='20',dashed=false)=>{
        const n=machines[b.k]?.n||1;
        c.save();if(dashed)c.setLineDash([6,4]);
        pen(c).box(b.x*s+ox+1,b.y*s+oy+1,n*s-2,n*s-2,Math.min(9,n*s*.15),z+wash,z,2);
        c.restore();
      };
      const showZone=b=>{
        pen(c).dot(ox+(b.x+1)*s,oy+(b.y+1)*s,7*s,'#f2bc2520','#f2ac38',2);
      };
      const ghost=state.guide;
      if(ghost&&!state.drag&&!mini){
        for(let b of ghost)rect(b,'#079e8d','19',true);
        if(ghost.length){
          for(let b of ghost){
            let n=machines[b.k].n;
            const [x,y]=this.coords(b.x+n*.5,b.y+n*.5);
            if(b.k==='belt')arrow(c,x+Math.sin(performance.now()/240)*s*.08,y,b.d,s*.38,'#079b8b');
            else {c.globalAlpha=.47;draw(b,true);c.globalAlpha=1}
          }
        }
      }
      for(let b of [state.selected,state.hover]){
        if(!b)continue;
        if(b.k==='boost')showZone(b);
        if(b.k==='under'&&b.peer){
          let [x,y]=this.coords(b.x+.5,b.y+.5),[u,v]=this.coords(b.peer.x+.5,b.peer.y+.5);
          c.setLineDash([5,5]);c.strokeStyle='#1873b2';c.lineWidth=3;
          c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();c.setLineDash([]);rect(b.peer);
        }
        if(!state.preview.length||b===state.selected)rect(b,b===state.selected?'#038f86':'#6596b8','08');
      }
      for(let b of state.destroy)rect(b,'#ed5c44','48');
      for(let b of state.preview){
        const fail=f.valid(b);
        c.globalAlpha=fail?.34:.77;
        draw(b,true);c.globalAlpha=1;
        if(b.k==='boost')showZone(b);
        rect(b,fail?'#e15245':teal,'16');
        if(!line(b.k)&&!['boost','freight'].includes(b.k)){
          const [x,y]=port(b);
          arrow(c,(x+.5+dirs[b.d][0]*.97)*s+ox,(y+.5+dirs[b.d][1]*.97)*s+oy,b.d,s*.54,teal);
        }
      }
      if(state.box){
        const {x,y,a,b}=state.box;
        pen(c).box(x*s+ox,y*s+oy,a*s,b*s,4,'#1875d313','#3581bb',2);
      }
      if(this.mark&&this.mark.time>performance.now()){
        const m=this.mark;
        pen(c).dot(m.x*s+ox,m.y*s+oy,(2+Math.sin(performance.now()/170)*.35)*s,'#ffffff26',teal,3);
      }
      if(performance.now()-this.lastMini>180||this.rev!==f.revision)this.drawMini(f);
    }
    drawMini(f){
      this.lastMini=performance.now();this.rev=f.revision;
      const g=this.mini.getContext('2d'),w=this.mini.width,h=this.mini.height;
      const scale=this.ms=Math.min(5,w*this.s/this.width*.8,h*this.s/this.height*.8);
      g.fillStyle='#e4ebf0';g.fillRect(0,0,w,h);
      g.save();g.translate(w/2-this.x*scale,h/2-this.y*scale);
      for(let [x,y,id,r,h2] of f.field.deposits(this.x-w/scale*.5,this.y-h/scale*.5,this.x+w/scale*.5,this.y+h/scale*.5)){
        g.fillStyle=items[id].color+'b9';
        g.beginPath();g.ellipse(x*scale,y*scale,r*scale,h2*scale,0,0,tau);g.fill();
      }
      for(let b of f.all){
        g.fillStyle=b.k==='hub'?teal:line(b.k)?'#63768a':dark;
        g.fillRect(b.x*scale,b.y*scale,machines[b.k].n*scale,machines[b.k].n*scale);
      }
      g.restore();
      let x=this.width*scale/this.s,y=this.height*scale/this.s;
      g.strokeStyle='#078f83';g.lineWidth=3;g.strokeRect((w-x)/2,(h-y)/2,x,y);
    }
  }
  Object.assign(Ore,{Renderer,arrow,inputFrom});
})();
