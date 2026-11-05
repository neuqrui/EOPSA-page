'use strict';

(() => {
  const story = document.querySelector('#training-flow');
  if (!story) return;

  const steps = [
    {
      title: 'Set the reliable horizon before generation.',
      description: 'At validation checkpoints, EOPSA selects the longest candidate L with TRR ≥ τ. OPSD uses its full rollout limit.',
      opsd: 'The full sequence will be sampled from the student policy.',
      eopsa: 'The selected L caps student generation; hatched positions are beyond the horizon.'
    },
    {
      title: "Sample from the student policy.",
      description: 'Both methods sample an on-policy trajectory. The frozen teacher sees the same student prefix plus privileged refusal guidance.',
      opsd: 'Later prefixes remain in the training trajectory, even where teacher rescue becomes unreliable.',
      eopsa: 'ARS stops generation at the reliable horizon. Hatched positions are never generated for this step.'
    },
    {
      title: 'Compare predictions at each retained prefix.',
      description: 'OPSD supervises every position. EOPSA classifies the student–teacher top-1 token pair and retains Pivot, Intent, and Risk.',
      opsd: 'Every generated position receives a distillation signal, including style and function-word differences.',
      eopsa: 'Safety-neutral positions are masked; colored Pivot, Intent, and Risk positions stay active.'
    },
    {
      title: 'Backpropagate only the chosen loss.',
      description: 'OPSD uses full-token reverse KL. EOPSA uses normalized forward KL at selected positions within L. Only the student is updated.',
      opsd: 'The loss includes the full student rollout and all token positions.',
      eopsa: 'The masked loss reaches safety-critical positions only; the teacher remains frozen.'
    },
    {
      title: 'Repeat with the updated student.',
      description: 'The next batch uses the updated student. At validation checkpoints, EOPSA remeasures TRR and may unlock a longer reliable horizon.',
      opsd: 'The full-token objective continues on the next on-policy rollout.',
      eopsa: 'ARS can extend L as teacher rescue improves, while selective distillation keeps the safety mask.'
    }
  ];

  const buttons = [...story.querySelectorAll('[data-flow-step]')];
  const timeline = story.querySelector('.flow-timeline');
  const prev = story.querySelector('#flow-prev');
  const next = story.querySelector('#flow-next');
  const play = story.querySelector('#flow-play');
  let step = 0;
  let playing = false;
  let visible = false;
  let timer;
  let autoStarted = false;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  function motionAllowed() {
    return !reduced.matches && !document.body.classList.contains('effects-off');
  }

  function render() {
    const current = steps[step];
    story.dataset.step = String(step);
    story.querySelector('#flow-stage-title').textContent = current.title;
    story.querySelector('#flow-stage-description').textContent = current.description;
    story.querySelector('#flow-opsd-readout').textContent = current.opsd;
    story.querySelector('#flow-eopsa-readout').textContent = current.eopsa;
    story.querySelector('#flow-stage-counter').textContent = `${String(step + 1).padStart(2, '0')} / 05`;
    story.querySelector('.flow-lane.eopsa').classList.toggle('is-emphasized', step > 0);
    buttons.forEach((button, index) => {
      if (index === step) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
    if (timeline.scrollWidth > timeline.clientWidth) {
      timeline.scrollTo({left: buttons[step].offsetLeft - timeline.offsetLeft - 6,
        behavior: motionAllowed() ? 'smooth' : 'instant'});
    }
    prev.disabled = step === 0;
    next.disabled = step === steps.length - 1;
    story.classList.remove('is-playing');
    if (playing && motionAllowed()) {
      void story.offsetWidth;
      story.classList.add('is-playing');
    }
  }

  function syncTimer() {
    clearInterval(timer);
    timer = undefined;
    const active = playing && motionAllowed();
    play.textContent = active ? 'Pause' : 'Play';
    play.setAttribute('aria-pressed', String(active));
    story.classList.toggle('is-playing', active);
    if (active && visible && !document.hidden) {
      timer = setInterval(() => { step = (step + 1) % steps.length; render(); }, 3700);
    }
  }

  function pause() { playing = false; syncTimer(); }
  function choose(index) { pause(); step = Math.max(0, Math.min(steps.length - 1, index)); render(); }

  buttons.forEach((button, index) => button.addEventListener('click', () => choose(index)));
  prev.addEventListener('click', () => choose(step - 1));
  next.addEventListener('click', () => choose(step + 1));
  play.addEventListener('click', () => { playing = !playing; syncTimer(); render(); });
  document.addEventListener('visibilitychange', syncTimer);
  reduced.addEventListener('change', () => { if (!motionAllowed()) pause(); else syncTimer(); });
  document.querySelector('#effects-toggle')?.addEventListener('click', () => {
    requestAnimationFrame(() => { if (!motionAllowed()) pause(); else syncTimer(); });
  });
  new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    if (visible && !autoStarted && motionAllowed()) { autoStarted = true; playing = true; }
    syncTimer();
  }, {threshold: .25}).observe(story);
  render();
})();
