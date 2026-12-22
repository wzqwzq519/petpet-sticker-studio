(function(){
 const M=window.PetCover;
 let active=null;
 function dispose(){
  const p=active;
  if(!p)return;
  p.dead=true;p.attempt++;p.music.pause();
  p.music.onended=p.music.onerror=null;
  p.root.classList.remove('needs-tap','scoring');
  p.surface.removeEventListener('click',p.tap);
  cancelAnimationFrame(p.frame);clearTimeout(p.timer);
  document.removeEventListener('visibilitychange',p.visibility);
  window.removeEventListener('pagehide',p.hide);
  window.removeEventListener('pageshow',p.visibility);
  active=null;
 }
 function mount(){
  dispose();
  const root=document.querySelector('.cover-motion'),canvas=root?.querySelector('canvas');
  if(!canvas)return;
  const entries=root.querySelectorAll('[data-mode]'),music=root.querySelector('audio');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const p=active={root,surface:root.parentElement||root,dead:false,frame:0,start:0,press:null,last:0,ready:false,music,attempt:0,hiddenAt:null};
  const audible=()=>window.PetSound?.enabled()??true;
  const elapsed=()=>Math.max(0,performance.now()-p.start);
  music.volume=.78;
  function stopScore(){
   p.attempt++;
   root.classList.remove('scoring');
   music.pause();
  }
  function markBlocked(blocked){
   root.classList[blocked?'add':'remove']('needs-tap');
   const button=p.surface.querySelector?.('.sound');
   if(!button)return;
   button.setAttribute('aria-label',blocked?'播放封面配乐':audible()?'关闭音效':'开启音效');
   button.setAttribute('aria-pressed',String(!blocked&&audible()));
  }
  function score(ms=0){
   stopScore();
   markBlocked(false);
   if(!audible()||document.hidden||ms>=M.END||!p.draw||p.press)return;
   const id=p.attempt;
   const blocked=error=>{
    if(p.dead||id!==p.attempt||p.press)return;
    // A network or decoding failure should not prompt for user activation.
    if(error?.name==='NotAllowedError')markBlocked(true);
   };
   try{
    music.currentTime=ms/1000;
    Promise.resolve(music.play()).then(()=>{
     if(p.dead||id!==p.attempt)return;
     const time=elapsed();
     if(time>=M.END){stopScore();return}
     if(Math.abs(music.currentTime*1000-time)>160)music.currentTime=time/1000;
     root.classList.add('scoring');
    }).catch(blocked);
   }catch(error){blocked(error)}
  }
  music.onended=()=>root.classList.remove('scoring');
  music.onerror=()=>{p.attempt++;root.classList.remove('scoring');markBlocked(false)};
  function start(){
   if(p.dead||!p.draw||p.press)return;
   p.start=performance.now();p.last=0;p.ready=false;
   entries.forEach(b=>b.disabled=!reduced);
   root.classList.remove('ready');
   cancelAnimationFrame(p.frame);p.frame=requestAnimationFrame(p.draw);
   score();
  }
  // Call play() within the gesture. Keep the animation running unless it has ended.
  function join(){
   const ms=elapsed();
   if(ms>=M.END)start();
   else score(ms);
  }
  p.unlockIfBlocked=()=>{
   if(!root.classList.contains('needs-tap')||!audible()||document.hidden||p.dead||!p.draw||p.press)return false;
   join();
   return true;
  };
  p.tap=e=>{
   if(!e.target.closest('button,a,input,select,textarea,[role="button"]'))p.unlockIfBlocked();
  };
  p.surface.addEventListener('click',p.tap);
  p.updateSound=()=>{
   if(!audible()){stopScore();markBlocked(false)}
   else if(p.draw&&!document.hidden&&!p.press)join();
  };
  p.hide=()=>{
   if(p.hiddenAt===null)p.hiddenAt=performance.now();
   stopScore();cancelAnimationFrame(p.frame)
  };
  p.visibility=()=>{
   if(document.hidden){p.hide();return}
   if(p.hiddenAt===null)return;
   if(p.draw){
    p.start+=performance.now()-p.hiddenAt;
    if(!root.classList.contains('needs-tap'))score(elapsed());
    cancelAnimationFrame(p.frame);p.frame=requestAnimationFrame(p.draw);
   }
   p.hiddenAt=null;
  };
  document.addEventListener('visibilitychange',p.visibility);
  window.addEventListener('pagehide',p.hide);
  window.addEventListener('pageshow',p.visibility);
  const load=src=>new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=src});
  Promise.all([load('../miniprogram/assets/cover.png?v=18'),load('../miniprogram/cover-art/assets/cover-room.png?v=18'),load('../miniprogram/assets/entry-static.png?v=6')]).then(([source,plate,entry])=>{
   if(p.dead)return;
   const ctx=canvas.getContext('2d'),ratio=Math.min(devicePixelRatio||1,2);
   canvas.width=Math.round(root.clientWidth*ratio);canvas.height=Math.round(canvas.width*M.H/M.W);
   root.classList.add('loaded');
   p.draw=now=>{
    if(p.dead||document.hidden)return;
    if(now-p.last>30){
     p.last=now;
     const result=M.draw(ctx,canvas.width,canvas.height,source,plate,now-p.start,{reduced,entry,press:p.press?{mode:p.press.mode,elapsed:now-p.press.time}:null});
     if(result.ready&&!p.ready){
      p.ready=true;entries.forEach(b=>b.disabled=false);root.classList.add('ready')
     }
     if(reduced&&!p.press)return;
    }
    p.frame=requestAnimationFrame(p.draw)
   };
   start();
   if(document.hidden)p.hiddenAt=p.start;
  }).catch(()=>{
   if(p.dead)return;
   root.classList.add('fallback','ready');p.ready=true;
   entries.forEach(b=>b.disabled=false)
  });
 }
 function press(mode,done){
  const p=active;if(!p||!p.ready||p.press)return;
  p.press={mode,time:performance.now()};
  if(p.draw){cancelAnimationFrame(p.frame);p.frame=requestAnimationFrame(p.draw)}
  p.timer=setTimeout(()=>{if(!p.dead)done()},230)
 }
 window.PetCoverPlayer={mount,dispose,press,updateSound:()=>active?.updateSound(),unlockIfBlocked:()=>active?.unlockIfBlocked()??false};
})();
