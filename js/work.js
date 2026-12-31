import * as T from './vendor/three.js';
import { $, $$, clamp, damp, fonts, lerp, still, esc, whileVisible, progress, fit, renderer, texture, image, canvas2d, wide } from './util.js';
import { toY } from './scroll.js';
import { projects } from './data.js';

const W = 1600, H = 1000, pad = n => String(n).padStart(2, '0');

async function cover(p) {
  await fonts;
  const [c, x] = canvas2d(W, H);
  const [logo, ...shots] = await Promise.all([p.logo, ...p.shots.slice(0, 3)].map(image));
  x.beginPath(); x.roundRect(0, 0, W, H, 44); x.clip();
  const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, p.bg[0]); g.addColorStop(1, p.bg[1]); x.fillStyle = g; x.fillRect(0, 0, W, H);
  [[1250, 140, 620], [260, 980, 520]].forEach(([a, b, r]) => { const o = x.createRadialGradient(a, b, 0, a, b, r); o.addColorStop(0, '#ffffff38'); o.addColorStop(1, '#ffffff00'); x.fillStyle = o; x.fillRect(0, 0, W, H); });
  x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';
  if (shots.length) {
    x.save(); x.beginPath(); x.roundRect(80, 80, 190, 190, 44); x.clip(); if (logo) x.drawImage(logo, 80, 80, 190, 190); x.restore();
    const words = p.name.split(' ').length > 1 ? ['SK Expense', 'Tracker'] : [p.name];
    let size = 150; wide(x, size); const most = Math.max(...words.map(w => x.measureText(w).width)); size = Math.min(150, size * 630 / most); wide(x, size);
    words.forEach((w, i) => x.fillText(w, 76, H - 90 - (words.length - 1 - i) * size));
    const sw = 330, sh = sw * 1391 / 640;
    shots.forEach((s, i) => { if (!s) return; x.save(); x.translate(960 + i * 285, 560 + [70, -30, 110][i]); x.rotate(.09);
      x.shadowColor = '#0006'; x.shadowBlur = 50; x.shadowOffsetY = 24; x.fillStyle = '#111'; x.beginPath(); x.roundRect(-sw / 2 - 9, -sh / 2 - 9, sw + 18, sh + 18, 56); x.fill();
      x.shadowColor = 'transparent'; x.beginPath(); x.roundRect(-sw / 2, -sh / 2, sw, sh, 48); x.clip(); x.drawImage(s, -sw / 2, -sh / 2, sw, sh); x.restore(); });
  } else if (logo) {
    const cx = 1130, cy = 480, s = 560; x.strokeStyle = '#ffffff40'; x.lineWidth = 3; for (let r = 380; r < 1300; r += 130) { x.globalAlpha = 1 - r / 1400; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.stroke(); } x.globalAlpha = 1;
    x.save(); x.shadowColor = '#0007'; x.shadowBlur = 70; x.shadowOffsetY = 34; x.beginPath(); x.roundRect(cx - s / 2, cy - s / 2, s, s, 126); x.fill(); x.shadowColor = 'transparent'; x.clip(); x.drawImage(logo, cx - s / 2, cy - s / 2, s, s); x.restore();
    wide(x, 210); x.fillText(p.name, 76, H - 90);
  }
  return c;
}

export function initWork(openProject) {
  const sec = $('#work'), n = projects.length, ring = $('.ring', sec), tabs = $('.tabs', sec), pill = $('.open', sec);
  sec.style.setProperty('--n', n); $('.total', sec).textContent = pad(n);
  $('b', pill).textContent = matchMedia('(hover:hover)').matches ? 'Click to open' : 'Tap to open';
  $('.panels', sec).innerHTML = projects.map((p, i) => `<article class="panel-item" data-at="next"><div><p class="kicker">Project ${pad(i + 1)}</p>
    <h3 class="name ${p.name.length > 12 ? 'long-name' : ''}" aria-label="${esc(p.name)}">${[...p.name].map((c, k) => `<span aria-hidden="true" style="--i:${k}">${c}</span>`).join('')}</h3></div>
    <div class="what"><p>${esc(p.what)}</p><p class="stack">${p.stack.join(' &nbsp;/&nbsp; ')}</p><div class="btns"><button class="btn" type="button" data-open="${p.id}">View project →</button>
    ${p.soon ? `<span class="soon">${p.soon}</span>` : ''}${p.links.map(([t, u]) => `<a class="btn" href="${esc(u)}" target="_blank" rel="noopener">${t} ↗</a>`).join('')}</div></div></article>`).join('');
  tabs.innerHTML = projects.map((p, i) => `<button type="button" aria-label="${esc(p.name)}">${pad(i + 1)} <span class="t">${esc(p.name)}</span></button>`).join('');
  const items = $$('.panel-item', sec), btns = $$('button', tabs);
  btns.forEach((b, i) => b.onclick = () => toY(sec.offsetTop + (sec.offsetHeight - innerHeight) * i / (n - 1)));
  sec.addEventListener('click', e => { const b = e.target.closest('[data-open]'); if (b) openProject(b.dataset.open); });
  ring.onclick = () => openProject(projects[at].id);

  let at = -1;
  const select = i => { if (i === at) return; at = i;
    items.forEach((el, k) => { el.dataset.at = k === i ? 'on' : k < i ? 'past' : 'next'; el.inert = k !== i; });
    btns.forEach((b, k) => k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
    $('.reel', sec).textContent = pad(i + 1); };
  select(0);

  const mouse = { x: 0, y: 0, px: 0, py: 0, on: false };
  ring.onpointermove = e => { const r = ring.getBoundingClientRect(); mouse.px = e.clientX - r.left; mouse.py = e.clientY - r.top; mouse.x = mouse.px / r.width * 2 - 1; mouse.y = mouse.py / r.height * 2 - 1; mouse.on = e.pointerType === 'mouse' && Math.abs(mouse.x) < .5; };
  ring.onpointerleave = () => { mouse.on = false; mouse.x = mouse.y = 0; };

  const canvas = $('canvas', ring); let gl;
  try { gl = renderer(canvas); } catch { return; }
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .1, 50), tilt = new T.Group(), spin = new T.Group();
  scene.add(tilt); tilt.add(spin); tilt.rotation.z = .075;
  const pw = 3.15, ph = pw * H / W, step = Math.PI * 2 / n, R = Math.max(2.3, (pw + .46) / step); // the ring grows so its cards never overlap
  const geo = new T.PlaneGeometry(pw, ph, 60, 1), pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) { const a = pos.getX(i) / R; pos.setX(i, Math.sin(a) * R); pos.setZ(i, Math.cos(a) * R); }
  const panels = projects.map((p, i) => {
    const m = new T.Mesh(geo, new T.MeshBasicMaterial({ transparent: true, side: T.DoubleSide, opacity: 0 })); m.rotation.y = i * step; spin.add(m); gl.compile(scene, cam);
    cover(p).then(c => { m.material.map = texture(c); gl.initTexture(m.material.map); m.material.opacity = 1; m.material.needsUpdate = true; }); return m;
  });
  let p = 0, px = 0, py = 0, pillX = 0, pillY = 0;
  whileVisible(sec, (t0, dt) => {
    const [w, h] = fit(canvas, gl); if (!w || !h) return;
    const target = progress(sec) * (n - 1), near = Math.round(target); select(clamp(near, 0, n - 1));
    const d = target - near, eased = near + Math.sign(d) * Math.pow(Math.abs(d) * 2, 2.2) / 2; // rest on each project
    p = still ? near : damp(p, eased, 7.7, dt);
    px = damp(px, mouse.x, 3.7, dt); py = damp(py, mouse.y, 3.7, dt);
    spin.rotation.y = -p * step + px * .12 - .1; tilt.rotation.x = .1 + py * .06;
    cam.aspect = w / h; const t = Math.tan(Math.PI / 12); cam.position.z = R + Math.max(1.32 / t, 1.5 / (t * cam.aspect)); cam.updateProjectionMatrix();
    panels.forEach((m, i) => { const front = Math.cos(i * step + spin.rotation.y); m.renderOrder = front; m.material.color.setScalar(lerp(.45, 1, clamp(front * 1.2 + .4))); });
    const touch = !matchMedia('(hover:hover)').matches;
    const tx = touch ? w / 2 : mouse.px, ty = touch ? h * .93 : mouse.py;
    pillX = damp(pillX, tx, 11.9, dt); pillY = damp(pillY, ty, 11.9, dt);
    pill.style.translate = `calc(${pillX}px - 50%) calc(${pillY}px - 50%)`; pill.toggleAttribute('data-on', touch || mouse.on);
    gl.render(scene, cam);
  });
}
