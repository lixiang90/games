'use strict';
(()=>{
  const {items,machines}=Ore, ink='#34485b',shadow='#263b4f',paper='#fbfdff',ice='#dbe6ef',dark='#203449',teal='#00b59d',gold='#ffc44c';
  const paths=new Map();
  function tint(hex,d){
    return '#'+[1,3,5].map(i=>Ore.clamp(parseInt(hex.slice(i,i+2),16)+d,0,255).toString(16).padStart(2,'0')).join('');
  }
  function pen(c){
    c.lineCap='round';c.lineJoin='round';
    const paint=(p,f,s,w)=>{
      if(f){c.fillStyle=f;c.fill(p)}
      if(s&&w){c.lineWidth=w;c.strokeStyle=s;c.stroke(p)}
    };
    const path=(cmd,f=null,s=ink,w=2)=>{
      if(!paths.has(cmd))paths.set(cmd,new Path2D(cmd));
      paint(paths.get(cmd),f,s,w);
    };
    const line=(cmd,s=ink,w=2)=>path(cmd,null,s,w);
    const box=(x,y,w,h,r,f,s=ink,l=2)=>{
      const p=new Path2D();p.roundRect(x,y,w,h,r);paint(p,f,s,l);
    };
    const dot=(x,y,r,f,s=ink,l=2)=>{
      const p=new Path2D();p.arc(x,y,r,0,Math.PI*2);paint(p,f,s,l);
    };
    return {box,line,path,dot};
  }
  function cog(c,x,y,r,color,spin=0){
    c.save();c.translate(x,y);c.rotate(spin);c.scale(r/16,r/16);
    const {box,dot}=pen(c);
    for(let i=0;i<8;i++){c.rotate(Math.PI/4);box(-3,-16,6,7,.7,color,dark,1.65)}
    dot(0,0,12,color,dark,1);dot(0,0,5,dark);dot(-1,-1,2,ice,null);c.restore();
  }
  function product(c,id){
    const v=items[id],z=v.color,hi=tint(z,49),lo=tint(z,-50),edge=tint(z,-74);
    const {box,line,path,dot}=pen(c);
    switch(v.shape){
      case 'ore':
        path('M2 21L5 11 14 4 23 6 30 18 27 25 14 29 6 27Z',z,edge,1.8);
        path('M5 12L14 5 23 7 18 14 10 16Z',hi,null);
        path('M18 14L23 7 29 18 26 24 20 24Z',lo,null);
        path('M3 21L10 16 20 24 14 28 6 26Z',lo,null);
        line('M7 12L14 7 19 8','#ffffffb8',2);break;
      case 'sand':
        path('M2 23L6 15 13 7 18 6 25 15 30 22 22 26 10 27Z',z,edge,1.8);
        path('M4 22L13 8 18 7 14 15Z',hi,null);path('M19 10L28 22 18 24 22 20Z',lo,null);
        dot(11,20,1.6,hi,null);dot(18,17,1.3,lo,null);dot(15,23,1.5,lo,null);break;
      case 'oil':case 'drop':case 'water':
        path('M16 2C12 8 5 15 6 21C8 32 25 32 26 21Q27 14 16 2Z',z,edge,1.8);
        path('M18 9Q32 25 14 27Q25 21 18 9',lo,null);line('M11 16L10 21',paper,2.8);break;
      case 'sheet':case 'bar':case 'brick':
        if(v.shape==='sheet'){
          path('M2 18L19 10 30 16 30 22 13 29 2 23Z',lo,edge,1.6);
          path('M2 13L19 5 30 11 30 16 13 23 2 18Z',z,edge,1.6);
          path('M3 13L19 6 29 11 13 18Z',hi,null);line('M5 13L18 7',paper,1.6);
        }else{
          path('M2 20L5 12 21 5 28 9 30 19 12 27 2 23Z',z,edge,1.9);
          path('M5 12L21 6 27 9 11 16Z',hi,null);path('M5 13L11 16 12 26 3 22Z',lo,null);
          line('M11 16L26 10',paper,1.6);
        }break;
      case 'gear':cog(c,16,16,14,z);break;
      case 'wire':case 'coil':case 'roll':
        box(6,5,20,22,7,z,edge,2);
        for(let i=0;i<4;i++){
          dot(18-i*1.7,14+i*1.6,9,z,edge,1.5);
        }
        dot(13,19,4,ice,lo);line('M6 18Q6 13 13 12',hi,2.5);
        if(v.shape!=='roll')line('M19 25H28V21',lo,3);break;
      case 'pipe':
        path('M4 17L19 5Q29 3 29 15L13 28Z',z,edge);
        line('M8 17L22 7',hi,3);dot(9,22,6,hi,edge);dot(9,22,3,edge,null);break;
      case 'bag':
        path('M8 4H24L22 9Q30 15 27 26Q17 31 5 26Q3 17 10 9Z',z,edge,1.8);
        line('M10 9H22',lo,3);box(9,15,14,8,2,ivory(),null);line('M12 19H20',lo,2);break;
      case 'frame':
        box(4,6,23,21,1,null,z,5);line('M4 6L27 27M4 27L27 6',edge,2.8);break;
      case 'motor':case 'pump':case 'lens':
        box(4,6,21,20,6,z,edge);box(5,22,21,5,1,lo,edge);
        line('M9 10V19M13 10V19',hi,2);dot(21,16,8,hi,edge);
        dot(21,16,4,v.shape==='lens'?dark:z,edge);dot(20,14,2,paper,null);
        if(v.shape==='pump')line('M5 19V4H13',edge,4);break;
      case 'can':
        box(5,8,22,21,4,z,edge);
        box(7,4,9,4,1,lo,edge);path('M18 8V4H25V9',null,edge,3);line('M11 13L22 24M11 24L22 13',hi,3);break;
      case 'crystal':
        path('M4 13L15 3 24 8 29 19 16 29 8 23Z',z,edge);
        path('M15 3L13 19 25 9Z',hi,null);path('M13 19L16 29 27 19Z',lo,null);break;
      case 'wafer':
        dot(16,16,13,z,edge);c.save();c.translate(16,16);c.rotate(.7);
        line('M-10 0H10M0 -10V10M-8 -6H8M-8 6H8M-6 -8V8M6 -8V8','#72dee9',1.3);c.restore();break;
      case 'pcb':case 'chip':case 'solar':case 'core':case 'sensor':
        if(v.shape==='chip')for(let x=7;x<=26;x+=6){box(x,2,2.6,28,0,gold,null);box(2,x,28,2.6,0,gold,null)}
        box(4,5,24,22,2,z,edge);
        if(v.shape==='solar')line('M6 12H26M6 19H26M12 6V26M20 6V26','#b2deff',1.5);
        else if(v.shape==='sensor'){dot(16,16,8,ink,ice);dot(17,15,4,'#74deff',null)}
        else{
          line('M7 9H12V23H7M25 20H19V10H24',gold,2);
          box(10,10,12,12,2,lo,hi,1);box(13,13,5,5,1,hi,null);
        }break;
      case 'battery':
        box(11,3,10,3,1,ink);box(6,6,20,23,4,z,edge);path('M16 9L11 19H16L15 25 22 15H17L19 9Z',paper,null);break;
      case 'robot':
        line('M10 26L7 16 18 7 25 14',edge,8);line('M10 26L7 16 18 7 25 14',z,5);
        box(3,24,16,4,1,lo);dot(18,8,4,hi);line('M22 19L26 16 29 20',ink,2);break;
      case 'sat':case 'drone':
        if(v.shape==='drone'){
          line('M7 6L25 26M25 6L7 26',ink,4);
          for(let x of [6,26])for(let y of [6,26])dot(x,y,4,hi,edge,1.6);
        }else{box(2,9,28,14,2,z,edge);line('M6 10V22M26 10V22M3 16H29',paper,1.6)}
        box(11,7,10,18,3,v.shape==='sat'?gold:lo);dot(16,14,3,paper,null);break;
    }
  }
  function ivory(){return '#fff7e3'}
  const productCache={},machineCache={};
  function sprite(size,paint){
    const s=document.createElement('canvas');s.width=s.height=size;
    const c=s.getContext('2d');paint(c);return s;
  }
  function cargo(c,id,x,y,size){
    if(!id||!items[id])return;
    const img=productCache[id]??=sprite(80,g=>{g.scale(2.5,2.5);product(g,id)});
    c.drawImage(img,x-size/2,y-size/2,size,size);
  }
  function logo(c,x,y,s){
    const {path,line}=pen(c);
    c.save();c.translate(x,y);c.scale(s/32,s/32);c.translate(-16,-16);
    path('M2 18L16 25 30 18V24L16 31 2 24Z','#30596a',null);
    path('M2 10L16 17 30 10V16L16 23 2 16Z','#0f968d',null);
    path('M2 8L16 1 30 8 16 15Z','#20c7ad',null);
    line('M12 8L16 6 20 8 16 10Z',paper,1.7);c.restore();
  }
  function body(c,k){
    const {box,line,path,dot}=pen(c);
    const z=machines[k].color,hi=tint(z,40),lo=tint(z,-39);
    box(3,9,94,89,14,'#42576a',shadow,3);
    box(3,3,94,88,12,'#b6c8d5',ink,3);
    box(6,5,88,80,10,paper,'#ecf4f9',2);
    box(9,11,82,67,7,'#dbe6ed','#abbaC7',2);
    for(let x of [12,88])for(let y of [11,82]){
      dot(x,y,2.7,iron(),ink,1);lineBolt(c,x,y);
    }
    function iron(){return '#9daebe'}
    function lineBolt(ctx,x,y){ctx.save();ctx.translate(x,y);line('M-1 1L1 -1',paper,1);ctx.restore()}
    box(23,80,54,7,2,z,lo,1.1);
    for(let i=0;i<4;i++){box(12,20+i*9,6,5,1,'#60798c',null);box(82,20+i*9,6,5,1,'#60798c',null)}
    if(k==='mine'){
      box(20,14,60,60,11,'#326171',ink,2.5);
      dot(50,44,27,'#82d6ca',dark,3);dot(50,44,22,dark,lo,2);
      path('M18 25V12H32M68 12H82V25M18 60V74H32M68 74H82V60',null,z,5);
      for(let x of [21,69]){box(x,15,10,6,1,gold,ink,1.5);box(x,67,10,6,1,gold,ink,1.5)}
    }else if(k==='oven'){
      box(20,13,60,58,9,'#a2462f',ink,3);
      box(23,12,54,52,8,z,'#ffad5b',2);
      path('M30 53V29L40 20H60L70 29V53Z','#522f36','#8f3c27',3);
      path('M48 55C34 54 35 41 42 33L45 41Q52 33 48 25Q70 43 59 54Z','#ff7629',null);
      path('M50 40Q64 57 47 57Q41 53 50 40','#ffdb65',null);
      box(27,55,46,10,3,ink);line('M33 60H67','#ffb33d',4);
      for(let x of [14,76]){box(x,8,10,23,2,ink);box(x,9,10,10,1,'#9bb0c0',ink,2);box(x+2,11,6,4,1,dark,null)}
    }else if(k==='press'){
      box(20,12,60,61,7,z,ink,2.5);box(25,23,50,42,4,dark);
      for(let i of [0,1]){box(31,28+i*17,38,14,5,'#87a9c6',ink,2);box(32,29+i*17,35,6,3,ice,null)}
      line('M35 16H65',hi,3);box(38,40,24,4,0,gold,null);
    }else if(k==='assemble'||k==='lab'){
      box(20,12,60,60,9,z,ink,2.8);box(26,18,48,48,7,dark);
      if(k==='assemble'){
        cog(c,42,36,13,'#ded5fb');cog(c,58,50,12,'#ab9bfa',.2);
      }else{
        for(let i=30;i<=60;i+=8){box(i,18,4,48,0,hi,null);box(26,i,48,4,0,hi,null)}
        box(32,23,36,36,3,z,ink,3);box(40,31,20,20,3,'#a1ece9',paper,2);
      }
    }else if(k==='mix'||k==='refine'||k==='boost'){
      box(20,12,60,61,8,z,ink,2.6);
      if(k==='refine'){
        line('M31 63V26H68V63',ink,9);
        for(let x of [33,50,67]){
          box(x-7,17,14,48,7,ice);box(x-6,34,12,17,1,hi,lo,1.8);dot(x,24,3,paper,null);
        }
      }else if(k==='mix'){
        dot(50,42,24,dark);dot(50,42,20,'#7de0c5',ink,2);
        path('M36 35L50 39 58 27 54 42 66 51 50 47 42 58 46 43Z',ice,ink,1.8);dot(50,43,4,ink,null);
      }else{
        box(26,18,48,49,7,dark);path('M47 22H62L53 37H65L39 63 44 46H33Z',gold,null);
      }
    }else if(k==='store'||k==='freight'||k==='dock'){
      box(18,13,64,58,5,z,ink,2.5);
      for(let y=19;y<67;y+=11){box(22,y,56,6,1,hi,lo,1)}
      if(k==='store'){line('M23 16V68M76 16V68',ink,5);box(38,35,24,13,1,'#fcf1c7',ink,2)}
      else if(k==='dock'){
        dot(50,43,24,dark);dot(50,43,20,z,null);
        line('M36 43H62M52 33L62 43 52 53',paper,6);
      }else{dot(50,43,22,dark);logo(c,50,43,32)}
    }
  }
  function logic(c,k){
    const {box,path,line,dot}=pen(c);
    const z=machines[k].color;
    box(3,6,94,90,14,'#758ba0',ink,5);box(4,3,92,84,12,paper,ink,4);
    if(k==='belt'){
      box(4,14,92,62,6,'#8096aa',ink,4);
      for(let i=0;i<3;i++){
        c.save();c.translate(i*26,0);line('M16 22V68','#485e71',5);
        line('M18 24L35 45 18 66','#e5f3f7',7);c.restore();
      }
    }else if(k==='split'||k==='filter'){
      box(10,9,80,72,8,z,null);
      line('M13 46H82L66 30M82 46L66 62M28 46L46 28V12M29 46L46 63V78',paper,8);
      if(k==='filter')dot(43,46,12,gold,ink,4);
    }else if(k==='bridge'){
      box(31,2,38,88,3,z,ink,4);box(2,26,96,39,4,'#6b89a0',ink,5);
      line('M12 45H86',paper,5);line('M51 10V16M51 76V82',paper,5);
    }else if(k==='under'){
      box(10,12,80,64,6,dark);
      box(49,15,40,57,5,z,ink,4);
      line('M13 45H63M47 30L63 45 47 60',gold,8);
    }else if(k==='bin'){
      box(25,25,49,50,6,z,ink,4);line('M19 24H81M42 13H60',ink,8);line('M42 38V62M58 38V62',paper,4);
    }
  }
  function machine(c,k,x,y,s,d=0,spin=0){
    const img=machineCache[k]??=sprite(200,g=>{g.scale(2,2);if(machines[k].n===1)logic(g,k);else body(g,k)});
    c.save();c.translate(x,y);c.scale(s/100,s/100);
    if(machines[k].n===1)c.rotate(d*Math.PI/2);
    c.drawImage(img,-50,-50,100,100);
    if(k==='mine'){cog(c,0,-6,19,'#f1bc47',spin);const {dot}=pen(c);dot(0,-6,7,ice);dot(0,-6,3,ink,null)}
    c.restore();
  }
  function hub(c,id,num,t){
    const {box,dot,line}=pen(c);
    box(-98,-93,196,195,22,'#8ea4b3',shadow,4);
    box(-98,-98,196,190,20,'#d9e6ec',ink,4);
    for(let i=0;i<4;i++){
      c.rotate(Math.PI/2);box(-61,-97,122,17,5,'#344e60',dark,2);
      for(let x=-48;x<60;x+=19)box(x,-93,11,7,1,'#7693a4',null);
      box(72,-88,15,15,4,'#b2c6d2',ink,2);dot(79,-81,3,teal,null);
      box(-46,-95,92,7,2,'#1eb8a4',null);
    }
    box(-75,-75,150,151,18,ink,dark,2);
    box(-71,-71,142,142,15,'#f7fcff','#b5d3d4',2);
    box(-28,-63,56,52,11,'#e0f5f2',null);
    logo(c,0,-39,41);
    c.textAlign='center';c.fillStyle=dark;c.font='900 21px "Microsoft YaHei",sans-serif';c.fillText('集散中心',0,12);
    box(-54,22,108,37,10,'#dfeaf1',null);
    cargo(c,id,-32,40,28);c.fillStyle=ink;c.font='bold 19px Arial';c.fillText(num,14,47);
    for(let x of [-81,81]){dot(x,0,4,t%1<.75?'#07cfab':teal,null)}
  }
  Object.assign(Ore,{ink,dark,ice,paper,teal,gold,tint,pen,cargo,logo,machine,hub});
})();
