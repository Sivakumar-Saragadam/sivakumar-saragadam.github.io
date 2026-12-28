import * as T from './vendor/three.js';
import { $, $$, damp, still, isDark, whileVisible, fit, renderer } from './util.js';
import icons from './icons.js';

export function initSocial() {
  const box = $('.social'), canvas = $('canvas', box); let gl;
  try { gl = renderer(canvas); } catch { return; }
  const scene = new T.Scene(), cam = new T.OrthographicCamera(0, 1, 0, -1, -2000, 2000), loader = new T.SVGLoader();
  scene.add(new T.AmbientLight('#ffffff', 1.1)); [[-2, 3, 5, 1.9], [4, -1, 3, .8]].forEach(([x, y, z, i]) => { const l = new T.DirectionalLight('#ffffff', i); l.position.set(x, y, z); scene.add(l); });
  const items = $$('a[data-icon]', box).map(a => {
    const name = a.dataset.icon, shapes = loader.parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${icons[name]}"/></svg>`).paths.flatMap(p => p.toShapes());
    const geo = new T.ExtrudeGeometry(shapes, { depth: 3.6, bevelSize: .12, bevelThickness: .12, bevelSegments: 2, curveSegments: 14 });
    geo.center(); geo.rotateX(Math.PI); geo.computeBoundingBox(); const b = geo.boundingBox; geo.scale(...Array(3).fill(1 / (b.max.y - b.min.y)));
    const mat = new T.MeshStandardMaterial({ roughness: .38, metalness: .05, color: name === 'linkedin' ? '#0f62e6' : '#fff' });
    if (name === 'instagram') {
      const p = geo.attributes.position, col = new Float32Array(p.count * 3), stops = ['#ffb545', '#f0457a', '#e23fd0', '#7a4dff'].map(c => new T.Color(c)), c = new T.Color();
      for (let i = 0; i < p.count; i++) { const k = Math.min(2.999, Math.max(0, (p.getY(i) + .5 + (.5 - (p.getX(i) + .5)) * .35) / 1.2 * 3)), j = Math.floor(k); c.copy(stops[j]).lerp(stops[j + 1], k - j).toArray(col, i * 3); }
      geo.setAttribute('color', new T.BufferAttribute(col, 3)); mat.vertexColors = true;
    }
    const m = new T.Mesh(geo, mat); scene.add(m); const it = { a, m, name, turn: 0, goal: 0 };
    const spin = () => { it.goal += Math.PI * 2; }; a.addEventListener('pointerenter', spin); a.addEventListener('focus', spin); return it;
  });
  let mx = 0, my = 0, sx = 0, sy = 0; addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; });
  whileVisible(box, (t, dt) => {
    const [w, h] = fit(canvas, gl), o = canvas.getBoundingClientRect(); if (!w) return;
    cam.right = w; cam.bottom = -h; cam.updateProjectionMatrix(); sx = damp(sx, mx, 4.4, dt); sy = damp(sy, my, 4.4, dt); const ink = isDark() ? '#f1f1ee' : '#08080a';
    items.forEach((it, i) => { const r = it.a.getBoundingClientRect(), s = Math.min(r.width * .54, r.height * .52, 240);
      it.turn = still ? 0 : damp(it.turn, it.goal, 4.4, dt); if (it.name === 'x' || it.name === 'github') it.m.material.color.set(ink);
      it.m.position.set(r.left - o.left + r.width / 2, -(r.top - o.top + (r.height - 80) / 2), 0); it.m.scale.setScalar(s);
      it.m.rotation.set(.12 + sy * .3, (i < 2 ? .35 : -.35) + sx * .5 + it.turn + (still ? 0 : Math.sin(t * .8 + i) * .1), 0); });
    gl.render(scene, cam);
  });
}
