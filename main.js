(() => {
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  /* The header art is a live 3D render (scene.js). Devices without 3D graphics
     get the line drawings below instead. */

  /* Line drawings: families of closed curves built from the two outlines a
     mobile developer sees all day, the app icon and the phone. */
  const button = document.querySelector('.drawing');
  const SCENES = 4; // phone, globe, robot, AI chip
  let canvas = button.querySelector('canvas'), ctx = null;
  const useLines = () => {
    scene = null;
    const plain = canvas.cloneNode();
    canvas.replaceWith(plain);
    canvas = plain;
    canvas.width = canvas.height = 1100;
    ctx = canvas.getContext('2d');
    from = index = 0;
    button.setAttribute('aria-label', 'Change artwork, 1 of 3');
  };
  let scene = window.makeScene ? window.makeScene(canvas, () => { canvas.classList.add('ready'); draw(); }, () => { useLines(); draw(); }) : null;
  const CURVES = 120, POINTS = 72, TAU = Math.PI * 2;

  const superellipse = (t, n) => {
    const c = Math.cos(t), s = Math.sin(t);
    return [Math.sign(c) * Math.abs(c) ** (2 / n), Math.sign(s) * Math.abs(s) ** (2 / n)];
  };

  const shapes = [
    // An app icon outline swept around a ring, turning half a revolution
    (u, t) => {
      const [x, y] = superellipse(t, 4), a = u * TAU, r = a / 2;
      const px = (x * Math.cos(r) - y * Math.sin(r)) * .34, py = (x * Math.sin(r) + y * Math.cos(r)) * .34;
      return [(.74 + px) * Math.cos(a), (.74 + px) * Math.sin(a), py];
    },
    // A phone outline spun around its own long axis, leaning as it goes
    (u, t) => {
      const [x, y] = superellipse(t, 5), a = u * TAU;
      const w = x * .5 + .28;
      return [w * Math.cos(a), y * .92 + .16 * Math.sin(a * 2), w * Math.sin(a)];
    },
    // App icons growing from the centre over a wave
    (u, t) => {
      const [x, y] = superellipse(t + u * .9, 3.4), r = .06 + u * .92;
      return [x * r, y * r, .3 * Math.cos(u * Math.PI * 2.5)];
    },
  ].map(f => {
    const data = new Float32Array(CURVES * POINTS * 3);
    for (let i = 0, k = 0; i < CURVES; i++)
      for (let j = 0; j < POINTS; j++) for (const v of f(i / CURVES, j / POINTS * TAU)) data[k++] = v;
    return data;
  });
  const tilts = [[-.75, .35], [-.5, .25], [-.95, .3]];

  let index = 0, from = 0, morph = 1, angle = .5, last = 0, frame = 0, visible = true, color = '';

  // 3D state: clock, pointer tilt, and a resolution that drops if frames run slow
  const HOLD = 8;
  const ages = [3, 3, 3, 3];
  let held = 0, slow = 0, quality = 1.9;
  const aim = [0, 0], tilt = [0, 0];
  const render = () => {
    const size = Math.round(Math.min(canvas.clientWidth * Math.min(devicePixelRatio || 1, quality), 900));
    if (size) scene.draw({ size, ages, from, to: index, mix: morph * morph * (3 - 2 * morph), tilt, dark: root.dataset.theme === 'dark' });
  };

  const draw = () => {
    if (scene) return render();
    const size = canvas.width, half = size / 2, scale = size * .4;
    const e = 1 - (1 - morph) ** 3, A = shapes[from], B = shapes[index];
    const tx = tilts[from][0] + (tilts[index][0] - tilts[from][0]) * e;
    const tz = tilts[from][1] + (tilts[index][1] - tilts[from][1]) * e;
    // Shapes 1 and 3 face the viewer, so they turn in their own plane and rock gently
    const spinY = index === 1 ? angle : Math.sin(angle * .9) * .45;
    const spinZ = tz + (index === 1 ? 0 : angle * .45);
    const cx = Math.cos(tx), sx = Math.sin(tx), cy = Math.cos(spinY), sy = Math.sin(spinY), cz = Math.cos(spinZ), sz = Math.sin(spinZ);
    ctx.clearRect(0, 0, size, size);
    ctx.strokeStyle = color;
    ctx.lineWidth = size / 1000;
    ctx.globalAlpha = .8;
    ctx.beginPath();
    for (let i = 0, k = 0; i < CURVES; i++) {
      for (let j = 0; j < POINTS; j++, k += 3) {
        const x = A[k] + (B[k] - A[k]) * e, y = A[k + 1] + (B[k + 1] - A[k + 1]) * e, z = A[k + 2] + (B[k + 2] - A[k + 2]) * e;
        const x1 = x * cz - y * sz, y1 = x * sz + y * cz;
        const x2 = x1 * cy + z * sy, z2 = z * cy - x1 * sy;
        const y3 = y1 * cx - z2 * sx, z3 = y1 * sx + z2 * cx;
        const p = scale * 4 / (4 - z3);
        if (j) ctx.lineTo(half + x2 * p, half + y3 * p); else ctx.moveTo(half + x2 * p, half + y3 * p);
      }
      ctx.closePath();
    }
    ctx.stroke();
  };

  const next = () => {
    from = index;
    index = (index + 1) % (scene ? SCENES : shapes.length);
    if (scene) { ages[index] = still.matches ? 4 : 0; }
    morph = still.matches ? 1 : 0;
    held = 0;
    button.setAttribute('aria-label', `Change artwork, ${index + 1} of ${scene ? SCENES : shapes.length}`);
    if (still.matches) draw();
  };

  const tick = now => {
    const dt = Math.max(0, Math.min((now - last) / 1000, .05));
    last = now;
    angle += dt * .22;
    morph = Math.min(1, morph + dt / (scene ? 2 : .9));
    if (scene) {
      ages[index] += dt;
      if (morph < 1) ages[from] += dt;
      held += dt;
      if (held > HOLD) next();
      for (const i of [0, 1]) tilt[i] += (aim[i] - tilt[i]) * Math.min(1, dt * 4);
      slow = dt > .03 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 20 && quality > .6) { quality *= .75; slow = 0; }
    }
    draw();
    frame = requestAnimationFrame(tick);
  };
  const sync = () => {
    cancelAnimationFrame(frame);
    if (visible && !still.matches) { last = performance.now(); frame = requestAnimationFrame(tick); }
    else draw();
  };
  const recolor = () => { color = getComputedStyle(root).getPropertyValue('--accent').trim(); draw(); };

  button.addEventListener('click', () => { if (morph === 1) next(); });
  if (scene) {
    button.addEventListener('pointermove', e => {
      const box = canvas.getBoundingClientRect();
      aim[0] = ((e.clientX - box.left) / box.width - .5) * -.9;
      aim[1] = ((e.clientY - box.top) / box.height - .5) * -.7;
    });
    button.addEventListener('pointerleave', () => { aim[0] = aim[1] = 0; });
    addEventListener('resize', () => { if (still.matches) draw(); });
  }
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(button);
  still.addEventListener('change', sync);

  document.querySelector('.theme').addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('theme', root.dataset.theme); } catch (e) {}
    recolor();
  });

  if (!scene) useLines();
  recolor();
  sync();
})();
