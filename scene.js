/* 3D render for the header, drawn live with WebGL and no library. Four scenes
   turn into each other: a phone, the connected world, a robot and an AI chip.
   makeScene(canvas, ready, failed) returns { draw }, or null without 3D graphics. */
(() => {
  // Simplified coastlines as longitude, latitude pairs
  const LAND = [
    [-17,15,-16,21,-10,29,-6,35.5,3,37,10,37,11,33.5,20,31,25,32,32,31,35,27,37,21,43,11.5,51,12,47,4,40,-3,40.5,-14.5,35,-20,35.5,-24,32.5,-28,27,-34,18.5,-34.5,14.5,-22.5,12,-17,13.5,-9,9,-1,9.5,4,4,6.5,-4,5,-8,4.5,-13,8.5],
    [-9,37,-9,43,-1.5,43.5,-4.5,48.5,2,51,8,54,8.5,57,10.5,57.5,11,54,20,54.5,24,59,30,60,22,60.5,25,65.5,18,62,18,60,16,56.5,12.5,56,11,59,5.5,59,5,62,13,66.5,20,70,28,71,41,67,34,66.5,38,64,44,66.5,55,68.5,68,68.5,73,72.5,81,73.5,104,77.5,113,74,130,71,140,73,160,70,180,69,180,65,170,60,163,59,162,55,156.5,51,156,57,163,62,155,59.5,142,59,135,54.5,141,52.5,140,48,135,43.5,130,42.5,129,36,126.5,34.5,125,39.5,121.5,40.5,118,39,122,37,119.5,35,122,30,118,24,110,21,106,19.5,109,12.5,105,9,101,13,100,9,103.5,1.5,101,3,98.5,8,98,16,94.5,16,91.5,22.5,87,21.5,80.5,15.5,80,12,77.5,8,73,17,72.5,21,67,24.5,57,25.5,51,28,48,30,50,26.5,56,26,59.5,22.5,55,17,44,12.8,39,21,35,28,35,32,36,36.5,28,36.5,27,40,33,42,41,41,37,45,31,46.5,28,43.5,28.5,41.2,23.5,40.5,23,37,19.5,41.5,13.5,45.5,18.5,40,16,38,12,42,8.5,44.3,3,43,0,39.5,-2,36.8,-5.5,36],
    [-5,50,1,51,1.5,53,-2,56,-3,58.5,-6,57,-3.5,54.5,-5,52], [-10,52,-6,52.5,-6,55,-9,54.5], [-24,65,-19,63.5,-14,65,-17,66.5,-22,66.3],
    [130,31.5,136,33.8,140.8,36,142,40,145,43.5,141.8,45.3,140,42,139.5,38.5,136,36,131,34.5], [79.8,9.5,82,7.5,80.5,6,79.7,8],
    [44,-25,47,-25,50.5,-15.5,49,-12,44,-17], [95,5.5,99,3,106,-5.5,102,-4], [105,-6.3,114,-7.3,114,-8.7,106,-7.7],
    [109,1.5,113,3.5,117,7,119,5,117.5,1,116,-4,110.5,-3], [119.5,0,125,1.5,121,-1,122.5,-4.5,119.5,-5], [131,-1,138,-1.8,145,-4.5,150.5,-10.5,143,-9,138,-8,133,-4],
    [120.5,18,122,18,124,12.5,126.5,7,122.5,7.5,120,14],
    [114,-22,122,-18,127,-14,131,-12,136.5,-12,136,-15,140.5,-17.5,142.5,-11,146,-19,153,-25.5,153,-31,150,-37.5,144,-38.5,138,-35,131,-31.5,124,-33.5,115.5,-34.5],
    [173,-35,178,-38,171,-46,167,-46,173,-41],
    [-168,66,-156,71,-128,70,-115,68,-95,68.5,-94,72,-82,69,-87,64.5,-94,60,-92,57,-82,55,-80,51.5,-79,55,-77,62.5,-70,61,-65,59,-56,52.5,-66,50,-60,46.5,-70,43.5,-74,40,-76,35,-81,31,-80,25.5,-82.5,28.5,-84,30,-90,29.5,-97,27.5,-97.5,22,-94,18,-90.5,21,-87,21,-88.5,16,-83.5,15,-83.5,10.5,-79.5,9.5,-77.5,8,-80,7.3,-86,11.5,-94,16,-105,20,-109,25.5,-114.5,31.5,-110,23.5,-115,29,-117.5,33.5,-124,40,-124,48,-132,55.5,-142,60,-152,59,-162,55,-158,58.5,-165,61],
    [-73,78,-60,82,-30,83.5,-18,78,-22,71,-40,65,-44,60,-53,66,-56,74], [-80,73,-68,69,-62,66,-72,63,-78,65,-88,71], [-90,77,-75,78.5,-62,82.5,-90,81.5], [-118,71,-105,73,-102,69,-115,69], [-85,22,-80,23,-74.5,20,-78,20],
    [-77.5,8,-72,12,-62,10.5,-52,5,-50,0,-44,-2.5,-35,-6,-39,-14,-41,-22,-48,-26,-53,-33.5,-58,-35,-57,-38,-62,-39,-65,-42,-66,-48,-69,-52,-65,-55,-72,-54,-75.5,-48,-73.5,-38,-71,-30,-70,-18.5,-76,-14,-81,-5,-80,1],
    [-180,-78,-150,-77,-100,-73,-65,-65,-60,-75,-20,-73,30,-69,90,-66,140,-66.5,170,-72,180,-78,180,-90,-180,-90],
  ];
  const worldMap = () => {
    const big = document.createElement('canvas'), small = document.createElement('canvas');
    big.width = 1024; big.height = 512; small.width = 256; small.height = 128;
    const c = big.getContext('2d'), s = small.getContext('2d');
    const fill = (shape, color) => {
      c.fillStyle = color;
      c.beginPath();
      for (let i = 0; i < shape.length; i += 2) c.lineTo((shape[i] + 180) / 360 * 1024, (90 - shape[i + 1]) / 180 * 512);
      c.fill();
    };
    c.fillRect(0, 0, 1024, 512);
    for (const shape of LAND) fill(shape, '#fff');
    fill([48,46,53,46,53,38,49,38], '#000');
    s.imageSmoothingQuality = 'high';
    s.drawImage(big, 0, 0, 256, 128);
    return small;
  };

  const VERTEX = 'attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }';
  const FRAGMENT = `
precision highp float;
uniform vec2 uRes, uTilt, uAge;
uniform float uFrom, uTo, uMix, uDark;
uniform sampler2D uWorld;

mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }

// Site colors: terracotta, cream and ink, with warm lights. Values above 1 glow.
#define TERRA lin(vec3(.72, .22, .09))
#define PEACH lin(vec3(1., .55, .40))
#define CREAM lin(vec3(.97, .93, .86))
#define INK mix(lin(vec3(.13, .13, .125)), lin(vec3(.30, .29, .28)), uDark)
#define GLOW vec3(2.1, .52, .17)

float box2(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
float box3(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
float line2(vec2 p, vec2 a, vec2 b) { p -= a; b -= a; return length(p - b * clamp(dot(p, b) / dot(b, b), 0., 1.)); }
float line3(vec3 p, vec3 a, vec3 b) { p -= a; b -= a; return length(p - b * clamp(dot(p, b) / dot(b, b), 0., 1.)); }
float oval(vec3 p, vec3 r) { float k = length(p / r); return k * (k - 1.) / max(length(p / (r * r)), .001); }

// Joins two shapes like soft clay, blending their colors too. x is distance, yzw is color.
vec4 melt(vec4 a, vec4 b, float k) {
  float h = clamp(.5 + .5 * (b.x - a.x) / k, 0., 1.);
  return vec4(mix(b.x, a.x, h) - k * h * (1. - h), mix(b.yzw, a.yzw, h));
}
vec4 add(vec4 a, vec4 b) { return a.x < b.x ? a : b; }

// 1. Mobile apps: a phone with its app icons floating above the screen
vec4 phone(vec3 p, float t) {
  p.xy *= rot(-.2); p.xz *= rot(.50 - .32 * sin(t * .6 + .6)); p.yz *= rot(.16);
  vec2 w = vec2(box2(p.xy, vec2(.49, .98), .17), abs(p.z) - .055);
  vec3 c = INK;
  if (p.z > .06 && box2(p.xy, vec2(.445, .935), .13) < 0. && box2(p.xy - vec2(0., .83), vec2(.12, .034), .034) > 0.) {
    c = mix(TERRA, PEACH, smoothstep(-.8, .9, p.y + p.x * .4));
    // A live chart at the bottom of the screen
    float bar = floor((p.x + .36) / .12), up = .10 + .13 * (.5 + .5 * sin(bar * 1.9 + t * 1.6));
    if (abs(p.x) < .355 && abs(fract((p.x + .36) / .12) - .5) < .33 && p.y > -.76 && p.y < -.76 + up) c = CREAM * 1.25;
  }
  vec4 d = vec4(min(max(w.x, w.y), 0.) + length(max(w, 0.)) - .03, c);
  if (p.z < -.02) d = add(d, vec4(box3(p - vec3(-.24, .72, -.09), vec3(.16, .16, .04), .04), INK));
  for (int i = 0; i < 6; i++) {
    float f = float(i), side = mod(f, 2.) < .5 ? -.19 : .19;
    vec3 o = p - vec3(side, .50 - floor(f * .5) * .36, .21 + .07 * sin(t * 1.1 + f * 1.7));
    float light = mod(f + floor(f * .5), 2.);
    vec3 tile = light < .5 ? CREAM : INK, mark = light < .5 ? TERRA : PEACH * 1.2;
    if (o.z > .04) {
      vec2 g = o.xy;
      float m = f < .5 ? min(line2(vec2(abs(g.x), abs(g.y)), vec2(.085, 0.), vec2(.04, .05)) - .012, 1.)
        : f < 1.5 ? abs(length(g) - .055) - .014
        : f < 2.5 ? length(vec2(abs(abs(g.x) - .03) - .03, g.y)) - .017
        : f < 3.5 ? min(box2(g - vec2(-.05, -.03), vec2(.014, .03), .01), min(box2(g - vec2(0., -.01), vec2(.014, .05), .01), box2(g - vec2(.05, .01), vec2(.014, .07), .01)))
        : f < 4.5 ? min(box2(g, vec2(.065, .016), .012), box2(g, vec2(.016, .065), .012))
        : max(abs(g.y) * .866 + g.x * .5, -g.x) - .036;
      if (m < 0.) tile = mark;
    }
    d = melt(d, vec4(box3(o, vec3(.135, .135, .05), .048), tile), .045);
  }
  return d;
}

// 2. The connected world: a globe with links going out from Hyderabad
vec3 place(float lon, float lat) { lon = radians(lon); lat = radians(lat); return vec3(sin(lon) * cos(lat), sin(lat), cos(lon) * cos(lat)); }
vec4 link(vec4 d, vec3 p, vec3 a, vec3 b, float t) {
  vec3 m = normalize(a + b), x = normalize(b - a), z = cross(x, m);
  float R = .75, k = dot(a, m), s = R * sqrt(1. - k * k), y = R * k, top = R + .12 + .26 * (1. - k);
  float y0 = (top * top - s * s - y * y) / (2. * (top - y)), ra = top - y0;
  vec2 sc = vec2(s, y - y0) / ra;
  vec3 q = vec3(dot(p, x), dot(p, m) - y0, dot(p, z));
  float along = atan(q.x, q.y) / atan(sc.x, sc.y) * .5 + .5;
  q.x = abs(q.x);
  float e = sc.y * q.x > sc.x * q.y ? dot(q.xy, sc) : length(q.xy);
  float pulse = smoothstep(.16, 0., abs(along - fract(t) * 1.3 + .15));
  return add(d, vec4(sqrt(max(dot(q, q) + ra * ra - 2. * ra * e, 0.)) - .0075 - .011 * pulse, mix(PEACH, GLOW, pulse)));
}
vec4 globe(vec3 p, float t) {
  p.xy *= rot(.12);
  vec3 o = p; o.yz *= rot(.32); o.xy *= rot(.38);
  p = vec3(p.x, p.y * .955 + p.z * .296, p.z * .955 - p.y * .296);
  float l = radians(8. + t * 7.);
  p = vec3(p.x * cos(l) + p.z * sin(l), p.y, p.z * cos(l) - p.x * sin(l));
  float r = length(p);
  vec4 d = vec4(r - .74, INK);
  if (r < .9) {
    float lon = atan(p.x, p.z), lat = asin(clamp(p.y / r, -1., 1.));
    float land = smoothstep(.36, .60, texture2D(uWorld, vec2(lon / 6.28318 + .5, lat / 3.14159 + .5)).r);
    vec2 grid = abs(fract(vec2(lon, lat) / .2618 + .5) - .5) * vec2(cos(lat), 1.);
    vec3 sea = mix(INK, mix(INK, PEACH, .38), smoothstep(.030, .012, min(grid.x, grid.y)));
    d = vec4(r - .74 - .020 * land, mix(sea, mix(TERRA, PEACH, .25 + .35 * (p.y + .3)), land));
  }
  vec3 home = place(78.5, 17.4);
  float beat = fract(t * .7);
  d = add(d, vec4(length(p - home * .79) - .034, GLOW));
  float rim = length(vec2(length(p - home * dot(p, home)) - .05 - .13 * beat, dot(p, home) - .765)) - .007 * (1. - beat);
  d = add(d, vec4(rim, GLOW));
  d = link(d, p, home, place(0., 51.5), t * .45);
  d = link(d, p, home, place(139.7, 35.7), t * .45 + .3);
  d = link(d, p, home, place(28., -26.), t * .45 + .6);
  d = link(d, p, home, place(151., -33.8), t * .45 + .8);
  // Orbit with two satellites
  d = add(d, vec4(length(vec2(length(o.xz) - 1.04, o.y)) - .006, mix(INK, CREAM, uDark * .6)));
  float a = t * .7 + .6;
  vec3 s = o - vec3(1.04 * cos(a), 0., 1.04 * sin(a)); s.xz *= rot(-a);
  d = add(d, vec4(box3(s, vec3(.065), .022), CREAM));
  s = o + vec3(1.04 * cos(a), 0., 1.04 * sin(a));
  return add(d, vec4(length(s) - .06, TERRA));
}

// 3. AI agents: a friendly robot that looks around, blinks and waves
vec4 robot(vec3 p, float t) {
  p.y += .02 - .03 * sin(t * 1.6);
  p.xz *= rot(-.22 + .12 * sin(t * .7));
  vec3 h = p - vec3(0., .30, 0.);
  h.xz *= rot(.32 * sin(t * .9)); h.xy *= rot(.09 * sin(t * 1.3)); h.yz *= rot(-.05);
  vec4 d = vec4(box3(h, vec3(.50, .39, .36), .20), CREAM);
  vec3 face = INK * .8;
  if (h.z > .3) {
    float open = 1. - .9 * smoothstep(.05, 0., abs(fract(t * .29) - .5) - .012);
    vec2 e = vec2(abs(h.x) - .16, h.y - .035);
    float mark = length(max(abs(e / vec2(1., open)) - vec2(0., .045), 0.)) - .052;
    vec2 g = h.xy - vec2(0., -.075);
    float smile = max(abs(length(g) - .075) - .013, g.y + .035);
    if (min(mark, smile) < 0.) face = GLOW;
  }
  d = melt(d, vec4(box3(h - vec3(0., 0., .30), vec3(.385, .265, .10), .095), face), .02);
  vec3 q = vec3(abs(h.x), h.yz);
  d = melt(d, vec4(box3(q - vec3(.53, 0., 0.), vec3(.055, .14, .14), .05), TERRA), .03);
  d = melt(d, vec4(line3(h, vec3(0., .38, 0.), vec3(0., .56, 0.)) - .022, INK), .05);
  float call = .5 + .5 * sin(t * 4.);
  d = add(d, vec4(length(h - vec3(0., .61, 0.)) - .065, mix(TERRA, GLOW, call)));

  vec3 b = p - vec3(0., -.50, 0.);
  d = melt(d, vec4(line3(p, vec3(0., -.05, 0.), vec3(0., -.3, 0.)) - .10, INK), .03);
  vec3 suit = mix(TERRA, PEACH, smoothstep(-.35, .45, b.y));
  if (b.z > .15) {
    float core = length(b.xy - vec2(0., .03));
    if (core < .10) suit = core < .072 ? GLOW * (.75 + .35 * sin(t * 3.)) : INK;
  }
  d = melt(d, vec4(box3(b, vec3(.33, .29, .25), .17), suit), .02);
  // Left arm rests, right arm waves
  vec3 elbow = vec3(.56, -.34, .10), hand = vec3(.72 + .10 * sin(t * 5.), .02, .22);
  d = melt(d, vec4(min(line3(p, vec3(.30, -.36, 0.), elbow), line3(p, elbow, hand)) - .062, INK), .03);
  d = melt(d, vec4(length(p - hand) - .105, CREAM), .04);
  elbow = vec3(-.50, -.55, .06);
  d = melt(d, vec4(min(line3(p, vec3(-.30, -.36, 0.), elbow), line3(p, elbow, vec3(-.45, -.74, .20))) - .062, INK), .03);
  return melt(d, vec4(length(p - vec3(-.45, -.76, .22)) - .10, CREAM), .04);
}

// 4. On-device AI: a processor with signals running through it
vec4 spark(vec4 d, vec3 p, float s, vec3 c) {
  p /= s;
  float a = min(oval(p, vec3(.17, .034, .034)), oval(p, vec3(.034, .22, .034)));
  a = melt(vec4(a, c), vec4(length(p) - .045, c), .07).x;
  return add(d, vec4(a * s, c));
}
vec4 chip(vec3 p, float t) {
  vec3 w = p;
  p.yz *= rot(.52 + .06 * sin(t * .8)); p.xy *= rot(.30); p.xz *= rot(.20 + .28 * sin(t * .55));
  vec4 d = vec4(box3(p, vec3(.60, .60, .085), .07), INK);
  // Gold legs on all four sides, with signals passing through them
  vec2 q = abs(p.x) > abs(p.y) ? p.xy : p.yx;
  float n = clamp(floor(q.y / .19 + .5), -2., 2.), hot = smoothstep(.75, 1., sin(t * 3. + n * 1.3 + (q.x > 0. ? 2. : 0.)));
  d = add(d, vec4(box3(vec3(abs(q.x) - .66, q.y - n * .19, p.z), vec3(.125, .036, .030), .018), mix(PEACH, GLOW, hot)));
  if (p.z > .06) {
    // Circuit lines between the legs and the core
    float trace = abs(q.y - n * .19 * smoothstep(.40, .56, abs(q.x)) - n * .13 * (1. - smoothstep(.40, .56, abs(q.x))));
    if (trace < .011 && abs(q.x) > .36 && abs(q.x) < .60) d.yzw = mix(PEACH, GLOW, hot);
  }
  d = add(d, vec4(box3(p - vec3(0., 0., .09), vec3(.36, .36, .06), .05), mix(TERRA, PEACH, smoothstep(-.4, .5, p.x + p.y))));
  vec2 g = p.xy + vec2(.035, .005);
  float ai = min(min(line2(g, vec2(-.20, -.14), vec2(-.085, .15)), line2(g, vec2(.03, -.14), vec2(-.085, .15))), min(line2(g, vec2(-.155, -.045), vec2(-.015, -.045)), line2(g, vec2(.17, -.14), vec2(.17, .15)))) - .034;
  vec2 e = vec2(ai, abs(p.z - .15) - .028);
  d = add(d, vec4(min(max(e.x, e.y), 0.) + length(max(e, 0.)) - .008, CREAM * 1.35));
  d = spark(d, w - vec3(.68, .68 + .04 * sin(t * 1.3), .30), 1.25 + .15 * sin(t * 2.1), GLOW);
  d = spark(d, w - vec3(-.74, .60 + .04 * sin(t * 1.1 + 2.), .25), .8 + .15 * sin(t * 2.6 + 1.), PEACH);
  d = spark(d, w - vec3(.80, -.50 + .04 * sin(t * 1.5 + 4.), .30), .72 + .12 * sin(t * 2.3 + 3.), TERRA);
  return d;
}

vec4 pick(float i, vec3 p, float t) {
  if (i < .5) return phone(p, t);
  if (i < 1.5) return globe(p, t);
  if (i < 2.5) return robot(p, t);
  return chip(p, t);
}
vec4 map(vec3 p) {
  p.xz *= rot(uTilt.x); p.yz *= rot(uTilt.y);
  if (uMix > .999) return pick(uTo, p, uAge.y);
  // While changing, spin once and pass through a drop of liquid
  p.xz *= rot(-6.28318 * uMix);
  vec4 d = vec4(0.);
  for (int i = 0; i < 2; i++) {
    float k = i == 0 ? 1. - uMix : uMix;
    d += k * pick(i == 0 ? uFrom : uTo, p, i == 0 ? uAge.x : uAge.y);
  }
  float m = 4. * uMix * (1. - uMix);
  float drop = length(p) - .66 - .035 * sin(p.y * 4. + uMix * 12.) * sin(p.x * 3.5 + uMix * 9.);
  // Color turns liquid first, so icons and faces never smear
  return vec4(mix(d.x, drop, .96 * smoothstep(.1, .95, m)), mix(d.yzw, mix(TERRA, PEACH, .5 + .5 * p.y), smoothstep(.0, .5, m)));
}

// A photo studio: warm room, one large softbox and a thin side light
vec3 studio(vec3 r) {
  vec3 c = mix(vec3(.10, .075, .06), vec3(.62, .58, .54), smoothstep(-.7, .9, r.y));
  vec2 s = vec2(dot(r, normalize(vec3(.75, .0, .62))), dot(r, normalize(vec3(.40, .72, -.48))));
  float front = smoothstep(.0, .2, dot(r, normalize(vec3(-.5, .65, .6))));
  c += 7.5 * front * smoothstep(.36, .28, abs(s.x)) * smoothstep(.40, .32, abs(s.y)) * vec3(1., .96, .9);
  c += 3.5 * smoothstep(.90, .97, dot(r, normalize(vec3(.95, .12, .1)))) * vec3(1., .86, .74);
  return c;
}

void main() {
  vec2 uv = (gl_FragCoord.xy * 2. - uRes) / uRes.y;
  vec3 ro = vec3(0., 0., 4.6), rd = normalize(vec3(uv, -3.62));
  float px = 1.1 / uRes.y, t = 3.0, near = 1e3, best = t;
  bool hit = false;

  // Skip rays that never come close to the shapes
  float b = dot(ro, rd), reach = b * b - dot(ro, ro) + 1.69;
  if (reach > 0.) {
    t = -b - sqrt(reach);
    float end = -b + sqrt(reach);
    for (int i = 0; i < 84; i++) {
      float d = map(ro + rd * t).x, edge = d / (t * px);
      if (edge < near) { near = edge; best = t; }
      if (d < .0012) { hit = true; break; }
      t += d * .82;
      if (t > end) break;
    }
  }

  // Soft shadow on the floor
  vec2 g = (uv - vec2(0., -.92)) / vec2(.40, .034);
  float shadow = exp(-dot(g, g)) * mix(.26, .55, uDark);
  float cover = hit ? 1. : clamp(1. - near * .5, 0., 1.);
  if (cover <= 0.) { gl_FragColor = vec4(0., 0., 0., shadow); return; }

  vec3 p = ro + rd * (hit ? t : best), n = vec3(0.), base = vec3(0.);
  for (int i = 0; i < 4; i++) {
    vec3 e = i == 0 ? vec3(1., -1., -1.) : i == 1 ? vec3(-1., -1., 1.) : i == 2 ? vec3(-1., 1., -1.) : vec3(1.);
    n += e * map(p + e * .0014).x;
  }
  n = normalize(n);
  vec3 key = normalize(vec3(-.5, .75, .6));
  float occ = 0.;
  for (int i = 0; i < 5; i++) {
    float h = float(i) * .075;
    vec4 m = map(p + n * h);
    if (i == 0) base = m.yzw; else occ += (h - m.x) * (1.3 - float(i) * .2);
  }
  occ = clamp(1. - occ * 1.5, .15, 1.);
  float lit = 1., s = .05;
  for (int i = 0; i < 14; i++) {
    float h = map(p + key * s).x;
    lit = min(lit, 7. * h / s);
    s += clamp(h, .04, .16);
    if (lit < .01 || s > 1.6) break;
  }
  lit = clamp(lit, 0., 1.);

  vec3 glow = max(base - 1., 0.);
  float shine = max(glow.r, max(glow.g, glow.b));
  if (shine > 0.) glow = base * .8;
  base = min(base, 1.);
  float facing = max(dot(n, -rd), 0.), rim = pow(1. - facing, 5.);
  vec3 col = base * (vec3(1.25, 1.17, 1.06) * 1.55 * max(dot(n, key), 0.) * mix(.12, 1., lit)
    + vec3(.62, .60, .60) * (.55 + .45 * n.y) * occ
    + vec3(.42, .20, .12) * max(-n.y, 0.) * occ
    + vec3(.40, .28, .22) * max(dot(n, normalize(vec3(.95, .1, .1))), 0.));
  col = mix(col, base * .25 + glow, clamp(shine, 0., 1.));
  col += studio(reflect(rd, n)) * (.045 + .55 * rim) * mix(.35, 1., occ);
  col = col / (1. + col * .18);
  col = pow(col, vec3(1. / 2.2));
  col += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 200.;
  gl_FragColor = vec4(clamp(col, 0., 1.) * cover, cover + shadow * (1. - cover));
}`;

  window.makeScene = (canvas, ready, failed) => {
    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, failIfMajorPerformanceCaveat: true });
    if (!gl) return null;

    let u = null;
    const setup = () => {
      const program = gl.createProgram();
      const later = gl.getExtension('KHR_parallel_shader_compile');
      for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
      }
      gl.bindAttribLocation(program, 0, 'p');
      gl.linkProgram(program);
      const finish = () => {
        if (gl.isContextLost()) return;
        // Let the graphics card prepare in the background so the page never freezes
        if (later && !gl.getProgramParameter(program, later.COMPLETION_STATUS_KHR)) { setTimeout(finish, 40); return; }
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
          for (const shader of gl.getAttachedShaders(program)) console.warn(gl.getShaderInfoLog(shader));
          failed();
          return;
        }
        gl.useProgram(program);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, worldMap());
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        u = {};
        for (const name of ['uRes', 'uTilt', 'uAge', 'uFrom', 'uTo', 'uMix', 'uDark']) u[name] = gl.getUniformLocation(program, name);
        ready();
      };
      setTimeout(finish);
    };
    setup();

    // Phones can drop 3D graphics in the background; rebuild when they come back
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); u = null; });
    canvas.addEventListener('webglcontextrestored', setup);

    return {
      draw({ size, from, to, mix, ages, tilt, dark }) {
        if (!u || gl.isContextLost()) return;
        if (canvas.width !== size) canvas.width = canvas.height = size;
        gl.viewport(0, 0, size, size);
        gl.uniform2f(u.uRes, size, size);
        gl.uniform2f(u.uTilt, tilt[0], tilt[1]);
        gl.uniform2f(u.uAge, ages[from], ages[to]);
        gl.uniform1f(u.uFrom, from);
        gl.uniform1f(u.uTo, to);
        gl.uniform1f(u.uMix, mix);
        gl.uniform1f(u.uDark, dark ? 1 : 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
    };
  };
})();
