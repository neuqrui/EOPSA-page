'use strict';

(() => {
  const rail = document.querySelector('.page-toc');
  if (!rail) return;
  const button = rail.querySelector('.toc-toggle');
  const panel = rail.querySelector('.toc-panel');
  const nav = rail.querySelector('.toc-links');
  const currentLabel = rail.querySelector('#toc-current');
  const progressLabel = rail.querySelector('#toc-progress-value');
  const main = [...rail.querySelectorAll('[data-toc-main]')].map(link => ({link, section: document.querySelector(link.hash)}));
  const children = [...rail.querySelectorAll('[data-toc-child]')].map(link => ({link, section: document.querySelector(link.hash)}));
  const mobile = matchMedia('(max-width: 1179px)');
  let scheduled = false;

  function setOpen(open, returnFocus = false) {
    rail.classList.toggle('is-open', open);
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', open ? 'Close page contents' : 'Open page contents');
    if (open) update();
    if (returnFocus) button.focus();
  }

  function update() {
    scheduled = false;
    const threshold = innerHeight * .28;
    let current = main[0];
    for (const item of main) if (item.section.getBoundingClientRect().top <= threshold) current = item;
    const distance = document.documentElement.scrollHeight - innerHeight;
    const progress = distance > 0 ? Math.max(0, Math.min(1, scrollY / distance)) : 0;
    if (progress > .998) current = main[main.length - 1];
    let deepest = current;
    if (current.link.hash === '#method') {
      for (const item of children) if (item.section.getBoundingClientRect().top <= threshold) deepest = item;
    }
    for (const {link} of [...main, ...children]) {
      link.classList.toggle('is-current', link === current.link || link === deepest.link);
      if (link === deepest.link) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    currentLabel.textContent = current.link.querySelector('.toc-label').textContent;
    progressLabel.textContent = `${Math.round(progress * 100)}%`;
    rail.style.setProperty('--toc-progress', progress.toFixed(4));
    if (panel.getBoundingClientRect().height) {
      const row = deepest.link.getBoundingClientRect();
      const bounds = nav.getBoundingClientRect();
      nav.style.setProperty('--toc-marker-y', `${row.top - bounds.top + 9}px`);
      nav.style.setProperty('--toc-marker-height', `${Math.max(12, row.height - 18)}px`);
    }
  }

  function requestUpdate() {
    if (!scheduled) { scheduled = true; requestAnimationFrame(update); }
  }
  button.addEventListener('click', () => setOpen(!rail.classList.contains('is-open')));
  rail.querySelectorAll('a').forEach(link => link.addEventListener('click', () => { if (mobile.matches) setOpen(false); }));
  document.addEventListener('click', event => { if (!rail.contains(event.target)) setOpen(false); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && rail.classList.contains('is-open')) setOpen(false, true); });
  mobile.addEventListener('change', () => { setOpen(false); requestUpdate(); });
  addEventListener('scroll', requestUpdate, {passive: true});
  addEventListener('resize', requestUpdate);
  addEventListener('load', requestUpdate);
  new ResizeObserver(requestUpdate).observe(document.querySelector('main'));
  new MutationObserver(requestUpdate).observe(document.documentElement, {attributes: true, attributeFilter: ['lang']});
  update();
})();
