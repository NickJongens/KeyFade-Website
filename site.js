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

// Start playback directly on a tap, including on devices that defer preloading.
function setupWalkthrough(){
  const art=$('walkthrough'),video=$('tour'),watch=$('watch'),toggle=$('toggle');
  const cover=art.querySelector('.cover'),movie=art.querySelector('.movie');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const source=['./walkthrough.mp4?v=4','./walkthrough.webm?v=4'];
  let format=0,shown=false,manual=false,paused=false,loading=false,failed=false;
  let visible=true,full=false,timer,timeout,attempt=0;
  video.muted=true;
  $('openMovie').hidden=true;
  watch.hidden=false;

  function stop(){
    ++attempt;
    clearTimeout(timeout);
    loading=false;
    video.pause();
    watch.textContent='Play walkthrough';
  }
  function fallback(){
    stop();
    if(format+1<source.length){
      format++;
      video.removeAttribute('src');
      if(visible&&!document.hidden&&!paused)play();
      return;
    }
    failed=true;
    art.classList.remove('show-tour');
    cover.inert=false;
    movie.inert=true;
    watch.hidden=true;
    $('openMovie').hidden=false;
  }
  function play(){
    if(failed||loading||!video.paused)return;
    const current=++attempt;
    loading=true;
    watch.textContent='Loading…';
    if(!video.hasAttribute('src'))video.src=source[format];
    timeout=setTimeout(fallback,12000);
    video.play().then(()=>{
      if(current!==attempt)return;
      clearTimeout(timeout);
      loading=false;
      if(!shown){
        shown=true;
        cover.inert=true;
        movie.inert=false;
        art.classList.add('show-tour');
        if(manual)toggle.focus({preventScroll:true});
      }
    }).catch(error=>{
      if(current!==attempt)return;
      if(error.name==='NotAllowedError'||error.name==='AbortError'){
        paused=true;
        stop();
      }else fallback();
    });
  }
  function sync(){
    clearTimeout(timer);
    if(!visible||document.hidden||(!shown&&!manual&&!full)){
      stop();
    }else if(!paused){
      if(shown||manual)play();
      else if(full&&!reduced.matches)timer=setTimeout(play,1250);
    }
  }
  video.addEventListener('play',()=>toggle.textContent='Pause');
  video.addEventListener('pause',()=>toggle.textContent='Play');
  video.addEventListener('error',()=>{if(shown&&!loading&&!failed)fallback()});
  video.addEventListener('timeupdate',()=>{
    $('elapsed').value=video.duration?video.currentTime/video.duration:0;
  });
  watch.onclick=()=>{
    clearTimeout(timer);
    manual=true;
    paused=false;
    if(loading)stop();
    play();
  };
  toggle.onclick=()=>{
    paused=!video.paused;
    if(paused)stop();else play();
  };
  $('restart').onclick=()=>{paused=false;video.currentTime=0;play()};
  if('IntersectionObserver' in window){
    new IntersectionObserver(entries=>{
      const entry=entries[entries.length-1];
      visible=entry.isIntersecting;
      // Allow for fractional CSS pixels at the edge of a mobile viewport.
      full=entry.intersectionRatio>=0.999;
      sync();
    },{threshold:[0,0.999]}).observe(art);
  }
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',()=>{
    if(reduced.matches){paused=true;stop()}
    sync();
  });
}
setupWalkthrough();
