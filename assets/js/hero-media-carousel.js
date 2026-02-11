/* HeroMedia Carousel (2 slides) – auto rotate, pause on interaction, resume after delay */
(() => {
  const root = document.querySelector('[data-carousel="heroMedia"]');
  if (!root) return;

  const slides = Array.from(root.querySelectorAll('.heroMediaCarousel__slide'));
  const dots = Array.from(root.querySelectorAll('.heroMediaCarousel__dot'));

  let idx = 0;
  let timer = null;

  // Pause state + resume debounce (so it doesn't switch right after drag ends)
  let paused = false;
  let resumeT = null;
  let baInteracting = false;

  const setPaused = (v) => {
    paused = v;
    if (v && resumeT) { clearTimeout(resumeT); resumeT = null; }
  };

  const resumeAfter = (ms = 2600) => {
    if (resumeT) clearTimeout(resumeT);
    resumeT = setTimeout(() => {
      paused = false;
      resumeT = null;
    }, ms);
  };

  const setActive = (i) => {
    idx = (i + slides.length) % slides.length;
    slides.forEach((s, k) => s.classList.toggle('is-active', k === idx));
    dots.forEach((d, k) => {
      d.classList.toggle('is-active', k === idx);
      d.setAttribute('aria-current', k === idx ? 'true' : 'false');
    });
  };

  const start = () => {
    if (timer) clearInterval(timer);
    timer = setInterval(() => {
      if (paused) return;
      setActive(idx + 1);
    }, 5000);
  };

  // Hover/touch: pause while interacting with the carousel area
  root.addEventListener('pointerenter', () => setPaused(true));
  root.addEventListener('pointerleave', () => resumeAfter(2200));

  root.addEventListener('touchstart', () => setPaused(true), { passive: true });
  root.addEventListener('touchend', () => resumeAfter(2400), { passive: true });

  // Critical: pause during BA drag; resume a few seconds after release
  root.addEventListener('pointerdown', (e) => {
    const ba = e.target.closest('.ba');
    if (ba){ baInteracting = true; setPaused(true); }
  }, { passive: true });

  window.addEventListener('pointerup', () => {
    // Resume only if BA drag interaction happened
    if(!baInteracting) return;
    baInteracting = false;
    resumeAfter(2800);
  }, { passive: true });

  // Dot navigation: manual selection pauses briefly then resumes
  dots.forEach(d => {
    d.addEventListener('click', () => {
      const i = parseInt(d.getAttribute('data-slide') || '0', 10);
      setActive(i);
      setPaused(true);
      resumeAfter(2400);
    });
  });

  setActive(0);
  start();
})();
