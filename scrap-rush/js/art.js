'use strict';
(() => {
  const ink='#111c2b',iv='#fff0cd',rd='#f23c25',yl='#ffbf12',iron='#89a7ad',white='#fffdec',steel='#465971',tan='#b38054';
  const paths=new Map();
  function draw(c){
    c.lineJoin='round';c.lineCap='round';
    function fill(p,f,s,w){
      if(f){c.fillStyle=f;c.fill(p)}
      if(s&&w){c.strokeStyle=s;c.lineWidth=w;c.stroke(p)}
    }
    function path(d,f=null,s=ink,w=4){
      if(!paths.has(d))paths.set(d,new Path2D(d));
      fill(paths.get(d),f,s,w);
    }
    function line(d,s=ink,w=4){path(d,null,s,w)}
    function box(x,y,w,h,r,f,s=ink,b=4){
      let p=new Path2D();p.roundRect(x,y,w,h,r);fill(p,f,s,b);
    }
    function disc(x,y,r,f,s=ink,w=4){
      const p=new Path2D();p.arc(x,y,r,0,Math.PI*2);fill(p,f,s,w);
    }
    function bolt(x,y,r=6){
      disc(x,y,r,iron,ink,2.8);
      c.save();c.translate(x,y);line('M-2 2L2 -2',ink,2);c.restore();
    }
    return {path,line,box,disc,bolt};
  }
  function head(c,color,blink,panic){
    const {path,line,box,disc}=draw(c);
    // Ears, helmet, mask and muzzle.
    path('M-43 -10Q-73 -57 -43 -51L-8 -37M19 -31Q43 -65 49 -44L40 -14',tan);
    path('M-49 -24L-51 -43 -33 -32M28 -30L42 -45 39 -25','#eb9270',ink,2);
    path('M-37 -18Q-3 -50 32 -26Q44 -19 47 2L56 16 48 15 54 24 36 26Q21 48 -7 40L-48 26 -38 21 -57 14 -42 8 -49 2Z','#b98359');
    path('M-48 13L-27 11Q-13 27 14 17L38 7 53 18 42 21Q22 49 -5 38L-42 25 -36 22Z',iv,null);
    path('M-36 4Q-13 -22 6 -10L19 1Q38 -26 46 -1L49 13 27 10 18 6Q1 29 -36 4Z',ink,ink,2);
    if(blink)line('M-13 4L3 6M29 1L37 0',iv,4);
    else{
      disc(-1,3,panic?12:8,white,ink,1.5);disc(32,0,panic?8:6,white,ink,1);
      disc(2,3,panic?3:4.6,ink,null);disc(34,0,3.8,ink,null);disc(3,1,1.5,white,null);
    }
    if(!panic)line('M-17 -6L4 -1M25 -4L38 -10',ink,5);
    path('M1 18Q17 -1 34 6Q49 12 36 21Q18 28 1 18',iv,null);
    path('M20 8Q28 2 37 6Q39 12 29 15Q19 13 20 8',ink,ink,2);
    line('M24 8L28 7',white,2);
    if(panic){disc(11,26,8,ink);disc(11,30,5,rd,null)}
    else {path('M-10 18Q6 27 27 19Q10 47 -10 18',white,ink,2.6);line('M0 28L2 24M14 28L15 23',ink,1.5)}
    line('M-17 15L-33 12M-16 18L-28 19',ink,2);
    path('M-48 -2C-58 -61 21 -72 39 -25L52 -22 51 -16Q15 -18 -23 -3L-32 14 -43 11Z',color,ink,5);
    path('M-44 -11Q-42 -43 -10 -48Q-33 -40 -33 -17L-22 -6 -33 7 -41 7Z','#80320a61',null);
    path('M-14 -51L-3 -53Q17 -45 23 -24L11 -21Q6 -41 -14 -51',ink,null);
    line('M-32 -32Q-25 -44 -12 -45',white,4);
    line('M-44 -17Q-6 -29 39 -26',ink,9);
    path('M-25 -32Q-21 -38 3 -37L14 -35 25 -37Q35 -36 37 -26Q37 -21 34 -21L22 -18 14 -22 6 -17 -13 -14Z','#378fa4',ink,4);
    line('M-13 -32L-18 -24M-2 -33L-11 -21M27 -33L24 -25','#b2f5ed',3);
    disc(-39,-4,8,steel);disc(-39,-4,4,iron,null);
  }
  function racer(c,col,t,panic=false){
    const {line,path,disc}=draw(c);
    path('M-25 -84Q-58 -100 -78 -71L-54 -72Q-88 -47 -121 -86L-118 -65 -136 -73Q-111 -18 -61 -46L-29 -58','#c08b59');
    path('M-113 -77Q-95 -63 -98 -41L-83 -38Q-80 -61 -88 -64ZM-66 -66L-60 -44 -43 -52 -51 -70Z',ink,null);
    path('M-46 -23Q-48 -80 -15 -93Q12 -92 26 -38L12 -15Z',col);
    line('M-32 -70L-20 -20M-11 -79L-1 -20',ink,7);
    c.save();c.translate(-15,-77);c.rotate(.09*Math.cos(t*13));
    path('M-6 8Q-57 -29 -90 -15T-166 -25L-153 -7 -165 -2Q-144 14 -105 6Q-62 -4 -40 15L10 13Z',rd);
    line('M-55 -10Q-98 -18 -124 -8','#ffa54f',3);
    c.restore();
    path('M-43 -80L13 -86 21 -68 -27 -60 -49 -69Z',rd);
    line('M-20 -61L8 -48 47 -62',ink,19);
    line('M-20 -61L8 -48 47 -62','#946337',10);
    disc(47,-63,11,'#a46b3d');line('M43 -67L49 -68',iv,2);
    c.save();c.translate(-11,-114+1.5*Math.sin(4*t));c.rotate(panic?-.18:-.025*Math.sin(6*t));head(c,col,t%3.2>3.09,panic);c.restore();
  }
  function drawPart(c,id,t=0,on=false,col=yl,empty=false,panic=false){
    const {path,line,box,bolt,disc}=draw(c);
    c.save();
    switch(id){
      case 'pilot':
        // The pilot curls into a roll with the scarf and boots trailing.
        c.save();c.rotate(.15*Math.sin(t*15));
        path('M-12 8Q-43 36 -62 -2L-70 -25Q-89 23 -50 42Q-31 52 -14 39Z',tan);
        line('M-70 -5L-58 -11M-65 10L-53 2M-54 24L-43 14',ink,8);
        path('M-21 13Q-46 48 -5 52Q22 62 29 19Z',col);
        path('M-9 9L-42 19 -88 -7 -74 10 -85 13 -42 31 4 18Z',rd);
        line('M-11 36L9 51 28 40M9 30L24 44 39 30',ink,13);
        disc(28,40,10,'#99522f');disc(39,30,10,'#99522f');
        line('M-23 14L-30 31 4 25',ink,14);disc(7,24,10,'#a87750');
        c.translate(0,-12);c.scale(.83,.83);head(c,col,false,true);c.restore();break;
      case 'case':case 'chair':case 'cart':
        line('M15 -1L49 -66 64 -65',ink,12);line('M17 -3L49 -65 63 -65',iron,5);
        if(id==='chair'){
          path('M-64 -33L-76 -89Q-79 -98 -57 -97L-42 -92 -34 -38Z',steel);
          box(-72,-112,33,24,10,'#ff703a');
          line('M-63 -84L-52 -53',iron,4);
        }
        if(!empty)racer(c,col,t,panic);
        if(id==='case'){
          box(-86,-40,172,56,12,'#d56939',ink,6);
          box(-82,-34,163,39,10,'#ee9a4c',null);
          line('M-84 -23H85M-18 -22V-12H16V-22',ink,4);
          for(let x of [-62,54]){box(x,-41,16,57,2,'#8a412f');box(x-1,-25,18,15,4,yl)}
          path('M16 -10L38 -20 43 -5 20 2Z',iv,ink,2);disc(-29,-16,11,'#31b8ae');
        }else if(id==='chair'){
          line('M0 -34V12M-56 17Q-14 -2 55 17',ink,16);line('M0 -34V12M-56 17Q-14 -2 55 17',iron,7);
          box(-59,-43,127,29,11,steel);box(-59,-48,127,20,10,'#fc622c');
          line('M-33 -66H5M-20 -65V-36',ink,10);
          disc(-56,19,10,ink);disc(52,19,10,ink);
        }else{
          line('M-57 -4L-88 -65H-105 M-75 10H75',ink,13);
          line('M-57 -4L-88 -65H-105 M-75 10H75',iron,6);
          path('M-77 -52L90 -55 77 2 -62 2Z','#667f8999',ink,8);
          line('M-77 -52L90 -55 77 2 -62 2Z',iron,3);
          for(let i=0;i<2;i++){
            let w=i?2:5,col=i?'#b6ced0':ink;
            line('M-58 -51L-46 1M-39 -52L-30 1M-19 -52L-13 1M2 -52V1M23 -52L18 1M44 -52L37 1M65 -53L54 1M-70 -34L83 -37M-65 -17L80 -18',col,w);
          }
          line('M-76 -53L91 -55M-106 -66H-87',ink,13);line('M-76 -53L91 -55M-106 -66H-87',rd,7);
          line('M-71 -55H-20',iv,2);
          path('M-35 -41L8 -39 4 -4 -39 -8Z',yl,ink,3);
          path('M-24 -36L-8 -36 -17 -26 -8 -26 -28 -10 -23 -22 -31 -21Z',ink,null);
        }
        break;
      case 'tire':case 'drum':case 'bike':case 'caster': {
        const R=Rush.items[id].w*50;
        c.scale(R/56,R/56);
        disc(0,0,55,id==='drum'?iron:ink,ink,4);
        disc(0,0,48,id==='drum'?iv:steel,null);
        if(id==='bike'){
          disc(0,0,42,yl);disc(0,0,36,'#657b81',ink,2);
          for(let i=0;i<12;i++){c.rotate(Math.PI/6);line('M-4 0L9 -36M2 -2L-6 -36',ink,2.5);line('M-4 0L9 -36',iv,1.6)}
        }else if(id==='drum'){
          disc(0,0,38,steel);disc(0,0,30,'#21465d');line('M-17 18L12 -19M-4 21L15 -3',iron,5);
          for(let i=0;i<20;i++){c.rotate(Math.PI/10);disc(0,45,3,steel,null)}
        }else{
          disc(0,0,44,'#303945');disc(0,0,29,iron);disc(0,0,22,id==='tire'?rd:iv);
          for(let i=0;i<6;i++){c.rotate(Math.PI/3);disc(0,15,3,ink,null)}
        }
        if(id!=='drum')for(let i=0;i<18;i++){
          c.rotate(Math.PI/9);line('M-3 -54L1 -47','#656778',4);
        }
        bolt(0,0,10);line('M-32 -40L-23 -46',iv,3);
        break;
      }
      case 'rod':
        box(-175,-8,350,16,6,iron);line('M-164 -4H167',white,3);
        for(let i of [-1,1]){c.scale(i,1);box(145,-9,24,18,3,yl);line('M151 -7L155 7M159 -7L163 7',ink,3)}
        break;
      case 'fan':
        line('M-19 -48L24 -38V38L-19 48M-22 -45V45',ink,8);
        box(-18,-22,48,44,8,yl);line('M15 -10V10M6 -10V10',ink,4);
        for(let i of [-1,1]){
          c.save();c.scale(1,i*(on?.65+.35*Math.sin(80*t):1));
          path('M-8 0Q-40 -13 -17 -48Q1 -54 -6 0','#31b4bf');c.restore();
        }
        disc(-14,0,11,rd);line('M-10 -51H-32V51H-10',iron,4);break;
      case 'tank':case 'can':
        if(id==='tank')c.scale(1.15,1.42);
        box(-52,-8,18,16,3,iron);box(-54,-12,6,24,1,steel,ink,3);
        box(-35,-21,84,42,14,id==='tank'?'#16b59b':rd,ink,5);
        line('M-25 -14H39','#fff09a',4);line('M-29 13H40','#530e2373',7);
        for(let x of [-20,30])box(x,-22,8,44,2,iron,ink,2.5);
        line('M-41 -6L-37 -22 -19 -25',ink,5);
        path('M-5 -8L15 0 -5 8Z',iv,ink,2);break;
      case 'plunger':
        box(-40,-6,71,12,6,tan);
        path('M13 -14Q31 -12 39 -25L39 23Q30 13 13 13Z',rd);
        line('M40 -24V24',ink,6);break;
      case 'bed':
        box(-100,-20,200,40,6,steel);
        for(let x=-94;x<82;x+=22){
          c.save();c.translate(x,0);line('M0 14L15 7 0 0 15 -7 0 -14',iv,4);c.restore();
        }
        box(-106,-22,212,13,5,'#44daca');box(-106,11,212,13,5,'#219aa0');break;
      case 'rotor':
        box(-25,-7,50,25,6,yl);
        c.scale(on?Math.cos(t*42):1,1);box(-82,-14,164,13,5,steel);
        line('M-72 -13V-4M72 -13V-4',rd,8);bolt(0,-9,10);break;
      case 'brolly':
        line('M0 0V54Q0 73 14 65',ink,9);line('M0 0V54Q0 73 14 65',iron,4);
        if(on)c.scale(1.9,1.3);
        path('M-82 25Q-60 -20 -5 -23L0 -30 6 -23Q60 -20 82 25Q62 10 42 25Q20 9 0 25Q-20 9 -42 25Q-63 10 -82 25Z',rd);
        path('M-41 22Q-38 -9 0 -22Q33 -10 42 22Q18 10 0 23Q-19 10 -41 22Z',iv,ink,2);
        line('M0 -20V20',ink,3);break;
      case 'nut':
        path('M-19 0L-10 -17 10 -17 20 0 10 17 -10 17Z',yl,ink,3);
        line('M-14 -2L-8 -13 7 -13',white,3);disc(0,0,7,'#c2741c',ink,2);break;
      case 'cone':
        path('M-35 40L-10 -45H10L35 40Z','#ff551e');box(-43,34,86,10,3,steel);
        path('M-16 -20H16L21 -6H-21ZM-26 10H26L30 23H-30Z',white,null);break;
      case 'box':
        box(-42,-46,84,92,4,'#b46536');line('M-21 -43V43M0 -43V43M21 -43V43',ink,2);
        for(let i=0;i<2;i++){c.scale(-1,1);line('M-35 -37L35 37',ink,14);line('M-35 -37L35 37','#ffb65a',9)}
        box(-40,-45,80,11,1,tan);box(-40,34,80,11,1,tan);break;
    }
    c.restore();
  }
  function pose(r){
    const parts=r.car.map(q=>({...q.b.getPosition(),a:q.b.getAngle(),off:q.off,on:q.active,dmg:q.life<.5,id:q.k.id}));
    if(r.driverOnly)parts.push({...r.pos,a:r.body.getAngle(),id:'pilot'});
    return parts;
  }
  function car(c,parts,t,col,panic=false,sel=-1){
    const {line,box,bolt}=draw(c);
    const core=parts[0];
    for(const q of parts.slice(1)){
      if(q.off||q.id==='pilot')continue;
      let dx=q.x-core.x,dy=q.y-core.y;
      c.save();c.translate(core.x*100,core.y*100);c.rotate(Math.atan2(dy,dx));
      let len=Math.hypot(dx,dy)*100;
      box(0,-8,len,16,5,q.dmg?'#fa492d':steel,ink,4);
      box(0,-6,len,4,1,iron,null);if(len>75)bolt(len*.7,0);c.restore();
    }
    const order=q=>q.id==='rod'?0:Rush.items[q.id]?.kind==='车轮'?3:q===core?1:2;
    for(const q of parts.slice().sort((a,b)=>order(a)-order(b))){
      c.save();c.translate(q.x*100,q.y*100);c.rotate(q.a);
      if(q===parts[sel]){
        const v=Rush.items[q.id];c.save();c.setLineDash([9,6]);
        box(-v.w*50-9,-v.h*50-9,v.w*100+18,v.h*100+18,14,'#ffdb4119',yl,2.5);c.restore();
      }
      drawPart(c,q.id,t,q.on,col,parts.at(-1).id==='pilot',panic);
      c.restore();
    }
  }
  Object.assign(Rush,{drawPart,pose,car,draw,ink,iv,rd,yl});
})();
