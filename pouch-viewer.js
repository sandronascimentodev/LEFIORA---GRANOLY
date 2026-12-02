(() => {
  'use strict';
  const panel=document.querySelector('#sabores');
  const stage=panel.querySelector('.flavor-stage');
  const canvas=document.querySelector('#pouch-viewer');
  const controls=stage.querySelector('.pouch-controls');
  const spin=document.querySelector('#pouch-spin');
  const reset=document.querySelector('#pouch-reset');
  const ctx=canvas.getContext('2d',{alpha:true});
  if(!ctx)return;
  const FW=350,FH=538,COUNT=144,PER_SHEET=36,SHEETS=4,TAU=Math.PI*2;
  const models=new Map(),pending=new Map();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  // A full revolution takes 5.6 seconds; 144 angles keep it film-like.
  const SPEED=TAU/5600;
  let angle=0,auto=!reduced.matches,drag=null,visible=false,last=0,raf=0;
  let holdUntil=0,velocity=0,initialized=false,near=false,prevKey='',prevFrame=-1;
  const wrap=a=>((a%TAU)+TAU)%TAU;
  function loadImage(url){
    return new Promise((resolve,reject)=>{
      const image=new Image();
      image.decoding='async';
      image.onload=async()=>{try{if(image.decode)await image.decode();}catch{}resolve(image);};
      image.onerror=reject;image.src=url;
    });
  }
  function ensureModel(key){
    if(models.has(key))return Promise.resolve(models.get(key));
    if(pending.has(key))return pending.get(key);
    const job=Promise.all(Array.from({length:SHEETS},(_,i)=>loadImage(''+key+'-'+i+'.webp?v=flavors39')))
      .then(images=>{
        pending.delete(key);
        models.set(key,images);
        // Do not keep three full decoded sets in mobile memory.
        const maxModels=matchMedia("(max-width:760px)").matches ? 1 : 2;
        for(const old of models.keys())if(old!==key&&old!==panel.dataset.flavor&&models.size>maxModels)models.delete(old);
        return images;
      },e=>{pending.delete(key);throw e;});
    pending.set(key,job);
    return job;
  }
  const syncSpin=()=>{spin.textContent=auto?'Pausar giro':'Girar automaticamente';spin.setAttribute('aria-pressed',String(auto));};
  const start=()=>{if(!raf&&visible&&initialized)raf=requestAnimationFrame(frame);};
  const stop=()=>{if(raf)cancelAnimationFrame(raf);raf=0;last=0;};
  function render(force=false){
    const key=panel.dataset.flavor,model=models.get(key);
    if(!model)return false;
    const rect=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,1.5);
    if(rect.width<1||rect.height<1)return false;
    const w=Math.round(rect.width*dpr),h=Math.round(rect.height*dpr);
    const resized=canvas.width!==w||canvas.height!==h;
    if(resized){canvas.width=w;canvas.height=h;}
    const index=Math.round(wrap(angle)/TAU*COUNT)%COUNT;
    if(!force&&!resized&&prevKey===key&&prevFrame===index)return true;
    prevKey=key;prevFrame=index;
    const i=index%PER_SHEET,atlas=model[Math.floor(index/PER_SHEET)];
    ctx.clearRect(0,0,w,h);
    ctx.imageSmoothingQuality='medium';
    ctx.drawImage(atlas,(i%6)*FW,Math.floor(i/6)*FH,FW,FH,0,0,w,h);
    return true;
  }
  function frame(t){
    raf=0;
    const dt=last?Math.min(t-last,40):0;last=t;
    if(!drag){
      if(auto&&t>holdUntil)angle=wrap(angle+dt*SPEED);
      else if(!auto&&Math.abs(velocity)>.00008){
        angle=wrap(angle+velocity*dt);
        velocity*=Math.exp(-dt/170);
      } else velocity=0;
    }
    render();
    if(visible&&(auto||Math.abs(velocity)>.00008))start();
    else last=0;
  }
  function pause(){auto=false;velocity=0;syncSpin();}
  async function activate(key){
    if(!near)return;
    if(initialized&&!models.has(key))stage.classList.add('is-loading');
    try{
      await ensureModel(key);
      if(panel.dataset.flavor!==key)return;
      if(!initialized){
        initialized=true;stage.classList.add('has-viewer','is-loading');controls.hidden=false;
      }
      angle=0;velocity=0;prevFrame=-1;
      holdUntil=performance.now()+350;
      syncSpin();render(true);
      stage.classList.remove('is-loading');
      start();
    }catch(e){
      if(panel.dataset.flavor===key){stage.classList.remove('has-viewer','is-loading');controls.hidden=true;initialized=false;stop();}
      console.warn('Visualizador indisponível',e);
    }
  }
  spin.addEventListener('click',()=>{auto=!auto;velocity=0;holdUntil=0;syncSpin();last=0;start();});
  reset.addEventListener('click',()=>{pause();angle=0;render(true);});
  canvas.addEventListener('pointerdown',e=>{
    if(e.pointerType==='mouse'&&e.button!==0)return;
    if(!models.has(panel.dataset.flavor))return;
    pause();drag={id:e.pointerId,x:e.clientX,time:performance.now(),speed:0};
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const now=performance.now(),dt=Math.max(8,now-drag.time);
    const delta=(e.clientX-drag.x)*TAU/Math.max(110,canvas.clientWidth*1.05);
    angle=wrap(angle+delta);
    drag.speed=drag.speed*.25+delta/dt*.75;
    drag.x=e.clientX;drag.time=now;
    start();
  });
  function end(e){
    if(drag?.id!==e.pointerId)return;
    if(e.type==='pointerup'&&!reduced.matches&&performance.now()-drag.time<100){
      velocity=Math.max(-.012,Math.min(.012,drag.speed));
    }
    drag=null;last=0;start();
  }
  ['pointerup','pointercancel','lostpointercapture'].forEach(n=>canvas.addEventListener(n,end));
  canvas.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','Home'].includes(e.key))return;
    e.preventDefault();pause();
    angle=e.key==='Home'?0:wrap(angle+(e.key==='ArrowRight'?1:-1)*Math.PI/12);
    render(true);
  });
  panel.querySelectorAll('[data-key]').forEach(button=>button.addEventListener('click',()=>{
    angle=0;velocity=0;prevFrame=-1;holdUntil=performance.now()+350;
    canvas.setAttribute('aria-label','Embalagem Granoly '+button.textContent+'. Arraste ou use as setas para girar.');
    activate(button.dataset.key);
  }));
  if('ResizeObserver' in window)new ResizeObserver(()=>{if(initialized)render(true);}).observe(canvas);
  else addEventListener('resize',()=>render(true));
  if('IntersectionObserver' in window){
    const warm=new IntersectionObserver(([entry],observer)=>{
      if(!entry.isIntersecting)return;
      near=true;activate(panel.dataset.flavor);observer.disconnect();
    },{rootMargin:'650px 0px'});
    warm.observe(stage);
    new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      if(visible){last=0;holdUntil=performance.now()+350;start();}
      else stop();
    }).observe(stage);
  }else{near=true;visible=true;activate(panel.dataset.flavor);}
  if(reduced.addEventListener)reduced.addEventListener('change',e=>{if(e.matches)pause();});
})();
