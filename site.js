const $=id=>document.getElementById(id), modal=$('dialog'), content=$('content');
function menu(open){
  $('nav').classList.toggle('open',open);
  $('menu').setAttribute('aria-expanded',String(open));
}
$('menu').onclick=()=>menu(!$('nav').classList.contains('open'));
$('nav').onclick=()=>menu(false);
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});
$('close').onclick=()=>modal.close();
modal.onclose=()=>content.replaceChildren();
$('privacy').onclick=()=>{
  menu(false);
  content.replaceChildren($('policy').content.cloneNode(true));
  modal.showModal();
};

const scenarios=document.querySelectorAll('[data-case]');
for(const button of scenarios)button.onclick=()=>{
  for(const option of scenarios){
    option.setAttribute('aria-pressed',String(option===button));
    $(option.getAttribute('aria-controls')).hidden=option!==button;
  }
};

// Keep the poster until it has been fully in view and the first frame is ready.
function setupWalkthrough(){
  const art=$('walkthrough'),video=$('tour'),watch=$('watch'),toggle=$('toggle');
  const cover=art.querySelector('.cover'),movie=art.querySelector('.movie');
  const poster=cover.querySelector("img");
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let visible=false,full=false,started=false,turned=false,manual=false,paused=false,timer;
  const play=()=>video.play().catch(error=>{
    if(error.name!=='AbortError')paused=true;
  });
  function reveal(){
    if(started||(!manual&&(!full||document.hidden||reduced.matches)))return;
    started=true;
    cover.inert=true;
    movie.inert=false;
    art.classList.add('show-tour');
    if(manual)toggle.focus({preventScroll:true});
    // Ignore hover transitions on the key. Wait only for the card itself.
    const turn=art.querySelector('.turn');
    const ready=()=>{
      turned=true;
      if(visible&&!document.hidden&&!paused)play();
    };
    if(reduced.matches||!turn.getAnimations)ready();
    else Promise.allSettled(turn.getAnimations().map(a=>a.finished)).then(ready);
  }
  function load(){
    if(!video.hasAttribute('src')){
      video.preload='auto';
      video.src='./walkthrough.mp4';
    }
    if(video.readyState>=2)reveal();
    else video.addEventListener('loadeddata',reveal,{once:true});
  }
  function sync(){
    clearTimeout(timer);
    if(started){
      if(!visible||document.hidden)video.pause();
      else if(turned&&!paused)play();
    }else if(full&&poster.complete&&!document.hidden&&!reduced.matches){
      timer=setTimeout(load,1250);
    }
  }
  video.addEventListener('play',()=>toggle.textContent='Pause');
  video.addEventListener('pause',()=>toggle.textContent='Play');
  video.addEventListener('timeupdate',()=>{
    $('elapsed').value=video.duration?video.currentTime/video.duration:0;
  });
  video.addEventListener('error',()=>{
    art.classList.remove('show-tour');
    cover.inert=false;movie.inert=true;
    watch.hidden=true;
    started=true;paused=true;
  });
  watch.hidden=false;
  watch.onclick=()=>{manual=true;visible=true;clearTimeout(timer);load()};
  toggle.onclick=()=>{
    paused=!video.paused;
    if(paused)video.pause();else play();
  };
  $('restart').onclick=()=>{paused=false;video.currentTime=0;play()};
  if(!('IntersectionObserver' in window))return;
  new IntersectionObserver(([entry])=>{
    visible=entry.intersectionRatio>0;
    full=entry.intersectionRatio>=1;
    sync();
  },{threshold:[0,1]}).observe(art);
  poster.addEventListener('load',sync);
  poster.addEventListener('error',sync);
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',()=>{
    if(reduced.matches&&started){paused=true;video.pause()}
    sync();
  });
}
setupWalkthrough();
