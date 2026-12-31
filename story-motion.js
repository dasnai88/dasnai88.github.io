/* Scroll-coupled scenery, one finite wind pass on arrival, no continuous JS loop. */
(() => {
  'use strict';
  const figure = document.querySelector('.story-visual');
  const scene = figure?.querySelector('.story-motion');
  if (!scene || !('IntersectionObserver' in window)) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width:760px)');
  let visible = false, frame = null;
  let top = 0, height = 1, windPlayed = false;
  const active = () => visible && !document.hidden && !reduced.matches;
  function reset() {
    scene.style.removeProperty('--story-pan');
    scene.style.removeProperty('--story-scale');
  }
  function draw() {
    frame = null;
    if (!active()) return;
    const t = Math.max(0, Math.min(1, (scrollY + innerHeight - top)/(innerHeight + height)));
    // Keep enough overscan on every aspect ratio, with less motion on phones.
    const max = Math.min(height * .025, mobile.matches ? 8 : 24);
    scene.style.setProperty('--story-scale', '1.065');
    scene.style.setProperty('--story-pan', ((t * 2 - 1) * max).toFixed(2) + 'px');
  }
  function schedule() {
    if (active() && frame === null) frame = requestAnimationFrame(draw);
  }
  function refresh() {
    const rect = figure.getBoundingClientRect();
    top = rect.top + scrollY;
    height = Math.max(1, rect.height);
    schedule();
  }
  function state() {
    if (active()) {
      refresh();
      if (!windPlayed) {
        windPlayed = true;
        figure.classList.add('story-motion-visible');
      }
    } else {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
      figure.classList.remove('story-motion-visible');
      if (reduced.matches) reset();
    }
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    state();
  }, {threshold:0});
  observer.observe(figure);
  window.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('resize', refresh, {passive:true});
  window.addEventListener('load', refresh, {once:true});
  document.addEventListener('visibilitychange', state);
  if (reduced.addEventListener) reduced.addEventListener('change', state);
  else reduced.addListener(state);
  if ('ResizeObserver' in window) {
    const resize = new ResizeObserver(refresh);
    resize.observe(figure);
    resize.observe(document.body);
  }
  refresh();
})();
