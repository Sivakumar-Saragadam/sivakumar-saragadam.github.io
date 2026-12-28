import { $, $$, clamp, lerp, damp, still, esc, whileVisible } from './util.js';
import { jobs, clients } from './data.js';
import { initWork } from './work.js';
import { initSkills } from './skills.js';
import { initSocial } from './social.js';
import { initParade } from './parade.js';
import './scroll.js';
import { initRibbon, initHero, initReveals, initTilt } from './motion.js';
import { openProject } from './project.js';

const root = document.documentElement;

/* text effects: letters that roll on hover, letters that lift near the cursor */
const split = (el, cls) => { const text = el.textContent; el.innerHTML = `<span class="sr">${esc(text)}</span><span class="${cls}" aria-hidden="true">${[...text].map((c, i) => `<span style="--i:${i}">${esc(c)}</span>`).join('')}</span>`; };
$$('[data-roll]').forEach(el => split(el, 'roll'));
$$('[data-lift]').forEach(el => { split(el, 'lift'); if (still) return;
  const ch = $$('.lift span', el); let x = null, raf = 0; const y = ch.map(() => 0);
  const run = () => { let busy = false; ch.forEach((c, i) => { const mid = c.offsetLeft + c.offsetWidth / 2, goal = x === null ? 0 : -Math.exp(-(((mid - x) / (el.offsetHeight * .8)) ** 2)) * el.offsetHeight * .2; y[i] = lerp(y[i], goal, .16); if (Math.abs(y[i] - goal) > .1) busy = true; c.style.transform = `translateY(${y[i].toFixed(2)}px)`; }); raf = busy || x !== null ? requestAnimationFrame(run) : 0; };
  el.addEventListener('pointermove', e => { x = e.clientX - el.getBoundingClientRect().left; raf ||= requestAnimationFrame(run); }); el.addEventListener('pointerleave', () => x = null); });

/* loader */
const enter = () => { if (still) return;
  $$('.hero .lift').forEach(l => $$('span', l).forEach((c, i) => c.animate([{ translate: '0 .6em', opacity: 0 }, { translate: '0', opacity: 1 }], { duration: 700, delay: 120 + i * 35, easing: 'cubic-bezier(.2,1,.3,1)', fill: 'backwards' })));
  $('.photo img').animate([{ translate: '0 12%', opacity: 0 }, { translate: '0', opacity: 1 }], { duration: 900, easing: 'cubic-bezier(.2,1,.3,1)' }); };
if ('loading' in root.dataset) {
  const el = $('.loader'), num = $('.loader-count'), t0 = performance.now();
  const step = t => { const p = clamp((t - t0) / 1300), e = 1 - (1 - p) ** 3; num.textContent = String(Math.round(e * 100)).padStart(3, '0'); el.style.setProperty('--p', e);
    if (p < 1) return requestAnimationFrame(step); try { sessionStorage.setItem('seen', 1); } catch {}
    el.classList.add('out'); delete root.dataset.loading; enter(); setTimeout(() => el.classList.remove('out'), 900); };
  requestAnimationFrame(step);
} else enter();

/* theme, revealed as a circle from the switch */
$('.theme').onclick = e => {
  const flip = () => { const t = root.dataset.theme === 'dark' ? 'light' : 'dark'; root.dataset.theme = t; try { localStorage.setItem('theme', t); } catch {} };
  if (still || !document.startViewTransition) return flip();
  const r = e.currentTarget.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  document.startViewTransition(flip).ready.then(() => root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${R}px at ${x}px ${y}px)`] }, { duration: 650, easing: 'cubic-bezier(.6,0,.2,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
};
$$('#menu a').forEach(a => a.addEventListener('click', () => $('#menu').hidePopover()));

/* reading progress */
{ const bar = $('.bar'), set = () => bar.style.transform = `scaleX(${scrollY / Math.max(1, root.scrollHeight - innerHeight)})`; addEventListener('scroll', set, { passive: true }); set(); }

/* about: the two halves of the headline slide apart as you scroll */
{
  const sec = $('#about'), left = $('.left', sec), right = $('.right', sec); let k = 0;
  if (!still) whileVisible(sec, (t, dt) => { const r = sec.getBoundingClientRect(); k = damp(k, clamp((r.top + r.height * .1) / innerHeight, -1, 1), 7, dt); const x = Math.max(0, k) * innerWidth * .22; left.style.transform = `translate3d(${x}px,0,0)`; right.style.transform = `translate3d(${-x}px,0,0)`; });
}

/* experience road */
{
  const road = $('.road'), list = $('.stops');
  list.innerHTML = jobs.map(j => `<li><i></i><div class="words"><p class="when">${j.when}<br>${esc(j.at)}</p><h3>${j.title}</h3><div class="pts">${j.points.map(p => `<p>${esc(p)}</p>`).join('')}</div></div></li>`).join('');
  const [base, ink] = $$('.line path'), dot = $('.line circle'), stops = [...list.children]; let total = 0, ys = [], len = 0, lut = [];
  const layout = () => { const o = road.getBoundingClientRect(), pts = stops.map(s => { const b = $('i', s).getBoundingClientRect(); return [b.left - o.left, b.top - o.top]; }); ys = pts.map(p => p[1]);
    let [px, py] = [pts[0][0], 0], d = `M${px} 0`; [...pts, [innerWidth > 760 ? o.width / 2 : 14, o.height]].forEach(([x, y]) => { const m = (py + y) / 2; d += `C${px} ${m} ${x} ${m} ${x} ${y}`; [px, py] = [x, y]; });
    base.setAttribute('d', d); ink.setAttribute('d', d); total = ink.getTotalLength(); ink.style.strokeDasharray = `0 ${total * 2}`; lut = Array.from({ length: 401 }, (_, i) => ink.getPointAtLength(total * i / 400)); };
  const at = l => { const f = clamp(l / total) * 400, i = Math.min(399, Math.floor(f)), a = lut[i], b = lut[i + 1]; return { x: lerp(a.x, b.x, f - i), y: lerp(a.y, b.y, f - i) }; };
  new ResizeObserver(layout).observe(road);
  whileVisible(road, (t, dt) => { if (!total) return; const y = clamp(innerHeight * .62 - road.getBoundingClientRect().top, 1, road.offsetHeight); let a = 0, b = total; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; at(m).y < y ? a = m : b = m; }
    len = still ? a : damp(len, a, 10, dt); const p = at(len); ink.style.strokeDasharray = `${len} ${total * 2}`; dot.setAttribute('cx', p.x); dot.setAttribute('cy', p.y); stops.forEach((s, i) => s.toggleAttribute('data-on', p.y > ys[i] - innerHeight * .2)); });
}

/* client apps */
$('.cards').innerHTML = clients.map(([n, img, text, stack, url]) => `<li class="c-${img}"><a href="${esc(url)}" target="_blank" rel="noopener"><img src="assets/apps/${img}.png" alt="" width="168" height="168" loading="lazy"><h3>${n}</h3><p>${esc(text)}</p><small>${stack.split(', ').map(s => `<i>${s}</i>`).join('')}</small><span class="go"><b>${url.includes('play.google') ? 'Google Play' : 'App Store'} ↗</b><em>${esc(url.replace(/store.*id=([\w.]+).*/, '…/$1').replace(/^https:\/\/|\/id\d.*$|\?.*$/g, ''))}</em></span></a></li>`).join('');

initRibbon($('.hero')); initHero($('.hero')); initReveals(); initTilt();
initWork(openProject); initSkills(); initSocial(); initParade();
if (location.hash.startsWith('#project-')) openProject(location.hash.slice(9));
