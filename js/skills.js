import * as T from './vendor/three.js';
import { $, $$, clamp, damp, fonts, lerp, still, isDark, whileVisible, progress, fit, renderer, texture, image, canvas2d, wide, roundShape } from './util.js';
import { skills } from './data.js';
import icons from './skill-icons.js';
import { falling, studio } from './humanoid.js';
import { avatar } from './avatar.js';

// One skill: its icon with the name underneath, on a transparent background.
const svg = (icon, c1, c2) => { const d = icons[icon], fill = `url(#g)`; return `<svg xmlns="http://www.w3.org/2000/svg" width="250" height="250" viewBox="0 0 24 24"><defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="3" y1="2" x2="21" y2="22"><stop stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>${d[0] === '~' ? `<g fill="none" stroke="${fill}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" color="${c1}">${d.slice(1)}</g>` : `<path fill="${fill}" d="${d}"/>`}</svg>`; };
const picture = ([, icon, c1, c2], ink) => { const a = c1 === 'ink' ? ink : c1; return image('data:image/svg+xml,' + encodeURIComponent(svg(icon, a, c1 === 'ink' ? ink : c2 || c1))); };
function art([name], pic, ink) {
  const [c, x] = canvas2d(480, 480); if (pic) { x.shadowColor = '#00000026'; x.shadowBlur = 22; x.shadowOffsetY = 12; x.drawImage(pic, 115, 24, 250, 250); x.shadowColor = 'transparent'; }
  const words = name.split(' '), lines = name.length > 12 && words.length > 1 ? [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')] : [name];
  let s = 58; wide(x, s); s = Math.min(s, s * 405 / Math.max(...lines.map(l => x.measureText(l).width))); wide(x, s); x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle'; lines.forEach((l, i) => x.fillText(l, 240, 336 + i * 62));
  return texture(c);
}

export async function initSkills() {
  const sec = $('#skills'), all = Object.values(skills).flat(), toggle = $('.toggle', sec), panel = $('#skill-panel');
  $('.skill-list').innerHTML = all.map(s => `<li>${s[0]}</li>`).join('');
  let list = all, cards = [];
  const names = ['All skills', ...Object.keys(skills)];
  $('ul', panel).innerHTML = names.map((n, i) => `<li><button type="button" aria-pressed="${!i}">${n.replace('&', '&amp;')}</button></li>`).join('');
  const show = on => { panel.hidden = !on; toggle.setAttribute('aria-expanded', on); };
  toggle.onclick = e => { e.stopPropagation(); show(panel.hidden); };
  document.addEventListener('click', e => { if (!panel.contains(e.target)) show(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) { show(false); toggle.focus(); } });
  const size = () => { sec.style.setProperty('--n', list.length); };
  size();
  $$('button', panel).forEach((b, i) => b.onclick = () => { list = i ? skills[names[i]] : all; $('span', toggle).textContent = names[i]; $$('button', panel).forEach(o => o.setAttribute('aria-pressed', o === b)); size(); build(); show(false); scrollTo({ top: sec.offsetTop, behavior: 'instant' }); });

  const canvas = $('.scene', sec); let gl, build = () => {};
  try { gl = renderer(canvas); } catch { return; }
  await fonts;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, .1, 60);
  scene.add(new T.HemisphereLight('#ffffff', '#8d8590', .35)); const sun = new T.DirectionalLight('#fff4e6', 2.6); sun.position.set(3, 4, 6); scene.add(sun); const rim = new T.DirectionalLight('#ffffff', 2); rim.position.set(-4, 1, -5); scene.add(rim);
  gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.02; studio(gl, scene, .8);
  const drop = new T.Group(), body = new T.Group(); drop.add(body); scene.add(drop); let bot = null;
  avatar().then(a => { bot = a; a.g.scale.setScalar(.15); a.g.position.y = -.075; body.add(a.g); gl.compile(scene, cam); }).catch(() => {});
  // two thin scanning rings travel with him
  const orbit = [['#e2a261', .62, 1.32], ['#b52a50', .7, -1.2]].map(([color, r, tilt], i) => { const o = new T.Group(); o.rotation.set(tilt, 0, i ? .4 : -.3); const line = new T.MeshBasicMaterial({ color, transparent: true, opacity: .55, toneMapped: false }), spin = new T.Group(); o.add(spin);
    [[0, 2.4], [2.9, 1.1], [4.5, 1.2]].forEach(([from, arc], n) => { const m = new T.Mesh(new T.TorusGeometry(r, n ? .0018 : .0035, 6, 90, arc), line); m.rotation.z = from; spin.add(m); }); drop.add(o); return spin; });
  // Icon artwork is drawn and uploaded in idle time, for both themes, so scrolling never waits for it.
  const cache = [new Map(), new Map()], inks = ['#111111', '#f1f1ee'], plane = new T.PlaneGeometry(1, 1);
  const pics = await Promise.all(inks.map(k => Promise.all(all.map(s => picture(s, k)))));
  const get = (s, d) => { if (!cache[d].has(s)) { const t = art(s, pics[d][all.indexOf(s)], inks[d]); gl.initTexture(t); cache[d].set(s, t); } return cache[d].get(s); };
  const idle = window.requestIdleCallback || (f => setTimeout(f, 30)), now = +isDark(), queue = [now, 1 - now].flatMap(d => all.map(s => [s, d])), prep = () => { const q = queue.shift(); if (!q) return; get(...q); idle(prep); }; idle(prep);
  build = () => { cards.forEach(c => { scene.remove(c.m); c.m.material.dispose(); });
    cards = list.map((s, i) => { const m = new T.Mesh(plane, new T.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false })); m.visible = false; scene.add(m); return { m, s, side: i % 2 ? 1 : -1, seed: Math.sin(i * 12.9) }; }); };
  build(); gl.compile(scene, cam);

  let prog = 0, v = 0, mx = 0, my = 0, px = 0, py = 0;
  sec.addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; });
  const rain = $('.rain', sec), rx = rain.getContext('2d'), drops = Array.from({ length: 26 }, (_, i) => ({ x: (i * .618) % 1, y: (i * .37) % 1, l: .08 + (i % 5) * .03, s: .25 + (i % 4) * .12 }));

  whileVisible(sec, (t, dt) => {
    const [w, h] = fit(canvas, gl), H = 8, Wd = H * w / h, mobile = w < 760; if (!w) return;
    cam.aspect = w / h; cam.position.z = H / 2 / Math.tan(Math.PI * 14 / 180); cam.updateProjectionMatrix();
    const raw = progress(sec), old = prog; prog = still ? raw : damp(prog, raw, 7.7, dt); v = damp(v, (prog - old) / dt, 6.3, dt);
    const k = mobile ? 1.38 : 2.15, gap = mobile ? 1.12 : 1.5, x0 = Wd * (mobile ? .335 : .305), d = +isDark();
    cards.forEach((c, i) => {
      const y = H * .08 - i * gap + prog * (cards.length - 1) * gap, e = y / (H * .5); c.m.visible = Math.abs(e) < 1.25; if (!c.m.visible) return;
      const map = get(c.s, d); if (c.m.material.map !== map) { const first = !c.m.material.map; c.m.material.map = map; if (first) c.m.material.needsUpdate = true; }
      // icons swing in from the side, grow towards the middle and sway with the scroll speed
      const s = k * (1.06 - Math.min(1, Math.abs(e)) * .26);
      c.m.position.set(c.side * (x0 + e * e * (mobile ? .12 : .55)) + c.seed * (mobile ? 0 : .3), y + Math.sin(t * 1.1 + i) * .05, 0); c.m.scale.set(s, s, 1); c.m.material.opacity = clamp((2.05 - y) / .6); // gone before they reach the title
      c.m.rotation.set(clamp(v * 1.6, -.5, .5), c.side * -e * .5, c.seed * .05 + Math.sin(t * .8 + i * 1.3) * .035);
    });
    // He drops in from above, falls the whole length of the section, tucking for each somersault, and leaves below.
    const inn = 1 - clamp(prog * 11), out = clamp((prog - .93) * 14.3), flips = 3, q = clamp((prog - .05) / .88) * flips, f = Math.floor(q), z = clamp((q - f - .5) / .5), turn = f + z * z * z * (z * (z * 6 - 15) + 10), lane = Wd * (mobile ? .44 : .32), size = Math.min(3.1, lane / 1.22), sway = Math.min(1, lane / 4);
    px = damp(px, mx, 4, dt); py = damp(py, my, 4, dt);
    drop.scale.setScalar(size); drop.position.set((px * .3 + Math.sin(t * .5) * .08) * sway, still ? 0 : lerp(.75, -.95, prog) + inn * inn * 6 - out * out * 6.5 + Math.sin(t * .9) * .09, 0);
    const wind = clamp(Math.abs(v) * 14), tuck = Math.sin(Math.PI * clamp(z)) ** 1.5, mix = (1 - tuck), kind = ['dive', 'reach', 'run'], blend = z;
    if (bot) { const now = kind[f % 3], next = kind[(f + 1) % 3], W = { tuck }; W[now] = (W[now] || 0) + mix * (1 - blend); W[next] = (W[next] || 0) + mix * blend; bot.pose(falling(W, still ? 1 : t, wind)); bot.look(px * 2, py * 2, still ? 1 : t, dt); }
    const part = (turn % 1) * Math.PI * 2; if (still) body.rotation.set(.1, -.45, 0); else body.rotation.set(.22 + (f % 2 ? 0 : part), -.35 + Math.sin(t * .4) * .45 + px * .8 + (f % 2 ? part : 0), Math.sin(t * .6) * .13);
    orbit.forEach((o, i) => { o.rotation.z = t * (i ? -.7 : .9); o.parent.scale.setScalar((lane * .47 - .23 * sway) / size / .7); }); // rings are never wider than the lane
    gl.render(scene, cam);
    const [rw, rh, dp] = fit(rain); rx.setTransform(dp, 0, 0, dp, 0, 0); rx.clearRect(0, 0, rw, rh); const ink = isDark() ? '255,255,255' : '17,17,17', rush = 1 + Math.min(9, Math.abs(v) * 40);
    drops.forEach(o => { if (!still) o.y -= o.s * dt * rush; if (o.y < -o.l) o.y = 1.05; const L = o.l * rh * Math.min(2.4, .8 + rush * .2), g = rx.createLinearGradient(0, o.y * rh, 0, o.y * rh + L); g.addColorStop(0, `rgba(${ink},.45)`); g.addColorStop(1, `rgba(${ink},0)`); rx.fillStyle = g; rx.fillRect(o.x * rw, o.y * rh, 1, L); });
  });
}
