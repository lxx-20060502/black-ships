(() => {
  const art = document.querySelector('.sources-art');
  const opening = document.querySelector('.sources-opening');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;
  function update() {
    frame = 0;
    const progress = Math.max(0, Math.min(1, window.scrollY / Math.max(1, opening.offsetHeight)));
    art.style.setProperty('--sources-blur', `${motion.matches ? 0 : 20 * progress}px`);
    art.style.setProperty('--sources-brightness', String(1 - .65 * progress));
  }
  function schedule() { if (!frame) frame = requestAnimationFrame(update); }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('pageshow', schedule);
  motion.addEventListener('change', schedule);
  update();
  if (!art.complete) art.style.opacity = '0';
  function enter() { art.classList.add('is-entering'); art.style.opacity = ''; }
  if (art.complete && art.naturalWidth) enter();
  else if (!art.complete) {
    art.addEventListener('load', enter, { once: true });
    art.addEventListener('error', () => { art.style.opacity = ''; }, { once: true });
  }
})();
