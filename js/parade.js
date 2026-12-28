import * as T from './vendor/three.js';
import { $, $$, clamp, damp, fonts, still, isDark, whileVisible, fit, renderer, texture, canvas2d, roundShape } from './util.js';
import { humanoid, metal, walk, stride as full, studio } from './humanoid.js';
import { speed } from './scroll.js';

const font = s => `900 ${s}px ui-rounded, "SF Pro Rounded", Nunito, sans-serif`;
// One word, stretched to fill a box exactly.
function fill(x, word, X, Y, w, h, outline) { x.save(); x.font = font(200); x.textAlign = 'left'; x.textBaseline = 'alphabetic'; const m = x.measureText(word), W = m.actualBoundingBoxRight + m.actualBoundingBoxLeft, H = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, sx = w / W, sy = h / H; x.translate(X + m.actualBoundingBoxLeft * sx, Y + m.actualBoundingBoxAscent * sy); x.scale(sx, sy); if (outline) { x.lineWidth = 9; x.lineJoin = 'round'; x.strokeText(word, 0, 0); x.globalCompositeOperation = 'destination-out'; x.fillText(word, 0, 0); } else x.fillText(word, 0, 0); x.restore(); }

// Typographic poster that repeats vertically, so it can scroll on the screen for ever.
function poster(words, bg, ink) {
  const W = 512, H = 1024, [c, x] = canvas2d(W, H), [l, y] = canvas2d(W, H), n = words.length, gap = 26, sizes = words.map((w, i) => [1.5, .8, 1.15, .9][i % 4]), sum = sizes.reduce((a, b) => a + b); y.fillStyle = y.strokeStyle = ink; let top = gap / 2;
  words.forEach((w, i) => { const h = (H - gap * n) * sizes[i] / sum; const [k, z] = canvas2d(W, H); z.fillStyle = z.strokeStyle = ink; fill(z, w, 34, top, W - 68, h, i % 2); y.drawImage(k, 0, 0); top += h + gap; });
  x.fillStyle = bg; x.fillRect(0, 0, W, H); x.drawImage(l, 0, 0); const t = texture(c); t.wrapS = t.wrapT = T.RepeatWrapping; return t;
}
// Your screen: the name as a poster.
function mine() {
  const W = 900, H = 1860, [c, x] = canvas2d(W, H), g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#f0b878'); g.addColorStop(1, '#d58a4a'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = '#fff3e2'; fill(x, 'SIVA', 60, 190, W - 120, 560); x.fillStyle = '#7d1030'; fill(x, 'KUMAR', 60, 810, W - 120, 420);
  const b = x.createLinearGradient(0, H - 560, 0, H); b.addColorStop(0, '#4d0c2000'); b.addColorStop(.42, '#4d0c20'); x.fillStyle = b; x.fillRect(0, H - 560, W, 560);
  x.fillStyle = '#fff'; fill(x, 'SARAGADAM', 60, H - 330, W - 120, 130); x.font = '600 46px Geist'; x.textAlign = 'center'; x.fillStyle = '#ffd9ac'; x.fillText('Tech Lead & Full Stack Engineer', W / 2, H - 116);
  return texture(c);
}

const PW = .43, PH = .89, flat = (w, h, r) => { const s = new T.ShapeGeometry(roundShape(w, h, r), 24), p = s.attributes.position, uv = s.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5); return s; };
let shared;
function handset(map, frame) {
  shared ||= { body: new T.ExtrudeGeometry(roundShape(PW - .014, PH - .014, .068), { depth: .034, bevelSize: .007, bevelThickness: .007, bevelSegments: 5, curveSegments: 24 }).translate(0, 0, -.017), glass: flat(PW - .008, PH - .008, .066), screen: flat(PW - .034, PH - .034, .054), island: flat(.105, .03, .015), bump: new T.ExtrudeGeometry(roundShape(.19, .19, .05), { depth: .012, bevelSize: .004, bevelThickness: .004, curveSegments: 14 }), lens: new T.CylinderGeometry(.036, .036, .02, 28), key: new T.CapsuleGeometry(.005, .08, 4, 10), black: metal('#0a0a0c', { metalness: .1, roughness: .2 }) };
  const g = new T.Group(), s = shared, add = (geo, mat, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  add(s.body, frame); add(s.glass, s.black, 0, 0, .0246); add(s.screen, new T.MeshBasicMaterial({ map, toneMapped: false }), 0, 0, .0255); add(s.island, s.black, 0, PH / 2 - .05, .0262);
  add(s.bump, frame, .09, PH / 2 - .125, -.042); [[.045, .045], [.045, -.045], [-.045, 0]].forEach(([x, y]) => add(s.lens, s.black, .09 + x, PH / 2 - .125 + y, -.044).rotation.x = Math.PI / 2);
  add(s.key, frame, PW / 2 + .002, .16, 0); add(s.key, frame, -PW / 2 - .002, .2, 0); add(s.key, frame, -PW / 2 - .002, .08, 0); return g;
}

export async function initParade() {
  const foot = $('footer'), canvas = $('.sky', foot), rows = $$('.kinetic p', foot); let gl; try { gl = renderer(canvas); } catch { return; }
  const near = new Promise(ok => new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); ok(); } }, { rootMargin: '1800px' }).observe(foot));
  let shift = 0, boost = 0; whileVisible(foot, (t, dt) => { boost = damp(boost, Math.min(12, speed()), 4, dt); if (!still) shift += dt * (46 + boost * 40); rows.forEach((p, i) => { const w = p.firstElementChild.offsetWidth, x = shift * [1, .8, 1.25][i] % w; p.style.transform = `translate3d(${i % 2 ? x - w : -x}px,0,0)`; }); });
  await Promise.all([fonts, near]);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, .1, 40); gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05; studio(gl, scene, .8);
  scene.add(new T.HemisphereLight('#fff', '#a89a96', .35)); const sun = new T.DirectionalLight('#fff4e4', 2.6); sun.position.set(3, 5, 6); scene.add(sun);
  const [sc, sx] = canvas2d(256, 128), sg = sx.createRadialGradient(128, 128, 0, 128, 128, 126); sx.scale(1, .5); sg.addColorStop(0, '#00000078'); sg.addColorStop(.5, '#00000030'); sg.addColorStop(1, '#00000000'); sx.fillStyle = sg; sx.fillRect(0, 0, 256, 256); const blob = texture(sc), quad = new T.PlaneGeometry(1, 1);

  const silver = metal('#a9adb5', { metalness: .7, roughness: .27 }), black = metal('#1a1b1f', { metalness: .25 }), wine = metal('#7d1030', { metalness: .4 }), sand = metal('#d9a76c', { metalness: .45 });
  const S = .82, stride = full * S, limbs = metal('#3a3c43', { metalness: .7, roughness: .3 }), white = metal('#d3d6db', { metalness: .5, roughness: .25 }); // S: size of the legs and arms next to the phone
  async function walker(map, frame) {
    const bot = await humanoid('compact-limbs', { shell: white, dark: limbs }), g = new T.Group(), hips = new T.Group(), top = new T.Group(), unit = handset(map, frame); g.add(hips); hips.add(bot.g, top); bot.g.scale.setScalar(S); bot.g.position.set(0, .1155 * S, -.0625 * S); unit.position.y = PH / 2 + .025; top.add(unit);
    // the arms move from the missing body to the sides of the phone
    const hold = new T.Group(); hold.quaternion.copy(bot.g.children[0].quaternion); hold.scale.setScalar(S); top.add(hold); ['AL1', 'AR1'].forEach((s, i) => { const a = bot.bodies[s].parent; hold.add(a); a.position.set(0, (i ? -1 : 1) * (PW / 2 - .006) / S, .5 / S); });
    const sh = new T.Mesh(quad, new T.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false, toneMapped: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = .004; sh.scale.set(.95, .8, 1); g.add(sh); scene.add(g);
    return { g, top, step(p, yaw) { const [pose, hip] = walk(p); bot.pose(pose); hips.position.y = hip * S; hips.rotation.z = Math.sin(p * Math.PI * 2) * .025; top.rotation.y = yaw + Math.sin(p * Math.PI * 2) * .07; } };
  }
  const art = [[['SWIFT', 'iOS', 'SWIFT', 'UI'], '#f4efe8', '#8e1b3a'], [['FLUTTER', 'DART', 'BUILD', 'ONCE'], '#0b2a4a', '#6fd0ff'], [['FAST', 'API', 'PYTHON', 'REST'], '#04615a', '#c9fff2'], [['AI', 'AGENTS', 'THINK', 'DO'], '#17171a', '#e8b06f'], [['SHIP', 'IT', 'AGAIN', 'NOW'], '#8e1b3a', '#ffe9d2'], [['CODE', 'TEST', 'MERGE', 'CI/CD'], '#e2a261', '#2a0a14'], [['SUPA', 'BASE', 'POSTGRES', 'SQL'], '#101312', '#4be0a0']];
  let main, crowd; try { main = await walker(mine(), sand);
    crowd = await Promise.all([[0, silver, -1.4, 1, .04], [3, black, -1.4, 1, .54], [1, black, -2.3, -1, .1], [4, wine, -2.3, -1, .43], [2, silver, -2.3, -1, .77], [5, sand, -3.6, 1, .3], [6, black, -3.6, 1, .8]].map(async ([a, f, z, dir, at], i) => { const map = poster(...art[a]), w = await walker(map, f); return { ...w, map, z, dir, at, i }; })); } catch { return; }
  gl.compile(scene, cam);
  let rise = 0, mx = 0, px = 0, way = .5, steps = 0; foot.addEventListener('pointermove', e => mx = e.clientX / innerWidth - .5);
  whileVisible(canvas, (t, dt) => {
    const [w, h] = fit(canvas, gl); if (!w) return; if (still) t = 2.4; const tight = w < 760, tall = Math.max(tight ? 2.05 : 1.84, 1.28 * h / w), D = tall / 2 / Math.tan(Math.PI * 12 / 180);
    px = damp(px, mx, 3, dt); cam.aspect = w / h; cam.updateProjectionMatrix(); cam.position.set(px * .5, tall * .5 + .12, D); cam.lookAt(px * .15, tall * .5 - (tight ? .26 : .1), 0);
    const seen = clamp(1.1 - foot.getBoundingClientRect().top / innerHeight); rise = still ? 1 : damp(rise, seen, 3, dt); const e = 1 - (1 - clamp(rise)) ** 2;
    // Your phone strolls from side to side at the front. The path is a flat figure of eight, so it always turns round
    // facing you, and the steps follow the distance covered, so its feet never slide.
    if (still) { main.g.position.set(0, 0, 0); main.g.rotation.y = -.2; main.step(.1, 0); }
    else {
      const A = Math.max(.42, tall / 2 * cam.aspect - (tight ? .24 : .5)), B = A * .24, dx = A * Math.cos(way), dz = -2 * B * Math.cos(way * 2), len = Math.hypot(dx, dz), go = Math.min(dt, .05) * stride * .95, face = Math.atan2(dx, dz);
      way += go / len; steps += go / stride; main.g.position.set(A * Math.sin(way), 0, -B * Math.sin(way * 2) - (tight ? .42 : .72) + (e - 1) * 4.5); main.g.rotation.y = face; main.step(steps % 1, -face * .66);
    }
    crowd.forEach(c => { const half = Math.tan(Math.PI * 12 / 180) * (D - c.z) * cam.aspect + .7, pace = .88 + c.i * .03, p = t * pace + c.i * .37, span = Math.max(half * 2, 4.4), x = ((c.at * span + p * stride) % span) - span / 2;
      c.g.visible = Math.abs(x) < half + .2; if (!c.g.visible) return; c.g.position.set(x * c.dir, 0, c.z); c.g.rotation.y = c.dir * Math.PI * .5; c.step(p % 1, c.dir * -.98); c.map.offset.y = -t * .06 * (c.i % 2 ? 1 : -1); });
    gl.render(scene, cam);
  });
}
