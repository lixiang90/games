'use strict';

// All destinations are ordinary links. The same folder is also browsable from disk.
const games = [...document.querySelectorAll('.game')];
if (location.protocol === 'file:') {
  for (const game of games) game.href += 'index.html';
}

document.addEventListener('keydown', event => {
  if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.defaultPrevented) return;
  const index = games.indexOf(document.activeElement);
  if (index < 0 && document.activeElement !== document.body) return;
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
  if (step) {
    event.preventDefault();
    const start = index < 0 ? (step > 0 ? 0 : games.length - 1) : index + step;
    games[(start + games.length) % games.length].focus();
  } else if (event.key === 'Enter' && index < 0 && !event.repeat) {
    games[0].click();
  }
});

// A small, static pixel skyline. Only redraw when the viewport changes.
function backdrop() {
  const pixel = innerWidth > 1700 ? 3 : 2;
  let state = 137;
  function rand() {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  }
  function surface(id) {
    const canvas = document.getElementById(id);
    const w = canvas.width = Math.ceil(canvas.clientWidth / pixel);
    const h = canvas.height = Math.ceil(canvas.clientHeight / pixel);
    const ctx = canvas.getContext('2d');
    const box = (x,y,width,height,color) => {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x),Math.round(y),Math.round(width),Math.round(height));
    };
    return {w,h,box};
  }
  const sky = surface('sky');
  for (let i = 0; i < sky.w * sky.h / 705; i++) {
    const x = rand() * sky.w, y = rand() * sky.h;
    const c = ['#68588f','#f5e1bd','#7065a7','#484175','#a190c4'][Math.floor(rand()*5)];
    sky.box(x,y,1,1,c);
    if (i % 24 === 0) {
      sky.box(x-1,y,3,1,'#9881c7');
      sky.box(x,y-2,1,5,'#9985c7');
      sky.box(x,y-1,1,3,'#f2e4ff');
    }
  }

  const {w,h,box} = surface('city');
  const layers = [
    ['#503275','#56377f','#764e94','#8663b7'],
    ['#2d2259','#392660','#604888','#ac6796'],
    ['#1c173e','#22194a','#463366','#946492'],
    ['#0e0d25','#13102e','#28214a','#583d70']
  ];
  layers.forEach(([dark,lit,window,glint],i) => {
    for (let x = -8; x < w; ) {
      const width = Math.floor(8 + rand()*16 + i*4);
      const edge = Math.abs(x/w - .5)*2;
      const height = Math.floor(h*(.25 + edge*edge*.24 + rand()*.34)*(1-i*.21));
      const y = h - height;
      box(x,y,width,height,lit);
      box(x,y,Math.floor(width*.27),height,dark);
      box(x,y,width,1,window);
      if (rand() > .3) box(x+3,y-3,width*.52,3,lit);
      if (rand() > .63) {
        const mast = 7 + Math.floor(rand()*13);
        box(x+5,y-mast,1,mast,lit);
        box(x+5,y-mast,1,1,i>0?'#ec858d':'#ab86cc');
      }
      for (let row = y+3; row < h; row += 5) {
        for (let col = x+2; col < x+width-2; col += 4) {
          if (rand() > .69) box(col,row,2,2,rand()>.86?glint:window);
        }
      }
      x += width + Math.floor(rand()*4);
    }
  });
}
backdrop();
window.addEventListener('resize',backdrop);
