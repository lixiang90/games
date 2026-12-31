'use strict';
(()=>{
  const {planet,glow,prng,disk,actor,canvas,TAU}=Star;
  function path(c,fill,...points){
    c.beginPath();
    for(let i=0;i<points.length;i+=2)c[i?'lineTo':'moveTo'](points[i],points[i+1]);
    c.closePath();c.fillStyle=fill;c.fill();
  }
  function gradient(c,top,bot,stops){
    const g=c.createLinearGradient(0,top,0,bot);
    stops.forEach(([x,col])=>g.addColorStop(x,col));return g;
  }
  function gleam(c,x,y,r,col){
    glow(c,x,y,r*2.6,col,.31);path(c,col,x-r,y,x-r*.18,y-r*.17,x,y-r*1.65,x+.18*r,y-.17*r,x+r,y,x+.18*r,y+r*.17,x,y+r*1.65,x-.18*r,y+r*.17);
  }
  function sky(c,w,h){
    const narrow=w<h*.95,rd=prng(45721),horizon=h*(narrow?.60:.685);
    c.fillStyle=gradient(c,0,horizon,[[0,'#080e29'],[.34,'#192460'],[.66,'#5f428d'],[.84,'#cd6982'],[.978,'#ffb86c'],[1,'#fff6aa']]);
    c.fillRect(0,0,w,h);
    const sx=w*(narrow?.77:.821),sy=horizon*.83,scale=Math.min(w,h);
    glow(c,sx,sy,horizon*.91,'#ff9059',.68);
    for(let i=0;i<w*h/545;i++){
      const x=w*rd(),y=horizon*rd(),r=rd()**7*1.5+.24;
      c.globalAlpha=.24+rd()*.72;
      disk(c,x,y,r,'#e8feff');if(i%62===0)gleam(c,x,y,2+r*2,i%3?'#b8dfff':'#ffe1a9');
    }
    c.globalAlpha=1;
    const x=w*(narrow?.7:.759),y=h*(narrow?.343:.315),rad=Math.min(w*(narrow?.184:.136),h*.19);
    glow(c,x,y,rad*2.16,'#de9bfb',.51);
    planet(c,1,x,y,rad,-.365,true);
    planet(c,4,w*(narrow?.18:.493),h*(narrow?.408:.24),rad*.15,.27);
    for(let j=0;j<83;j++){
      const yy=horizon*(.69+rd()*.31),cx=w*rd(),s=rd()**2*w*.32;
      path(c,j%3?'#fff0b822':'#67295b34',cx-s,yy,cx+s*.1,yy-2-rd()*6,cx+s*.42,yy-1,cx+s,yy-2);
    }
    glow(c,sx,horizon,horizon*.48,'#ffc55d');disk(c,sx,horizon-10,scale*.052,'#fff2b9');
    for(let i=0;i<3;i++){
      const streak=[['#aa5873','#c06b78'],['#6f436a','#81446c'],['#28244d','#442856']][i];
      for(let j=0;j<22;j++){
        const u=(j-1)/20*w,tw=w*(.06+rd()*.12),v=horizon+2;
        const r=horizon*(.042+rd()**2*(.39-i*.116))*(u>sx*.76&&u<sx*1.05?.33:1);
        path(c,streak[0],u-tw*.6,v,u-tw*.19,v-r*.55,u,v-r, u+.43*tw,v-r*.49,u+tw,v);
        path(c,streak[1],u,v-r,u+tw*.27,v-r*.44,u+tw*.16,v-r*.48,u+tw*.5,v,u+tw,v);
      }
    }
    c.fillStyle=gradient(c,horizon,h,[[0,'#ed9e86'],[.22,'#8c5a8b'],[.62,'#2a3567'],[1,'#080f2c']]);c.fillRect(0,horizon,w,h-horizon);
    for(let i=0;i<1130;i++){
      const dx=rd()*w,dy=rd()*(h-horizon),r=1+rd()**6*w*.051;
      c.fillStyle=Math.abs(dx-sx)<(rd()*.11+.01)*w?'#ffe9b690':i%2?'#f4b1c14f':'#20265940';
      c.fillRect(dx,horizon+dy,r,rd()*2+.1);
    }
    // Distant signal tower with a lamp on the rocky headland.
    const tx=w*(narrow?.909:.905),ty=horizon*.838;
    c.save();c.translate(tx,ty);c.scale(scale*.00095,scale*.00095);
    path(c,'#2c214a',-8,1,8,1,12,94,45,119,-36,119,-13,93);
    path(c,'#fff0ae',-8,2,0,4,-5,92,-13,96);path(c,'#201537',-17,3,0,-20,17,3);
    c.fillStyle='#291d44';c.fillRect(-18,20,36,5);c.fillStyle='#fff6ca';c.fillRect(-9,3,18,15);
    glow(c,0,12,49,'#ffad39',.95);gleam(c,0,12,11,'#fffdd6');
    c.restore();
    path(c,'#292044',w,horizon*.84,tx+scale*.025,horizon*.963,tx-scale*.012,horizon*.974,tx-scale*.06,horizon*1.03,w,horizon*1.07);
    const bootY=h*(narrow?.647:.806),bootX=w*(narrow?.47:.676);
    const L=bootX+scale*(narrow?.194:.157);
    path(c,'#0a102a',0,h,L-scale*.037,h,L-scale*.059,bootY+scale*.136,L,bootY+scale*.095,L+scale*.038,bootY+scale*.02,L-scale*.003,bootY-scale*.019,bootX-scale*.178,bootY-scale*.012,bootX-scale*.35,bootY+scale*.046,0,bootY+scale*.135);
    path(c,'#452952',L,bootY+scale*.095,L+scale*.038,bootY+scale*.02,L-scale*.003,bootY-scale*.019,bootX-scale*.178,bootY-scale*.012,bootX-scale*.29,bootY+scale*.043,bootX-scale*.19,bootY+scale*.07,bootX,bootY+scale*.044);
    path(c,'#e67868',L+scale*.038,bootY+scale*.02,L-scale*.003,bootY-scale*.019,bootX-scale*.178,bootY-scale*.012,bootX,bootY,L-scale*.028,bootY+scale*.003);
    for(let i=0;i<74;i++){
      const xx=w*rd();if(xx>bootX-scale*.16&&xx<L+scale*.07)continue;
      const a=scale*(.034+rd()**2*.205),yy=h*(narrow?.797:1.04);
      path(c,'#0c1231',xx-a*.54,yy,xx-a*.25,yy-a*.78,xx,yy-a*1.4,xx+a*.22,yy-a,xx+a*.45,yy);
      path(c,i%4?'#25204a':'#4d3461',xx-a*.25,yy-a*.78,xx,yy-a*1.4,xx+a*.22,yy-a,xx,yy-a*1.12);
    }
    if(!narrow){
      const g=c.createLinearGradient(0,0,w*.68,0);
      g.addColorStop(0,'#03071ae6');g.addColorStop(.52,'#050b21c1');g.addColorStop(1,'#090d2000');c.fillStyle=g;c.fillRect(0,0,w,h);
    }else{
      c.fillStyle=gradient(c,h*.61,h,[[0,'#040b2000'],[.23,'#0c112dcd'],[.58,'#080e24'],[1,'#050b1b']]);c.fillRect(0,h*.61,w,h*.39);
    }
    return {x:bootX,y:bootY,size:Math.min(w*(narrow?.414:.26),h*(narrow?.264:.42))};
  }
  const die=new Image();die.src='assets/mark.svg';
  const cache=new WeakMap();
  function draw(el,t,s){
    if(!el||!el.clientWidth)return;
    const w=el.clientWidth,h=el.clientHeight,ratio=Math.min(2,devicePixelRatio||1),intro=el.id==='panorama';
    const id=el.dataset.scene||'title',ch=Number(el.dataset.chapter||0);
    const key=[w,h,id,ch,ratio].join('|');
    let entry=cache.get(el);
    if(entry?.key!==key){
      el.width=Math.round(w*ratio);el.height=Math.round(h*ratio);
      const layer=canvas(el.width,el.height),g=layer.getContext('2d');
      g.scale(ratio,ratio);
      let site;
      if(intro)site=sky(g,w,h);
      else if(['earth','next','pluto','dice'].includes(id)){
        Star.background(g,w,h,6);g.fillStyle='#0a16308b';g.fillRect(0,0,w,h);
        if(id!=='dice')planet(g,id==='earth'?12:id==='pluto'?11:ch+1,w*.55,h*.5,Math.min(h*.411,w*.228),-.3);
      }else Star.surface(g,w,h,ch,true,true);
      entry={key,layer,site};cache.set(el,entry);
    }
    const c=el.getContext('2d');c.setTransform(ratio,0,0,ratio,0,0);c.drawImage(entry.layer,0,0,w,h);
    const box=(x,y,size)=>{
      if(!die.naturalWidth)return;
      c.save();c.translate(x,y+Math.sin(t*2)*4);c.rotate(.09*Math.sin(t*1.4));
      glow(c,0,0,size*1.27,'#ffc14b',.65);c.drawImage(die,-size/2,-size/2,size,size);c.restore();
    };
    if(intro){
      const {x,y,size}=entry.site;
      glow(c,x,y-size*.4,size*.64,'#ffa743',.32);
      actor(c,x,y-size*.426,size,'hero',0,0,t);
      box(x+size*.343,y-size*.7,size*.19);
    }else if(id==='dice')box(w*.5,h*.5,h*.64);
    else if(['hero','land','boss'].includes(id)){
      const size=Math.min(h*.97,w*.46);
      const left=id==='boss'?.245:id==='hero'?.46:.27;
      actor(c,w*left,h*.97-size*.432,size,'hero',s?.hull||0,ch,t);
      if(id==='boss')actor(c,w*.766,h*.54,size*.98,'boss',0,ch,t);
      if(id==='hero')box(w*left+size*.4,h*.39,size*.22);
      if(id==='land')glow(c,w*.74,h*.49,h*.25,'#ffce92',.68);
    }
    const rand=prng(3141);
    for(let i=0;i<(intro?60:24);i++){
      const x=rand()*w,y=rand()*h;
      c.globalAlpha=.5+.48*Math.sin(t*2+rand()*30);
      if(i%6===0)gleam(c,x,y,rand()*4+.6,'#fff4bd');
      else disk(c,x+Math.cos(t*.7+i)*9,y+Math.sin(t+i)*11,rand()*1.8+.5,'#ffe7aa');
    }c.globalAlpha=1;
    if(intro){
      const k=(t*.27)%1,x=w*(.77-k*.54),y=h*(-.19+k*.52);
      const trail=c.createLinearGradient(x,y,x+w*.12,y-h*.115);
      trail.addColorStop(0,'#ffecba');trail.addColorStop(1,'#80d9ff00');
      path(c,trail,x,y,x+w*.14,y-h*.135,x+2,y+3);glow(c,x,y,10,'#ffe19d',.84);
    }
  }
  Star.cinema=draw;
})();
