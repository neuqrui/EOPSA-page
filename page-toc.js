'use strict';

(() => {
  const header = document.querySelector('.site-header');
  const rail = header.querySelector('.page-toc');
  const toggle = rail.querySelector('.toc-toggle');
  const progressBar = header.querySelector('.reading-progress');
  const progressLabel = rail.querySelector('#toc-progress-value');
  const items = [...rail.querySelectorAll('.toc-link')].map(link => ({
    link, target: document.querySelector(link.hash),
    shortcut: header.querySelector(`.nav-links a[href="${link.hash}"]`)
  }));
  let scheduled = false;

  function setOpen(open, restoreFocus = false) {
    rail.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close page contents' : 'Open page contents');
    if (restoreFocus) toggle.focus();
  }

  function update() {
    scheduled = false;
    const distance = document.documentElement.scrollHeight - innerHeight;
    const progress = distance > 0 ? Math.max(0, Math.min(1, scrollY / distance)) : 0;
    const percent = Math.round(progress * 100);
    let main, current;
    for (const item of items) {
      if (progress < .998 && item.target.getBoundingClientRect().top > Math.max(115, innerHeight * .28)) continue;
      current = item;
      if (item.shortcut) main = item;
    }
    for (const {link, shortcut} of items) {
      link.classList.toggle('is-current', link === current?.link || link === main?.link);
      if (link === current?.link) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
      if (!shortcut) continue;
      if (shortcut === main?.shortcut) shortcut.setAttribute('aria-current', 'location');
      else shortcut.removeAttribute('aria-current');
    }
    if (progressLabel.textContent !== percent + '%') progressLabel.textContent = percent + '%';
    progressBar.setAttribute('aria-valuenow', String(percent));
    header.style.setProperty('--progress', progress);
    header.classList.toggle('scrolled', scrollY > 40);
  }

  function requestUpdate() {
    if (!scheduled) { scheduled = true; requestAnimationFrame(update); }
  }
  toggle.addEventListener('click', () => setOpen(!rail.classList.contains('is-open')));
  document.addEventListener('click', event => {
    if (rail.classList.contains('is-open') && !toggle.contains(event.target)) setOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && rail.classList.contains('is-open')) setOpen(false, true);
  });
  header.addEventListener('focusout', event => {
    if (event.relatedTarget && !rail.contains(event.relatedTarget)) setOpen(false);
  });
  addEventListener('scroll', requestUpdate, {passive: true});
  addEventListener('resize', requestUpdate);
  new ResizeObserver(requestUpdate).observe(document.querySelector('main'));
  update();
})();
