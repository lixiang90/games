'use strict';
(()=>{
  const {glow,disk,TAU,mix,worlds,forms}=Star,ink='#0b1126',snow='#fff9ea',gold='#ffc550';
  // Paths are constructed once. Every moving limb is rotated at its own joint.
  const paths=new Map();
  function pen(c){
    function path(d,fill,stroke=ink,width=3.2){
      if(!paths.has(d))paths.set(d,new Path2D(d));
      const p=paths.get(d);
      if(fill){c.fillStyle=fill;c.fill(p)}
      if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(p)}
    }
    function ellipse(x,y,rx,ry,fill,stroke=ink,width=3.2){
      c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fillStyle=fill;c.fill();
      if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
    }
    function part(x,y,angle,sx,sy,fn){
      c.save();c.translate(x,y);c.rotate(angle);c.scale(sx,sy);fn();c.restore();
    }
    const tint=(d,f)=>path(d,f,null);
    function star(x,y,s,rim,inside){
      part(x,y,0,s,s,()=>{
        path('M0 -18L5 -6 16 -2 6 5 0 18 -5 6 -16 2 -6 -5Z',rim,ink,2.4);
        tint('M0 -12L2 -2 10 -1 3 2 0 12 -2 2 -10 1 -3 -2Z',inside);
      });
    }
    return {p:path,e:ellipse,tint,part,star};
  }
  function hero(c,type,t,pose,mirror=false){
    const {p,e,tint,part,star}=pen(c),lift=Math.sin(t*3.7),drive=pose.punch||0,guard=pose.guard||0;
    const [white,gun,base,light,dark,scarf,edge]=[
      ['#edfbff','#859bc8','#2582da','#5aedff','#1b305f','#ff8727','#ffdf68'],
      ['#ffdfb7','#c65658','#d63537','#ffad31','#63203b','#ff4071','#ffce4e'],
      ['#e4fff0','#56b9a3','#239e90','#8fffd9','#1a4050','#427cec','#9bf2ff'],
      ['#ad98ed','#7354b0','#973fba','#fe83f5','#321e56','#8026c5','#fd73c4']
    ][mirror?3:type];
    // Rear boot and leading boot planted on the same ground line.
    function boot(far){
      p('M-13 -5Q0 -13 13 -6L12 18 6 35 -10 34 -15 13Z',dark);
      p('M-15 16L11 12 15 31 25 34Q31 36 30 47L-16 49 -18 36 -15 32Z',far?gun:white);
      tint('M-15 21L-6 19 -4 34 7 36 -5 39 22 43 27 46 -14 47Z',far?dark:gun);
      p('M-15 19L-7 14 11 13 14 19 -3 25 -16 25Z',base,ink,2);
      p('M-17 42L29 41 31 47 26 50 -16 51Z',ink,ink,1.4);
      tint('M-10 45H8L6 48H-11Z',light);
    }
    part(-19,37,.32+drive*.28,-.91,1.04,()=>boot(true));
    part(15,34,-.12-drive*.08,1,1.02,()=>boot(false));
    part(drive*14,lift*1.8,drive*.14,1,1,()=>{
      // Two separate scarf tails.
      part(-19,-11,-.13+lift*.08-drive*.23,1,1,()=>{
        p('M8 0C-31 -8 -41 -45 -91 -34L-72 -22 -93 -9Q-67 -14 -55 0T-7 18Z',scarf);
        tint('M-86 -33Q-57 -38 -37 -15L-66 -26Z',edge);
        tint('M-80 -13Q-65 -25 -48 -8L-56 -3 -67 -10Z',edge);
      });
      part(-25,-9,.16-Math.cos(t*4)*.09,1,1,()=>{
        p('M0 0C-45 33 -46 -8 -87 21L-67 27 -78 42Q-61 32 -46 36T4 14Z',scarf);
        tint('M-71 19Q-55 15 -32 24L-41 27 -63 24Z',edge);
      });
      // Elbow, upper arm, and articulated gauntlet.
      function glove(far){
        const shell=far?gun:white;
        p('M-13 29L-17 0Q-15 -14 -9 -17L6 -16 16 -10 18 4 13 28Z',dark);
        p('M-16 1L-20 -10 -16 -22 2 -25 14 -21 19 -10 16 1 2 5Z',shell);
        tint('M-17 -12L-12 -19 1 -22 11 -17 -6 -17 -9 -8Z',snow);
        p('M-19 -4L-8 -7 -3 2 12 0 14 9 -14 12Z',base,ink,2.2);
        p('M-17 6L14 3 19 16 12 26 -14 27 -20 21Z',shell);
        tint('M-15 16L15 10 13 16 -14 22Z',base);
        tint('M-11 16L7 13 4 17 -10 19Z',light);
        p('M-6 -17L-5 -10M4 -18L6 -11',null,gun,2);
        if(type===2)star(-4,14,.63,gold,light);
      }
      part(29,4,-.56+drive*.25,1,1,()=>{
        p('M-12 -7Q-24 10 -9 29L17 30 25 13 11 -9Z',dark);
      });
      part(54+drive*17-guard*15,-4-drive*8-guard*10,.65+drive*.9-guard*.5,.87,.87,()=>glove(true));
      // Tunic, belt, and four-point stellar emblem.
      p('M-29 -10L21 -15Q34 3 20 37L1 48 -27 40 -33 13Z',dark);
      p('M-28 -9L24 -11 29 10 10 30 -20 21 -29 15Z',base);
      tint('M23 3L25 10 9 26 -11 19 8 18Z',light);
      p('M-27 26L1 32 22 26 22 37 5 44 -28 37Z',gun);
      p('M-3 30L11 30 12 42 -4 43Z',gold,ink,2.5);
      star(6,9,1.08,gold,snow);
      p('M-33 -24Q-7 -14 30 -23L24 -7Q7 0 -20 -5L-35 -2Z',scarf);
      tint('M-21 -14Q3 -8 25 -17L13 -11 -5 -9Z',edge);
      // Helmet and curved glass visor.
      part(3,-47,Math.sin(t*2.6)*.027-guard*.12,1,1,()=>{
        p('M-45 2Q-49 -39 -10 -44Q35 -50 45 -15L43 11Q36 32 7 34L-26 31Q-45 21 -45 2Z',white);
        tint('M-38 -15Q-38 -37 -2 -41Q-23 -30 -23 -3L-6 29 -28 25 -41 8Z',gun);
        p('M-26 -2C-19 -19 14 -18 40 -19Q53 -11 42 12Q33 29 3 26Q-21 24 -26 -2Z',dark,ink,4);
        tint('M-21 0Q2 -15 40 -15L42 -9Q24 -7 20 22Q-13 28 -21 0Z',ink);
        tint('M-11 -9Q10 -16 39 -16L26 -12 -14 -3Z',base);
        if(type===1||mirror){
          tint('M-13 -2L12 4 8 13 -4 10Z M36 -3L23 4 24 11 33 9Z',light);
        }else{
          for(let k of [3,31]){
            glow(c,k,4,17,light,.56);
            const hi=Math.cos(t*2.1)> .996?1.55:9;
            e(k,4,k===3?5.2:3.9,hi,light,null);e(k+1,1,2,hi*.54,snow,null);
          }
        }
        p('M-36 -15L-53 -34 -51 -7 -36 10 -30 5Z',base);
        p('M-16 -39L-10 -55 4 -42 22 -39 9 -17 -3 -25Z',base);
        tint('M-6 -44L11 -37 8 -27Z',light);
        if(type===1||mirror){
          p('M-29 -27L-59 -48 -49 -22 -31 -8Z M24 -28L41 -51 36 -24Z',light);
        }
        if(type===2)p('M-24 -33L-8 -47 21 -39 18 -25 -2 -30Z',gold);
        e(-32,5,13,17,dark);e(-32,4,9,12,gun,null);e(-32,3,5,8,light,null);
        tint('M26 -29Q35 -29 38 -23L23 -23Z',snow);
        star(9,-26,.55,gold,snow);
      });
      p('M-25 -7Q-57 -8 -58 17L-42 34 -24 25 -14 7Z',gun);
      p('M-25 -9L-43 -11 -60 4 -53 16 -30 9Z',white);
      // Reach the opponent with a forward hip rotation and the lead fist.
      const jx=-32+drive*112+guard*51,jy=22-drive*28-guard*26;
      if(drive>.08||guard>.12){
        c.beginPath();c.moveTo(-38,15);c.lineTo(jx,jy);c.strokeStyle=ink;c.lineWidth=29;c.stroke();c.lineWidth=21;c.strokeStyle=base;c.stroke();
      }
      part(jx,jy,.39+drive*1.15+guard*.25,1.08+drive*.35+(type===2?.25:0),1.08+drive*.35,()=>glove(false));
      if(mirror)glow(c,8,12,45,'#fc46ff',.44);
    });
  }
  const species=[
    ['horn','jelly','moth','crab'],['beetle','ray','stone','stone'],['wolf','shark','orb','whale'],
    ['crab','jelly','dragon','squid'],['dragon','ray','squid','angler'],['horn','shark','orb','orb'],
    ['wolf','worm','crab','worm'],['wolf','worm','stone','dragon'],['beetle','squid','moth','moth'],
    ['dragon','ray','orb','wolf'],['horn','dragon','orb','dragon'],['wolf','jelly','squid','mirror']
  ];
  const hues=[
    ['#e67547','#6c9dff','#d27cdd','#ff7849'],['#b6a67f','#9882fa','#c78456','#eba452'],
    ['#81bfff','#4ccbe2','#6577fb','#62b9e7'],['#5e74ff','#29cbbd','#bb64fd','#9371f5'],
    ['#6aa8ee','#53cfb7','#589ee8','#29b8bf'],['#ff9b5c','#d06f92','#e04b53','#ec4856'],
    ['#d29985','#997df7','#e89145','#bf9474'],['#ff6036','#d66b4a','#e83b3e','#fc6236'],
    ['#e6c44a','#e785a3','#fbb046','#fa7fb0'],['#adc3d3','#ff9567','#ad8cb9','#ede0ba'],
    ['#ff891a','#ec5730','#ffc63c','#ffaa15'],['#917af1','#c55dda','#6e57d8','#c97dff']
  ];
  function creature(c,k,id,v,t,boss,pose){
    const {p,e,tint,part,star}=pen(c),flap=Math.sin(3.8*t),jerk=pose.punch||0;
    const base=hues[id][v],lit=mix(base,'#fff4d7',.48),voids='#17132d',low=mix(base,'#28133e',.57);
    const eyeCol=['#ffe251','#ffdf5c','#7efffc','#fff15d','#85feff','#ffe867','#ff8d5a','#ffeb59','#a7fff1','#ff903d','#ffed81','#fb82ff'][id];
    const pair=fn=>{for(let i of [-1,1])part(0,0,0,i,1,()=>fn(i))};
    function eye(x,y,r=1,ang=.22){
      part(x,y,ang,r,r,()=>{
        e(0,0,14,11,ink,null);e(0,1,10,8,eyeCol,null);e(2,1,3,7,ink,null);
        disk(c,-2,-2,2.5,snow);glow(c,0,1,18,eyeCol,.27);
      });
    }
    function horn(x,y,r,a=0){
      part(x,y,a,r,r,()=>{
        p('M-11 1Q-3 -18 0 -43Q13 -16 10 3L3 9Z',lit);
        tint('M0 -32Q12 -12 8 2L-1 5 3 -10Z',low);
      });
    }
    function teeth(x,y,s=1){
      part(x,y,-.08,s,s,()=>{
        p('M-31 -8Q-4 2 31 -9L18 13Q-13 28 -31 -8Z',voids);
        tint('M-25 -4L-13 -1 -15 10Z M-9 -1L1 -1 -3 6Z M5 -2L12 -3 8 5Z M16 -4L26 -6 19 8Z',snow);
        tint('M-8 13Q2 7 15 11L10 14 -2 16Z','#f56883');
      });
    }
    function wing(x,y,a=0,s=1){
      part(x,y,a+flap*.13,s,s,()=>{
        p('M0 3Q-25 -62 -91 -67L-73 -43 -85 -41 -64 -22 -73 -22 -45 -4 -51 8Q-32 19 0 6Z',low);
        p('M-1 1L-34 -28 -85 -64 -59 -57 -29 -43Z',lit);
        tint('M-47 -31L-16 4 -39 -2 -59 -20 -39 -12 -63 -40Z',base);
        tint('M-54 -32L-22 -7 -44 -17Z',eyeCol);
      });
    }
    function tail(x,y,s,fish=false){
      part(x,y,.13*flap,s,s,()=>{
        p('M24 -5Q-15 4 -34 -10T-72 -39Q-65 2 -38 10T14 28Z',base);
        tint('M-60 -16Q-39 8 -2 5L20 21Q-48 15 -60 -16Z',low);
        if(fish)p('M-56 -24L-92 -14 -78 -42 -84 -72Q-53 -62 -56 -24Z',lit);
        else p('M-63 -20L-85 -25 -91 -57 -65 -51 -56 -25Z',lit);
      });
    }
    function foot(x,y,s=1,a=0){
      part(x,y,a,s,s,()=>{
        p('M-14 -22L8 -20 12 5 21 8 26 20Q20 26 -16 23L-20 10Z',low);
        tint('M-13 -14L7 -19 9 2 -11 8Z',base);
        tint('M4 21L9 11 14 21Z M13 20L17 11 23 19Z M-7 21L-1 12 1 21Z',snow);
      });
    }
    function tentacles(n,y,s,len){
      for(let i=0;i<n;i++){
        const bi=(i-(n-1)*.5)*s,phi=i*1.73+t*3.3;
        const x=bi+Math.sin(phi)*10;
        c.beginPath();c.moveTo(bi*.65,y);
        c.bezierCurveTo(bi*1.9-19*Math.cos(phi),y+len*.35,x-26*Math.sin(phi),y+len*.81,x+bi*.36,y+len+Math.cos(phi)*8);
        for(let [col,thick] of [[ink,16],[i%2?base:low,11],[i%2?lit:base,4]]){
          c.strokeStyle=col;c.lineWidth=thick;c.stroke();
        }
        disk(c,x+bi*.36,y+len+Math.cos(phi)*8,4,eyeCol);
      }
    }
    const halo=(n,rad,speed)=>{
      for(let i=0;i<n;i++)part(0,0,i*TAU/n+t*speed,1,1,()=>{
        p('M-5 -72L-9 -84 0 -99 8 -84 6 -72 0 -68Z',i%2?base:lit);
        disk(c,0,-83,3,eyeCol);
      });
      e(0,0,rad,rad,'#100a2b26',lit,1.5);
    };
    if(boss){
      glow(c,0,0,117,base,.53);
      if([1,10,11].includes(id))halo(id===1?9:id===10?18:12,77,.18);
      if(id===11){
        part(9,2,0,.95,.97,()=>hero(c,1,t,pose,true));return;
      }
    }
    if(['horn','wolf','dragon'].includes(k)){
      const dragon=k==='dragon',wolf=k==='wolf';
      const high=boss||dragon;
      tail(-27,24,.86);
      foot(32,51,.88);foot(-27,51,.88);
      part(-6,26,-.16,1,1,()=>{
        e(0,0,55,35,low);tint('M-49 -11Q-18 -45 32 -24L5 -1 -33 5Z',base);
        if(dragon||id===9)wing(17,-14,-.02,1);
        else for(let i=0;i<3;i++)horn(-44+i*17,-17+i*-4,.6,-.75);
      });
      foot(-46,53,1.1,.13);foot(1,55,1.09,-.12-jerk*.42);
      part(25+jerk*8,-10+flap*2,jerk*.22,1,1,()=>{
        if(high){
          for(let i=0;i<4;i++)horn(-45-i*3,-20+i*15,.97,-1.07-i*.23);
        }
        p('M-45 -9L-31 -35 9 -39 31 -30 49 -5 65 3 57 23 40 25 26 50 -16 44 -47 16Z',base);
        tint('M-33 -21L2 -31 35 -12 14 -13 1 -3 -27 -10 -44 6Z',lit);
        tint('M-39 4L-10 12 9 27 57 19 31 44 1 41 -26 34Z',low);
        if(wolf){
          p('M-23 -17L-40 -64 1 -37 34 -51 28 -20Z',base);
          tint('M-31 -51L-8 -32 -23 -28Z M14 -34L29 -44 22 -27Z',low);
          p('M-22 6L-55 9 -34 17 -53 37 -24 34 -17 47 11 38Z',lit);
        }else{
          horn(-19,-25,1.19,-.71);horn(21,-31,.97,.31);
          if(!dragon)horn(42,-3,.99,.8);
          if(id===10)horn(1,-36,1.2,-.21);
        }
        eye(15,2,1.17,-.31);p('M-6 -14L26 -7 35 -17',null,ink,5);
        teeth(26,24,1.04);p('M48 4L62 7 56 15 47 12Z',ink);
        if(dragon){
          p('M12 13L-8 17 3 25 -15 31',null,eyeCol,3);
          for(let i=0;i<4;i++)disk(c,-22+i*8,-4+(i%2)*6,2.5,eyeCol);
        }
      });
    }else if(k==='beetle'||k==='crab'){
      pair(()=>{
        for(let i=0;i<3;i++)part(32,22+i*9,-.23+i*.39+flap*.07,1,1,()=>{
          p('M0 0L24 -7 43 31 28 23 20 10 4 16Z',base);
          tint('M25 0L38 25 24 8Z',lit);
        });
        horn(26,-21,1.23,.53);
      });
      e(0,6,58,46,low);p('M-60 4Q-54 -49 0 -48Q53 -49 56 6L26 0 0 13 -35 2Z',base);
      tint('M-49 -16L-35 -33 -3 -44 31 -34 8 -33 -5 -23Z',lit);
      teeth(4,26,1.01);
      pair(()=>{
        eye(23,5,1.17,-.32);
        p('M8 -3L30 -16 49 -14 26 -6 12 2Z',lit);
        if(k==='crab')part(64,-3+flap*4,-.05-jerk*1.05,1,1,()=>{
          p('M-14 15L-20 -5Q-43 -41 -9 -61L-5 -35 17 -45 19 -74Q56 -42 22 -7L12 13Z',base);
          tint('M-13 6L-24 -21 -9 -13 18 -22 31 -40 22 -10 9 9Z',low);
          tint('M30 -58L35 -41 26 -27 23 -41Z M-24 -31L-16 -48 -17 -25Z',lit);
          e(-2,-10,7,8,eyeCol);
        });
      });
      horn(0,-36,1.14,.08);
      if(k==='beetle')pair(()=>wing(46,-3,1.2,.63));
      if(boss)star(0,-21,.87,gold,snow);
    }else if(k==='jelly'||k==='squid'){
      const s=k==='squid';
      tentacles(s?8:6,0,s?14:15,s?72:63);
      part(0,-7,flap*.041,1,1,()=>{
        if(s){
          pair(()=>horn(27,-30,1.2,.36));
          p('M-46 -34L-1 -78 41 -39 55 4 34 29 -5 36 -51 15Z',base);
          tint('M-42 -26L-1 -73 28 -42 -3 -47 -28 -19Z',lit);
          teeth(5,16,.86);
        }else{
          p('M-67 6C-69 -89 62 -93 69 6L50 15 32 7 11 18 -9 9 -27 20 -39 9 -56 16Z',base);
          tint('M-59 -7Q-37 -77 30 -48Q-17 -54 -25 -15Z',lit);
          for(let j=0;j<5;j++)e(-33+j*17,-27-6*Math.sin(j),4,5,lit,null);
        }
        p('M-38 -17Q-6 -9 40 -19L36 2Q-2 16 -33 0Z',low);
        eye(-13,-6,1.05,.24);eye(23,-6,.97,-.3);
        star(3,-35,.68,gold,eyeCol);
      });
      if(boss)pair(()=>wing(42,-6,1.71,.75));
    }else if(k==='stone'){
      foot(25,48,1.34);foot(-28,48,1.34);
      p('M-49 -37L2 -54 47 -30 49 10 28 50 -16 51 -50 23Z',low);
      tint('M-41 -27L-11 -13 16 24 38 -22 32 13 14 39 -31 19Z',base);
      pair(()=>part(54,-15+flap*3,-.24+jerk*.95,1,1,()=>{
        horn(2,-16,1.2,.42);
        p('M-25 0L-11 -26 16 -23 30 -5 16 31 -18 49Z',base);
        tint('M-16 -3L-5 -18 12 -20 20 -9 -4 -10Z',lit);
        p('M-23 16L10 11 29 24 22 57 1 65 -23 49Z',low);
        p('M-18 21L19 23 12 47 -13 44Z',base);
        p('M-7 25L-5 41 M5 25L4 44',null,ink,3);
      }));
      p('M-32 -42L-14 -64 26 -59 37 -35 27 -1 -11 0 -32 -21Z',base);
      tint('M-26 -40L-12 -59 23 -55 -5 -49Z',lit);
      eye(7,-26,1.44,-.09);star(10,19,1,gold,eyeCol);
    }else if(k==='orb'){
      for(let i=0;i<7;i++)part(0,0,t*.48+TAU*i/7,1,1,()=>{
        p('M-11 -37L-4 -75 9 -32Z',low);
        eye(0,-75+flap*3,.94,0);
        if(id===5)p('M-2 -44L4 -55 -4 -51 0 -66',null,gold,2.7);
      });
      e(0,0,56,56,low);pair(()=>p('M-5 -51Q38 -56 52 -8L32 -25 24 -16 4 -40Z',base));
      eye(0,-6,2.17);teeth(0,26,1);
    }else if(k==='moth'||k==='ray'){
      pair(()=>part(8,0,.15*flap,1,1,()=>{
        if(k==='moth'){
          p('M5 0Q86 -4 67 57L29 69 8 43Z',low);
          p('M7 8Q-5 -40 86 -74L86 -12 49 31Z',base);
          tint('M19 -27L79 -66 57 -33 31 -4Z M21 37L49 31 61 53 36 57Z',lit);
          eye(54,-11,1.42,-.35);disk(c,43,47,7,eyeCol);horn(12,-27,1.14,.49);
          for(let j=0;j<3;j++)disk(c,64+6*j,-32-j*8,3,eyeCol);
        }else{
          p('M0 -12Q56 -50 90 -47L71 -24Q74 12 26 45L0 37Z',base);
          tint('M8 16L64 -26 39 21 44 -2Z',lit);
          p('M32 20L46 8 34 32',null,low,5);
        }
      }));
      if(k==='ray')p('M1 19Q-78 64 -28 85Q-55 65 19 38Z',base);
      e(0,6,21,54,low);tint('M-13 8L14 14 8 38 -4 51Z',base);
      e(0,-7,35,30,base);eye(20,-6,.97,-.22);eye(-10,-7,1,.35);
      star(2,25,.86,gold,snow);
      if(boss)pair(()=>horn(22,-24,1.44,.14));
    }else if(k==='worm'){
      for(let j=7;j>=0;j--){
        const a=j*.55-.1,r=34-j*1.72;
        part(-Math.sin(a)*56+flap*j,-Math.cos(a)*45+12,a,1,1,()=>{
          e(0,0,r,r,low);e(0,-6,r*.99,r*.78,base);horn(0,-r,.6,.12);
        });
      }
      part(26+jerk*9,-18,flap*.18,1,1,()=>{
        e(0,0,53,52,base);e(0,1,44,43,ink);e(0,1,28,27,low);
        for(let j=0;j<13;j++)part(0,0,TAU*j/13,1,1,()=>p('M-10 -44L2 -24 8 -44Z',snow,ink,2));
        eye(2,1,1.4);
      });
    }else{
      const whale=k==='whale',angler=k==='angler';
      tail(-22,2,.86,true);
      if(angler){
        p('M-6 -22Q21 -109 61 -67L66 -46',null,ink,9);
        p('M-6 -22Q21 -109 61 -67L66 -46',null,lit,4);e(66,-46,11,11,gold);
        glow(c,66,-46,26,eyeCol,.83);
      }else{
        p('M-21 -22L-38 -68Q4 -67 25 -24Z',lit);
        if(whale)for(let i=0;i<4;i++)horn(-36+i*19,-26,(i+2)*.21,-.35);
      }
      p('M-68 0Q-11 -71 56 -33L88 -12 77 21Q36 73 -32 26Z',base);
      tint('M-51 7Q-7 28 77 0L72 20Q35 67 -20 26Z',lit);
      tint('M-37 -20Q8 -53 54 -29L14 -30 -1 -21Z',lit);
      p('M0 9Q-49 21 -53 56L-15 50 19 19Z',low);
      eye(35,-11,1.21,-.25);
      if(whale){
        p('M12 3Q47 25 84 -3M25 13L15 32M39 16L30 34M51 15L42 32M65 11L56 29',null,ink,3);
      }else teeth(45,16,angler?1.32:1.03);
      for(let j=0;j<4;j++)disk(c,-38+j*13,-3-j*3,j*.74+2,eyeCol);
    }
  }
  function actor(c,x,y,size,kind='hero',type=0,id=0,t=0,pose={}){
    const self=kind==='hero',boss=kind==='boss',v=boss?3:type;
    const color=self?forms[type].col:hues[id][v];
    const form=species[id][v],floating=['ray','jelly','squid','orb','moth','whale','shark','angler'].includes(form);
    const scale=size/208;
    c.save();c.translate(x,y);
    c.scale((self?1:-1)*scale,scale);c.lineCap='round';c.lineJoin='round';
    c.rotate(pose.angle||0);
    if(!self&&floating)c.translate(0,-6+Math.sin(t*3)*4);
    glow(c,0,0,119,color,.33);
    if(self)hero(c,type,t,pose);
    else creature(c,form,id,v,t,boss,pose);
    c.restore();
  }
  Object.assign(Star,{actor});
})();
