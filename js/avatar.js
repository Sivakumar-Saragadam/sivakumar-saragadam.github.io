import * as T from './vendor/three.js';
import { clamp, damp, canvas2d, texture } from './util.js';

// A stylised 3D avatar of Siva, sculpted for this site from his portrait. assets/avatar.bin holds the sculpted parts.
// Measurements are in head units: the chin is at -1 and the crown at +1. The left limbs are mirrored for the right side.
const EYE = [.282, .035, .415], R = .232, HIP = -4.02, KNEE = -1.55, ELBOW = -1.16;

const load = async url => {
  const r = await fetch(url); if (!r.ok) throw new Error(url); const buf = await r.arrayBuffer(), n = new DataView(buf).getUint32(0, true), base = 4 + n, list = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), out = {};
  const lin = Uint16Array.from({ length: 256 }, (_, i) => { const c = i / 255; return 65535 * (c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4); });
  for (const k in list) { const m = list[k], g = new T.BufferGeometry(), p = new Uint16Array(buf, base + m.p, m.v * 4), pos = new Float32Array(m.v * 3), col = new Uint16Array(m.v * 4), c = new Uint8Array(buf, base + m.c, m.v * 4);
    for (let i = 0; i < m.v; i++) for (let j = 0; j < 3; j++) { pos[i * 3 + j] = p[i * 4 + j] / 65535 * m.s + m.o[j]; col[i * 4 + j] = lin[c[i * 4 + j]]; }
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(buf, base + m.n, m.v * 4), 4, true)); g.setAttribute('color', new T.BufferAttribute(col, 4, true)); g.setIndex(new T.BufferAttribute(new (m.w ? Uint32Array : Uint16Array)(buf, base + m.t, m.i), 1)); out[k] = g; }
  return out;
};

const mat = o => new T.MeshPhysicalMaterial({ vertexColors: true, ...o });
// Cloth and strands: fine relief added to the normals, so the model itself can stay light.
const relief = (m, code) => { m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{ float h = (${code}) * (1. - smoothstep(.010, .026, length(fwidth(vAt)))); vec3 dx = dFdx(vViewPosition), dy = dFdy(vViewPosition); vec3 r1 = cross(dy, normal), r2 = cross(normal, dx); float det = dot(dx, r1); vec3 gr = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); normal = normalize(abs(det) * normal + gr); }`); }; m.customProgramCacheKey = () => code; return m; };
// Bends a limb smoothly around its joint instead of folding it like a hinge.
const bendy = (m, pivot, soft) => { const u = { value: 0 }, before = m.onBeforeCompile, key = m.customProgramCacheKey?.() || ''; m.onBeforeCompile = (s, r) => { before.call(m, s, r); s.uniforms.uBend = u;
  s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float uBend; vec3 bendAt(vec3 p, float y) { float a = uBend * smoothstep(${soft.toFixed(2)}, -${soft.toFixed(2)}, y - (${pivot.toFixed(3)})), c = cos(a), s = sin(a); return vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c); }`)
    .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = bendAt(objectNormal, position.y);').replace('#include <begin_vertex>', `#include <begin_vertex>\ntransformed = bendAt(position - vec3(0., ${pivot.toFixed(3)}, 0.), position.y) + vec3(0., ${pivot.toFixed(3)}, 0.);`); }; m.customProgramCacheKey = () => key + 'bend' + pivot; return [m, u]; };

function iris() {
  const [c, x] = canvas2d(512, 512), g = (r, s) => { const q = x.createRadialGradient(256, 256, 0, 256, 256, r); s.forEach(([o, v]) => q.addColorStop(o, v)); return q; };
  x.fillStyle = g(256, [[0, '#fbf6f1'], [.62, '#f3ebe5'], [1, '#d9b9ac']]); x.fillRect(0, 0, 512, 512);
  x.save(); x.beginPath(); x.arc(256, 262, 150, 0, 7); x.clip(); const q = x.createLinearGradient(0, 112, 0, 412); [[0, '#1c0c05'], [.45, '#4a230d'], [1, '#a45c24']].forEach(s => q.addColorStop(...s)); x.fillStyle = q; x.fillRect(0, 0, 512, 512);
  x.lineWidth = 2; for (let i = 0; i < 110; i++) { const a = i / 110 * Math.PI * 2, r = 108 + (i * 37 % 19); x.strokeStyle = i % 2 ? '#d08a4640' : '#1c0d0740'; x.beginPath(); x.moveTo(256 + Math.cos(a) * 66, 262 + Math.sin(a) * 66); x.lineTo(256 + Math.cos(a) * r, 262 + Math.sin(a) * r); x.stroke(); }
  const e = x.createRadialGradient(256, 262, 108, 256, 262, 150); e.addColorStop(0, '#12070300'); e.addColorStop(.8, '#120703d0'); e.addColorStop(1, '#120703'); x.fillStyle = e; x.fillRect(0, 0, 512, 512); x.restore();
  x.fillStyle = '#080404'; x.beginPath(); x.arc(256, 262, 72, 0, 7); x.fill(); x.fillStyle = '#ffffff'; x.beginPath(); x.arc(210, 208, 30, 0, 7); x.fill(); x.fillStyle = '#ffffff70'; x.beginPath(); x.arc(306, 322, 14, 0, 7); x.fill();
  return texture(c);
}

// Returns { g, pose, look }. He faces +z with +y up and his origin is the hips, about one unit tall after scaling.
export async function avatar(url = 'assets/avatar.bin') {
  const part = await load(url), g = new T.Group(), all = new T.Group(); g.add(all); all.position.y = -HIP;
  const add = (geo, m, to) => { const o = new T.Mesh(geo, m); o.frustumCulled = false; to.add(o); return o; }, group = (to, x, y, z) => { const o = new T.Group(); o.position.set(x, y, z); to.add(o); return o; };
  const knit = 'sin(vAt.x * 62.) * .0050 + sin(vAt.y * 80. + sin(vAt.x * 62.) * 1.4) * .0028', cloth = 'sin((vAt.x + vAt.y) * 90.) * .0014';
  const skin = mat({ roughness: .58, specularIntensity: .45, emissive: '#7a3014', emissiveIntensity: .07, sheen: .25, sheenColor: '#ff9d78', sheenRoughness: .5 }), wool = () => relief(mat({ roughness: .86, sheen: .18, sheenColor: '#c8486a', sheenRoughness: .55 }), knit), denim = () => relief(mat({ roughness: .82 }), cloth);
  const spine = group(all, 0, -3.6, 0), top = group(spine, 0, 3.6, 0); add(part.sweater, wool(), top); add(part.neck, skin, top); add(part.zip, mat({ roughness: .28, metalness: .9 }), top); add(part.pelvis, denim(), all);
  const nod = group(top, 0, -1.15, -.15), head = group(nod, 0, .90, .15); head.scale.setScalar(.94);
  add(part.skin, skin, head); add(part.beard, mat({ roughness: .62 }), head); add(part.hair, mat({ roughness: .5, sheen: .1, sheenColor: '#a06a48', sheenRoughness: .4 }), head); add(part.teeth, mat({ roughness: .25 }), head);
  const ball = new T.SphereGeometry(R, 40, 28), P = ball.attributes.position, uv = ball.attributes.uv; for (let i = 0; i < P.count; i++) uv.setXY(i, P.getX(i) / R / 2 + .5, P.getY(i) / R / 2 + .5);
  const white = new T.MeshPhysicalMaterial({ map: iris(), roughness: .12, clearcoat: 1, clearcoatRoughness: .05 }), lid = new T.SphereGeometry(R + .008, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), shade = new T.MeshPhysicalMaterial({ color: '#7a4630', roughness: .55, side: T.DoubleSide });
  const eyes = [], lids = []; for (const s of [1, -1]) { const o = group(head, s * EYE[0], EYE[1], EYE[2]); eyes.push(add(ball, white, o)); lids.push(add(lid, shade, o)); }
  const limbs = [1, -1].map(s => {
    const [w, elbow] = bendy(wool(), ELBOW, .3), [d, knee] = bendy(denim(), KNEE, .36), side = group(top, 0, 0, 0), low = group(all, 0, 0, 0); side.scale.x = low.scale.x = s;
    const arm = group(side, .88, -1.73, -.16); add(part.sleeve, w, arm); const fore = group(arm, 0, ELBOW, 0), hand = group(fore, 0, -2.2 - ELBOW, 0); add(part.hand, skin, hand);
    const leg = group(low, .32, HIP, -.12); leg.scale.setScalar(1.14); add(part.leg, d, leg); const shin = group(leg, 0, KNEE, 0), foot = group(shin, 0, -3.06 - KNEE, 0); add(part.shoe, mat({ roughness: .5 }), foot);
    return { s, elbow, knee, arm, fore, hand, leg, shin, foot };
  });
  let gx = 0, gy = 0;
  return { g, head: nod,
    pose(o) { limbs.forEach(l => { const k = (l.s > 0 ? 'left' : 'right') + '_', e = -clamp(1.5 - o[k + 'elbow'], 0, 2.1), n = Math.max(0, o[k + 'knee']);
      l.arm.rotation.set(o[k + 'shoulder_pitch'], 0, .1 + l.s * o[k + 'shoulder_roll']); l.elbow.value = l.fore.rotation.x = e; l.hand.rotation.set(o[k + 'wrist_pitch'] || 0, 0, 0);
      l.leg.rotation.set(o[k + 'hip_pitch'], 0, .02 + l.s * o[k + 'hip_roll']); l.knee.value = l.shin.rotation.x = n; l.foot.rotation.x = clamp(o[k + 'ankle_pitch'], -.7, .5); });
      spine.rotation.set(0, o.waist_yaw * .7, o.waist_roll); nod.rotation.set(-.04, o.waist_yaw * -.5, o.waist_roll * .6); },
    // eyes follow (x, y), each from -1 to 1, and blink now and then
    look(x, y, t, dt) { gx = damp(gx, x, 8, dt); gy = damp(gy, y, 8, dt); eyes.forEach(e => e.rotation.set(gy * .22, gx * .3, 0)); const b = t % 3.7, c = b < .2 ? Math.sin(b / .2 * Math.PI) : 0; lids.forEach(l => l.rotation.x = -1.05 + c * 1.5); } };
}
