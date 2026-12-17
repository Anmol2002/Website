/* Work page: device covers for desktop / website projects.
   Hover (mouse): device straightens + scales (CSS), then the full-page screenshot scrolls top → bottom;
   gentle mouse tilt (max ±6°). The site's "Explore" cursor stays as on every other card.
   Leave: scroll eases back to the top (800ms). Touch: slow auto-scroll while the card is in view.
   Reduced motion: no scrolling or tilting (CSS handles a simple fade). */
(() => {
  const cards = [...document.querySelectorAll('.wc[data-device]')];
  if (!cards.length) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

  // how far the screenshot can travel inside the screen, and how long that should take (6–10s)
  const travel = (dv) => {
    const screen = dv.querySelector('.dv__screen');
    const img = dv.querySelector('.dv__shot');
    const ratio = parseFloat(dv.dataset.ratio) || (img.naturalHeight / img.naturalWidth) || 0;
    const dist = Math.max(0, screen.clientWidth * ratio - screen.clientHeight);
    const dur = Math.min(10000, Math.max(6000, dist / Math.max(screen.clientHeight, 1) * 1100));
    return { img, dist, dur };
  };

  if (reduce) return; // CSS fade only

  if (!canHover) {
    // touch devices: slow auto-scroll while the card is visible
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      const dv = en.target.querySelector('.dv');
      if (en.isIntersecting) {
        const { dist, dur } = travel(dv);
        dv.style.setProperty('--dist', `${-dist}px`);
        dv.style.setProperty('--dur', `${Math.round(dur * 1.7)}ms`);
        dv.classList.add('is-auto');
      } else dv.classList.remove('is-auto');
    }), { threshold: 0.45 });
    cards.forEach((c) => io.observe(c));
    return;
  }

  cards.forEach((card) => {
    const dv = card.querySelector('.dv');
    const stage = card.querySelector('.dv__stage');
    let timer = 0;

    card.addEventListener('pointerenter', (e) => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const { img, dist, dur } = travel(dv);
        img.style.transition = `transform ${dur}ms cubic-bezier(0.45, 0, 0.55, 1)`;
        img.style.transform = `translate3d(0, ${-dist}px, 0)`;
      }, 200);
    });

    card.addEventListener('pointermove', (e) => {
      const m = dv.getBoundingClientRect();
      const nx = Math.max(-1, Math.min(1, ((e.clientX - m.left) / m.width - 0.5) * 2));
      const ny = Math.max(-1, Math.min(1, ((e.clientY - m.top) / m.height - 0.5) * 2));
      stage.style.setProperty('--my', `${(nx * 6).toFixed(2)}deg`);
      stage.style.setProperty('--mx', `${(-ny * 6).toFixed(2)}deg`);
      stage.style.setProperty('--nx', nx.toFixed(3));
      stage.style.setProperty('--ny', ny.toFixed(3));
    }, { passive: true });

    card.addEventListener('pointerleave', () => {
      clearTimeout(timer);
      stage.style.removeProperty('--mx'); stage.style.removeProperty('--my'); stage.style.removeProperty('--nx'); stage.style.removeProperty('--ny');
      const img = dv.querySelector('.dv__shot');
      const cur = getComputedStyle(img).transform;       // freeze where it is, then ease back to the top
      img.style.transition = 'none';
      img.style.transform = cur === 'none' ? '' : cur;
      void img.offsetHeight;
      img.style.transition = `transform 800ms ${EASE}`;
      img.style.transform = 'translate3d(0, 0, 0)';
    });
  });
})();
