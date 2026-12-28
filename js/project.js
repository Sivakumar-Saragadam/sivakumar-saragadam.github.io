import { $, esc } from './util.js';
import { lenis } from './scroll.js';
import { projects } from './data.js';

const box = $('.project'); let from;
export function openProject(id) {
  const i = projects.findIndex(p => p.id === id); if (i < 0) return;
  const p = projects[i], next = projects[(i + 1) % projects.length], mid = (p.shots.length - 1) / 2;
  if (!box.open) from = document.activeElement;
  box.style.setProperty('--c1', p.bg[0]); box.style.setProperty('--c2', p.bg[1]); box.setAttribute('aria-label', p.name);
  box.innerHTML = `<div class="p-bar"><span>Siva Kumar Saragadam</span><button class="p-close" type="button">← All work</button></div>
  <div class="p-hero"><div class="p-shots">${p.shots.length ? p.shots.map((s, k) => `<img style="--k:${k - mid}" src="${s}" alt="${esc(p.name)} screenshot ${k + 1}" width="480" height="1043">`).join('') : `<img class="solo" src="${p.logo}" alt="${esc(p.name)} logo">`}</div>
  <h2 class="p-name ${p.name.length > 12 ? 'long' : ''}">${esc(p.name)}</h2>
  <div class="p-meta"><p>Project ${i + 1} / ${projects.length}<br>${p.stack.join(' / ')}</p><p>${esc(p.what)}</p><div class="btns">${p.soon ? `<span class="p-soon">${p.soon}</span>` : ''}${p.links.map(([t, u]) => `<a class="btn" href="${esc(u)}" target="_blank" rel="noopener">${t} ↗</a>`).join('')}</div></div></div>
  <p class="p-lead">${esc(p.lead)}</p>
  <ol class="p-list">${p.points.map(([h, t], k) => `<li><span>${k + 1}</span><h3>${esc(h)}</h3><p>${esc(t)}</p></li>`).join('')}</ol>
  <button class="p-next" type="button">Next project<b>${esc(next.name)}</b>${esc(next.what)}</button>`;
  $('.p-close', box).onclick = () => box.close(); $('.p-next', box).onclick = () => openProject(next.id);
  if (!box.open) box.showModal(); box.scrollTop = 0; lenis?.stop(); document.documentElement.style.overflow = 'hidden'; $('.p-close', box).focus({ preventScroll: true });
  history.replaceState(null, '', '#project-' + id);
}
box.addEventListener('close', () => { document.documentElement.style.overflow = ''; lenis?.start(); history.replaceState(null, '', location.pathname + location.search); from?.focus?.({ preventScroll: true }); });
