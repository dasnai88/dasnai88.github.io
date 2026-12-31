(() => {
  'use strict';
  const model = document.querySelector('#nitro-hero-model');
  const wrap = model?.closest('.board-motion');
  if (!model || !wrap) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let requested = false;
  function preloadFrames() {
    if (window.NitroOrbitFrames) return;
    const frames = [null];
    for (let i=1;i<=9;i++) {
      const image = new Image();
      image.onload = () => window.dispatchEvent(new Event('sn-nitro-loaded'));
      image.src = `nitro-orbit-${String(i).padStart(2,'0')}.webp`;
      frames.push(image);
    }
    window.NitroOrbitFrames = frames;
  }
  function canRender3D() {
    try {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return false;
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return true;
    } catch {return false;}
  }
  async function load() {
    if (requested) return;
    requested = true;
    // These are actual images of the same mesh at different camera angles.
    // They keep the orbit working while the GLB loads or without WebGL.
    preloadFrames();
    if (!canRender3D()) return;
    try {
      self.ModelViewerElement = {dracoDecoderLocation: new URL('./', document.baseURI).href};
      model.addEventListener('load', () => {
        if (!reduced.matches) wrap.classList.add('model-ready');
        model.dataset.ready = 'true';
        window.dispatchEvent(new Event('sn-nitro-loaded'));
      }, {once:true});
      model.addEventListener('error', () => {
        wrap.classList.remove('model-ready');
        delete model.dataset.ready;
        window.dispatchEvent(new Event('sn-nitro-loaded'));
      });
      await import('./model-viewer.min.js');
      model.setAttribute('src', model.dataset.src);
    } catch (e) {
      wrap.classList.remove('model-ready');
    }
  }
  const start = () => { if (!reduced.matches) load(); };
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting && !reduced.matches) {start(); io.disconnect();}
    }, {rootMargin:'120px'});
    io.observe(wrap);
  } else start();
  const pref = () => {
    if (reduced.matches) wrap.classList.remove('model-ready');
    else if (model.dataset.ready) wrap.classList.add('model-ready');
    else start();
  };
  if (reduced.addEventListener) reduced.addEventListener('change', pref);
  else reduced.addListener(pref);
})();
