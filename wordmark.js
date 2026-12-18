// Sample the letter shapes once. Only the particles themselves are painted.
(() => {
  const canvas = document.querySelector('.particle-wordmark canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx || !window.Path2D) {
    canvas.parentElement.querySelector('svg').setAttribute('visibility', 'visible');
    return;
  }

  const width = 548, height = 150;
  const letters = document.querySelectorAll('#letters path');
  const spectrum = [
    [6, 185, 236], [6, 115, 247], [68, 82, 246], [134, 59, 234],
    [198, 55, 206], [242, 58, 133], [255, 96, 69], [255, 163, 23]
  ];
  function colorAt(t) {
    const n = Math.max(0, Math.min(.999, t)) * (spectrum.length - 1);
    const i = Math.floor(n);
    const rgb = spectrum[i].map((c, k) => Math.round(c + (spectrum[i + 1][k] - c) * (n - i)));
    return 'rgb(' + rgb.join(',') + ')';
  }

  // Stable sampling prevents the texture from changing on resize.
  let seed = 47;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const particles = [];
  for (const glyph of letters) {
    const left = glyph.transform.baseVal.getItem(0).matrix.e;
    const path = new Path2D(glyph.getAttribute('d'));
    for (let row = 0; row < 32; row++) {
      for (let col = 0; col < 30; col++) {
        const u = (col + (row % 2) / 2) * 3.85 + random() - .5;
        const v = row * 3.34 - 2 + random() - .5;
        if (!ctx.isPointInPath(path, u, v, 'evenodd')) continue;
        const x = left + u, y = 25 + v;
        const color = colorAt((x - 24 + .55 * (v - 50)) / 500 + (random() - .5) * .115);
        particles.push({ x, y, color, r: 1.34 + random() * .63, alpha: .86 + random() * .14 });
        if (random() < .25) {
          particles.push({
            x: x + (random() - .5) * 45, y: y + (random() - .5) * 46, color,
            r: .45 + random() * .9, alpha: .22 + .48 * random()
          });
        }
      }
    }
  }

  for (const p of particles) {
    p.delay = .24 * p.x / width + .2 * random();
    p.dx = (random() - .5) * 128;
    p.dy = (random() - .5) * 84;
    p.shiftX = p.shiftY = 0;
  }

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const enabled = () => !motion.matches && !document.body.classList.contains('effects-off');
  let pointer, frame, last, startTime;
  let entering = enabled();

  function paint(now) {
    frame = null;
    const dt = Math.min(50, now - (last || now - 16));
    last = now;
    // Start from the first paint, even when scripts or the main thread were slow.
    if (entering && startTime === undefined) startTime = now + 100;
    const elapsed = startTime == null ? 2 : (now - startTime) / 1000;
    if (entering && elapsed <= 0) {
      schedule();
      return;
    }
    if (elapsed >= 1.5) entering = false;
    const fade = entering ? Math.min(1, elapsed / .32) : 1;
    const scatter = 1 - Math.exp(-dt / 50);
    const settle = 1 - Math.exp(-dt / 110);
    let moving = false;
    ctx.clearRect(0, 0, width, height);
    for (const p of particles) {
      const age = elapsed - p.delay;
      const spread = entering
        ? (1 + Math.cos(Math.PI * Math.max(0, Math.min(1, age / .95)))) / 2
        : Math.min(1, Math.max(0, 1 - age / .85)) ** 3;
      const dx = pointer ? p.x - pointer.x : 0;
      const dy = pointer ? p.y - pointer.y : 0;
      const distance = pointer ? Math.hypot(dx, dy) : 0;
      const target = pointer ? Math.max(0, 1 - distance / 48) ** 2 : 0;
      const push = 20 * target / Math.max(1, distance);
      const tx = dx * push + p.dx * .09 * target;
      const ty = dy * push + p.dy * .09 * target;
      const ease = target ? scatter : settle;
      p.shiftX += (tx - p.shiftX) * ease;
      p.shiftY += (ty - p.shiftY) * ease;
      if (Math.abs(tx - p.shiftX) + Math.abs(ty - p.shiftY) > .02 || spread) moving = true;
      else {
        p.shiftX = tx;
        p.shiftY = ty;
      }
      const x = p.x + p.shiftX + p.dx * spread * (entering ? 1.65 : 1);
      const y = p.y + p.shiftY + p.dy * spread * (entering ? 1.6 : 1);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = fade * p.alpha * (1 - .64 * spread);
      ctx.beginPath();
      ctx.arc(x, y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    if (moving) schedule();
    else entering = false;
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  function resize() {
    const scale = canvas.clientWidth / width * Math.min(devicePixelRatio || 1, 3);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    schedule();
  }
  canvas.addEventListener('pointermove', e => {
    if (!enabled() || e.pointerType === 'touch') return;
    const box = canvas.getBoundingClientRect();
    pointer = { x: (e.clientX - box.left) * width / box.width, y: (e.clientY - box.top) * height / box.height };
    schedule();
  });
  canvas.addEventListener('click', () => {
    if (!enabled()) return;
    entering = false;
    startTime = performance.now();
    pointer = null;
    schedule();
  });
  canvas.addEventListener('pointerleave', () => { pointer = null; schedule(); });
  function reset() {
    entering = false;
    startTime = pointer = null;
    for (const p of particles) p.shiftX = p.shiftY = 0;
    schedule();
  }
  document.querySelector('#effects-toggle').addEventListener('click', reset);
  motion.addEventListener('change', reset);

  // Draw the side ribbons only on resize. Keep the centre clear of the paper title.
  const streams = document.querySelector('.streams');
  const ink = streams.getContext('2d');
  function drawStreams() {
    const width = streams.clientWidth, height = streams.clientHeight;
    const scale = Math.min(devicePixelRatio || 1, 2);
    streams.width = Math.round(width * scale);
    streams.height = Math.round(height * scale);
    ink.setTransform(scale, 0, 0, scale, 0, 0);
    const span = Math.max(width * .16, (width - canvas.clientWidth * .89) / 2);
    const amplitude = Math.min(1, span / 220);
    seed = 81;
    for (const side of [0, 1]) {
      for (let i = 0; i < span; i += 6) {
        const t = i / span;
        const taper = 1 - t;
        const centre = .5 + (side ? 1 : -1) * (.21 * Math.sin(5.5 * t + .7) + .045) * taper;
        for (let j = 0; j < 34; j++) {
          const v = j / 33 - .5;
          const x = i + v * 12 * Math.sin(t * 7);
          const y = centre + (.52 * Math.cos(t * 7 + .15) * v + .11 * Math.sin(v * 5 + t * 6)) * taper * amplitude;
          ink.fillStyle = colorAt(side ? .98 - t * .37 + v * .17 : .03 + t * .42 + v * .19);
          ink.globalAlpha = (.42 + .24 * Math.cos(v * 5)) * taper ** .82 * Math.sqrt(amplitude);
          ink.beginPath();
          ink.arc(side ? width - x : x, y * height, (.85 + random() * .9) * (.65 + taper * .5), 0, Math.PI * 2);
          ink.fill();
          if (random() > .14) continue;
          ink.globalAlpha *= .62;
          ink.beginPath();
          ink.arc(side ? width - x : x, height * (y + (random() - .5) * .68), .6 + random() * 1.6, 0, Math.PI * 2);
          ink.fill();
        }
      }
    }
  }
  addEventListener('resize', () => { resize(); drawStreams(); });
  resize();
  drawStreams();
})();
