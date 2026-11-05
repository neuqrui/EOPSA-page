'use strict';

(() => {
  const story = document.querySelector('#training-flow');
  if (!story) return;
  const playButton = story.querySelector('#flow-play');
  const replayButton = story.querySelector('#flow-replay');
  const title = story.querySelector('#flow-status-title');
  const copy = story.querySelector('#flow-status-copy');
  const index = story.querySelector('#flow-status-index');
  const phases = [
    ['Validation chooses L', 'TRR is measured at validation checkpoints; the longest reliable candidate caps generation.'],
    ['The student generates a bounded rollout', 'The student samples its own response. EOPSA stops at L, while base OPSD keeps the full rollout.'],
    ['Teacher and student predictions are compared', 'The frozen teacher uses the same student prefix plus refusal guidance. The token pairs spread out for inspection.'],
    ['Safety-neutral differences are filtered', 'The top-1 pair classifier keeps Pivot, Intent, and Risk; Function, Consistent, and Other are masked.'],
    ['The gradient returns to the student', 'Forward KL on selected positions updates only the student. The next batch repeats; validation can revise L.']
  ];
  let phase = 0;
  let playing = false;
  let visible = false;
  let timer;
  let autoStarted = false;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  story.querySelectorAll('.flow-rollout-track i').forEach((token, n) => token.style.setProperty('--n', n));

  function motionAllowed() {
    return !reduced.matches && !document.body.classList.contains('effects-off');
  }

  function render() {
    story.dataset.phase = String(phase);
    title.textContent = phases[phase][0];
    copy.textContent = phases[phase][1];
    index.textContent = `${String(phase + 1).padStart(2, '0')} / 05`;
  }

  function sync() {
    clearInterval(timer);
    timer = undefined;
    const active = playing && motionAllowed();
    playButton.textContent = active ? 'Pause loop' : 'Play loop';
    playButton.setAttribute('aria-pressed', String(active));
    if (active && visible && !document.hidden) {
      timer = setInterval(() => {
        phase = (phase + 1) % phases.length;
        render();
      }, 2400);
    }
  }

  playButton.addEventListener('click', () => {
    if (!motionAllowed()) return;
    playing = !playing;
    if (playing && phase === phases.length - 1) { phase = 0; render(); }
    sync();
  });
  replayButton.addEventListener('click', () => {
    phase = 0;
    render();
    playing = motionAllowed();
    sync();
  });
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', () => {
    if (!motionAllowed()) playing = false;
    sync();
  });
  document.querySelector('#effects-toggle')?.addEventListener('click', () => {
    requestAnimationFrame(() => {
      if (!motionAllowed()) playing = false;
      sync();
    });
  });
  new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    if (visible && !autoStarted && motionAllowed()) {
      autoStarted = true;
      playing = true;
    }
    sync();
  }, {threshold: .15}).observe(story);
  if (reduced.matches) phase = phases.length - 1;
  render();
  sync();
})();

// The two compact mechanism demos pause outside the viewport and on user input.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const controllers = [...document.querySelectorAll('.method-mini')].map(panel => {
    const button = panel.querySelector('.mini-motion');
    let enabled = true;
    let visible = false;
    function update() {
      const allowed = !reduced.matches && !document.body.classList.contains('effects-off');
      panel.classList.toggle('mini-animated', !reduced.matches);
      panel.classList.toggle('is-running', enabled && visible && allowed && !document.hidden);
      button.hidden = reduced.matches;
      button.disabled = !allowed;
      button.setAttribute('aria-pressed', String(enabled && allowed));
      button.textContent = enabled && allowed ? 'Pause' : 'Play';
    }
    button.addEventListener('click', () => { enabled = !enabled; update(); });
    new IntersectionObserver(entries => { visible = entries[0].isIntersecting; update(); },
      {threshold: .2}).observe(panel);
    update();
    return update;
  });
  const updateAll = () => controllers.forEach(update => update());
  document.addEventListener('visibilitychange', updateAll);
  reduced.addEventListener('change', updateAll);
  document.querySelector('#effects-toggle')?.addEventListener('click', () => requestAnimationFrame(updateAll));
})();
