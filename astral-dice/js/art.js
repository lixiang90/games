'use strict';
(()=>{
  const {clamp,worlds}=Star, PI=Math.PI, TAU=2*PI;
  const RGB=color=>[parseInt(color.slice(1,3),16),parseInt(color.slice(3,5),16),parseInt(color.slice(5,7),16)];
  function mix(a,b,t){
    a=RGB(a);b=RGB(b);
    return '#'+a.map((v,i)=>Math.round(v+(b[i]-v)*clamp(t,0,1)).toString(16).padStart(2,'0')).join('');
  }
  const canvas=(w,h=w)=>{const el=document.createElement('canvas');el.width=w;el.height=h;return el};
  const prng=seed=>()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const rng=prng(49831),lut=Float32Array.from({length:65536},()=>rng());
  function noise(x,y){
    let i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;
    u=u*u*(3-2*u);v=v*v*(3-2*v);
    const a=(j&255)<<8,b=((j+1)&255)<<8,p=i&255,q=(i+1)&255;
    return (lut[a+p]*(1-u)+lut[a+q]*u)*(1-v)+(lut[b+p]*(1-u)+lut[b+q]*u)*v;
  }
  function fbm(x,y){
    return noise(x,y)*.46+noise(2.13*x,2.13*y)*.26+noise(4.3*x,4.3*y)*.15+noise(9*x,9*y)*.08+noise(22*x,22*y)*.05;
  }
  function glow(c,x,y,r,color,alpha=1){
    const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color+'00');
    c.save();c.globalAlpha*=alpha;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore();
  }
  function disk(c,x,y,r,col){
    c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
  }
  // Spherical lighting and layered surface noise for planets, gas bands, ice and molten plasma.
  const bodies=new Map();
  function body(id,dim=420){
    const key=id+'-'+dim;
    if(bodies.has(key))return bodies.get(key);
    const img=canvas(dim),g=img.getContext('2d'),im=g.createImageData(dim,dim),w=worlds[id]||{color:'#50c5ff',dark:'#193b93'};
    const base=RGB(w.color),low=RGB(w.dark),off=18+id*6,gas=[1,3,5].includes(id),rock=[2,4,6,7,9,11].includes(id);
    for(let y=0;y<dim;y++)for(let x=0;x<dim;x++){
      const u=x*2/dim-1,v=y*2/dim-1,d=u*u+v*v;if(d>1)continue;
      const z=Math.sqrt(1-d),lat=Math.asin(v),lng=Math.atan2(u,z),i=(y*dim+x)*4;
      let a=lng*2+off,b=lat*3+off*2,h=fbm(a,b),t=fbm(a*4+h*4,b*4+h*4);
      let n=.66*h+.34*t;
      const grit=noise(x*.73,y*.96)-.5;
      let light=Math.max(0,-v*.68+u*.64+z*.18);
      let atm=.78*Math.pow(1-z,3)+.23*Math.pow(1-z,1.3);
      if(gas){
        const storm=id===5?Math.exp(-((lng-.35)**2+(lat-.12)**2*3)*17):0;
        const band=lat*15+(t-.5)*.27+storm*1.6+off;
        n=.18+.4*noise(band,11)+.18*noise(band*6,5)+.15*noise(band*23,2)+.16*h-storm*.45;
      }else if(id===0)n=h*.53+t*.35+.12*noise(a,b*6+t);
      else if(rock){
        n+=.25*(fbm(a*17,b*16)-.5)+.23*grit;
        if(id===4||id===2)n-=.38*Math.max(0,1-90*Math.abs(h-.53));
      }
      const rim=clamp((.32-z)*4,0,1);
      let f=clamp((n-.28)*2.3,0,1.26);
      const day=Math.pow(light,.7);
      for(let k=0;k<3;k++){
        let value=(low[k]*(1-f)+base[k]*f)*(day*.99+.045)+[6,10,27][k]+grit*5;
        value+=atm*(base[k]*.95+70)*(.16+light)+rim*rim*(80+day*55);
        if(id===10)value=[255,94,19][k]+(n-.35)*[75,380,180][k]+rim*80+t*28;
        if(id===12){
          const land=[89,168,129],sea=[17,100,200],cloud=Math.max(0,t-.51)*440;
          value=(n>.528?land[k]:sea[k])*(day+.14)+cloud*(day+.14)+atm*[100,180,255][k]+12;
        }
        im.data[i+k]=value;
      }
      im.data[i+3]=clamp((1-d)*dim*.32,0,1)*255;
    }
    g.putImageData(im,0,0);
    if(rock){
      const rnd=prng(id*2727);
      for(let i=0;i<110;i++){
        let x=rnd()*dim,y=rnd()*dim,r=(rnd()**4*.023+.001)*dim;
        if(Math.hypot(x-dim/2,y-dim/2)+r>=dim*.49)continue;
        disk(g,x-1,y+1,r,'#fff5d81e');disk(g,x,y,r,'#19162c33');
      }
    }
    if(bodies.size>20)bodies.delete(bodies.keys().next().value);
    bodies.set(key,img);return img;
  }
  function planet(c,id,x,y,r,tilt=-.26,rings=id===1){
    c.save();c.translate(x,y);c.rotate(tilt);
    let color=worlds[id]?.color||'#51c9ff';
    const ring=front=>{
      const rand=prng(671);
      c.save();c.scale(1,.226);
      for(let j=0;j<186;j++){
        const t=j/186,rad=(1.25+t*1.13)*r;
        if(t>.56&&t<.60||t>.86&&t<.88)continue;
        c.strokeStyle=t>.6?'#dcc6a7':'#ffe7c6';c.globalAlpha*=(.12+rand()*.58)*(t<.14?.42:1)*(t>.89?.52:1);
        c.lineWidth=Math.max(1.5,r/128);
        c.beginPath();c.arc(0,0,rad,front?0:PI,front?PI:TAU);c.stroke();c.globalAlpha=1;
      }c.restore();
    };
    if(id===10){
      glow(c,0,0,2.05*r,'#ff7525',.86);
      c.save();c.strokeStyle='#ff972c2e';for(let i=0;i<160;i++){
        c.rotate(TAU/160);c.beginPath();c.ellipse(r*.94,0,r*(.1+noise(i*.34,13)*.25),r*.07,.45,0,TAU);c.stroke();
      }c.restore();
    }
    if(rings)ring(false);
    c.save();c.shadowBlur=r*.15;c.shadowColor=color;c.drawImage(body(id,r>225?700:r<80?150:420),-r,-r,2*r,2*r);c.restore();
    if(rings)ring(true);c.restore();
  }
  function background(c,w,h,id,combat=false){
    const star=prng(91271+id),sc=clamp(w/1200,.65,1.55);
    c.fillStyle='#060d20';c.fillRect(0,0,w,h);
    const dust=canvas(550,330),g=dust.getContext('2d'),im=g.createImageData(550,330);
    const tone=RGB(worlds[id]?.dark||'#325daa');
    for(let i=0;i<550;i++)for(let j=0;j<330;j++){
      const u=i/550,v=j/330,a=u*5.5+id*6,b=v*4;
      const n=fbm(a,b),q=fbm(a*2+n*4,b*3+n*3),d=Math.abs(v+u*.44-.73+.35*(n-.5));
      const lum=Math.max(0,1-d*2.9)*Math.max(0,(q+n-.7))**2;
      const idx=(j*550+i)*4;
      for(let k=0;k<3;k++)im.data[idx+k]=[5,12,30][k]+n*n*[15,23,42][k]+lum*([24,80,169][k]+tone[k]*.65)+q*8;
      im.data[idx+3]=255;
    }
    g.putImageData(im,0,0);c.drawImage(dust,0,0,w,h);
    for(let i=0;i<Math.round(w*h/410);i++){
      const x=star()*w,y=star()*h,r=star()**6*1.6+.45;
      c.fillStyle=pickColor(star);c.globalAlpha=star()*.77+.1;
      if(i%73===0){
        glow(c,x,y,10,'#95ceff',.55);c.fillRect(x-4,y,9,1);c.fillRect(x,y-4,1,9);
      }
      c.fillRect(x,y,r,r);
    }
    c.globalAlpha=1;
    if(id===0)planet(c,1,w*.675,h*.195,Math.min(w*.138,h*.195),-.28,true);
    if(id===4)planet(c,5,w*.694,h*.16,h*.22,.16);
    if(id===2)planet(c,3,w*.64,h*.19,h*.19,.05);
    if(id===11)planet(c,9,w*.7,h*.17,h*.13);
    const size=Math.min(w*.77,h*.83);
    if(id!==6){
      if([0,2,4,11].includes(id)){
        planet(c,id,w*.075,h+size*.63,size,.03);
      }else planet(c,id,w*(combat?.51:.635),h*(combat?.63:.37),Math.min(h*(combat?.41:.38),w*.25),-.21);
    }
    if(id===6||id===1){
      for(let i=0;i<85;i++){
        const x=star()*w,y=h*(.18+.67*(1-x/w)+.3*(star()-.5)),r=(star()**4*16+2)*sc;
        c.save();c.translate(x,y);c.rotate(star()*5);c.scale(star()*.5+.6,1);planet(c,6,0,0,r);c.restore();
      }
    }
    const shade=c.createLinearGradient(0,0,0,h);
    shade.addColorStop(0,'#060d20ac');shade.addColorStop(.24,'#030b1e43');shade.addColorStop(.72,'#040c1e46');shade.addColorStop(1,'#050b1d99');
    c.fillStyle=shade;c.fillRect(0,0,w,h);
    if(combat){c.fillStyle='#00091f4a';c.fillRect(0,0,w,h)}
    function pickColor(star){return ['#d0eaff','#fef7c9','#8ab9ff','#f0f5ff'][star()*4|0]}
  }
  Object.assign(Star,{PI,TAU,RGB,canvas,mix,glow,prng,disk,planet,background,noise,fbm});
})();
