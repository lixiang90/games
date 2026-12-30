'use strict';
function dishLook(q,side){
  const v=q.sides[side],t=Math.min(1,v/q.goal[side]),burn=Math.max(0,(v-83)/17);
  return {
    raw:Math.max(0,Math.min(1,2.1-2.6*t)),
    cooked:Math.max(0,Math.min(1,1.85*t-.32)),
    filter:`brightness(${(1.18-.18*t-.8*burn).toFixed(2)}) saturate(${(1-.65*burn).toFixed(2)})`
  };
}

const startFlip = (()=>{
  const raw=new Image(),seared=new Image();
  raw.src='assets/raw.png';seared.src='assets/dishes.png';
  // Cross-sections in the 420 × 315 dish tiles. Each pair of rows is the
  // far and near outline sampled every 20 px from x=30. No pixel readback
  // at runtime, so the same renderer also works offline on file://.
  const cuts=[
    [55,[181,132,112,98,93,84,79,74,75,72,68,72,71,67,65,72,79,107,140],
        [219,250,262,273,276,286,287,283,285,281,281,277,272,255,249,235,228,225,200]],
    [45,[194,161,143,122,85,56,50,54,59,67,74,80,83,81,79,82,88,174,174],
        [229,256,257,260,260,266,271,276,280,285,289,293,293,289,252,208,180,174,174]],
    [53,[171,148,133,119,106,95,85,80,78,78,80,83,92,100,110,120,131,143,163],
        [231,247,257,257,261,262,262,262,259,257,253,253,248,246,250,253,242,228,184]],
    [66,[174,160,138,121,108,95,86,78,72,66,60,55,53,59,83,95,97,109,174],
        [174,242,250,248,257,279,282,280,273,264,253,243,234,228,218,208,196,177,174]],
    [58,[177,150,137,129,125,72,57,48,48,43,48,52,68,94,130,137,147,170,174],
        [234,254,262,269,269,269,264,253,241,253,268,277,281,281,277,271,262,247,174]],
    [55,[166,104,90,77,68,62,56,48,43,40,47,57,90,103,97,101,115,135,244],
        [226,235,235,219,259,277,274,266,267,264,253,248,237,222,206,235,253,268,274]],
    [90,[174,132,97,85,81,75,70,66,62,58,54,50,47,50,56,75,95,174,174],
        [174,213,246,263,274,273,274,269,265,265,261,257,253,248,243,236,226,174,174]],
    [47,[121,104,99,93,48,44,46,53,61,67,46,43,46,54,67,74,91,119,174],
        [221,248,258,260,257,251,253,264,265,266,257,242,249,258,258,254,243,228,174]],
    [59,[182,144,115,91,73,63,62,71,93,96,69,48,41,45,61,84,111,142,189],
        [252,265,266,270,272,275,275,277,274,273,266,246,246,246,247,245,243,238,208]],
    [75,[135,91,67,59,58,46,41,44,47,51,58,60,67,69,66,70,76,86,109],
        [209,241,245,241,242,244,250,249,261,269,270,274,267,256,235,234,227,210,119]],
    [52,[121,100,84,73,66,63,58,60,66,74,115,107,103,100,103,106,117,141,174],
        [204,217,227,232,232,227,222,238,251,261,262,265,263,261,256,250,239,189,174]],
    [69,[174,154,143,138,137,113,95,79,65,53,40,37,30,30,33,40,53,69,108],
        [234,264,274,274,277,268,257,248,239,235,227,228,209,214,206,199,191,177,140]]
  ];
  const clamp=x=>Math.max(0,Math.min(1,x));
  // Separate the painted front edge from the top of each tile. The
  // moving model and the idle CSS sprites use the same doneness blend.
  function texture(item,look){
    const tile=document.createElement('canvas');
    tile.width=420;tile.height=315;
    // Keep both textures and the strip rasteriser on the same CPU path.
    // Each frame reads hundreds of 2px strips from these two small tiles.
    const ctx=tile.getContext('2d',{willReadFrequently:true});
    ctx.imageSmoothingEnabled=false;
    for(const img of [raw,seared]){
      if(!img.naturalWidth)continue;
      ctx.globalAlpha=img===raw?look.raw:look.cooked;
      if(img===seared)ctx.filter=look.filter;
      const w=img.naturalWidth/3,h=img.naturalHeight/4;
      ctx.drawImage(img,item%3*w,Math.floor(item/3)*h,w,h,0,0,420,315);
    }
    return tile;
  }
  function model(q,canvas,seasoning){
    const [depth,far,near]=cuts[q.item],centre=174,axis=centre-depth/2;
    const ctx=canvas.getContext('2d',{willReadFrequently:true}),columns=[];
    const first=texture(q.item,dishLook(q,1-q.side)),second=texture(q.item,dishLook(q,q.side));
    ctx.imageSmoothingEnabled=false;
    for(let x=0;x<420;x+=2){
      const t=Math.max(0,Math.min(18,(x+1-30)/20)),j=Math.min(17,Math.floor(t));
      const sample=row=>Math.round(row[j]+(row[j+1]-row[j])*(t-j));
      const top=sample(far),bottom=sample(near);
      const fold=bottom-depth;
      const bevel=.52*clamp(1-(bottom-top)/(depth*2.4));
      columns.push({x,back:Math.min(top+6,fold),fold,bevel});
    }
    return angle=>{
      // Orthographic camera looking down at 45°. Rotate the depth and
      // thickness axes independently, then rasterise each textured strip.
      const c=Math.cos(angle),s=Math.sin(angle),d=c-s,h=c+s;
      const face=d>0?first:second,scale=Math.abs(d);
      const wall=Math.abs(h),edgeAbove=d<0&&h>0;
      const y0=centre-axis*scale+(edgeAbove?1:-1)*depth/2*wall;
      // Pull the texture in from the antialiased boundary as the thin
      // side turns towards the camera. Keep the original outline at rest.
      const wrap=h>0?clamp((1-d)*1.55):0;
      ctx.clearRect(0,0,420,315);
      for(const {x,back,fold,bevel} of columns){
        const seam=Math.round(y0+scale*fold);
        const length=depth*wrap+(315-fold)*(1-wrap);
        const inset=depth*bevel*wall*wrap;
        const start=edgeAbove?y0+scale*back-depth*wall:seam;
        const y=Math.round(start+inset*clamp(.5-2*d));
        if(wall>.001)ctx.drawImage(h>0?first:second,x,fold,2,length-7*wrap,x,y,2,length*wall-inset);
        if(scale>.001)ctx.drawImage(face,x,0,2,fold,x,y0,2,seam-y0);
      }
      seasoning.style.transform=`translateY(${y0}px) scaleY(${scale})`;
      return d<0;
    };
  }

  // Scoop, accelerate with the blade, then let gravity and angular
  // momentum carry the food until contact. All times use the game clock.
  const scoop=.12,release=.18,contact=.74,finish=.88;
  return function startFlip(q){
    if(!raw.naturalWidth||!seared.naturalWidth)return null;
    const get=id=>document.getElementById(id),scene=get('scene');
    const portion=get('portion'),seasoning=get('sprinkles'),blade=get('spatula');
    const shadow=scene.querySelector('.plateShadow'),speech=scene.querySelector('.speech');
    const draw=model(q,get('turnModel'),seasoning);
    let time=0;
    draw(0);
    scene.classList.add('turning');
    return {
      get airborne(){return time>=release&&time<contact},
      get touching(){return time>=contact},
      step(dt,reduce){
        const previous=time;
        time=reduce?finish:time+dt;
        if(!reduce&&previous<contact&&time>=contact){
          Sound.cue('soft');
          if(q.temp>64)for(const x of [557,883])Art.spark(x,455,['#ffb444','#fff4a9','#ffde71'],7);
        }
        if(time>=finish){
          scene.classList.remove('turning');
          for(const el of [portion,seasoning,blade,shadow,speech])el.removeAttribute('style');
          return false;
        }
        const inwards=1-(1-clamp(time/scoop))**2;
        const lift=clamp((time-scoop)/(release-scoop))**2;
        const u=clamp((time-release)/(contact-release));
        const pull=clamp((time-release)/.29);
        const bounce=clamp((time-contact)/(finish-contact));
        const rebound=4*bounce*(1-bounce);
        // 27px at release + a ballistic arc, peaking 148px above rest.
        const height=27*lift*(1-u)+4*134*u*(1-u)+9*rebound;
        const angle=Math.PI*(.05*lift+.95*u);
        const tilt=-6*Math.sin(Math.PI*u)+1.5*rebound;
        const dx=-11*inwards*(1-u)+16*Math.sin(Math.PI*u);
        const shrink=height/148;
        portion.style.transform=`translate(${dx}px,${-height}px) rotate(${tilt}deg)`;
        this.visible=draw(angle)?q.side:1-q.side;
        shadow.style.opacity=1-.74*shrink;
        shadow.style.transform=`translateX(${dx}px) scale(${1-.15*shrink},${1-.46*shrink})`;
        speech.style.opacity=1-clamp((height-28)/64);
        speech.style.transform=`translateY(${-18*shrink}px)`;
        blade.style.opacity=inwards*(1-pull**2);
        blade.style.transform=`translate(${-135*(1-inwards)-182*pull}px,${32*(1-inwards)-35*lift+20*pull**2-6*inwards}px) rotate(${-17-12*lift+19*pull}deg)`;
        return true;
      },
      visible:1-q.side
    };
  };
})();
