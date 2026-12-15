// Sample the letter shapes once. Only the particles themselves are painted.
(() => {
  const canvas = document.querySelector('.particle-wordmark canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx || !window.Path2D) return;

  const width = 548, height = 150;
  const letters = [
    [24, '#2753c8', '#199ee4', 'M0 0H76V21H24V39H68V60H24V79H76V100H0Z'],
    [111, '#4a48cf', '#a549cd', 'M53 -2A53 52 0 1 0 53 102A53 52 0 1 0 53 -2M53 21A28 29 0 1 0 53 79A28 29 0 1 0 53 21'],
    [230, '#9835aa', '#ef5479', 'M0 100V0H43C96 0 96 70 43 70H24V100ZM24 21V49H41C64 49 64 21 41 21Z'],
    [322, '#df4854', '#f49c26', 'M81 17L67 33C56 23 45 19 35 20C23 21 20 32 34 36L57 42C99 53 89 102 43 102Q15 102 -2 82L13 66Q28 82 46 81C63 81 65 68 49 64L26 58C-12 48 -6 -2 38 -2Q65 -2 81 17Z'],
    [415, '#099f8a', '#3279c7', 'M0 100L40 0H68L108 100H82L75 81H32L25 100ZM39 61H68L54 23Z']
  ];

  // Stable sampling prevents the texture from changing on resize.
  let seed = 47;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const particles = [];
  for (const [left, start, end, outline] of letters) {
    const path = new Path2D(outline);
    for (let row = 0; row < 32; row++) {
      for (let col = 0; col < 30; col++) {
        const u = (col + (row % 2) / 2) * 3.85 + random() - .5;
        const v = row * 3.34 - 2 + random() - .5;
        if (!ctx.isPointInPath(path, u, v, 'evenodd')) continue;
        const t = Math.min(1, Math.max(0, (v * .7 + u * .3) / 100 + (random() - .5) * .35));
        const rgb = [1, 3, 5].map(i => Math.round(
          (1 - t) * parseInt(start.slice(i, i + 2), 16) + t * parseInt(end.slice(i, i + 2), 16)
        ));
        const x = left + u, y = 25 + v;
        const color = 'rgb(' + rgb.join(',') + ')';
        particles.push({ x, y, color, r: 1.28 + random() * .62, alpha: .82 + random() * .18 });
        if (random() < .18) {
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
    p.dx = (random() - .4) * 100;
    p.dy = (random() - .5) * 84;
    p.shiftX = p.shiftY = 0;
  }

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const enabled = () => !motion.matches && !document.body.classList.contains('effects-off');
  let pointer, frame, last, startTime = enabled() ? performance.now() : null;

  function paint(now) {
    frame = null;
    const dt = Math.min(50, now - (last || now - 16));
    last = now;
    const elapsed = startTime === null ? 2 : (now - startTime) / 1000;
    const scatter = 1 - Math.exp(-dt / 50);
    const settle = 1 - Math.exp(-dt / 110);
    let moving = false;
    ctx.clearRect(0, 0, width, height);
    for (const p of particles) {
      const spread = Math.min(1, Math.max(0, 1 - (elapsed - p.delay) / .85)) ** 3;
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
      const x = p.x + p.shiftX + p.dx * spread;
      const y = p.y + p.shiftY + p.dy * spread;
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.alpha * (1 - .64 * spread);
      ctx.beginPath();
      ctx.arc(x, y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    if (moving) schedule();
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
  canvas.addEventListener('pointerleave', () => { pointer = null; schedule(); });
  function reset() {
    startTime = pointer = null;
    for (const p of particles) p.shiftX = p.shiftY = 0;
    schedule();
  }
  document.querySelector('#effects-toggle').addEventListener('click', reset);
  motion.addEventListener('change', reset);
  addEventListener('resize', resize);
  resize();
  canvas.parentElement.classList.add('ready');
})();
