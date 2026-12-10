(() => {
  const images = [...document.querySelectorAll('.gallery-two-epilogue .epilogue-image')];
  if (!images.length) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;
  function update() {
    frame = 0;
    const viewport = window.innerHeight;
    const menu = document.querySelector('.site-header').offsetHeight;
    for (const image of images) {
      const rect = image.getBoundingClientRect();
      // Reach full light once roughly 75% of the visible image has entered.
      // This works for tall images and short images, including the last one.
      const travel = Math.max(1, .75 * Math.min(rect.height, viewport - menu));
      const p = Math.max(0, Math.min(1, (viewport - rect.top) / travel));
      const light = motion.matches ? 1 : p * p * (3 - 2 * p);
      image.style.setProperty('--epilogue-light', String(light));
    }
  }
  function schedule() { if (!frame) frame = requestAnimationFrame(update); }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('pageshow', schedule);
  motion.addEventListener('change', schedule);
  update();
})();
