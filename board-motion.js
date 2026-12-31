/** Scroll-responsive snowboard: one frame only per scroll event, no polling.
 * Motion is stopped while the hero is outside the viewport or tab is hidden.
 * Hover/click/keyboard/native scrolling are unaffected.
 */
(() => {
  'use strict';
  const scene = document.querySelector('.hero .hero-scene');
  const hero = scene?.closest('.hero');
  if (!hero || !scene) return;
  const board = scene.querySelector('.board-motion');
  const model = board?.querySelector('#nitro-hero-model');
  const poster = board?.querySelector('.hero-board');
  const initialPoster = poster?.getAttribute('src');
  if (!board) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width:760px)');
  const header = document.querySelector('.top');
  const toggle = hero.querySelector('.motion-toggle');
  let userPaused = false;
  let visible = false;
  let frame = null;
  let origin = 0;
  let distance = 1;
  let heroTop = 0;
  let heroBottom = 0;
  const hasIO = 'IntersectionObserver' in window;
  function motionAllowed(){return visible && !document.hidden && !reduce.matches && !userPaused;}
  function setIdle(){scene.classList.toggle('sn-board-in-view', motionAllowed());}
  function clearMotion(){
    board.style.removeProperty('--board-scroll-x');
    board.style.removeProperty('--board-scroll-y');
    board.style.removeProperty('--board-scroll-r');
    if (model) model.setAttribute('camera-orbit', '-32deg 47deg 108%');
    if (poster && initialPoster) poster.setAttribute('src',initialPoster);
  }
  function stop(){
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    setIdle();
    if (reduce.matches) clearMotion();
  }
  function render(){
    frame = null;
    if (!motionAllowed()) return;
    const raw = Math.max(0, Math.min(1, (window.scrollY-origin)/distance));
    // Linear progress with light, monotonic easing. Diagonal maximum:
    // Desktop -58px x + 70px y = 91px. Mobile -12px + 17px = 21px.
    const p = raw*(1.12-.12*raw);
    const dx = (mobile.matches ? -12 : -58)*p;
    const dy = (mobile.matches ? 17 : 70)*p;
    const r = (mobile.matches ? 1 : 2.4)*p;
    board.style.setProperty('--board-scroll-x',dx.toFixed(2)+'px');
    board.style.setProperty('--board-scroll-y',dy.toFixed(2)+'px');
    board.style.setProperty('--board-scroll-r',r.toFixed(3)+'deg');
    if (model?.dataset.ready) model.setAttribute('camera-orbit', `${(-32+48*p).toFixed(2)}deg ${(47+8*p).toFixed(2)}deg 108%`);
    else if (poster && initialPoster) {
      const index=Math.round(9*p), frameImage=window.NitroOrbitFrames?.[index];
      const target=index===0?initialPoster:frameImage?.complete&&frameImage.naturalWidth?frameImage.src:null;
      if (target && poster.getAttribute('src')!==target) poster.setAttribute('src',target);
    }
  }
  function schedule(){
    if (motionAllowed() && frame === null) frame=requestAnimationFrame(render);
  }
  function updateVisibility(){
    setIdle();
    if (motionAllowed()) schedule();
    else stop();
  }
  function fallbackVisibility(){
    if (!hasIO) visible=heroBottom>scrollY && heroTop<scrollY+innerHeight;
  }
  function refreshGeometry(){
    const rect=hero.getBoundingClientRect();
    heroTop=rect.top+window.scrollY;
    heroBottom=rect.bottom+window.scrollY;
    const headerHeight=header?.getBoundingClientRect().height||0;
    origin=Math.max(0,heroTop-headerHeight);
    distance=Math.max(1,rect.height*.87);
    fallbackVisibility();
    updateVisibility();
  }
  function onScroll(){
    if (!hasIO) {
      const was=visible;
      fallbackVisibility();
      if (visible!==was) updateVisibility();
    }
    schedule();
  }
  function onPreferenceChange(){
    if(toggle) toggle.hidden=reduce.matches;
    updateVisibility();
    if(!reduce.matches) refreshGeometry();
  }
  function listenMql(query,fn){
    if (query.addEventListener) query.addEventListener('change',fn);
    else query.addListener(fn);
  }
  if (toggle) {
    toggle.hidden = reduce.matches;
    toggle.addEventListener('click', () => {
      userPaused = !userPaused;
      toggle.setAttribute('aria-pressed', String(userPaused));
      toggle.textContent = userPaused ? 'Включить анимацию' : 'Пауза анимации';
      updateVisibility();
    });
  }
  if (hasIO){
    const observer = new IntersectionObserver(([entry])=>{
      visible=Boolean(entry?.isIntersecting);
      updateVisibility();
    },{root:null,threshold:0});
    observer.observe(hero);
  }
  window.addEventListener('scroll',onScroll,{passive:true});
  window.addEventListener('sn-nitro-loaded',schedule);
  window.addEventListener('resize',refreshGeometry,{passive:true});
  window.addEventListener('load',refreshGeometry,{once:true});
  document.addEventListener('visibilitychange',updateVisibility);
  listenMql(reduce,onPreferenceChange);
  listenMql(mobile,refreshGeometry);
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(refreshGeometry);
    observer.observe(hero);
    if(header) observer.observe(header);
  }
  refreshGeometry();
})();
