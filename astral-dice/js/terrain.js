'use strict';
(()=>{
  const {RGB,canvas,mix,glow,prng,disk,planet,noise,fbm,height,clamp,TAU}=Star;
  // Sky, horizon, highlands, rock, shallows, abyss and shore.
  const inks=[
    '201747 ffa958 cd7844 5d3347 257988 102747 7ce2dd',
    '2f2864 ffdd9e d6a26d 64416c ad73aa 332b63 fce9bc',
    '141a5b 82eaff 90e1fe 37468c 26698e 09173f 94fff6',
    '131452 4388fe 688ecd 382b77 207ed8 101f62 51ebff',
    '17285b 91fff2 94e2ed 416cab 116482 0a213b 67f4ec',
    '331851 fea376 c57156 55243d 974474 371e50 ffb481',
    '21193b fabe8a aa8982 47354f 595e8a 1a1740 cbacaa',
    '321839 ff9851 da6b35 632237 a95744 481d39 fbb66a',
    '44173d ffd178 84854c 513959 ac5c63 6f264c f8e484',
    '1c1840 fce4a7 908889 3c344a d25b2e 591937 ffdb7b',
    '330f32 ffc13c 9e3727 351225 fe8a13 9e1d20 fff28b',
    '111538 b8acff aba7ff 473975 5f53c1 161342 e8e4ff'
  ].map(p=>p.split(' ').map(k=>'#'+k));
  const gradient=(c,y,h,colors)=>{
    const g=c.createLinearGradient(0,y,0,h);
    colors.forEach((k,i)=>g.addColorStop(i/(colors.length-1),k));return g;
  };
  function poly(c,a,fill){
    c.beginPath();for(let i=0;i<a.length;i+=2)c[i?'lineTo':'moveTo'](a[i],a[i+1]);
    c.closePath();c.fillStyle=fill;c.fill();
  }
  function ridge(c,x,y,w,h,color,shade,cap,rand){
    const mid=x+w*(rand()*.45+.2),high=y-h*.91;
    poly(c,[x,y,mid-w*.05,y-h*.8,mid,high,mid+w*.12,high-h*.09,x+w*.63,y-h*.61,x+w*.76,y-h*.58,x+w,y],color);
    poly(c,[mid+w*.12,high-h*.09,x+w*.63,y-h*.61,x+w*.76,y-h*.58,x+w,y,mid-w*.06,y,mid+w*.09,y-.57*h,mid-w*.04,y-.38*h],shade);
    poly(c,[mid-w*.05,y-h*.8,mid,high,mid+w*.12,high-h*.09,mid+w*.09,y-.8*h,mid,y-h*.82,mid-w*.095,y-.59*h],cap);
  }
  function skyline(c,w,h,id,duel,rnd){
    const [top,sun,rock,shade,blue,deep,foam]=inks[id],icy=[2,4,11].includes(id),hot=[7,9,10].includes(id);
    const limit=h*(duel?.476:.212),sx=w*(duel?.49:.654),sy=limit*.73;
    c.fillStyle=gradient(c,0,limit,[mix(top,'#030c23',.55),top,mix(top,sun,.48),sun]);
    c.fillRect(0,0,w,h);
    for(let j=0;j<w*limit/305;j++){
      const x=rnd()*w,y=rnd()*sy,r=rnd()**5*1.6+.35;
      disk(c,x,y,r,'#d8f2ff88');if(r>1.45)glow(c,x,y,8,'#bdeaff',.58);
    }
    glow(c,sx,sy,limit*1.36,sun,.7);
    const primary=[1,0,3,2,5,4,7,6,10,10,-1,9][id],r=Math.min(w*.13,limit*(duel?.325:.53));
    if(primary===-1){
      glow(c,sx,sy,r*2,'#ffda55',.86);disk(c,sx,sy,r,'#ffed9b');
      disk(c,sx,sy,r*.81,'#762031');
    }else planet(c,primary,sx,limit*.53,r*(id===0?1.06:.88),-.22);
    for(let i=0;i<50;i++){
      let x=rnd()*w,y=limit*(.31+.64*rnd()),s=rnd()*w*.31;
      poly(c,[x-s,y,x-s*.34,y-rnd()*7,x,y-rnd()*4,x+s*.47,y-rnd()*5,x+s,y],sun+'1c');
    }
    for(let j=0;j<3;j++){
      const len=w/(11+j*3),base=mix(sun,shade,j*.22+.35);
      for(let i=-1;i<w/len;i++){
        const x=i*len-rnd()*len*.6,y=limit*(.96+j*.023);
        const f=.52+.62*(Math.abs(x/w-.5)*2)**2;
        const rh=limit*(.23+rnd()*.68)*f*(1-j*.26);
        ridge(c,x,y,len*2.3,rh,base,mix(base,top,.26),icy?foam:mix(sun,base,.48),rnd);
      }
    }
    // Vertical ruins and mineral spires on the horizon.
    for(let i=0;i<24;i++){
      const x=rnd()*w,rh=(.04+rnd()**3*.31)*limit,y=limit*1.02;
      if(Math.abs(x-sx)<r*.77)continue;
      const tw=rh*(.14+rnd()*.28);
      poly(c,[x-tw,y,x-.5*tw,y-rh,x+tw*.33,y-rh*1.22,x+tw,y],mix(top,shade,.6));
      poly(c,[x-tw,y,x-.5*tw,y-rh,x+tw*.33,y-rh*1.22,x,y-rh*.5],hot?sun:mix(shade,sun,.46));
    }
    if([3,5].includes(id)){
      for(let j=0;j<2;j++){
        let x=w*(j?.78:.14);c.beginPath();c.moveTo(x,0);
        for(let k=0;k<12;k++){x+=(rnd()-.5)*limit*.19;c.lineTo(x,limit*k/12)}
        c.lineWidth=2;c.shadowBlur=13;c.shadowColor=foam;c.strokeStyle='#edfdffb3';c.stroke();c.shadowBlur=0;
      }
    }
    return limit;
  }
  // Baked height field. Light follows the coastline; lower terrain exposes the second biome.
  function relief(c,w,h,id,limit,duel,wet){
    const [top,sun,rock,shade,blue,deep,foam]=inks[id].map(RGB);
    const dim=clamp(Math.floor(w*.83),384,1096),rows=clamp(Math.floor((h-limit)*.83),290,760);
    const pic=canvas(dim,rows),g=pic.getContext('2d'),img=g.createImageData(dim,rows),pixels=img.data;
    const land=new Float32Array(dim*rows),mist=[1,3,5].includes(id),desert=[6,7,9,10].includes(id);
    const ray=duel?.49:.654;
    for(let j=0;j<rows;j++){
      const v=j/rows,b=(v*(h-limit)+limit)/h;
      for(let i=0;i<dim;i++){
        const x=i/dim,idx=j*dim+i,a=x*16+id*18;
        const grain=noise(a*18,b*300)-.5,low=noise(a*1.25,b*18)-.5;
        let z=duel?(wet?-1.1:1.1):height(x,b,id);
        z+=low*.24+(noise(a*4,b*51)-.5)*.096+grain*.035;
        land[idx]=z;
        let f=0,shine=0,rim=0,fade=0,lo,hi;
        const vertical=Math.max(0,1-Math.abs(x-ray)*5.6)*(1-v);
        if(z<0){
          const ripple=noise(a*3,v*rows*.53),wave=noise(a+low,v*68);
          const swirl=mist?noise(a*1.8+wave,b*33)*.45:0;
          f=.09+Math.max(0,1+z*1.12)*.51+wave*.17+v*-.13+swirl;
          rim=(z>-.036?.94:z<-.13&&z>-.145?.42:0)+Math.pow(ripple,7)*.35;
          shine=vertical*(.19+.74*ripple)*Math.max(0,1-v*2.35);
          if(desert)f+=.12;
          lo=deep;hi=blue;
        }else{
          const before=land[idx-(i>1?2:0)],above=land[idx-(j>1?2*dim:0)];
          const sunward=clamp((z-before)*1.8+(z-above)*3,-.34,.34);
          const dry=z+.2*low;
          f=.24+Math.floor(dry*6)*.079+sunward+.12*grain;
          if(z<.06)f=.74;
          if(z>=.06&&z<.17&&above<z)f=.14;
          if(dry>.36&&dry%.34<.016)f+=.11;
          lo=shade;hi=rock;
        }
        fade=Math.max(0,1-v*(duel?4:9))*(duel?.42:.21);
        const off=idx*4;
        for(let k=0;k<3;k++){
          let color=lo[k]+(hi[k]-lo[k])*f;
          color=color*(1-rim)+foam[k]*rim;
          pixels[off+k]=color*(1-fade)+sun[k]*(shine+fade)+grain*5;
        }
        pixels[off+3]=255;
      }
    }
    g.putImageData(img,0,0);
    c.drawImage(pic,0,limit-.5,w,h-limit+1);
  }
  function scatter(c,w,h,id,limit,duel,wet,rnd){
    const [top,sun,rock,shade,blue,deep,foam]=inks[id],ice=[2,4,11].includes(id);
    const unit=clamp(Math.min(w/1060,h/720),.58,1.7);
    for(let j=0;j<(duel?800:1050);j++){
      const u=rnd(),v=rnd(),x=u*w,y=limit+v*(h-limit),size=(1+v)*unit;
      const sea=duel?wet:height(u,y/h,id)<0;
      if(sea){
        const len=(rnd()**4*21+4)*size;
        c.fillStyle=(rnd()>.6?foam:sun)+(j%13===0?'95':'38');
        c.fillRect(x,y,len,size*rnd()+.32);
        if(j%23===0){
          c.beginPath();c.ellipse(x,y,len*.61,size*2,0,.45,3.9);
          c.strokeStyle=foam+'86';c.lineWidth=1;c.stroke();
        }
      }else{
        const len=(rnd()**5*6+2)*size;
        poly(c,[x-len,y,x,y-len*.48,x+len*1.45,y,x,y+len*.39],j%3?top+'50':sun+'51');
      }
    }
    // Faceted crystal clusters, boulders, and the glowing violet flowers of Venus.
    const field=Array.from({length:duel?47:122},()=>[rnd(),rnd(),rnd()]).sort((a,b)=>a[1]-b[1]);
    for(let [u,v,rarity] of field){
      const x=u*w,y=limit+v*(h-limit),size=unit*(.62+.47*v)*(5+rarity**4*32);
      const sea=duel?wet:height(u,y/h,id)<0;
      if(duel&&u>.10&&u<.9&&v>.09&&v<.5)continue;
      if(sea&&rarity<.88)continue;
      c.save();c.translate(x,y);
      c.beginPath();c.ellipse(0,2,size*1.3,size*.28,0,0,TAU);c.fillStyle='#0910266b';c.fill();
      if(rnd()<.57&&!sea){
        ridge(c,-size,0,size*2,size*(.53+rnd()),rock,shade,mix(sun,rock,.48),rnd);
      }else{
        for(let i=-1;i<=1;i++){
          const n=(i===0?1:.58)*size*(.7+rnd()*.68),fill=id===8?'#ff87bb':ice||sea?foam:sun;
          c.save();c.rotate(i*.46);c.translate(i*size*.24,0);
          poly(c,[-n*.21,0,-n*.26,-n*.61,0,-n*1.36,n*.26,-n*.44,n*.16,0],mix(shade,fill,.54));
          poly(c,[-n*.21,0,-n*.26,-n*.61,0,-n*1.36,0,-n*.39],fill);
          poly(c,[0,-n*.39,n*.26,-n*.44,n*.16,0,0,0],shade);c.restore();
        }
        glow(c,0,-size,size*1.1,foam,.29);
      }c.restore();
    }
  }
  function surface(c,w,h,id,duel=false,wet=false){
    const rnd=prng(128423+id*176);
    const horizon=skyline(c,w,h,id,duel,rnd);
    relief(c,w,h,id,horizon,duel,wet);scatter(c,w,h,id,horizon,duel,wet,rnd);
    c.fillStyle=gradient(c,0,h,duel?['#04082266','#0f0f2414','#130e2406','#060c2490']:['#060b2672','#090d2547','#060b2533','#080e286b','#050d2488']);
    c.fillRect(0,0,w,h);
  }
  function footing(c,x,y,r,id,wet,t){
    const [top,sun,rock,shade,blue,deep,foam]=inks[id];
    c.save();c.translate(x,y);
    function oval(y,rx,ry,col){c.beginPath();c.ellipse(0,y,rx,ry,0,0,TAU);c.fillStyle=col;c.fill()}
    if(!wet){
      oval(r*.16,r*1.12,r*.19,top+'99');oval(r*.08,r,r*.24,shade);
      oval(0,r,r*.235,mix(rock,sun,.48));oval(r*.018,r*.99,r*.224,rock);
      for(let j=0;j<12;j++){
        let a=j*2.44,k=r*(.69+.18*Math.sin(a*6));
        disk(c,Math.cos(a)*k,Math.sin(a)*k*.18,1+j%4,shade+'8f');
      }
    }else{
      for(let j=0;j<4;j++){
        let k=(t*.45+j*.25)%1;c.globalAlpha=1-k;c.lineWidth=2;
        c.strokeStyle=foam;c.beginPath();c.ellipse(0,0,r*(.45+.81*k),r*(.08+.16*k),0,k*5,k*5+5.65);c.stroke();
      }c.globalAlpha=1;
    }
    oval(0,r*.65,r*.106,'#0b112a7a');oval(0,r*.44,r*.07,'#080b238e');c.restore();
  }
  Object.assign(Star,{surface,footing,inks});
})();
