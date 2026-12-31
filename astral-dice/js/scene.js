'use strict';
(()=>{
  const {points,canvas,glow,disk,TAU,PI,mix,actor,planet,background,tiles,worlds,icon,jump,clamp,prng,world}=Star;
  const gold='#ffce6b',white='#f4f9ff';
  function line(c,x,y,u,v,col,d){
    c.strokeStyle=col;c.lineWidth=d;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
  }
  function ring(c,x,y,r,col,d=1){
    c.beginPath();c.arc(x,y,r,0,TAU);c.strokeStyle=col;c.lineWidth=d;c.stroke();
  }
  function aura(c,x,y,r,id,t,impact=false){
    const col=worlds[id].color;
    c.save();c.translate(x,y);c.globalCompositeOperation='lighter';
    c.globalAlpha=impact?.85:.44+.08*Math.cos(t*5);
    const cold=id===2||id===4,volt=id===3||id===5,fire=id===7||id===10,clock=id===9||id===11;
    const count=clock?12:volt?5:8;
    glow(c,0,0,r*1.15,col,.6);
    if(clock){ring(c,0,0,r,col,2);ring(c,0,0,r*.87,col,1)}
    for(let i=0;i<count;i++){
      c.save();c.rotate(TAU*i/count+(clock?-t*.36:t*.55));
      const d=r*(.98+.055*Math.cos(i+t*6));
      if(volt){
        for(let j=0;j<6;j++){
          const q=i+j+t*15;
          line(c,d*.83+j*r*.04,r*.21*Math.sin(q),d*.83+(j+1)*r*.04,r*.21*Math.sin(q+1),col,2);
        }
      }else if(clock){
        line(c,r*(i%3?.9:.79),0,r,0,'#fff4b5',i%3?2:3);
        if(!i)line(c,0,0,r*.75,0,col,3);
      }else if(fire){
        glow(c,d,0,r*.29,'#ff702c',.85);line(c,d*.84,0,d*1.14,-r*.23,'#ffcb62',3);
      }else if(cold)icon(c,'relic',d,0,r*.19,'#bcffff');
      else{
        if(id===8)line(c,0,0,d,0,col,1);
        c.beginPath();c.arc(0,0,d,-.19,.19);c.lineWidth=3;c.strokeStyle=col;c.stroke();
        disk(c,d,0,3,'#ffe68a');
      }
      c.restore();
    }
    c.restore();
  }
  function label(c,text,x,y,size,col,bg){
    c.save();c.font=`700 ${size}px "Segoe UI","Microsoft YaHei",sans-serif`;c.textAlign='center';c.textBaseline='middle';
    const w=c.measureText(text).width+size*.94;
    if(bg){c.fillStyle=bg;c.beginPath();c.roundRect(x-w/2,y-size*.69,w,size*1.38,size*.36);c.fill()}
    c.fillStyle=col;c.fillText(text,x,y+.2);c.restore();
  }
  function track(c,p,q,size,shade='normal'){
    const bright=shade==='done',color=bright?'#e5b662':shade==='danger'?'#e79aff':shade==='safe'?'#6bdfdc':'#8aaece';
    const len=Math.hypot(q.x-p.x,q.y-p.y);
    c.save();c.translate(p.x,p.y);c.rotate(Math.atan2(q.y-p.y,q.x-p.x));c.lineCap='round';
    line(c,0,0,len,0,'#06132cbb',size*.45);line(c,0,0,len,0,color+'52',size*.28);
    line(c,0,0,len,0,color+'85',Math.max(1,size*.065));
    const d=size*.21;
    for(let i of [1,-1])line(c,len*.51-d*.54,i*d*.78,len*.51+d*.42,0,color,Math.max(1.45,d*.5));
    c.restore();
  }
  function warpLine(c,a,b,up,r){
    const x=b.x-a.x,y=b.y-a.y,len=Math.hypot(x,y),col=up?'#42f9ee':'#ff846b';
    c.save();c.translate(a.x,a.y);c.rotate(Math.atan2(y,x));c.lineCap='round';
    const point=v=>Math.sin(v*PI*2)*r*.53;
    const draw=(color,width,dy=0)=>{
      c.strokeStyle=color;c.lineWidth=width;c.beginPath();
      for(let j=0;j<=40;j++)c[j?'lineTo':'moveTo'](len*j/40,up?dy:point(j/40));
      c.stroke();
    };
    draw('#05132ce0',r*.85);
    if(up){
      for(let side of [-1,1])draw(col,2,r*.23*side);
      for(let i=8;i<len;i+=r*.46)line(c,i,-r*.21,i,r*.21,'#37d7ce',r*.085);
    }else{draw('#903441',r*.44);draw(col,r*.18)}
    const x0=len*.56,p=up?0:point(.56);
    c.translate(x0,p);if(!up)c.rotate(-Math.atan(r*.53*TAU/len));
    c.fillStyle=col;c.beginPath();c.moveTo(r*.48,0);c.lineTo(-r*.34,-r*.5);c.lineTo(-r*.34,r*.5);c.closePath();
    c.strokeStyle='#101a31';c.lineWidth=2;c.stroke();c.fill();
    c.restore();
  }
  function tileArt(c,p,r,k,s,dim=false){
    const {x,y,n}=p,boss=k==='boss',special=boss||k==='guard'||k==='elite';
    if(boss)r*=1.45;else if(special)r*=1.12;
    const col='#'+tiles[k][1],cleared=k==='salvage',color=cleared?'#647e99':col;
    c.save();c.globalAlpha=dim?.47:1;
    if(boss||special){
      glow(c,x,y,r*2.3,color,.45);
      for(let j=0;j<8;j++){
        const ang=j*PI/4;
        const a=Math.cos(ang),b=Math.sin(ang);
        line(c,x+a*r,y+b*r,x+a*r*1.3,y+b*r*1.3,col,special?3:1.3);
      }
      ring(c,x,y,r*1.13,color+'ba',1.2);
    }
    disk(c,x,y+2,r+2,'#020813da');
    c.shadowColor=color+'94';c.shadowBlur=cleared?0:r*.45;
    disk(c,x,y,r+1,'#0a1328');c.shadowBlur=0;
    const gradient=c.createLinearGradient(0,y-r,0,y+r);
    gradient.addColorStop(0,mix('#0d1d34',color,boss?.58:.31));gradient.addColorStop(.87,'#101e36');
    disk(c,x,y,r-.8,gradient);ring(c,x,y,r,color+(boss?'ff':'d9'),Math.max(1.4,r*.085));
    if(r>15)ring(c,x,y,r*.84,color+'31',1);
    c.shadowColor=col+'8e';c.shadowBlur=r*.27;
    if(special||k==='fight'){
      c.shadowBlur=0;
      actor(c,x,y-r*.09,r*(boss?2.24:2.05),boss?'boss':'enemy',Star.species(s,p.n,p.alt||0),s.ch,1.24);
      if(special&&!boss)icon(c,'elite',x,y-r*1.07,r*.69,color);
    }else icon(c,k,x,y-r*.04,r*1.18,color);
    c.shadowBlur=0;
    let count=Math.max(9.3,Math.min(13,r*.55));
    if(boss)label(c,'BOSS',x,y+r*1.04,Math.min(13,count+.3),'#fff2db','#b63448');
    else label(c,n===0?'起点':String(n).padStart(2,'0'),x,y+r*1.02,count,cleared?'#92b0cc':'#dfedfb','#0b172def');
    c.restore();
  }
  class Scene{
    constructor(el){
      this.el=el;this.c=el.getContext('2d',{alpha:false});this.layer=canvas(1);this.sky=canvas(1);
      this.hover=null;this.fx=null;this.motion=null;this.t=0;
      this.stars=Array.from({length:90},(_,i)=>({x:(i*37%101)/101,y:(i*53%97)/97,v:i*.76}));
    }
    resize(){
      const r=this.el.getBoundingClientRect();
      this.w=Math.max(2,Math.round(r.width));this.h=Math.max(2,Math.round(r.height));this.dpr=Math.min(devicePixelRatio||1,2);
      for(let el of [this.el,this.layer,this.sky]){
        el.width=this.w*this.dpr;el.height=this.h*this.dpr;
        el.getContext('2d').setTransform(this.dpr,0,0,this.dpr,0,0);
      }
      this.env='';this.refresh(this.s);
    }
    refresh(s){
      if(!s||!this.w)return;
      this.s=structuredClone(s);const {w,h}=this,fight=s.phase==='battle',ending=['win','home'].includes(s.phase),id=ending?12:s.ch;
      this.hover=null;
      const code=id+'|'+fight+'|'+s.battle?.wet;
      if(code!==this.env){
        this.env=code;
        const ctx=this.sky.getContext('2d');
        if(ending)background(ctx,w,h,id,true);
        else Star.surface(ctx,w,h,id,fight,s.battle?.wet);
      }
      const c=this.layer.getContext('2d');
      c.drawImage(this.sky,0,0,w,h);
      if(ending||fight)return;
      const {a,b}=this.nodes=points(w,h,s);
      const r=this.r=Math.max(10,Math.min(w*.035,h*.0335,31));
      const shade=(i,k)=>s.pos>=i?'done':k?'danger':Star.forkId(s,i)?'safe':'normal';
      for(let i=1;i<39;i++){
        track(c,a[i-1],a[i],r,shade(i,false));
        if(b[i-1]||b[i])track(c,b[i-1]||a[i-1],b[i]||a[i],r,shade(i,true));
      }
      for(let [n,d] of Object.entries(Star.jumps(s)))if(!s.cleared[n])warpLine(c,a[n],a[d],n<d,r);
      const all=this.all=[...a,...Object.values(b)];
      for(let p of all){
        const alt=p.alt||0,route=s.routes[Star.forkId(s,p.n)],off=route!==undefined&&route!==alt;
        const kind=off?(alt?s.alt[p.n]:s.board[p.n]):Star.tile(s,p.n,alt);
        p.kind=kind;tileArt(c,p,r,kind,s,off);
      }
    }
    point(n){return Star.branch(this.s,n)?this.nodes.b[n]:this.nodes.a[n]}
    hit(x,y){
      if(this.s.phase!=='board')return null;
      const box=this.el.getBoundingClientRect();
      return this.all.find(p=>Math.hypot(x-box.left-p.x,y-box.top-p.y)<this.r*(p.n===38?1.6:1.35));
    }
    draw(t){
      const c=this.c,{w,h,s,r}=this;
      if(!s)return;
      this.t=t;
      c.drawImage(this.layer,0,0,w,h);
      for(let v of this.stars){
        c.globalAlpha=.33+.31*Math.cos(2*t+v.v);c.fillStyle='#c8eaff';c.fillRect(v.x*w,v.y*h,1.55,1.55);
      }
      c.globalAlpha=1;
      const starPhase=s.phase;
      if(starPhase==='battle'){this.duel(t);return}
      if(starPhase==='win'||starPhase==='home'){
        const f=this.warp?clamp((performance.now()-this.warp)/1980,0,1):0;
        actor(c,w*(.23+1.3*f*f),h*(.52-.18*f),Math.min(w*.27,240),'hero',s.hull,s.ch,t,{punch:1,angle:.52});
        if(this.warp){
          const rand=prng(230);
          for(let i=0;i<160;i++){
            const x=((rand()+f*7)%1)*w,y=rand()*h;
            line(c,x,y,x-w*f*.27,y+h*f*.04,'#ade9ff95',rand()*3);
          }
          c.fillStyle='rgba(224,245,255,'+Math.max(0,(f-.65)*2.85)+')';c.fillRect(0,0,w,h);
        }
        return;
      }
      const p=this.motion||this.point(s.pos);
      if(!p)return;
      if(this.hover&&!this.motion)ring(c,this.hover.x,this.hover.y,r*1.21,'#fff5c7',2);
      const boss=this.nodes.a[38];
      ring(c,boss.x,boss.y,r*(1.86+.13*Math.sin(t*2.7)),'#ff596683',1.5);
      const x=p.x,y=p.y;
      glow(c,x,y,r*2.4,'#efbd55',.54);
      disk(c,x,y,r*1.18,'#132639');
      ring(c,x,y,r*1.19,gold,2.4);ring(c,x,y,r*(1.35+.11*Math.sin(t*3)),'#ffda7993',1.2);
      actor(c,x+r*.18,y-r*.28+Math.sin(t*3)*1.35,r*2.95,'hero',s.hull,s.ch,t,{angle:this.motion?.2:0});
      const crowded=this.all.some(q=>q.y<y-r&&Math.abs(q.x-x)<r*1.98&&y-q.y<r*3.95);
      if(!this.motion&&!crowded&&y>h*.2)label(c,'当前位置',x,y-r*2.11,clamp(r*.57,9,13),'#201608','#ffd675');
      if(!this.motion&&s.phase==='board')label(c,s.pos?String(s.pos).padStart(2,'0'):'起点',x,y+r*1.14,clamp(r*.55,9,13),gold,'#0b1528');
    }
    duel(t){
      const {w,h,c,s,fx}=this,b=s.battle;
      if(!b)return;
      const u=fx?clamp((performance.now()-fx.start)/fx.duration,0,1):1;
      const hero=w*.236,enemy=w*.756,y=h*(w<h?.397:.444);
      const size=Math.min(w*(w<h?.366:.30),h*.407);
      const other=size*(b.boss?1.17:b.heavy?1.025:.945);
      const foot=y+size*.42,ey=foot-other*.389;
      const a=fx?.result,offset=fx?Math.sin(Math.min(1,u/.38)*PI):0;
      const fire=fx&&u<.36,impact=fx&&u>.17&&u<.53,counter=fx&&u>.48&&u<.81&&a?.taken+a?.block>0&&!a.stun;
      const spark=fx&&u>.65&&u<.99&&a.taken+a.block>0;
      const shake=p=>Math.sin(114*p)*w*.005;
      const recoil=counter?Math.sin((u-.48)/.33*PI):0,range=Math.max(0,enemy-hero-size*.69);
      const punch=a?.i===1?0:offset;
      let hx=hero+([0,2,3].includes(a?.i)?punch*range:punch*size*.09)+(spark?shake(u):0);
      let ex=enemy+(impact?shake(u):0)-recoil*range*.93;
      const hy=y-punch*size*.074,foeY=ey-recoil*size*.1;
      Star.footing(c,hero,foot,size*.48,s.ch,b.wet,t);
      Star.footing(c,enemy,foot,other*.46,s.ch,b.wet,t+.27);
      const bullet=(x1,x2,y,progress,col,wide)=>{
        const p=clamp(progress,0,1),q=clamp(progress-.46,0,1),dx=x2-x1;
        c.save();c.globalCompositeOperation='lighter';c.shadowBlur=18;c.shadowColor=col;
        line(c,x1+q*dx,y,x1+p*dx,y,col,wide);
        line(c,x1+q*dx,y,x1+p*dx,y,white,wide*.31);
        glow(c,x1+dx*p,y,wide*3,col,.82);c.restore();
      };
      const burst=(x,y,p,col,num)=>{
        const rnd=prng(122);
        c.save();c.globalCompositeOperation='lighter';c.globalAlpha=Math.max(0,1-p);
        glow(c,x,y,size*.48,col,.84);ring(c,x,y,size*.37*p,col,3);
        for(let i=0;i<22;i++){
          const angle=rnd()*TAU,r=size*(.09+rnd()*.39),dx=Math.cos(angle)*r,dy=Math.sin(angle)*r;
          line(c,x+dx*p,y+dy*p,x+dx*(p+.1),y+dy*(p+.1),i%2?white:col,1+rnd()*3);
        }
        c.restore();
        if(num>0)label(c,'−'+num,x,y-size*(.14+.34*p),clamp(size*.115,18,34),white,'#8e2637e6');
      };
      function force(x,y,col,active=true){
        c.save();c.fillStyle=col+'1f';c.strokeStyle=col;c.lineWidth=active?3:1;
        c.beginPath();c.ellipse(x,y,size*.59,size*.47,0,0,TAU);c.fill();c.stroke();c.restore();
      }
      if(fx&&a.i===1)force(hx,y,'#6af9ff');
      if(b.shield>0)force(ex,foeY,'#bf9eff',false);
      if(b.angry)glow(c,ex,foeY,other*.76,'#ff341c',.65+.16*Math.sin(6*t));
      const casting=Star.cast(s);
      if(casting&&(!fx||u<.54))aura(c,ex,foeY,other*.495,s.ch,t);
      if(casting&&counter)aura(c,hx,hy,size*(.31+.15*recoil),s.ch,t*3,true);
      actor(c,ex,foeY,other,b.boss?'boss':'enemy',b.variant,s.ch,t,{punch:recoil,angle:recoil*.15-(impact?.1:0)});
      if(punch>0&&hx>hero+size*.2){
        for(let i=0;i<9;i++)line(c,hero-size*.2,hy+size*(.24-.06*i),hx+size*.12,hy+size*(.17-.04*i),'#62eaff64',1+i%3);
      }
      actor(c,hx,hy,size,'hero',s.hull,s.ch,t,{punch,guard:a?.i===1?1:0,angle:spark?-.095:0});
      if(b.burn){
        for(let i=-2;i<=2;i++)glow(c,ex+i*size*.11,foot-.13*size*(2+Math.sin(6*t+i)),size*.16,'#ff6524',.7);
      }
      if(!fx)return;
      const col=['#4eebff','#60e0ff','#c585ff','#ff8524','#55c4ff','#ffe17b'][a.i];
      if(fire&&a.i!==1){
        const sx=hx+size*.4,sy=hy-size*.046;
        glow(c,sx,sy,size*(a.i===3?.27:.17),col,.98);
        if(a.i===2){
          c.beginPath();c.arc(hx,hy,size*.52,-1.32,Math.min(1.45,-1.32+u*10));
          c.strokeStyle='#9c4eff';c.lineWidth=size*.09;c.stroke();
          c.strokeStyle=white;c.lineWidth=size*.033;c.stroke();
        }
        if(a.i===4)for(let i=0;i<3;i++)ring(c,ex,foeY,size*(.26+u*.33+i*.09),col,2);
        if(a.i===5){
          c.fillStyle='#100c314a';c.fillRect(0,0,w,h);glow(c,sx,sy,size*.8,col,.66);
          for(let i=-1;i<=1;i++)bullet(sx,ex-size*.16,y+i*size*.09,u/.19,col,size*.12);
        }
      }
      if(impact&&a.i!==1)burst(ex-size*.14,y,(u-.17)/.36,col,a.attack);
      if(counter){
        for(let i=0;i<(a.k==='m'?3:1);i++){
          const dx=i*size*.08;
          line(c,ex-size*.41+dx,y-size*.23,ex-size*.62+dx,y+size*.18,'#ffbf9f',a.k==='h'?12:5);
        }
      }
      if(spark)burst(hx+size*.14,y,(u-.65)/.34,a.block?'#86deff':'#ff704e',a.taken+a.dot);
      if(casting&&fx&&u>.43&&a.status.some(v=>v.startsWith('破解')||v.startsWith('打断'))){
        label(c,a.stun?'打断':'破解',w*.5,y-size*.08,clamp(size*.09,15,25),'#94ffdc','#073132ed');
      }
      if(a.i===1&&a.attack&&u>.7)bullet(hx+size*.26,ex-size*.18,y,(u-.7)/.18,'#72f9ff',7);
    }
  }
  function atlas(el,s){
    const w=1100,h=470,c=el.getContext('2d');
    el.width=w;el.height=h;
    background(c,w,h,3);c.fillStyle='#060c21cb';c.fillRect(0,0,w,h);
    const pl=[],hidden=s.ch<11&&!s.warp&&!(s.phase==='cleared'&&s.ch===10)&&s.loop===1;
    for(let i=0;i<(hidden?11:13);i++){
      let x=i<=5?86+184*i:1006-150*(i-6),y=i<=5?111:332;
      pl.push({x,y});
      if(i>0){
        const a=pl[i-1];c.setLineDash([7,7]);line(c,a.x,a.y,x,y,i<=s.ch?'#f9ca76':'#667da9',3);c.setLineDash([]);
      }
    }
    pl.forEach(({x,y},i)=>{
      const here=i===s.ch,done=i<s.ch||i===s.ch&&['cleared','home','win'].includes(s.phase);
      if(here)ring(c,x,y,55,gold,3);
      c.globalAlpha=here||done?1:.64;
      planet(c,i,x,y,[32,35,28,37,28,43,27,30,32,25,42,25,33][i]);
      c.globalAlpha=1;
      label(c,i===12?'地球':worlds[i].name,x,y+78,22,here?gold:white);
      if(done)icon(c,'check',x+38,y-38,23,'#62ffbd');
      if(here)label(c,'当前',x,y-73,18,gold);
    });
  }
  Object.assign(Star,{Scene,atlas});
})();
