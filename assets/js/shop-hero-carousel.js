/*
 * Shop hero carousel (v2)
 * - Buttons (prev/next) + dots + progress
 * - RTL/LTR aware
 * - Autoplay with pause on hover/focus + prefers-reduced-motion
 * - Swipe/drag support
 */
(() => {
  const root = document.querySelector('[data-carousel="shopMedia"]');
  if (!root) return;

  const track = root.querySelector('.shopMediaCarousel__track');
  const slides = Array.from(root.querySelectorAll('.shopMediaCarousel__slide'));
  const dotsWrap = root.querySelector('.shopMediaCarousel__dots');
  const dots = Array.from(root.querySelectorAll('.shopMediaCarousel__dot'));
  const prev = root.querySelector('.shopMediaNav.prev');
  const next = root.querySelector('.shopMediaNav.next');
  const bar = root.querySelector('.shopMediaProgress__bar');

  if (!track || !slides.length) return;

  let idx = 0;
  let timer = null;
  let raf = null;
  let startedAt = 0;
  const autoplayMs = 6000;

  let reduced = false;
  try { reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch(e) {}

  const getDir = () => (document.documentElement.getAttribute('dir') || 'rtl').toLowerCase();
  const setDotA11y = () => {
    dots.forEach((d, k) => {
      const active = (k === idx);
      d.classList.toggle('is-active', active);
      d.setAttribute('aria-current', active ? 'true' : 'false');
      d.setAttribute('tabindex', active ? '0' : '-1');
      // Label (fallback)
      try{
        const l = (document.documentElement.getAttribute('lang') || 'fa').toLowerCase();
        const isEn = l.indexOf('en') === 0;
        d.setAttribute('aria-label', isEn ? (`Slide ${k+1} of ${dots.length}`) : (`اسلاید ${k+1} از ${dots.length}`));
        d.setAttribute('role','tab');
      }catch(_e){}
    });
  };

  const apply = (i) => {
    const count = slides.length;
    idx = (i + count) % count;

    const dir = getDir();
    const x = (dir === 'rtl') ? (idx * 100) : (-idx * 100);
    track.style.transform = `translateX(${x}%)`;

    slides.forEach((s, k) => s.classList.toggle('is-active', k === idx));
    setDotA11y();
    resetProgress();
  };

  const resetProgress = () => {
    if (!bar) return;
    bar.style.width = '0%';
    startedAt = performance.now();
  };

  const stop = () => {
    if (timer) { clearInterval(timer); timer = null; }
    if (raf) { cancelAnimationFrame(raf); raf = null; }
  };

  const tickProgress = () => {
    if (!bar || reduced) return;
    const now = performance.now();
    const p = Math.min(1, (now - startedAt) / autoplayMs);
    bar.style.width = `${Math.round(p * 100)}%`;
    raf = requestAnimationFrame(tickProgress);
  };

  const start = () => {
    if (reduced) return;
    stop();
    resetProgress();
    raf = requestAnimationFrame(tickProgress);
    timer = setInterval(() => apply(idx + 1), autoplayMs);
  };

  const go = (delta) => { apply(idx + delta); };

  // Controls
  if (prev) prev.addEventListener('click', () => { stop(); go(-1); start(); });
  if (next) next.addEventListener('click', () => { stop(); go(1); start(); });

  if (dotsWrap) {
    dotsWrap.addEventListener('click', (e) => {
      const b = e.target && e.target.closest ? e.target.closest('button[data-slide]') : null;
      if (!b) return;
      const n = parseInt(b.getAttribute('data-slide') || '0', 10);
      stop(); apply(n); start();
    });
  }

  // Keyboard
  root.addEventListener('keydown', (e) => {
    const k = e.key || '';
    if (k !== 'ArrowLeft' && k !== 'ArrowRight' && k !== 'Home' && k !== 'End') return;
    e.preventDefault();

    const dir = getDir();
    const leftIsPrev = (dir !== 'rtl'); // rtl reverses
    if (k === 'Home') { stop(); apply(0); start(); return; }
    if (k === 'End') { stop(); apply(slides.length - 1); start(); return; }
    if (k === 'ArrowLeft') { stop(); go(leftIsPrev ? -1 : 1); start(); }
    if (k === 'ArrowRight') { stop(); go(leftIsPrev ? 1 : -1); start(); }
  });

  // Swipe / drag
  let down = false, startX = 0, lastX = 0, pid = null;

  const onDown = (e) => {
    down = true;
    startX = e.clientX || 0;
    lastX = startX;
    pid = e.pointerId;
    try { root.setPointerCapture(pid); } catch(_e){}
    stop();
  };
  const onMove = (e) => {
    if (!down) return;
    lastX = e.clientX || lastX;
  };
  const onUp = () => {
    if (!down) return;
    down = false;

    const dx = lastX - startX;
    if (Math.abs(dx) > 42) {
      const dir = getDir();
      const swipeRightIsPrev = (dir !== 'rtl');
      go(dx > 0 ? (swipeRightIsPrev ? -1 : 1) : (swipeRightIsPrev ? 1 : -1));
    }
    try { if (pid != null) root.releasePointerCapture(pid); } catch(_e){}
    pid = null;
    start();
  };

  root.addEventListener('pointerdown', onDown, { passive: true });
  root.addEventListener('pointermove', onMove, { passive: true });
  root.addEventListener('pointerup', onUp, { passive: true });
  root.addEventListener('pointercancel', onUp, { passive: true });

  // Pause on hover/focus
  root.addEventListener('mouseenter', stop);
  root.addEventListener('mouseleave', start);
  root.addEventListener('focusin', stop);
  root.addEventListener('focusout', start);

  // Init
  apply(0);
  start();
})();