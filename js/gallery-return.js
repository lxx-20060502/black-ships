/* Round 32: render the real home layout inside the current document.
   No iframe, fetch, cross-file origin checks or readiness messages are needed.
   Preview markup is generated from index.html; keep it in sync with home edits. */
(() => {
  const link = document.querySelector('[data-gallery-return]');
  if (!link) return;
  const destination = new URL(link.href);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const layer = document.createElement('div');
  layer.className = 'gallery-return-wipe';
  layer.setAttribute('aria-hidden', 'true');
  layer.inert = true;
  layer.innerHTML = "<div class=\"gallery-return-scroll\"><section class=\"home-content\" data-preview-id=\"gallery\">\n      <section class=\"chapter-intro\" aria-label=\"Eve of Change — Under the Rule of Sakoku\">\n        <div class=\"chapter-image-crop\">\n          <img class=\"chapter-image\" src=\"assets/eve-of-change.webp\" alt=\"Eve of Change — Under the Rule of Sakoku, with three Japanese prints framed by wave patterns\" width=\"2048\" height=\"898\" loading=\"eager\">\n        </div>\n        <p class=\"chapter-description\">Long before the Black Ships appeared on Japan’s shores, the Tokugawa shogunate had established a distinctive political and social order under the policy of national seclusion. Despite restrictions on foreign contact, knowledge of foreign lands continued to circulate. Through historical documents and visual records, this gallery examines the foundations of a society approaching a turning point in its history. <a class=\"chapter-link\" href=\"eve-of-change.html\">Click here to visit.</a></p>\n      </section>\n      <section data-preview-id=\"gallery-two\" class=\"chapter-intro chapter-intro--second\" aria-label=\"End of an Era — Diplomacy Under Unequal Power\">\n        <img class=\"chapter-image\" src=\"assets/end-of-an-era.webp\" alt=\"End of an Era — Diplomacy Under Unequal Power, with three historical illustrations framed by wave patterns\" width=\"2048\" height=\"859\" loading=\"eager\">\n        <p class=\"chapter-description\">In the summer of 1853, the arrival of Commodore Perry’s fleet confronted the Tokugawa shogunate with a profound diplomatic challenge. Against a backdrop of unequal power, Japan and the United States sought to assert their interests and represent their respective civilizations. Through diplomatic documents, historical images and cultural exchanges, this gallery traces the complex encounter that shaped the opening of Japan. <a class=\"chapter-link\" href=\"end-of-an-era.html\">Click here to visit.</a></p>\n      </section>\n      <section data-preview-id=\"gallery-three\" class=\"chapter-intro chapter-intro--third\" aria-label=\"Visions of Two Civilizations — Depicting a Historical Encounter Between Japan and America\">\n        <img class=\"chapter-image\" src=\"assets/visions-of-two-civilizations.webp\" alt=\"Visions of Two Civilizations — Depicting a Historical Encounter Between Japan and America, with four historical portrait details framed by wave patterns\" width=\"2048\" height=\"772\" loading=\"eager\">\n        <p class=\"chapter-description\">The encounter between Japan and the United States left behind a remarkable visual record. Through their own artistic traditions and cultural experiences, Japanese and American artists depicted the same historical events in distinct ways. By bringing these works into dialogue, this gallery explores how artistic expression shaped the perception of unfamiliar cultures and how images preserve the perspectives of those who witnessed history. <a class=\"chapter-link\" href=\"visions-of-two-civilizations.html\">Click here to visit.</a></p>\n      </section>\n    </section>\n    <section class=\"home-about\" data-preview-id=\"about-us\" aria-label=\"About our group and our project information\">\n      <div class=\"about-stage\">\n        <div class=\"about-panels\">\n          <img class=\"about-panel\" src=\"assets/about-panel-1.webp\" width=\"644\" height=\"1948\" alt=\"About our group and project information\" loading=\"eager\">\n          <img class=\"about-panel\" src=\"assets/about-panel-2.webp\" width=\"906\" height=\"1948\" alt=\"Exhibition purpose and audience\" loading=\"eager\">\n          <img class=\"about-panel\" src=\"assets/about-panel-3.webp\" width=\"902\" height=\"1948\" alt=\"Historical artwork of a ship among waves\" loading=\"eager\">\n          <img class=\"about-panel\" src=\"assets/about-panel-4.webp\" width=\"1006\" height=\"1948\" alt=\"Project group and acknowledgements\" loading=\"eager\">\n        </div>\n      </div>\n    </section></div><header class=\"site-header\">\n    <nav class=\"site-nav\" aria-label=\"Main navigation\">\n      <a class=\"nav-link\" href=\"#home\">HOME</a>\n      <a class=\"nav-link\" href=\"#gallery\" aria-current=\"location\">GALLERY</a>\n      <a class=\"nav-link\" href=\"#about-us\">ABOUT US</a>\n      <a class=\"nav-link\" href=\"sources.html\">SOURCES</a>\n    </nav>\n  </header>";
  // Preload and decode the homepage artwork while the visitor reads the gallery.
  // No network or decode promise gates the start of the wipe.
  document.body.append(layer);
  const scroller = layer.querySelector('.gallery-return-scroll');
  const target = layer.querySelector(`[data-preview-id="${destination.hash.slice(1)}"]`);
  if (!target) { layer.remove(); return; }
  layer.querySelectorAll('img').forEach(img => {
    if (typeof img.decode === 'function') img.decode().catch(() => {});
  });
  let busy = false;
  let navigating = false;
  let finishTimer = 0;
  let animationFrame = 0;
  function alignPreview() {
    const current = scroller.scrollTop;
    const viewportTop = scroller.getBoundingClientRect().top;
    let top = target.getBoundingClientRect().top - viewportTop + current;
    if (destination.hash !== '#gallery') {
      const bottom = target.querySelector('.chapter-link').getBoundingClientRect().bottom - viewportTop + current;
      const header = layer.querySelector('.site-header').offsetHeight;
      top = Math.max(top - header, bottom - scroller.clientHeight + 24);
    }
    scroller.scrollTop = top;
  }
  function reset() {
    clearTimeout(finishTimer);
    cancelAnimationFrame(animationFrame);
    layer.classList.remove('is-revealing', 'is-active');
    busy = false; navigating = false;
  }
  function navigate() {
    if (navigating || !busy) return;
    navigating = true;
    clearTimeout(finishTimer);
    location.assign(destination.href);
  }
  link.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || reduced.matches) return;
    event.preventDefault();
    if (busy) return;
    busy = true;
    alignPreview();
    layer.classList.add('is-active');
    // Commit the fully clipped starting state, then begin at the next frame.
    layer.getBoundingClientRect();
    animationFrame = requestAnimationFrame(() => {
      layer.classList.add('is-revealing');
      // Safety fallback only for a missing transitionend, not a load timeout.
      finishTimer = setTimeout(navigate, 780);
    });
  });
  layer.addEventListener('transitionend', event => {
    if (event.target === layer && (event.propertyName === 'clip-path' || event.propertyName === '-webkit-clip-path')) navigate();
  });
  // Freeze input during the short transition, including on the still-visible side.
  const blockScroll = event => { if (busy) event.preventDefault(); };
  window.addEventListener('wheel', blockScroll, { passive: false });
  window.addEventListener('touchmove', blockScroll, { passive: false });
  window.addEventListener('keydown', event => {
    if (busy && ['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(event.key)) event.preventDefault();
  });
  window.addEventListener('resize', () => { if (busy) alignPreview(); });
  window.addEventListener('pageshow', event => { if (event.persisted) reset(); });
})();
