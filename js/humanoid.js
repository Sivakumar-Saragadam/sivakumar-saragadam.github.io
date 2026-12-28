import * as T from './vendor/three.js';
import { clamp } from './util.js';

// The Booster T1 humanoid (Apache 2.0, licence in assets/robot), simplified for the web. compact.bin is the whole robot,
// compact-limbs.bin only its hips, legs and arms.

// Soft studio reflections. One per renderer.
export function studio(gl, scene, strength = .75) { const p = new T.PMREMGenerator(gl); scene.environment = p.fromScene(new T.RoomEnvironment(), .04).texture; scene.environmentIntensity = strength; p.dispose(); }

const files = {};
const load = name => files[name] ||= fetch(`assets/robot/${name}.bin`).then(r => { if (!r.ok) throw new Error(name); return r.arrayBuffer(); }).then(buf => {
  const n = new DataView(buf).getUint32(0, true), bodies = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), base = 4 + n;
  bodies.forEach(b => b.m.forEach(m => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Uint16Array(buf, base + m.po, m.v * 4), 4, true)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(buf, base + m.no, m.v * 4), 4, true)); g.setIndex(new T.BufferAttribute(new (m.w ? Uint32Array : Uint16Array)(buf, base + m.io, m.i), 1)); m.geo = g; }));
  return bodies;
});
const quat = (o, [w, x, y, z]) => o.quaternion.set(x, y, z, w);

// Returns { g, bodies, pose }. The model faces +z with +y up, in metres, and its origin is the pelvis.
export async function humanoid(name, { shell, dark }, keep = () => true) {
  const list = await load(name), g = new T.Group(), up = new T.Group(), joints = {}, bodies = {}; g.add(up);
  up.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(0, 0, 1), new T.Vector3(1, 0, 0), new T.Vector3(0, 1, 0)));
  const nodes = []; list.forEach((b, i) => { if (!keep(b.n)) { nodes[i] = nodes[b.p]; return; }
    const o = new T.Group(), j = new T.Group(); if (i) { o.position.set(...b.t); quat(o, b.q); } o.add(j); (i ? nodes[b.p] : up).add(o); nodes[i] = bodies[b.n] = j; if (b.a) joints[b.n] = { j, k: b.a[0] ? 'x' : b.a[1] ? 'y' : 'z' };
    b.m.forEach(m => { const h = new T.Group(), s = new T.Mesh(m.geo, m.k ? dark : shell); h.position.set(...m.t); quat(h, m.q); s.position.set(...m.lo); s.scale.setScalar(m.s); s.frustumCulled = false; h.add(s); j.add(h); }); });
  return { g, bodies, pose(p) { for (const k in p) if (joints[k]) joints[k].j.rotation[joints[k].k] = p[k]; } };
}

export const metal = (color, more) => new T.MeshPhysicalMaterial({ color, metalness: .35, roughness: .3, clearcoat: .8, clearcoatRoughness: .18, side: T.DoubleSide, ...more });

// Walking. phase 0..1 is one full stride. Feet stay planted while they carry weight, so nothing slides.
// A and B are the thigh and shin, BACK the angle of the knee behind the hip, SOLE the height of the ankle.
const A = .2363, B = .28, BACK = .059, HIP = .47, SOLE = .043, STEP = .165, DUTY = .6;
export const stride = STEP * 2 / DUTY; // metres per phase
export function walk(phase) {
  const out = { waist_yaw: 0, waist_roll: 0 }, hip = HIP + Math.cos(phase * Math.PI * 4) * .009;
  [['left', 0], ['right', .5]].forEach(([s, o]) => {
    const p = (phase + o) % 1, swing = p > DUTY, u = swing ? (p - DUTY) / (1 - DUTY) : p / DUTY, e = u * u * (3 - 2 * u);
    const x = swing ? STEP * (2 * e - 1) : STEP * (1 - 2 * u), lift = swing ? Math.sin(Math.PI * u) * .07 : 0, H = hip - lift, d = Math.min(A + B - .002, Math.hypot(x, H));
    const knee = Math.PI - Math.acos(clamp((A * A + B * B - d * d) / (2 * A * B), -1, 1)), h = Math.atan2(-x, H) - Math.acos(clamp((A * A + d * d - B * B) / (2 * A * d), -1, 1));
    out[s + '_hip_pitch'] = h - BACK; out[s + '_hip_roll'] = 0; out[s + '_shoulder_yaw'] = 0; out[s + '_knee'] = knee + BACK; out[s + '_ankle_pitch'] = -(h + knee) + (swing ? Math.sin(Math.PI * Math.min(1, u * 1.25)) * .38 : 0);
    const a = Math.cos((p - .02) * Math.PI * 2), m = s === 'left' ? 1 : -1; // each arm swings against its own leg
    out[s + '_shoulder_pitch'] = a * .42 + .05; out[s + '_shoulder_roll'] = m * .24; out[s + '_elbow'] = .85 - a * .28; });
  return [compact(out), hip + SOLE]; // pose, and the height of the hips
}

// Poses for the fall, blended by weight. Left side first; the right side mirrors roll and yaw.
const poses = {
  dive: { hip_pitch: -.25, hip_roll: .42, knee: .85, ankle_pitch: .35, shoulder_pitch: -.55, shoulder_roll: 1.35, elbow: .35, wrist_roll: .3, fingers: -.25 },
  reach: { hip_pitch: .28, hip_roll: .2, knee: .55, ankle_pitch: .4, shoulder_pitch: -1.35, shoulder_roll: .95, elbow: .5, wrist_roll: 0, fingers: -.15 },
  tuck: { hip_pitch: -1.45, hip_roll: .16, knee: 1.9, ankle_pitch: .2, shoulder_pitch: -.75, shoulder_roll: .22, elbow: .35, wrist_roll: 0, fingers: -.9 },
  run: { hip_pitch: -.35, hip_roll: .1, knee: .9, ankle_pitch: .1, shoulder_pitch: .1, shoulder_roll: .38, elbow: .15, wrist_roll: 0, fingers: -.7 },
};
export function falling(weights, t, wind) {
  const o = {}; for (const s of ['left', 'right']) { const m = s === 'left' ? 1 : -1, v = {}; for (const w in weights) for (const k in poses[w]) v[k] = (v[k] || 0) + poses[w][k] * weights[w];
    const n = (f, q) => Math.sin(t * f + q + m) * (.05 + wind * .07), run = (weights.run || 0) * m;
    o[s + '_hip_pitch'] = v.hip_pitch + n(1.3, 0) - run * .55; o[s + '_hip_roll'] = m * (v.hip_roll + n(1.1, 2)); o[s + '_knee'] = Math.max(0, v.knee + n(1.6, 1) + run * .4); o[s + '_ankle_pitch'] = v.ankle_pitch + n(2, 3);
    o[s + '_shoulder_pitch'] = v.shoulder_pitch + n(1.4, 4) + run * .8; o[s + '_shoulder_roll'] = m * (v.shoulder_roll + n(1.2, 5)); o[s + '_shoulder_yaw'] = m * n(.9, 1); o[s + '_elbow'] = v.elbow + n(1.7, 2); o[s + '_wrist_roll'] = m * v.wrist_roll; o[s + '_wrist_pitch'] = n(2.1, 3);
    for (const f of ['index', 'middle']) { o[`${s}_hand_${f}_0`] = m * v.fingers; o[`${s}_hand_${f}_1`] = m * v.fingers * 1.1; } o[s + '_hand_thumb_1'] = m * .3; o[s + '_hand_thumb_2'] = m * -v.fingers * .6; }
  o.waist_yaw = Math.sin(t * .7) * .16; o.waist_roll = Math.sin(t * .9) * .06; o.waist = 0; return o;
}

// The same pose, for the compact robot: its arms rest straight out sideways and its joints have other names.
export function compact(o) {
  const r = { Waist: -o.waist_yaw, H1: o.waist_yaw * 1.6, H2: .12 + o.waist_roll };
  [['left', 'Left', 'AL', 1], ['right', 'Right', 'AR', -1]].forEach(([s, S, A, m]) => { r['Hip_Pitch_' + S] = o[s + '_hip_pitch']; r['Hip_Roll_' + S] = o[s + '_hip_roll']; r['Shank_' + S] = o[s + '_knee']; r['Ankle_Cross_' + S] = clamp(o[s + '_ankle_pitch'], -.8, .35);
    r[A + 1] = o[s + '_shoulder_pitch']; r[A + 2] = o[s + '_shoulder_roll'] - m * 1.5; r[A + 3] = o[s + '_shoulder_yaw'] + .15; r[s + '_hand'] = -m * clamp(1.5 - o[s + '_elbow'], .1, 2.2); });
  return r;
}
