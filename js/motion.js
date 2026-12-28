import { $, $$, clamp, damp, still, esc, whileVisible, fit, isDark } from './util.js';
import { speed } from './scroll.js';

/* wavy text ribbon, drawn on canvas so it can move without re-laying out text */
export function initRibbon(hero) {
  const cv = $('.ribbon', hero), c = cv.getContext('2d'), text = [...['iOS', 'Android', 'Swift', 'Dart', 'Python', 'Flutter', 'REST API', 'FastAPI', 'Supabase', 'SQL', 'Authentication', 'Authorization', 'CI/CD', ''].join('  •  ')];
  let glyphs = [], loop = 0, size = 0, off = 0, boost = 0;
  const measure = s => { size = s; c.font = `700 ${s}px Geist`; loop = 0; glyphs = text.map(ch => { const w = c.measureText(ch).width + s * .1, g = { ch, x: loop + w / 2 }; loop += w; return g; }); };
  document.fonts.load('700 30px Geist').then(() => size = 0);
  whileVisible(cv, (t, dt) => {
    const [w, h, d] = fit(cv); if (!w) return; const s = clamp(w * .024, 21, 40); if (s !== size) measure(s);
    if (still) t = 0; boost = damp(boost, Math.min(14, speed()), 5, dt); if (!still) off = (off + dt * (55 + boost * 26)) % loop;
    const band = s * 1.85, amp = h * .13, y = x => { const k = x / w; return h * (.3 + k * .4) + Math.sin(k * 6.6 + t * .55) * amp + Math.sin(k * 3.1 - t * .35) * amp * .35; };
    c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h); c.lineWidth = band; c.lineJoin = 'round'; c.strokeStyle = isDark() ? '#f1f1ee' : '#111'; c.beginPath();
    const xs = [], ys = [], ls = []; let len = 0; for (let x = -60, i = 0; x <= w + 60; x += 12, i++) { const Y = y(x); if (i) { len += Math.hypot(12, Y - ys[i - 1]); c.lineTo(x, Y); } else c.moveTo(x, Y); xs.push(x); ys.push(Y); ls.push(len); } c.stroke();
    c.fillStyle = isDark() ? '#141416' : '#fff'; c.font = `700 ${size}px Geist`; c.textAlign = 'center'; c.textBaseline = 'middle';
    let i = 1; for (let base = -off; base < len; base += loop) for (const g of glyphs) { const at = base + g.x; if (at < 0 || at > len || g.ch === ' ') continue; while (i < ls.length - 1 && ls[i] < at) i++;
      const k = (at - ls[i - 1]) / (ls[i] - ls[i - 1]), a = Math.atan2(ys[i] - ys[i - 1], 12), ca = Math.cos(a) * d, sa = Math.sin(a) * d; c.setTransform(ca, sa, -sa, ca, (xs[i - 1] + 12 * k) * d, (ys[i - 1] + (ys[i] - ys[i - 1]) * k) * d); c.fillText(g.ch, 0, size * .04); }
  });
}

/* hero: pointer and scroll parallax */
export function initHero(hero) {
  const img = $('.photo img', hero), first = $('.first', hero), last = $('.last', hero), tag = $('.tagline', hero), floats = $$('.float', hero); if (still) return;
  let mx = 0, my = 0, x = 0, y = 0; hero.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; });
  whileVisible(hero, (t, dt) => {
    x = damp(x, mx, 4, dt); y = damp(y, my, 4, dt); const s = clamp(scrollY / innerHeight), w = innerWidth;
    img.style.transform = `translate3d(${x * -20}px,${s * 50}px,0) scale(${1 + s * .07})`;
    first.style.transform = `translate3d(${x * 14 - s * w * .16}px,0,0)`; last.style.transform = `translate3d(${x * 14 + s * w * .16}px,0,0)`; tag.style.transform = `translate3d(0,${-s * 90}px,0)`;
    floats.forEach((f, i) => { const k = 1 + i * .45; f.style.transform = `translate3d(${x * 38 * k}px,${y * 30 * k + Math.sin(t * .8 + i * 1.7) * 11 - s * 190 * k}px,0) rotate(${Math.sin(t * .6 + i * 2) * 7}deg)`; });
  });
}

/* things that arrive as you scroll to them */
export function initReveals() {
  $$('.headline,.study h2').forEach(el => { const words = el.textContent.split(' '); el.innerHTML = `<span class="sr">${esc(el.textContent)}</span><span aria-hidden="true">${words.map((w, i) => `<span class="mask"><span style="--i:${i}">${esc(w)}</span></span>`).join(' ')}</span>`; });
  const items = $$('.headline,.study h2,.sub,.stats li,.cards li,.study dl div,.mail,.social li,.foot-top p,.who,.how'); if (still) return;
  document.documentElement.classList.add('motion');
  items.forEach(el => { if (!el.matches('.headline,h2')) el.classList.add('rise'); el.style.setProperty('--d', [...el.parentElement.children].indexOf(el) % 6); });
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); e.target.classList.add('in'); } }), { threshold: .12 });
  items.forEach(el => io.observe(el));
  // the numbers count up every time they come into view, and go back to zero once they have left it
  $$('.stats li').forEach(li => { const b = $('b', li), end = parseInt(b.textContent.replace(/\D/g, '')), put = n => b.textContent = n.toLocaleString('en-US') + '+'; let raf = 0, on = false; put(0);
    new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) { on = false; cancelAnimationFrame(raf); put(0); return; } if (on || e.intersectionRatio < .75) return; on = true;
      const t0 = performance.now(), step = t => { const p = clamp((t - t0) / 1800); put(Math.round(end * (1 - (1 - p) ** 4))); if (p < 1) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); }, { threshold: [0, .75] }).observe(li); });
}

/* cards lean towards the pointer */
export function initTilt() {
  if (still || !matchMedia('(hover:hover)').matches) return;
  $$('.cards a').forEach(el => { el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); el.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - .5) * 14}deg`); el.style.setProperty('--rx', `${((e.clientY - r.top) / r.height - .5) * -11}deg`); });
    el.addEventListener('pointerleave', () => { el.style.setProperty('--ry', '0deg'); el.style.setProperty('--rx', '0deg'); }); });
}
