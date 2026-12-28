import * as T from './vendor/three.js';
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
// Frame-rate independent easing: k is how quickly a reaches b.
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const isDark = () => document.documentElement.dataset.theme === 'dark';
export const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Canvas sharpness. Steps down by itself if a device cannot keep up.
const quality = { dpr: Math.min(1.75, devicePixelRatio), slow: 0 };
function watch(gap) { if (gap > .1) return; quality.slow = quality.slow * .97 + (gap > .022 ? .03 : 0); if (quality.slow > .5 && quality.dpr > 1) { quality.dpr = Math.max(1, quality.dpr - .25); quality.slow = 0; } }

// Calls fn(seconds, delta) every frame, only while el is near the viewport.
export function whileVisible(el, fn) {
  let on = false, last = 0;
  const tick = ms => { if (!on) return; const t = ms / 1000; if (last) watch(t - last); fn(t, Math.min(.05, t - last || .016)); last = t; requestAnimationFrame(tick); };
  new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) last = 0, requestAnimationFrame(tick); }, { rootMargin: '100px' }).observe(el);
}
// 0..1 progress through a tall section with a sticky stage.
export const progress = sec => clamp(-sec.getBoundingClientRect().top / Math.max(1, sec.offsetHeight - innerHeight));

// Keeps a 2D canvas or a WebGL renderer the size of its box. Returns [width, height].
export function fit(canvas, renderer) {
  const w = canvas.clientWidth, h = canvas.clientHeight, d = quality.dpr;
  if (canvas._w !== w || canvas._h !== h || canvas._d !== d) {
    Object.assign(canvas, { _w: w, _h: h, _d: d });
    if (renderer) { renderer.setPixelRatio(d); renderer.setSize(w, h, false); } else { canvas.width = w * d; canvas.height = h * d; }
  }
  return [w, h, d];
}
export const renderer = canvas => new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
export function texture(canvas) {
  const t = new T.CanvasTexture(canvas); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}
export const image = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
export const canvas2d = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
export const fonts = Promise.all([document.fonts.load('800 40px Nunito'), document.fonts.load('600 40px Geist')]).catch(() => {});
export function wide(ctx, size, face = 'title') { ctx.font = face === 'title' ? `800 ${size}px ui-rounded, "SF Pro Rounded", Nunito, sans-serif` : `600 ${size}px Geist`; }
export function roundShape(w, h, r) {
  const s = new T.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}
