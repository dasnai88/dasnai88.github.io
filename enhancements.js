/**
 * SNOWDC progressive enhancement layer, no dependencies/tracking.
 * Works with existing .top .nav > nav; optional [data-sn-reveal] and [data-sn-copy].
 * The page remains readable and navigable if JS is unavailable.
 */
(() => {
  'use strict';
  const header = document.querySelector('.top');
  const nav = header?.querySelector('.nav > nav');
  const layout = nav?.parentElement;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 760px)');

  // Native disclosure menu; no focus trap because it is not a dialog.
  if (nav && layout) {
    nav.id ||= 'sn-primary-nav';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'sn-menu';
    button.setAttribute('aria-controls', nav.id);
    button.setAttribute('aria-expanded', 'false');
    button.innerHTML = '<span class="sn-menu-icon" aria-hidden="true"><i></i><i></i></span><span class="sn-menu-label">Меню</span>';
    layout.insertBefore(button, nav);
    const setOpen = (open, focus = false) => {
      button.setAttribute('aria-expanded', String(open));
      layout.classList.toggle('sn-menu-open', open);
      if (focus) button.focus();
    };
    button.addEventListener('click', () => setOpen(button.getAttribute('aria-expanded') !== 'true'));
    nav.addEventListener('click', e => {
      const anchor = e.target.closest('a[href^="#"]');
      if (!anchor || !mobile.matches) return;
      setOpen(false);
      // Focus the destination so keyboard users do not return to a hidden nav.
      const target = document.getElementById(anchor.hash.slice(1));
      if (target) {
        const heading = target.querySelector('h1,h2,h3') || target;
        if (!heading.hasAttribute('tabindex')) heading.tabIndex = -1;
        heading.focus({preventScroll:true});
      }
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && button.getAttribute('aria-expanded') === 'true') setOpen(false, true);
    });
    document.addEventListener('pointerdown', e => {
      if (button.getAttribute('aria-expanded') === 'true' && !layout.contains(e.target)) setOpen(false);
    }, {passive:true});
    const resetMenu = () => setOpen(false);
    if (mobile.addEventListener) mobile.addEventListener('change', resetMenu);
    else mobile.addListener(resetMenu);
    layout.classList.add('sn-nav-ready');
  }

  // Scroll progress + active section. Uses a single rAF, caches section geometry.
  const progress = document.createElement('div');
  progress.className = 'sn-scroll-progress';
  progress.setAttribute('aria-hidden', 'true');
  progress.append(document.createElement('span'));
  document.body.prepend(progress);
  const links = Array.from(nav?.querySelectorAll('a[href^="#"]') || []);
  const sections = links.map(link => ({
    link,
    section: document.getElementById(link.hash.slice(1))
  })).filter(item => item.section);
  let frame = 0;
  let previousActive = null;
  let yPositions = [];
  let maxScroll = 0;
  function refreshGeometry() {
    maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    yPositions = sections.map(({section}) => section.getBoundingClientRect().top + scrollY);
    schedule();
  }
  function update() {
    frame = 0;
    const y = Math.max(0, scrollY);
    progress.firstElementChild.style.transform = 'scaleX(' + (maxScroll ? Math.min(1, y / maxScroll) : 0) + ')';
    const threshold = y + Math.max(100, innerHeight * 0.26);
    let active = null;
    for (let i=0; i<sections.length; i++) {
      if (threshold >= yPositions[i]) active = sections[i].link;
    }
    if (maxScroll && y >= maxScroll-8 && sections.length) active = sections[sections.length-1].link;
    if (active !== previousActive) {
      previousActive?.removeAttribute('aria-current');
      active?.setAttribute('aria-current', 'location');
      previousActive = active;
    }
  }
  function schedule() { if (!frame) frame = requestAnimationFrame(update); }
  window.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('resize', refreshGeometry, {passive:true});
  window.addEventListener('load', refreshGeometry, {once:true});
  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(refreshGeometry);
    ro.observe(document.body);
  }
  refreshGeometry();

  // Reveal effects only where useful. No visibility:hidden/opacity:0 state:
  // keyboard focus, reduced motion and failures never hide content.
  if ('IntersectionObserver' in window && !motion.matches) {
    const targets = document.querySelectorAll(
      '[data-sn-reveal], .section-head, .sport-card, .timeline > article, .media-stats, .social-row, .collab-text, .formats'
    );
    const io = new IntersectionObserver(entries => {
      for (const {target, isIntersecting} of entries) {
        if (!isIntersecting) continue;
        // Never animate the first already-visible screen; animate arriving sections.
        if (target.getBoundingClientRect().top > 0) target.classList.add('sn-revealed');
        io.unobserve(target);
      }
    }, {rootMargin:'0px 0px -32px 0px',threshold:0});
    targets.forEach(target => {
      if (target.closest('.hero')) return;
      if (target.getBoundingClientRect().top > innerHeight - 8) io.observe(target);
    });
    if (motion.addEventListener) {
      motion.addEventListener('change', e => { if (e.matches) io.disconnect(); });
    }
  }

  // Optional [data-sn-copy="..."] button/link, injected status is screen-reader readable.
  for (const trigger of document.querySelectorAll('[data-sn-copy]')) {
    if (!navigator.clipboard || !window.isSecureContext) continue;
    const status = document.createElement('span');
    status.className = 'sn-copy-status';
    status.setAttribute('role','status');
    status.setAttribute('aria-live','polite');
    trigger.insertAdjacentElement('afterend',status);
    let timer;
    trigger.addEventListener('click', async e => {
      e.preventDefault();
      clearTimeout(timer);
      try {
        await navigator.clipboard.writeText(trigger.dataset.snCopy);
        status.textContent = 'Скопировано';
      } catch {
        status.textContent = 'Не удалось скопировать. Используйте кнопку «Написать Ильшату».';
      }
      timer = setTimeout(() => {status.textContent = '';}, 4200);
    });
  }
})();
