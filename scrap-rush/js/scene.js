'use strict';
(()=>{
  const {clamp,ink,iv,rd,yl,draw,pose,car,drawPart,rng,paints}=Rush,T=Math.PI*2;
  const backgrounds=['range','red','snow','coast','neon','lava'];
  function scenery(id){
    const image=new Image();
    image.src='assets/'+backgrounds[id]+'.webp';
    return image;
  }
  const themes=[
    ['#ffa64b','#da6836','#853f35','#502938','#23655b','#488250','#bee259'],
    ['#ffc64a','#cf5841','#813339','#442641','#8f3844','#bc5241','#ff9f36'],
    ['#ffffff','#96ddea','#4d88ae','#344368','#305383','#508199','#b0e9ff'],
    ['#fccc7e','#c5754f','#905049','#51354d','#194d63','#197e8f','#56eaa1'],
    ['#bc81f0','#454471','#2a2854','#151931','#232852','#593d87','#eb54bd'],
    ['#ffcb39','#c64926','#593144','#2c1835','#452339','#8a3344','#fa6417']
  ];
  const check=(c,x,y,w,h,size=12)=>{
    c.fillStyle='#fff8e5';c.fillRect(x,y,w,h);
    c.fillStyle=ink;
    for(let i=0;i<w;i+=size)for(let j=0;j<h;j+=size)if(((i+j)/size)%2===0)c.fillRect(i+x,j+y,size,size);
  };
  function tree(c,z){
    const {path,box}=draw(c);
    box(-5,-37,10,45,2,z[4],null);
    path('M0 -122L-25 -78 -14 -80 -35 -47 -21 -50 -46 -12 0 -18 44 -11 23 -50 36 -47 13 -80 23 -78Z',z[5],z[4],3);
    path('M0 -122L0 -90 8 -71 -4 -76 -3 -51 8 -40 -5 -43 5 -22 -43 -13 -19 -50 -33 -48 -12 -81 -23 -79Z',z[4],null);
    path('M0 -122L23 -78 14 -81 32 -49 13 -58 8 -69 15 -65 4 -84 12 -81Z',z[6],null);
  }
  function pole(c,z,t){
    const {box,path,line,disc}=draw(c);
    path('M-10 0L-4 -212H4L10 0Z',iv,z[4],3);
    c.translate(0,-212);c.rotate(t);
    for(let i=0;i<3;i++){c.rotate(T/3);path('M-4 0L-9 -26 -1 -120 5 -118 9 -30 3 0Z',iv,z[4],2);box(-2,-112,7,13,0,rd,null)}
    disc(0,0,10,rd,z[4],3);
  }
  function crane(c,z,t){
    const {box,line,disc,path}=draw(c);
    box(-5,-225,10,230,0,z[5],z[4],3);
    for(let i=0;i<11;i++){line('M-5 -8L5 -25',z[4],2);c.translate(0,-18)}
    path('M-42 -14L-2 -56 170 -90 159 -82 -2 -49Z',z[5],z[4],3);line('M162 -88L5 -86 -42 -14',z[4],2);
    box(-21,-28,40,29,3,z[4],null);
    box(-14,-25,22,11,0,z[6],null);
    c.translate(133,-82);c.rotate(.13*Math.sin(t*2));
    line('M0 0V131',z[4],3);box(-15,128,30,16,3,z[4],null);disc(0,155,18,null,z[4],8);
  }
  function sign(c,s,flag=false){
    const {box,line}=draw(c);
    line('M0 0V-146',ink,10);line('M0 0V-144',iv,4);
    if(flag){
      box(-15,-270,30,272,2,ink);
      check(c,-12,-253,24,252,12);box(-27,-286,168,62,4,yl,ink,6);
      check(c,133,-283,16,56,8);
    }else box(-62,-141,124,55,5,yl,ink,5);
    c.fillStyle=ink;c.textAlign='center';c.font='italic 900 29px "Arial Black",Arial,sans-serif';
    c.fillText(s,flag?53:0,flag?-244:-104);
  }
  class Scene{
    constructor(r,color){
      this.id=r.map.r.id;this.theme=themes[this.id];this.col=paints[color];
      this.x=0;this.y=r.pos.y;this.scale=85;this.shake=0;this.dust=[];this.labels=[];
      this.layer=scenery(this.id);
      this.decals=[];const rand=rng(190);
      for(let i=-15;i<r.map.r.len+35;i+=.3+rand()*.6){
        this.decals.push([i,rand(),rand(),rand()]);
      }
    }
    fx(r,e){
      if(e.name==='hit'||e.name==='snap'||e.name==='eject'||e.name==='hop'){
        this.shake=Math.max(this.shake,e.name==='snap'?14:5);
        this.puff(e.x,e.y,16,true);
      }
      let d=e.value;
      const v={pad:'加速带！',flip:'空翻 ×'+d,snap:d+' 飞了！',land:'飞跃 '+(+d).toFixed(1)+' m',eject:'车手弹出！',win:'终点！'}[e.name];
      if(v){this.labels.push({v,life:1.3,red:['snap','eject'].includes(e.name)});if(this.labels.length>2)this.labels.shift()}
    }
    puff(x,y,n,crash=false,col){
      for(let i=0;i<n;i++)this.dust.push({x,y,vx:Math.random()*(crash?12:4)-4,vy:Math.random()*-5,r:.08+Math.random()*.18,life:.25+Math.random()*.4,spark:crash,c:col||(crash?yl:this.theme[0])});
    }
    update(r,dt){
      this.scale+=(clamp(91-r.speed*1.64-r.air*8,38,84)-this.scale)*(1-Math.exp(-3.6*dt));
      this.x=r.pos.x;
      const over=Math.min(6,Math.max(0,r.map.height(this.x)-r.pos.y-1));
      this.y+=(r.pos.y+over*.54-this.y)*(1-Math.exp(-13*dt));
      this.shake*=Math.exp(-12*dt);
      for(let q of r.car)if(!q.off&&!r.driverOnly){
        let {x,y}=q.b.getPosition();
        if(q.active&&q.spec.power){
          const a=q.b.getAngle()-(q.spec.up?Math.PI/2:0);
          this.puff(x-.54*Math.cos(a),y-.54*Math.sin(a),2,false,q.k.id==='tank'?yl:iv);
        }
        if(q.hits&&r.speed>4&&Math.random()<.38)this.puff(x,y+q.spec.h*.45,1);
      }
      for(const d of this.dust){d.life-=dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.vy+=dt*(d.spark?19:6);d.r+=dt*.25}
      this.dust=this.dust.filter(d=>d.life>0);
      for(let q of this.labels)q.life-=dt;
      this.labels=this.labels.filter(d=>d.life>0);
    }
    sky(c,t){
      const z=this.theme;
      c.fillStyle=z[5];c.fillRect(0,0,1440,810);
      if(this.layer.naturalWidth){
        this.loaded=true;
        const shift=clamp(this.x*.82+(this.id===4?305:0),0,768);
        c.drawImage(this.layer,-shift,-15-this.y*.14,2208,920);
      }
      const {path,line,box,disc}=draw(c);
      const forest=this.id===0||this.id===2;
      const drift=this.x*7;
      if(forest){
        // Continuous rolling treeline between the painted peaks and the road.
        const ridge=x=>736+34*Math.sin(x*.0065)+17*Math.sin(x*.018);
        c.beginPath();c.moveTo(-1,820);
        for(let x=-4;x<1450;x+=6)c.lineTo(x,ridge(x+drift));
        c.lineTo(1450,822);c.closePath();c.fillStyle=z[4];c.fill();
        for(let i=-2;i<36;i++){
          let j=Math.floor(drift/46)+i;
          c.save();c.translate(j*46-drift,ridge(j*46)+19);
          let sz=.62+.52*Math.cos(j*3.86)**2;
          c.scale(sz,sz);tree(c,z);c.restore();
        }
      }
      for(let i=-1;i<=3;i++){
        let x=i*664-drift%664,y=850;
        c.save();c.translate(x,y);
        if(this.id===3)pole(c,z,t*.85);
        if(this.id===1)crane(c,z,t);
        if(this.id===4||this.id===5){
          path('M-26 0L-15 -221H15L26 0Z',z[4],z[3],3);
          box(-26,-217,52,17,2,z[5],z[3],2);box(-29,-200,58,8,2,z[6],null);
          line('M0 -220V-271',z[3],5);disc(0,-271,5,Math.cos(t*3)>0?yl:rd,null);
        }
        c.restore();
      }
    }
    paint(c,r,ghost){
      const m=r.map,z=this.theme,t=r.time,s=this.scale;
      const x0=410-this.x*s, y0=383-this.y*s;
      const left=-x0/s-3,right=left+1440/s+7;
      this.sky(c,t);
      c.save();
      c.translate(x0+Math.sin(t*280)*this.shake,y0+Math.cos(t*240)*this.shake);c.scale(s/100,s/100);
      let {path,line,disc,box}=draw(c);
      for(let i=Math.floor(left/3);i<=right/3;i++){
        let x=i*3;
        if(m.gaps.some(([a,b])=>x>a&&x<b))continue;
        c.save();c.translate(x*100,100*m.height(x)+18);
        if(i%5===0&&this.id<3&&this.id!==1){
          c.scale(1.14,1.05+.27*(i%3));tree(c,z);
        }else if(i%5===0&&this.id===1){
          line('M0 0V-130M0 -45H-26V-91M0 -68H24V-110',ink,24);
          line('M0 0V-130M0 -45H-26V-91M0 -68H24V-110','#568352',17);
          line('M4 -36V-120','#a5c148',4);
        }else if(i%4===0&&this.id===4){
          box(-9,-217,18,217,1,z[4]);box(-51,-218,76,16,4,'#65e5fa');
          path('M-44 -202L-115 -16 46 -16 13 -202Z','#8fdbff24',null);
        }else if(i%6===2){
          line('M0 6V-170',ink,7);
          c.rotate(Math.sin(t*4)*.03);
          path('M0 -168L-85 -156 -57 -139 -81 -114 0 -124Z',rd);
          line('M-24 -155L-14 -146 -24 -134M-43 -151L-33 -143 -43 -131',iv,6);
        }
        c.restore();
      }
      const strips=[...m.gaps,[Math.max(right,900),1000]];
      let from=left;
      for(let [end,next] of strips){
        if(end>from&&right>from){
          let start=Math.floor(from*2)/2,last=Math.min(Math.ceil(right*2)/2,end);
          const ribbon=new Path2D();
          for(let x=start;x<=last;x+=.5)ribbon.lineTo(x*100,100*m.height(x));
          const land=new Path2D(ribbon);
          land.lineTo(last*100,100*m.height(last)+3000);
          land.lineTo(start*100,100*m.height(last)+3000);land.closePath();
          c.fillStyle=z[3];c.fill(land);
          c.save();c.clip(land);c.lineJoin='round';
          for(const [color,width] of [[z[2],420],[z[1],202],[ink,98],[z[0],79],['#fff4bd',18]]){
            c.strokeStyle=color;c.lineWidth=width;c.stroke(ribbon);
          }
          for(let [x,a,b,f] of this.decals){
            if(x<start-.5||x>last+.5)continue;
            c.save();c.translate(x*100,100*m.height(x));
            c.rotate(Math.atan(m.height(x+.5)-m.height(x-.5)));
            box(0,26,5+30*a,5,2,z[1],null);
            box(0,65+f*48,30*a+6,12,4,z[2],null);
            c.translate(0,165+b*111);c.rotate(a*.9-.4);c.scale(.24+f,.3+b);
            path('M-57 10L-28 -45 13 -53 48 -8 44 21 6 40 -31 34Z',z[2],z[3],5);
            path('M-56 9L-27 -43 10 -51 24 -36 -28 -17Z',z[1],null);
            c.restore();
          }
          c.restore();
          c.lineWidth=7;c.strokeStyle=ink;c.stroke(land);
        }
        from=Math.max(next,left);
      }
      for(let x of m.jumps)if(x>left&&x<right){
        let gap=m.gaps.some(([a])=>x===a);
        c.save();c.translate(x*100-45,100*m.height(x)-20);sign(c,gap?'!!':'»»');
        c.restore();
      }
      for(let x of m.boosts)if(x>left-6&&x<right){
        for(let i=0;i<8;i++){
          let a=x+i*.65;
          c.save();c.translate(100*a,m.height(a)*100);c.rotate(Math.atan(m.height(a+.5)-m.height(a-.5)));
          box(-1,-6,81,39,2,ink,null);path('M4 -1L34 -1 51 13 34 27 4 27 24 13Z',i%4===Math.floor(t*10)%4?iv:'#22f5c9',null);c.restore();
        }
      }
      for(let x of [-3,m.r.len]){
        if(x<left||x>right)continue;
        c.save();c.translate(x*100,100*m.height(x));sign(c,x<0?'START':'FINISH',true);
        c.restore();
      }
      for(let n of m.nuts)if(!n.got&&n.x>left&&n.x<right){
        c.save();c.translate(n.x*100,n.y*100+Math.sin(t*6+n.x)*8);disc(0,0,28,'#fff0a687',null);
        c.scale(Math.sin(t*6+n.x)*.26+1.05,1.2);drawPart(c,'nut');c.restore();
      }
      for(let q of r.props){
        const v=q.b.getPosition();if(v.x<left||v.x>right)continue;
        c.save();c.translate(v.x*100,v.y*100);c.rotate(q.b.getAngle());drawPart(c,q.kind);c.restore();
      }
      if(ghost&&!ghost.done){
        c.save();c.globalAlpha=.32;car(c,pose(ghost),t,'#3bfffa');c.restore();
      }
      for(let d of this.dust){
        c.globalAlpha=Math.min(1,d.life*1.7);
        disc(d.x*100,d.y*100,d.r*(d.spark?30:94),d.c,d.spark?ink:null,2);
      }
      c.globalAlpha=1;
      if(!m.gaps.some(([a,b])=>r.pos.x>a&&r.pos.x<b)){
        c.save();const xx=r.pos.x,h=m.height(xx);
        c.translate(xx*100,h*100+6);
        c.rotate(Math.atan(m.height(xx+.5)-m.height(xx-.5)));
        c.fillStyle='rgba(41,22,19,'+clamp(.47-(h-r.pos.y)*.05,0,.46)+')';
        c.beginPath();c.ellipse(0,0,r.driverOnly?48:186,13,0,0,T);c.fill();c.restore();
      }
      const v=pose(r);
      for(const q of v)if(q.on&&Rush.items[q.id].power){
        c.save();c.translate(q.x*100,q.y*100);c.rotate(q.a-(Rush.items[q.id].up?Math.PI/2:0));
        c.scale(1+.2*Math.sin(t*83),1);
        path('M-18 -12L-91 -26 -82 -14 -190 0 -96 12 -124 29 -21 13Z',q.id==='tank'?rd:'#9feaff',ink);
        path('M-32 -9L-81 -13 -125 1 -76 10 -32 9Z',iv,null);c.restore();
      }
      car(c,v,t,this.col,Math.abs(Rush.angle(r.body.getAngle()))>1||r.air>.88);
      c.restore();
      if(this.id===2||this.id===5){
        for(let i=0;i<49;i++)disc(1440-((i*364.9+this.x*22)%1440),(i*231.7+t*93)%810,2+i%4,this.id===2?'#ffffffc9':'#ffe438d3',null);
      }
      if(r.speed>21){
        c.strokeStyle='#fff6c699';c.lineWidth=3;
        for(let i=0;i<20;i++){
          let x=1440-((i*76+t*1270)%1440), y=(i*594.8)%810;
          if(y>235&&y<620)continue;
          c.beginPath();c.moveTo(x,y);c.lineTo(x+110,y+21);c.stroke();
        }
      }
      c.save();c.textAlign='center';c.font='italic 1000 37px "Microsoft YaHei",sans-serif';
      this.labels.forEach((q,i)=>{
        const y=157+i*50+q.life*20;
        c.globalAlpha=Math.min(q.life*4,1);c.lineWidth=10;c.strokeStyle=ink;c.fillStyle=q.red?'#ff9772':yl;
        c.strokeText(q.v,459,y);c.fillText(q.v,459,y);
      });
      c.restore();
    }
  }
  Object.assign(Rush,{Scene,backgrounds});
})();
