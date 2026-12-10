(() => {
  const opening = document.querySelector('.gallery-opening');
  if (!opening) return;
  const scene = opening.querySelector('.gallery-opening-scene');
  const panels = [...opening.querySelectorAll('.gallery-panel')].map(el => ({
    el, image: el.querySelector('.gallery-panel-image'),
    copy: el.querySelector('.gallery-panel-copy'), text: el.querySelector('.gallery-reveal-text')
  }));
  const [first] = panels;
  const coda = [...opening.querySelectorAll('.gallery-coda-panel')].map(el => ({
    el, image: el.querySelector('.gallery-coda-image'), link: el.querySelector('.gallery-coda-link')
  }));
  const conclusion = opening.querySelector('.gallery-conclusion');
  const lines = conclusion ? [...conclusion.querySelectorAll('.conclusion-line')] : [];
  const doors = conclusion?.querySelector('.conclusion-doors');
  const leftDoor = conclusion?.querySelector('.conclusion-door--left');
  const rightDoor = conclusion?.querySelector('.conclusion-door--right');
  let doorHeight = 0, navHeight = 0;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = n => Math.max(0, Math.min(1, n));
  let frame = 0, h = 1;
  // Scroll distances in viewport heights, not elapsed time. Every completed
  // scene gets a dwell phase; during it ALL visual parameters stay constant.
  // Extend this ordered list for future scenes, retaining a dwell after each
  // fully revealed artwork or reading state. No scroll snapping or timers.
  const HOLD_READING = .90;
  const HOLD_ARTWORK = HOLD_READING;
  const REVEAL_DISTANCE = .55;
  const COVER_DISTANCE = .72;
  const FIT_DISTANCE = .28;
  const PREFERRED_ART_SCALE = .75;
  const smoothstep = p => p * p * (3 - 2 * p);
  let end = 0;
  function addPhase(length) {
    const phase = {start: end, length, end: end + length};
    end = phase.end;
    return phase;
  }
  // Each additional panel receives the same arrival, artwork hold, reveal
  // and reading hold. Adding a panel in HTML extends the story automatically.
  const timeline = panels.map((panel, index) => ({
    arrival: index ? addPhase(COVER_DISTANCE) : null,
    fit: index ? addPhase(FIT_DISTANCE) : null,
    artworkHold: addPhase(HOLD_ARTWORK),
    reveal: addPhase(REVEAL_DISTANCE),
    readingHold: addPhase(HOLD_READING)
  }));
  // Closing story: slide the first frame over the final exhibit. Later
  // frames dissolve through black in place, with no position/scale changes.
  // Each complete frame has its own scroll-controlled observation interval.
  const CODA_HOLD = HOLD_ARTWORK;
  const CODA_DISSOLVE = .72;
  const codaTimeline = coda.map((panel, index) => ({
    arrival: addPhase(index === 0 ? COVER_DISTANCE : CODA_DISSOLVE),
    hold: addPhase(CODA_HOLD)
  }));
  // Gallery 1's final narrative: complete reading holds inherit the shared 90vh rule.
  const conclusionTimeline = conclusion ? {
    fade: addPhase(.9), firstHold: addPhase(HOLD_READING),
    second: addPhase(.65), secondHold: addPhase(HOLD_READING),
    third: addPhase(.65), thirdHold: addPhase(HOLD_READING),
    close: addPhase(.95), closedHold: addPhase(HOLD_ARTWORK)
  } : null;
  const phaseProgress = (scroll, phase) => {
    if (scroll <= phase.start) return 0;
    if (scroll >= phase.end) return 1;
    return clamp((scroll - phase.start) / phase.length);
  };

  function measurePanel(panel) {
    const {el, image, copy, text} = panel;
    const isOpening = panel === first;
    const panelHeight = Math.max(1, el.clientHeight);
    const panelWidth = Math.max(1, el.clientWidth);
    const fullHeight = parseFloat(getComputedStyle(image).height) || panelWidth * Number(image.getAttribute('height')) / Number(image.getAttribute('width'));
    // Later artwork first arrives full width, then settles into a vertically and
    // horizontally centred frame within the area below the menu. On phones avoid unnecessary downsizing.
    const preferred = panelWidth <= 720 ? 1 : PREFERRED_ART_SCALE;
    panel.fitScale = isOpening ? 1 : Math.min(preferred, Math.max(1, panelHeight - 1) / Math.max(1, fullHeight));
    el.style.setProperty('--art-width', `${panelWidth * panel.fitScale}px`);
    el.style.setProperty('--art-inset', `${panelWidth * (1 - panel.fitScale) / 2}px`);
    const visible = Math.min(fullHeight * panel.fitScale, panelHeight);
    panel.fitTop = isOpening ? 0 : Math.max(0, (panelHeight - visible) / 2);
    text.style.removeProperty('--fitted-font-size');
    const style = getComputedStyle(copy);
    const padding = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
    // Keep ordinary desktop copy inside the fitted artwork when possible.
    // On narrow screens, allow the existing image-derived background extension.
    const available = Math.max(1, (isOpening || panelWidth <= 720 ? panelHeight : visible) - padding);
    let size = parseFloat(getComputedStyle(text).fontSize);
    while (text.offsetHeight > available + 1 && size > 14) {
      size = Math.max(14, size - 0.5);
      text.style.setProperty('--fitted-font-size', `${size}px`);
    }
    const required = text.offsetHeight + padding;
    const extension = required > visible + 1 && visible < panelHeight;
    el.classList.toggle('needs-extension', extension);
    el.classList.toggle('is-overflowing', required > panelHeight + 1);
    el.style.setProperty('--copy-height', `${extension ? panelHeight : Math.min(panelHeight, Math.max(visible, required))}px`);
    el.style.setProperty('--copy-top', `${extension ? 0 : panel.fitTop}px`);
    // Round 23: move the whole defense-document caption upward as a unit.
    // Limit the shift to the available upper breathing room on small screens.
    if (el.classList.contains('gallery-panel--maritime-defense')) {
      const copyHeight = extension ? panelHeight : Math.min(panelHeight, Math.max(visible, required));
      const headroom = Math.max(0, (copyHeight - required) / 2);
      el.style.setProperty('--defense-copy-lift', `${Math.min(visible * .075, headroom)}px`);
    }
    el.style.setProperty('--blend-start', `${visible * .58}px`);
    el.style.setProperty('--blend-end', `${visible}px`);
  }

  function measure() {
    h = Math.max(1, scene.clientHeight);
    opening.style.minHeight = `${Math.ceil(h * (1 + end))}px`;
    panels.forEach(measurePanel);
    const menuHeight = document.querySelector('.site-header')?.getBoundingClientRect().height || 0;
    navHeight = menuHeight;
    if (conclusion) {
      const ratio = [...doors.querySelectorAll('img')].reduce((sum, img) => sum + Number(img.getAttribute('width')) / Number(img.getAttribute('height')), 0);
      doorHeight = Math.min(Math.max(1, h - navHeight), scene.clientWidth / ratio);
      doors.style.setProperty('--door-height', `${doorHeight}px`);
      // Preserve the fixed middle and upper-third anchors; fit the type so
      // successive fully visible statements have a comfortable vertical gap.
      conclusion.style.removeProperty('--conclusion-font');
      let font = parseFloat(getComputedStyle(lines[0]).fontSize);
      const gap = Math.min(18, h * .02);
      const fits = () => lines.slice(1).every((line, i) =>
        .35 * lines[i].offsetHeight + .5 * line.offsetHeight <= h / 6 - gap);
      while (!fits() && font > 14) {
        font = Math.max(14, font - .5);
        conclusion.style.setProperty('--conclusion-font', `${font}px`);
      }
    }
    coda.forEach(({el, image}) => {
      const ratio = Number(image.getAttribute('width')) / Number(image.getAttribute('height'));
      const width = Math.min(scene.clientWidth, Math.max(1, h - menuHeight) * ratio);
      el.style.setProperty('--coda-width', `${width}px`);
    });
  }

  function reveal(panel, progress) {
    const p = clamp(progress), el = panel.el;
    const reduced = reducedMotion.matches;
    el.style.setProperty('--panel-blur', `${reduced ? 0 : 20 * p}px`);
    el.style.setProperty('--panel-brightness', String(1 - .65 * p));
    // The leading edge is softly feathered over 12% of text height.
    // Its trailing edge moves from before the first line to beyond the last line.
    el.style.setProperty('--reveal-solid', `${112 * p - 12}%`);
    el.style.setProperty('--reveal-edge', `${112 * p}%`);
    el.style.setProperty('--copy-opacity', String(Math.min(1, p * 5)));
    el.style.setProperty('--copy-blur', `${reduced ? 0 : 6 * (1 - p)}px`);
    el.classList.toggle('is-readable', p >= .99);
  }

  function update() {
    frame = 0;
    const scroll = Math.max(0, -opening.getBoundingClientRect().top / h);
    const reduced = reducedMotion.matches;
    panels.forEach((panel, index) => {
      const timing = timeline[index];
      const arrival = timing.arrival ? phaseProgress(scroll, timing.arrival) : 1;
      const fit = timing.fit ? phaseProgress(scroll, timing.fit) : 0;
      // The fit phase ends before the clear artwork hold begins; no changes
      // to geometry occur during either hold or the subsequent copy reveal.
      const eased = reduced ? (fit > 0 ? 1 : 0) : smoothstep(fit);
      panel.el.style.setProperty('--art-scale', String(1 - (1 - panel.fitScale) * eased));
      panel.el.style.setProperty('--art-top', `${panel.fitTop * eased}px`);
      const nextArrival = timeline[index + 1]?.arrival || codaTimeline[0]?.arrival;
      const exit = nextArrival ? phaseProgress(scroll, nextArrival) : 0;
      reveal(panel, phaseProgress(scroll, timing.reveal));
      // Each outgoing scene (art + copy) recedes in place while the next
      // advances from below. At rest, later panels start at the menu bottom.
      panel.el.style.zIndex = String(index);
      panel.el.style.transform = `translateY(${100 * (1 - arrival)}%) scale(${reduced ? 1 : 1 - .32 * exit})`;
      panel.el.style.filter = exit > 0 ? `blur(${reduced ? 0 : 18 * exit}px) brightness(${1 - .78 * exit})` : 'none';
      panel.el.style.visibility = arrival > 0 && exit < 1 ? 'visible' : 'hidden';
      if (conclusionTimeline && index === panels.length - 1) {
        const fade = phaseProgress(scroll, conclusionTimeline.fade);
        panel.el.style.transform = 'none';
        panel.el.style.filter = `blur(${reduced ? 0 : 24 * fade}px) brightness(${1 - fade})`;
        panel.el.style.visibility = arrival > 0 && fade < 1 ? 'visible' : 'hidden';
        // Fade the entire existing artwork + caption to black without changing its geometry.
        panel.el.style.opacity = String(1 - fade);
        if (arrival < 1) panel.el.style.transform = `translateY(${100 * (1 - arrival)}%)`;
      }
    });
    coda.forEach(({el, image, link}, index) => {
      const timing = codaTimeline[index];
      const arrival = phaseProgress(scroll, timing.arrival);
      const exit = codaTimeline[index + 1] ? phaseProgress(scroll, codaTimeline[index + 1].arrival) : 0;
      // First half: previous image darkens and blurs to black. Second half:
      // new image emerges from the same fixed location, then holds clear.
      const incoming = index === 0 ? 1 : smoothstep(clamp((arrival - .5) * 2));
      const outgoing = smoothstep(clamp(exit * 2));
      const clear = incoming * (1 - outgoing);
      const shown = index === 0 ? arrival > 0 && exit < .5 : arrival > .5 && exit < .5;
      el.style.zIndex = String(panels.length + index);
      el.style.transform = index === 0 && !reduced ? `translateY(${100 * (1 - arrival)}%)` : 'none';
      el.style.opacity = index === 0 && reduced ? String(arrival) : '1';
      image.style.filter = `blur(${reduced ? 0 : 20 * (1 - clear)}px) brightness(${.35 + .65 * clear})`;
      image.style.opacity = String(clear);
      el.style.visibility = shown ? 'visible' : 'hidden';
      el.setAttribute('aria-hidden', String(!shown));
      if (link) {
        const actionable = shown && arrival === 1 && exit === 0;
        el.classList.toggle('is-actionable', actionable);
        link.tabIndex = actionable ? 0 : -1;
        if (!actionable && document.activeElement === link) link.blur();
      }
    });
    if (conclusionTimeline) updateConclusion(scroll, reduced);
  }
  function updateConclusion(scroll, reduced) {
    const t = conclusionTimeline;
    const fade = phaseProgress(scroll, t.fade);
    const secondRaw = phaseProgress(scroll, t.second);
    const thirdRaw = phaseProgress(scroll, t.third);
    const a = smoothstep(clamp(secondRaw / .65));
    const b = smoothstep(clamp(thirdRaw / .65));
    const closeRaw = phaseProgress(scroll, t.close);
    const close = smoothstep(closeRaw);
    const first = smoothstep(clamp((fade - .5) * 2));
    const shown = fade > 0;
    conclusion.style.zIndex = String(panels.length + 1);
    conclusion.style.visibility = shown ? 'visible' : 'hidden';
    conclusion.setAttribute('aria-hidden', String(!shown));
    // Each new sentence reveals in place. Previous sentences ascend while
    // multiplying their previous scale by .70 and their brightness by .50.
    const mid = h / 2;
    const upper = h / 3;
    const top = navHeight - h * .12;
    const poses = [
      { reveal:first, y:mid + (upper-mid)*a + (top-upper)*b, scale:(1-.3*a)*(1-.3*b), light:(1-.5*a)*(1-.5*b) },
      { reveal:smoothstep(clamp((secondRaw-.65)/.35)), y:mid+(upper-mid)*b, scale:1-.3*b, light:1-.5*b },
      { reveal:smoothstep(clamp((thirdRaw-.65)/.35)), y:mid, scale:1, light:1 }
    ];
    lines.forEach((line,i) => {
      const q=poses[i];
      line.style.top = `${q.y}px`;
      line.style.transform = `translate(-50%, -50%) scale(${q.scale})`;
      line.style.opacity = String(q.reveal * q.light * (1-close));
      line.style.filter = `blur(${reduced ? 0 : 12*(1-q.reveal)}px)`;
      line.style.visibility = q.reveal > 0 && close < 1 ? 'visible' : 'hidden';
    });
    doors.style.visibility = closeRaw > 0 ? 'visible' : 'hidden';
    const combinedWidth = doorHeight * (1466+1978)/1942;
    const leftWidth = doorHeight*1466/1942, rightWidth=doorHeight*1978/1942;
    const margin = Math.max(0,(scene.clientWidth-combinedWidth)/2);
    // Both images meet along one common seam, in an equal-height flex row.
    leftDoor.style.transform = `translateX(${- (margin+leftWidth) * (1-close)}px)`;
    rightDoor.style.transform = `translateX(${(margin+rightWidth) * (1-close)}px)`;
    const actionable = closeRaw === 1;
    rightDoor.classList.toggle('is-actionable', actionable);
    rightDoor.tabIndex = actionable ? 0 : -1;
    rightDoor.setAttribute('aria-disabled', String(!actionable));
    if (!actionable && document.activeElement === rightDoor) rightDoor.blur();
  }
  if (rightDoor) rightDoor.addEventListener('click', event => {
    if (!rightDoor.classList.contains('is-actionable')) event.preventDefault();
  });
  function schedule() { if (!frame) frame = requestAnimationFrame(update); }
  function resize() { measure(); schedule(); }
  opening.classList.add('has-scroll-effect');
  measure(); update();
  const art = first.el.querySelector('.gallery-panel-art');
  art.style.opacity = '0';
  function enter() { art.classList.add('is-entering'); art.style.opacity = ''; resize(); }
  if (first.image.complete && first.image.naturalWidth) enter();
  else {
    first.image.addEventListener('load', enter, {once:true});
    first.image.addEventListener('error', () => { art.style.opacity = ''; }, {once:true});
  }
  panels.slice(1).forEach(panel => panel.image.addEventListener('load', resize, {once:true}));
  window.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('resize', resize);
  window.addEventListener('pageshow', resize);
  reducedMotion.addEventListener('change', schedule);
  if (document.fonts) document.fonts.ready.then(resize);
})();
