import {
  T,
  V,
  scene,
  Geo,
  group,
  label,
  decal,
  rand,
  range,
  pick,
  PI,
  TAU,
  abs,
  hypot,
  sin,
  cos,
  min,
  max,
  floor,
  round,
  mix,
  clamp,
  tint,
  glow,
  noShadow,
} from './core.js';
export const xs = [-360, -288, -216, -144, -72, 0],
  zs = [-288, -216, -144, -72, 0, 72, 144, 216, 288];
export const walls = [],
  props = [],
  posts = [],
  chunks = [],
  lights = [],
  parks = [];
const pink = 0xff2267,
  aqua = 0x22ffe7,
  gold = 0xffb126,
  cream = 0xffedce,
  black = 0x202033,
  steel = 0x42405b,
  green = 0x216754,
  red = 0xef3440;
const wall = (x, z, w, d, h = 50) => walls.push({ x, z, w: w / 2, d: d / 2, h });
const body = [
    0xffc88d, 0xffaf9d, 0xffead3, 0xfadeb3, 0xe8dbeb, 0x99d8d3, 0xffedc6, 0xf58a84, 0xe6d1cc, 0x75c6c4,
  ],
  accents = [0x14b9b6, 0xf15c62, 0xf09c34, 0x396fa0, 0xf65589],
  neons = [pink, aqua, gold, 0xff7847, 0x72bdff];
const stores = [
  'SUNDAZE',
  'CABANA',
  'VISTA',
  'PIZZA',
  'EL SOL',
  'VOLT',
  'OASIS',
  'MOTORS',
  'AURA',
  'AZUL',
  'PAWN',
  'PARADISE',
  'SODA',
  'SOLAR',
  'GOOD TIME',
  'VICE GRIP',
  'GALAXY',
  'LAGOON',
  'GAS',
  'HORIZON',
];
export const streetX = [
    'Port Street',
    'Coral Road',
    'Vega Avenue',
    'Grand Avenue',
    'Marina Drive',
    'Ocean Drive',
  ],
  streetZ = [
    'Border Blvd',
    'Westway',
    'Silver Street',
    'Market Street',
    'Palma Way',
    'Sunset Blvd',
    'Signal Street',
    'Mercury Road',
    'Harbor Road',
  ];
export function location(x, z) {
  let i = clamp(round(x / 72) + 5, 0, 5),
    j = clamp(round(z / 72) + 4, 0, 8);
  let st = abs(x - xs[i]) < abs(z - zs[j]) ? streetX[i] : streetZ[j];
  return [
    x > 30
      ? 'Radio Pier'
      : x > -45
        ? 'Solana Beach'
        : z > 176 || x < -308
          ? 'Port Rosa'
          : z < -125
            ? 'The Heights'
            : x < -215
              ? 'Silver Gardens'
              : 'Downtown',
    x > 30 ? 'Studio 97.6' : st,
  ];
}
function chunk(g, l = 440) {
  if (!g.p.length) return;
  let m = g.mesh(),
    s = m.geometry.boundingSphere;
  chunks.push({ m, x: s.center.x, z: s.center.z, range: l + min(74, s.radius) });
  return m;
}
function lamp(x, y, z, w, c, a = 0.62, h = w) {
  let o = glow(scene, x, y, z, w, c, a, true, h);
  lights.push({ o, x, z, a });
}
export function cull(x, z, n) {
  for (let c of chunks) c.m.visible = (x - c.x) ** 2 + (z - c.z) ** 2 < c.range ** 2;
  for (let l of lights) {
    let d = (x - l.x) ** 2 + (z - l.z) ** 2;
    l.o.visible = d < 12544;
    if (l.o.visible) l.o.material.opacity = l.a * (0.54 + 0.57 * n) * min(1, (12544 - d) / 3500);
  }
  for (let p of props) p.m.visible = !p.broken && (x - p.x) ** 2 + (z - p.z) ** 2 < 106 ** 2;
}
function ground() {
  let g = new Geo();
  g.box(-180, -1.06, 0, 413, 2, 633, 0xc78c72);
  g.flat(-180, 0, 0, 396, 612, 0x565468, 4);
  g.flat(20, 0.028, 0, 21, 619, 0xffcf91, 8);
  for (let [end, start] of [
    [135, -301],
    [301, 153],
  ])
    g.box(11, 0.011, (start + end) * 0.5, 8, 0.25, end - start, 0xf2cec2, 8);
  for (let [end, start] of [
    [135, -298],
    [298, 153],
  ])
    g.box(6.73, 0.063, (start + end) * 0.5, 0.48, 0.18, end - start, 0xffedc8);
  g.box(26, -0.38, 0, 9, 0.8, 616, 0xffda90);
  g.box(134, -1, 144, 96, 2, 20, 0x514b68, 4);
  g.box(190, -1, 144, 56, 2, 68, 0x625972, 4);
  g.box(23, -0.96, 144, 42, 2.02, 18, 0x504d61, 4);
  // Flat sea, with moving wave glints
  let sea = new Geo();
  sea.flat(-45, -0.84, 0, 1450, 1350, 0x39bbe0, 14);
  noShadow.push(sea.mesh());
  for (let x of xs)
    for (let z of zs) {
      for (let s of [-1, 1]) {
        if (z + s * 72 >= -288 && z + s * 72 <= 288) {
          for (let i = 0; i < 2; i++)
            g.flat(x - 0.135 + i * 0.27, 0.018, z + s * 23, 0.112, 26.1, 0xffb54d);
          for (let k = 13; k < 36; k += 6)
            for (let a of [-1, 1]) g.flat(x + a * 4.1, 0.019, z + s * k, 0.112, 2.9, 0xece3ce);
          if ((x != 0 || z != 144) && z !== 288) {
            for (let a = -5.4; a <= 5.5; a += 1.04)
              g.flat(x + a, 0.02, z + s * 8.2, 0.56, 2.28, 0xece4d2);
            g.flat(x + s * 2.85, 0.021, z + s * 10.22, 5.54, 0.26, 0xfff3d7);
          }
        }
        if ((x + s * 72 >= -360 && x + s * 72 <= 0) || (x === 0 && z === 144 && s === 1)) {
          for (let i = 0; i < 2; i++)
            g.flat(x + s * 23, 0.062, z - 0.135 + i * 0.27, 26.12, 0.112, 0xffb54d);
          for (let k = 13; k < 36; k += 6)
            for (let a of [-1, 1]) g.flat(x + s * k, 0.061, z + a * 4.1, 2.9, 0.11, 0xece5d5);
          for (let a = -5.4; a <= 5.5; a += 1.04)
            g.flat(x + s * 8.2, 0.065, z + a, 2.28, 0.56, 0xf4ebda);
        }
      }
    }
  for (let i = -297; i < 298; i += 3)
    if (abs(i - 144) > 10) {
      g.flat(11, 0.14, i, 7.8, 0.037, 0xb29797);
      g.flat(6.73, 0.157, i, 0.51, 1.4, 0xec6955);
    }
  for (let x of [-377, 16]) for (let s of [-1, 1]) g.box(x, -0.04, s * 303, 17, 1, 3, 0xe9d9bf);
  g.mesh();
}
function palm(g, x, y, z, h = 10, detail = true) {
  posts.push({ x, z, r: 0.291 });
  let a = range(0, TAU),
    w = range(0.5, 1.45),
    n = detail ? 9 : 4;
  let pos = (t) => [x + cos(a) * w * t * t, y + h * t, z + sin(a) * w * t * t];
  for (let i = 0; i < n; i++) {
    let f = i / n,
      r = 0.12 + 0.16 * (1 - f) ** 2;
    g.beam(
      pos(f),
      pos(f + 1 / n),
      r * 1.22,
      pick([0x73463d, 0x65413b, 0x86533d, 0x755046]),
      0,
      detail ? 7 : 5,
      r,
      false,
    );
  }
  let [X, Y, Z] = pos(1);
  g.cyl(X, Y - 0.19, Z, 0.32, 0.81, 0x52412c, 0, 6, 0.38);
  let leaves = detail ? 15 : 9;
  for (let l = 0; l < leaves; l++) {
    let t = a + l * 2.398,
      dx = cos(t),
      dz = sin(t),
      tier = l / leaves;
    let span = (3.1 + rand() * 1.7) * (0.83 + min(1, 4 * tier) * 0.33) * (h < 6 ? 0.7 : 1),
      arch = 0.7 + rand() * 0.64 + tier * 0.84,
      drop = 2.44 - tier * 3.06 + rand() * 0.54,
      color = tint(pick([0x157559, 0x19835c, 0x1d7451, 0x36824d, 0x286243]), 0.68 + tier * 0.61),
      last,
      steps = detail ? 7 : 4;
    for (let j = 0; j <= steps; j++) {
      let f = j / steps,
        r = span * f,
        yy = Y + sin(f * PI * 0.9) * arch - drop * f * f,
        xx = X + r * dx,
        zz = Z + r * dz,
        b = (0.12 + sin(f * PI) * 0.5) * (j === steps ? 0.05 : 1),
        bend = 0.48 * b;
      let A = [xx - b * dz, yy - bend, zz + b * dx],
        B = [xx, yy, zz],
        C = [xx + b * dz, yy - bend, zz - b * dx];
      if (last) {
        let [u, v, q] = last;
        g.face([u, A, B, v], color, 7);
        g.face([v, B, C, q], tint(color, 0.76), 7);
        if (detail && j > 1 && j < steps) {
          for (let side of [-1, 1]) {
            let p = side > 0 ? A : C,
              o = side > 0 ? u : q,
              dr = rand() * 0.58;
            g.face(
              [
                o,
                [
                  p[0] + 0.13 * dx - 0.22 * dz * side,
                  p[1] - 0.33 - dr,
                  p[2] + 0.13 * dz + 0.22 * dx * side,
                ],
                p,
              ],
              color,
              7,
            );
            g.face(
              [
                o,
                [
                  p[0] - 0.24 * dx - 0.29 * dz * side,
                  p[1] - 0.35 - dr * 0.6,
                  p[2] - 0.24 * dz + 0.29 * dx * side,
                ],
                v,
              ],
              color,
              7,
            );
          }
        }
      }
      last = [A, B, C];
    }
  }
}
function bush(g, x, y, z, r) {
  for (let k = 0; k < 5; k++) {
    let t = k * 2.4,
      l = range(0.34, 0.65) * r;
    g.ball(
      x + r * 0.52 * cos(t),
      y + l * 0.58,
      z + r * 0.52 * sin(t),
      l,
      l * 0.93,
      l,
      pick([0x378551, 0x2e6845, 0x548d51, 0x176744]),
      7,
      5,
    );
  }
}
function store(g, name, w, neon) {
  let script = [
    'SODA',
    'PARADISE',
    'SUNDAZE',
    'LAGOON',
    'CABANA',
    'VISTA',
    'Mirage',
    'Flamingo',
  ].includes(name);
  let uv = label(
    name,
    '#' + neon.toString(16).padStart(6, '0'),
    '#241932',
    script ? '80px Script' : 'italic 800 83px Cond',
    384,
    96,
  );
  g.box(0, 4.08, 0.35, w + 0.45, 1.32, 0.74, 0x332643);
  g.box(0, 3.44, 0.73, w + 0.58, 0.07, 0.12, neon, 2);
  g.text(0, 4.12, 0.74, min(w * 0.92, name.length * 1.04), 1.15, uv, 10);
}
function house(g, f, x, z, w, d, h, angle, special = '') {
  let a = angle,
    dx = cos(a),
    dz = sin(a);
  let paint = pick(body),
    stripe = pick(accents),
    sign = pick(neons),
    tall = h > 23;
  if (special === 'Mirage') {
    paint = 0xffcba7;
    stripe = 0x19ccbf;
    sign = pink;
  }
  if (special === 'STEREO') {
    paint = 0xb86ea2;
    stripe = 0x643b9b;
    sign = aqua;
  }
  const root = (b, u = 0, v = 0, yaw = 0) => b.at(x + u * dx - v * dz, 0, z + u * dz + v * dx, a + yaw);
  wall(x, z, abs(dx * w) + abs(dz * d), abs(dx * d) + abs(dz * w), h);
  root(g);
  root(f);
  g.box(0, h * 0.5, 0, w, h, d, paint, tall ? 12 : 0, true);
  g.box(0, 2.29, 0, w + 0.2, 4.58, d + 0.22, tint(paint, 0.65));
  g.box(0, 4.79, 0, w + 0.66, 0.41, d + 0.66, stripe);
  g.box(0, h, 0, w + 0.62, 0.6, d + 0.62, paint);
  g.box(0, h - 0.51, 0, w + 0.1, 0.31, d + 0.1, stripe, 3);
  if (tall || rand() > 0.45) {
    g.box(0, h + 1.2, 0, w * 0.63, 2.5, d * 0.67, paint);
    if (tall) {
      g.box(0, h + 2.61, 0, w * 0.65, 0.24, d * 0.69, sign, 3);
      g.cyl(0, h + 5.13, 0, 0.178, 6.5, steel, 0, 5, 0.042);
      g.box(0, h + 8.4, 0, 0.3, 0.47, 0.3, red, 2);
      g.box(w / 2 - 0.34, h / 2, 0, 0.8, h + 0.78, d + 0.22, paint);
      for (let s of [-1, 1]) g.box(-w * 0.37, h * 0.5, s * (d / 2), 0.95, h + 0.7, 0.43, paint);
      g.box(-w * 0.37, h * 0.5, d / 2 + 0.25, 0.14, h + 0.6, 0.14, sign, 3);
    }
  }
  if (!tall) {
    for (let b = 6; b < h - 1.3; b += 3.28) {
      g.box(0, b + 0.55, 0, w + 0.14, 1.85, d + 0.135, 0x214665, 1);
      g.box(0, b - 0.49, 0, w + 0.45, 0.19, d + 0.46, stripe);
      if (rand() < 0.4 || special) {
        g.box(0, b - 0.27, d / 2 + 0.49, w + 0.45, 0.23, 1.12, paint);
        f.box(0, b + 0.2, d / 2 + 1.03, w + 0.23, 0.1, 0.085, cream);
        for (let u = -w * 0.48; u < w * 0.5; u += 1.1)
          f.box(u, b - 0.04, d / 2 + 1.03, 0.05, 0.51, 0.05, cream);
      }
    }
    for (let j = -w * 0.49; j <= w * 0.5; j += 3.24)
      g.box(j, h * 0.5 + 2.4, d / 2 + 0.105, 0.29, h - 4.8, 0.23, paint);
    for (let s of [-1, 1])
      for (let j = -d * 0.46; j < d * 0.5; j += 4.45)
        g.box((s * w) / 2, h * 0.5 + 2.4, j, 0.31, h - 4.8, 0.66, paint);
  }
  // Arcades, displays and recessed doors along both street faces
  for (let side = 0; side < 3; side++) {
    let s = side === 1 ? -1 : 1,
      W = side ? d : w;
    root(g, side ? (s * w) / 2 : 0, side ? 0 : d / 2, side ? (-PI / 2) * s : 0);
    root(f, side ? (s * w) / 2 : 0, side ? 0 : d / 2, side ? (-PI / 2) * s : 0);
    g.panel(0, 1.77, 0.158, W, 2.97, 0x19314d, 6);
    g.box(0, 0.29, 0.154, W, 0.36, 0.38, paint);
    let count = max(2, round(W / 4.2));
    for (let i = 0; i <= count; i++) {
      let j = -W * 0.5 + (i * W) / count;
      g.box(j, 1.95, 0.205, 0.24, 3.88, 0.49, paint);
      f.box(j - (W / count) * 0.5, 1.7, 0.18, 0.066, 2.98, 0.12, steel);
    }
    f.box(0, 2.78, 0.17, W, 0.082, 0.14, cream);
    f.box(0, 1.05, 0.18, W, 0.051, 0.1, sign, 3);
    if (!side) {
      if (special === 'Flamingo') {
        f.box(5.64, 2.04, 0.316, 2.45, 1.06, 0.088, 0x131738);
        f.text(5.64, 2.04, 0.37, 2.23, 0.87, label('OPEN', '#ff4293', '', '86px Script', 242, 106), 10);
        for (let s of [-1, 1]) {
          f.box(5.64, 2.04 + 0.51 * s, 0.39, 2.5, 0.037, 0.039, aqua, 2);
          f.box(5.64 + 1.23 * s, 2.04, 0.39, 0.039, 1.05, 0.039, aqua, 2);
        }
        lamp(...f.world(5.64, 2.04, 0.54), 3.8, pink, 0.68, 2.3);
        f.text(9.87, 1.83, 0.276, 2.45, 1.55, art(0));
      } else if ((floor(x + z) % 3 === 0 || special) && W > 16) {
        f.text(5.56, 1.83, 0.31, 3.25, 1.82, art(abs(floor(x * z)) % 7));
        f.text(
          -5.72,
          1.97,
          0.324,
          2.51,
          0.81,
          label('OPEN', '#ff6193', '', '78px Script', 224, 96),
          10,
        );
      }
      let name = special || pick(stores);
      store(g, name, w, sign);
      for (let s of [-1, 1]) {
        f.box(s * 0.9, 1.56, 0.34, 0.14, 2.85, 0.21, 0xc9b69c);
        f.box(s * 0.18, 1.39, 0.35, 0.072, 0.45, 0.13, 0xfad37f, 3);
      }
      if (rand() < 0.63 || special) {
        for (let i = 0; i < round(w / 0.79); i++) {
          let u = w / round(w / 0.79),
            j = -w * 0.5 + u * i,
            c = i % 2 ? stripe : cream;
          f.face(
            [
              [j, 3.08, 1.43],
              [j + u, 3.08, 1.43],
              [j + u, 3.46, 0.27],
              [j, 3.46, 0.27],
            ],
            c,
          );
          f.panel(j + u / 2, 2.98, 1.43, u, 0.24, c);
        }
      }
    }
  }
  if (special || rand() > 0.75) {
    root(g, w * 0.32, d / 2 + 1.56, -PI * 0.5);
    let name = (special || pick(['MOTEL', 'HOTEL', 'DISCO', 'BAR', 'PARK'])).toUpperCase();
    let h = 1.59 * name.length + 0.67;
    g.box(0, 5.56 + h * 0.5, 0, 2.31, h, 0.55, 0x322340);
    for (let i of [-1, 1]) {
      g.box(i * 1.18, 5.56 + h * 0.5, 0, 0.106, h, 0.63, sign, 2);
      g.box(0, 5.56 + h * (0.5 + i * 0.5), 0, 2.38, 0.14, 0.64, sign, 2);
    }
    for (let j = 0; j < name.length; j++)
      g.text(
        0,
        5.56 + h - 1.14 - j * 1.58,
        0.291,
        1.84,
        1.62,
        label(name[j], '#fff0cc', '', 'italic 800 88px Cond', 96, 96),
        10,
      );
    root(g, w * 0.32, d / 2 + 1.56, PI * 0.5);
    for (let j = 0; j < name.length; j++)
      g.text(
        0,
        5.56 + h - 1.14 - j * 1.58,
        0.301,
        1.84,
        1.62,
        label(name[j], '#fff0cc', '', 'italic 800 88px Cond', 96, 96),
        10,
      );
    let l = g.world(0, 6 + h * 0.5, 0.38);
    lamp(...l, 5.8, sign, 0.38, h * 1.5);
  }
  if (special === 'STEREO') {
    root(g, 0, d / 2 + 0.16);
    g.box(0, 9.5, 0, 15, 8.33, 0.47, 0x29103c);
    g.text(0, 10, 0.26, 14, 4, label('STEREO', '#ff307c', '', 'italic 800 88px Cond', 512), 10);
    for (let i = 0; i < 3; i++) g.box(0, 6.3 + i * 0.36, 0.57, 15, 0.12, 0.22, aqua, 2);
  }
  if (special === 'Mirage') {
    root(g, -w * 0.06, d / 2 + 0.34);
    g.box(0, 7, 0, w * 0.6, 3.33, 0.37, 0x26304d);
    g.text(0, 7, 0.21, w * 0.57, 3.1, label('Mirage', '#ff6193', '', '87px Script', 384, 128), 10);
  }
  if (h > 19 && rand() > 0.55) {
    root(g, 0, d / 2 + 0.38);
    g.box(0, h - 3.1, 0, w * 0.78, 3.6, 0.21, black);
    g.text(
      0,
      h - 3.1,
      0.12,
      w * 0.74,
      3.15,
      label(pick(['SOLARA', 'PACIFIC', 'AERIS', 'CASINO', 'SIREN']), '#ffe2a2', '', '76px Black', 384),
      10,
    );
  }
}
function block(x, z) {
  let g = new Geo(),
    f = new Geo();
  g.box(x, 0.028, z, 59, 0.236, 59, 0xd2bfc0, 8, true);
  g.box(x, 0.088, z, 58, 0.16, 58, 0xe8cac2, 8, true);
  for (let j = -1; j <= 1; j += 2) {
    for (let i = -27; i <= 27; i += 3) {
      f.flat(x + i, 0.172, z + j * 27.1, 0.032, 3.98, 0xab919a);
      f.flat(x + j * 27.1, 0.172, z + i, 3.98, 0.032, 0xab919a);
    }
    for (let k = -29; k <= 28; k += 3.42) {
      if (abs(k) > 19 || (k > 3 && k < 9)) {
        f.box(x + k + 0.78, 0.094, z + j * 29.29, 1.63, 0.17, 0.5, 0xf15043);
        f.box(x + j * 29.29, 0.094, z + k + 0.78, 0.5, 0.17, 1.63, 0xf15043);
      }
    }
  }
  let park =
    (x === -108 && z === 36) ||
    (x === -252 && z === -108) ||
    (x === -36 && z === -180) ||
    (x === -180 && z === 180);
  if (park) {
    parks.push({ x, z });
    for (let i of [-1, 1])
      for (let j of [-1, 1]) {
        let X = x + i * 14,
          Z = z + j * 14;
        g.box(X, 0.152, Z, 23, 0.136, 23, 0x77ac66, 8);
        for (let k = 0; k < 4; k++) {
          let xx = X + range(-9, 9),
            zz = Z + range(-9, 9);
          palm(g, xx, 0.22, zz, range(7, 13), false);
          bush(f, xx, 0.15, zz, 2.35);
        }
        bush(f, X, 0.2, Z, 4);
      }
    g.cyl(x, 0.51, z, 5, 0.73, 0xeee4cf, 0, 20);
    g.cyl(x, 0.85, z, 4.6, 0.17, 0x49d9ea, 3, 20);
    g.cyl(x, 2, z, 1, 2.34, cream, 0, 10, 0.28);
    g.cyl(x, 3.2, z, 0.49, 0.55, 0x84afab, 0, 12, 2.32);
    wall(x, z, 8, 8, 3);
  } else {
    for (let s of [-1, 1])
      for (let j of [-1, 1]) {
        let w = range(19.5, 23.9),
          d = range(19, 23.9);
        let tall = x < -92 && x > -259 && z < 128 && z > -196;
        let h = tall ? range(21, 74) : pick([8.53, 11.6, 14.97, 18.3, 11.7, 21.5, range(22, 34)]);
        if (z >= 173 || x < -288) h = pick([7.8, 9.4, 11, 13, 16]);
        let special = '',
          a = rand() > 0.5 ? (-PI / 2) * s : j === 1 ? 0 : PI;
        if (x === -36 && s === 1) {
          a = -PI / 2;
          d = 24;
          w = 23.4;
          if (z === 108 && j === -1) {
            special = 'Mirage';
            h = 15;
          }
          if (z === 108 && j === 1) {
            special = 'Flamingo';
            h = 11.7;
          }
          if (z === -36 && j === 1) {
            special = 'STEREO';
            h = 18.4;
          }
          if (z === 36 && j === 1) h = 26;
        }
        let X = x + s * (24.7 - (abs(cos(a)) > 0.5 ? w : d) * 0.5),
          Z = z + j * (24.7 - (abs(cos(a)) > 0.5 ? d : w) * 0.5);
        house(g, f, X, Z, w, d, h, a, special);
      }
  }
  g.at();
  f.at();
  for (let s of [-1, 1]) {
    for (let i of [-21, -5, 15]) {
      let X = x + s * 27,
        Z = z + i;
      if (s === 1 && x === -36 && z === 108) {
        X = -9.48;
        Z = z + i + 1;
      }
      if ((i !== -5 || rand() < 0.3 || x === -36) && !(x === -36 && z === 108 && i === 15)) {
        palm(g, X, 0.18, Z, range(8.35, 13.4), x === -36);
        f.box(X, 0.187, Z, 1.58, 0.05, 1.58, 0x6f554d);
      }
      if (i !== -5) palm(g, z === 36 ? x + i : x + i + 3, 0.18, z + s * 27, range(7, 11), false);
    }
  }
  chunk(g);
  chunk(f, 93);
}

function streets() {
  const models = {};
  function prop(type, x, z, a) {
    let g = new Geo();
    if (!models[type]) {
      if (type === 'hydrant') {
        g.cyl(0, 0.52, 0, 0.135, 0.76, red);
        g.cyl(0, 0.21, 0, 0.194, 0.11, red);
        g.cyl(0, 0.78, 0, 0.17, 0.06, 0xffa845);
        g.cyl(0, 0.92, 0, 0.159, 0.15, red, 0, 9, 0.04);
        g.beam([-0.22, 0.59, 0], [0.22, 0.59, 0], 0.08, red);
      } else if (type === 'box') {
        g.box(0, 0.29, 0, 0.39, 0.52, 0.36, steel);
        g.box(0, 0.96, 0, 0.68, 0.91, 0.57, gold);
        g.box(0, 1.03, 0.29, 0.52, 0.54, 0.03, black);
        g.text(
          0,
          1.22,
          0.313,
          0.45,
          0.15,
          label('NEWS', '#ffce4e', '#221931', '800 68px Black', 160, 74),
        );
      } else if (type === 'bench') {
        for (let i = 0; i < 4; i++) g.box(0, 0.62, -0.27 + i * 0.17, 2.33, 0.097, 0.145, 0xb86838);
        for (let j of [-1, 1]) {
          g.box(0.89 * j, 0.36, 0, 0.12, 0.54, 0.48, steel);
          g.box(0.89 * j, 0.75, -0.28, 0.11, 0.91, 0.1, steel);
        }
        for (let i = 0; i < 3; i++) g.box(0, 0.85 + i * 0.16, -0.24, 2.32, 0.123, 0.1, 0xc66d42);
      } else if (type === 'bin') {
        g.cyl(0, 0.58, 0, 0.36, 0.91, green);
        g.cyl(0, 1.04, 0, 0.4, 0.11, steel);
        for (let j = 0; j < 9; j++)
          g.cyl(sin(j * 0.7) * 0.345, 0.62, cos(j * 0.7) * 0.345, 0.032, 0.76, black, 0, 4);
      }
      models[type] = g.mesh(null);
    }
    let m = models[type].clone();
    scene.add(m);
    m.position.set(x, 0, z);
    m.rotation.y = -a;
    props.push({ m, type, x, z, broken: false });
  }
  for (let x of xs)
    for (let z of zs) {
      let g = new Geo();
      for (let s of [-1, 1]) {
        if (z < 288) {
          let X = x + s * 7.14,
            Z = z + 27 + (s > 0 ? 19 : 0);
          if (x !== 0 || s !== -1 || z !== 72) {
            posts.push({ x: X, z: Z, r: 0.15 });
            g.cyl(X, 3.58, Z, 0.101, 7.12, steel, 0, 7, 0.069);
            g.cyl(X, 0.48, Z, 0.23, 0.88, steel, 0, 6, 0.145);
            g.beam([X, 6.8, Z], [X - s * 1.68, 7.4, Z], 0.072, steel, 0, 6);
            g.box(X - s * 1.91, 7.4, Z, 1.22, 0.16, 0.47, steel);
            g.box(X - s * 1.91, 7.3, Z, 0.99, 0.083, 0.32, 0xffecaf, 2);
            lamp(X - s * 1.91, 7.12, Z, 2.58, 0xffac56, 0.86);
          }
          prop(pick(['bench', 'box', 'bin']), x + s * 7.63, z + 16, (-s * PI) / 2);
          prop('hydrant', x + s * 7.01, z + 51, 0);
          if (x === 0 && s === -1 && z === 72) {
            prop('bin', -9.57, 103, 0);
          }
        }
        if ((x < 0 || z !== 144 || s < 0) && z < 288) {
          posts.push({ x: x + s * 7.22, z: z - s * 7.26, r: 0.15 });
          g.at(x + s * 7.22, 0, z - s * 7.26, s === 1 ? 0 : PI);
          g.cyl(0, 2.94, 0, 0.121, 5.81, steel, 0, 7, 0.084);
          g.cyl(0, 0.56, 0, 0.244, 1, steel, 0, 6, 0.147);
          g.box(-2.78, 5.72, 0, 5.69, 0.105, 0.12, steel);
          g.beam([0, 4.96, 0], [-2.15, 5.71, 0], 0.064, steel);
          g.box(-4.81, 5.18, 0.01, 0.57, 1.44, 0.5, black);
          for (let j = 0; j < 3; j++)
            g.beam(
              [-4.81, 5.59 - j * 0.41, 0.254],
              [-4.81, 5.59 - j * 0.41, 0.33],
              0.15,
              [0x672430, 0x634533, 0x14f796][j],
              j === 2 ? 2 : 0,
              8,
            );
          g.box(-1.97, 5.35, 0.06, 3.19, 0.72, 0.12, 0x0c635c);
          g.text(
            -1.97,
            5.33,
            0.135,
            3.05,
            0.64,
            label(streetZ[zs.indexOf(z)], '#ffffff', '#036259', '700 74px Cond', 324, 80),
          );
          g.box(0, 2.72, 0, 0.53, 0.62, 0.52, black);
          g.text(0, 2.72, 0.28, 0.45, 0.55, label('II', '#ff6e65', '', '88px Black', 72), 10);
        }
      }
      if (g.p.length) chunk(g, 125);
    }
}
let wheel,
  booths = [];
function beach() {
  for (let z = -288; z < 288; z += 72) {
    let g = new Geo();
    for (let i = 0; i < 5; i++) {
      let Z = z + 7 + i * 14.4;
      if (abs(Z - 144) < 11) continue;
      palm(g, range(11.58, 14.18), 0.136, Z, range(8.2, 12.3), true);
      if (i % 2) bush(g, 13, 0.15, Z, 1.4);
      let X = range(18, 24);
      if (i % 2 === 0) {
        let c = pick([red, 0x12c5bc, pink, gold]);
        g.cyl(X, 1.24, Z, 0.054, 2.53, cream, 0, 5);
        for (let j = 0; j < 12; j++) {
          let pt = (k) => [X + sin((PI * k) / 6) * 1.85, 2.04, Z + cos((PI * k) / 6) * 1.85];
          g.face([pt(j), pt(j + 1), [X, 2.85, Z]], j % 2 ? cream : c);
        }
        g.box(X + 0.84, 0.32, Z, 0.96, 0.3, 2.39, cream);
        g.box(X + 0.84, 0.49, Z, 0.81, 0.14, 2.22, c);
      }
    }
    if (z % 144 === 0) {
      let X = 19,
        Z = z + 29;
      g.box(X, 2, Z, 4.9, 3.67, 7.23, pick([0xef7660, 0x4bd5c0]));
      g.box(X, 3.93, Z, 6.76, 0.43, 8.7, cream);
      g.box(X, 2.47, Z, 5.02, 1.72, 7.45, black);
      g.box(X, 1.63, Z, 5.89, 0.159, 7.85, cream);
      g.at(X - 2.61, 0, Z, PI * 0.5);
      g.text(0, 3.41, 0.1, 6, 1.23, label('SURF CLUB', '#ff9439', '#26213a', '75px Script'), 10);
      g.at();
      wall(X, Z, 5, 7, 4);
    }
    chunk(g, 245);
  }
  let g = new Geo();
  // The old boardwalk
  g.box(64, -0.58, -46, 77, 1.3, 10, 0xab6656);
  wall(30, -46, 2, 9, 1);
  for (let s of [-1, 1])
    for (let i of [-1, 1]) g.beam([84 + s * 4, 0.12, -46 + i * 11], [84 + s * 2, 18, -46], 0.5, cream);
  wheel = group();
  wheel.position.set(84, 18, -46);
  wheel.rotation.y = -0.49;
  let r = 16.8,
    w = new Geo();
  for (let j = 0; j < 24; j++) {
    let a = (j * TAU) / 24,
      b = ((j + 1) * TAU) / 24,
      pt = (t, z, R = r) => [sin(t) * R, cos(t) * R, z];
    for (let s of [-1, 1]) {
      w.beam(pt(a, s), pt(b, s), 0.228, pink, 2, 5);
      w.beam(pt(a, s, 14.4), pt(b, s, 14.4), 0.163, cream, 3, 5);
      w.beam(pt(a, s), pt(b, s, 14.4), 0.124, cream, 3, 4);
      w.beam([0, 0, s], pt(a, s), 0.091, cream, 3, 4);
    }
    if (j % 2) continue;
    let t = new Geo();
    t.box(0, -1.17, 0, 1.77, 0.95, 2.75, j % 4 === 0 ? gold : pink, 3);
    t.box(0, -0.42, 0, 1.76, 0.82, 2.54, black);
    t.box(0, 0, 0, 2.04, 0.19, 2.75, aqua, 2);
    let m = t.mesh();
    booths.push({ m, a });
  }
  w.beam([0, 0, -2], [0, 0, 2], 2.57, gold, 2, 16);
  w.mesh(wheel);
  for (let i = 0; i < 25; i++) {
    let x = range(58, 235),
      z = range(-342, 326);
    if (abs(z - 144) < 47) continue;
    g.box(x, -0.24, z, 3, 1.46, 8, cream);
    g.cyl(x, 5.5, z, 0.078, 12, steel);
    g.face(
      [
        [x, 1.26, z + 0.19],
        [x + 0.79, 1.44, z + 4.4],
        [x, 11.2, z + 0.16],
      ],
      cream,
      3,
    );
    g.face(
      [
        [x, 1.26, z - 0.19],
        [x - 0.73, 2.24, z - 3.9],
        [x, 10.1, z - 0.16],
      ],
      pick([pink, cream, aqua]),
      3,
    );
  }
  for (let i = 0; i < 146; i++) {
    let x = range(-440, 61),
      z = range(-410, -332);
    if (i > 64) {
      x = range(-470, -400);
      z = range(-320, 370);
    }
    if (i > 115) {
      x = range(-412, 19);
      z = range(334, 388);
    }
    let h = range(24, 126);
    if (i === 145) {
      x = 50;
      z = -307;
      h = 83;
    }
    g.box(x, h / 2 - 2, z, range(16, 45), h, range(17, 41), 0x66598b, 12);
    g.box(x, h - 2, z, 9, 10, 12, 0x665580);
  }
  for (let j = 0; j < 44; j++) {
    let a = (j * TAU) / 44;
    g.cyl(
      -94 + 491 * sin(a),
      3,
      480 * cos(a),
      range(75, 137),
      range(27, 76),
      0x745b9d,
      0,
      8,
      range(13, 45),
    );
  }
  g.mesh();
}
export let signBoard,
  relay,
  studio,
  bridgeOut = true,
  deck,
  jumpway,
  tape,
  displayBars = [];
export function terrain(x, z) {
  if (abs(z - 144) < 9.05 && x > 5 && x < 86.05)
    return 0.055 + (bridgeOut && x <= 66.05 ? max(0, x - 44) * 0.238 : 0);
  if (x > 6.5 && x < 15 && abs(z) < 299 && abs(z - 144) > 9) return 0.143;
  if (x > 15 && x < 31) return 0.034;
  if (
    x < 6.5 &&
    x > -367 &&
    abs(z) < 295 &&
    abs(x - 72 * round(x / 72)) > 6.5 &&
    abs(z - 72 * round(z / 72)) > 6.5
  )
    return 0.167;
  return 0;
}
export const inSea = (x, z) =>
  x > 29.7 &&
  !(
    (abs(z - 144) <= 9 && x <= (bridgeOut ? 66 : 86)) ||
    (x >= 86 && x < 216 && abs(z - 144) < 9.8) ||
    (x > 162 && x < 216 && abs(z - 144) < 33)
  );
function pier() {
  let g = new Geo(),
    decking = new Geo();
  const ramp = (x, z, dy = 0) => [x, terrain(x, 144) + dy, 144 + z];
  decking.face([ramp(44, -9), ramp(44, 9), ramp(66, 9), ramp(66, -9)], 0x433455);
  for (let s of [-1, 1]) {
    decking.face([[66, 0, 144 + s * 9], ramp(66, s * 9), ramp(44, s * 9)], 0x282338);
    decking.beam(ramp(44, s * 8.7, 0.14), ramp(66, s * 8.7, 0.14), 0.215, pink, 2);
    g.box(125, 0.38, 144 + s * 9.7, 77, 0.66, 0.42, steel);
    g.box(125, 0.85, 144 + s * 9.7, 77, 0.13, 0.19, aqua, 2);
    for (let j = 0; j < 5; j++) {
      g.box(95 + j * 15, 2.4, 144 + s * 9.7, 0.23, 4.8, 0.23, cream);
      g.box(95 + j * 15, 4.4, 144 + s * 9.7, 0.31, 1.9, 0.31, pink, 2);
      lamp(95 + j * 15, 4.4, 144 + s * 9.7, 4, pink, 0.88);
    }
    for (let k = 0; k < 5; k++) {
      let x = 45 + k * 4;
      decking.face(
        [
          ramp(x, s * 7, 0.06),
          ramp(x + 2.54, 0, 0.06),
          ramp(x + 3.9, 0, 0.06),
          ramp(x + 1.38, s * 7, 0.06),
        ],
        k % 2 ? pink : aqua,
        2,
      );
    }
    for (let j = 0; j < 9; j++) {
      g.flat(90 + 8 * j, 0.03, 144 + s * 0.14, 4.77, 0.1, gold, 3);
    }
  }
  jumpway = decking.mesh();
  let lift = new Geo();
  lift.box(65, -0.36, 144, 43, 0.811, 18, 0x535069, 4);
  for (let s of [-1, 1]) {
    lift.box(65, 0.41, 144 + s * 8.81, 43, 0.76, 0.34, steel);
    lift.box(65, 0.84, 144 + s * 8.81, 43, 0.145, 0.39, pink, 2);
    for (let i = 0; i < 5; i++) lift.flat(48 + 8 * i, 0.059, 144 + s * 0.14, 4.41, 0.1, gold, 3);
  }
  deck = lift.mesh();
  deck.visible = false;
  g.at(76, 0, 144, PI / 2);
  for (let s of [-1, 1]) g.box(s * 12, 7.4, 0, 0.59, 16, 0.82, black);
  let b = new Geo();
  b.at(76, 0, 144, PI / 2);
  b.box(0, 10.53, 0, 23.84, 10.96, 0.38, 0x211746);
  for (let s of [-1, 1]) b.box(0, 10.53 + s * 5.34, 0.26, 23.99, 0.18, 0.34, pink, 2);
  b.text(0, 11.92, 0.24, 22, 6.23, label('OBEY', '#ff365e', '', '96px Black', 420, 106), 10);
  b.text(
    0,
    7.39,
    0.24,
    21,
    2.04,
    label('KEEP THE AIRWAVES CLEAN', '#fbd892', '', '700 74px Cond', 658),
    10,
  );
  signBoard = b.mesh();
  g.at(203, 0, 144, PI / 2);
  g.box(0, 4.4, 0, 41, 8.8, 12, 0x565288);
  g.box(0, 5, 0, 42, 4.6, 12.4, black);
  wall(203, 144, 12, 41, 9);
  for (let i = 0; i < 4; i++) g.box(0, 8.62 + i * 0.39, 0, 43, 0.144, 13, i % 2 ? pink : aqua, 2);
  g.text(
    0,
    5,
    6.25,
    36,
    4,
    label('RADIO FREE BAY   /   97.6', '#ffedbd', '', 'italic 800 78px Cond', 768),
    10,
  );
  for (let s of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      let x = 167 + j * 9,
        z = 144 + s * 27;
      g.at();
      palm(g, x, 0, z, 11);
      bush(g, x, 0.2, z, 2.24);
    }
    g.at(203, 0, 144, PI / 2);
    g.beam([s * 5.5, 9, 0], [s * 0.2, 48, 0], 0.36, cream, 3);
    for (let i = 0; i < 7; i++)
      g.beam(
        [s * (5.5 - 0.74 * i), 9 + i * 5.5, 0],
        [-s * (4.76 - 0.74 * i), 14.5 + i * 5.5, 0],
        0.216,
        i % 2 ? pink : cream,
        3,
      );
  }
  // Broadcast studio and the live signal meter
  g.box(0, 2.44, 0, 41.13, 0.28, 13.52, pink, 2);
  g.box(0, 7.65, 0, 42.05, 0.149, 13.52, aqua, 2);
  g.box(0, 1.12, 0, 41.15, 2.18, 12.05, 0x1d264b, 1);
  for (let i = -20; i <= 20; i += 2) g.box(i, 1.33, 6.12, 0.157, 2.63, 0.33, cream);
  for (let s of [-1, 1]) {
    g.box(19.91 * s, 4.14, 6.16, 0.432, 8.28, 0.57, aqua, 2);
    lamp(196, 5, 144 + 19.9 * s, 5, aqua, 1, 14);
    for (let i = 0; i < 3; i++) {
      let [x, z] = [179 + i * 5, 144 + s * (9.3 - i * 0.78)];
      lamp(x, 1, z, 5, pink, 0.68);
      g.box(s * (9.3 - i * 0.78), 0.65, 24 - i * 5, 0.53, 1.35, 0.53, black);
      g.box(s * (9.3 - i * 0.78), 1.22, 24 - i * 5, 0.56, 0.32, 0.56, pink, 2);
    }
  }
  let st = new Geo();
  st.at(196, 0, 144, PI / 2);
  st.box(0, 5, 0.07, 38, 4.6, 0.1, 0x100e29);
  st.text(
    0,
    5,
    0.155,
    23,
    4.6,
    label('ON AIR', '#ff3363', '#100e29', 'italic 800 91px Cond', 446, 96),
    10,
  );
  studio = st.mesh();
  studio.visible = false;
  for (let i = 0; i < 22; i++) {
    let e = new Geo();
    e.box(0, 0, 0, 0.32, 1, 0.34, i % 3 ? pink : aqua, 2);
    let bar = e.mesh();
    bar.position.set(195.71, 5, 144 + (i < 11 ? -1 : 1) * (10.63 + (i % 11) * 0.702));
    bar.visible = false;
    displayBars.push(bar);
  }
  g.cyl(0, 51, 0, 0.28, 7, red, 2);
  g.ball(0, 55, 0, 0.61, 0.69, 0.61, red, 2);
  lamp(203, 55, 144, 9, red, 1);
  g.mesh();
  let d = new Geo();
  d.at(-144, 0, 81, PI);
  for (let x of [-4, -2, 0, 2, 4]) {
    d.box(x, 1.22, 0, 1.87, 2.38, 1.83, 0x303450);
    d.box(x, 1.83, 0, 1.95, 0.32, 1.9, pink, 2);
    for (let j = 0; j < 4; j++) d.cyl(x - 0.61 + 0.41 * j, 2.89, 0, 0.123, 1.23, aqua, 2);
    for (let s of [-1, 1]) {
      d.at(-144 + x, 0, 81, s > 0 ? 0 : PI);
      d.text(
        0,
        0.94,
        0.94,
        1.66,
        0.93,
        label('HIGH VOLTAGE', '#151023', '#ffd334', '700 71px Cond'),
        10,
      );
    }
    d.at(-144, 0, 81, PI);
  }
  relay = d.mesh();
  let cassette = new Geo();
  cassette.box(0, 0, 0, 3.29, 2.14, 0.49, 0xffbf21, 2);
  for (let s of [-1, 1]) {
    cassette.at(0, 0, 0, s < 0 ? PI : 0);
    cassette.box(0, 0.13, 0.257, 3.03, 1.34, 0.064, black);
    cassette.text(
      0,
      0.56,
      0.305,
      2.81,
      0.49,
      label('CONFIDENTIAL', '#fff2b9', '#cb2548', '700 91px Cond', 398, 96),
      10,
    );
    cassette.box(0, -0.12, 0.31, 2.01, 0.36, 0.05, 0x574364);
    for (let i of [-1, 1]) {
      cassette.beam([i * 0.871, -0.118, 0.311], [i * 0.871, -0.118, 0.35], 0.357, 0xffefbe, 2, 12);
      cassette.beam([i * 0.871, -0.118, 0.351], [i * 0.871, -0.118, 0.37], 0.214, black, 0, 8);
    }
    cassette.box(0, -0.871, 0.24, 1.95, 0.36, 0.11, black);
  }
  tape = cassette.mesh();
  tape.visible = false;
}
export function buildCity() {
  ground();
  for (let x of xs.slice(0, -1)) for (let z of zs.slice(0, -1)) block(x + 36, z + 36);
  streets();
  beach();
  pier();
  detailDistricts();
}
export function cityTick(t, stage) {
  tape.visible = stage === 1;
  tape.position.set(0, 1.95 + 0.2 * cos(t * 3), -27);
  tape.rotation.y = t * 1.97;
  if (stage === 5 && bridgeOut) {
    bridgeOut = false;
    jumpway.visible = false;
    deck.visible = true;
    signBoard.visible = false;
    studio.visible = true;
  }
  if (!bridgeOut)
    displayBars.forEach((m, i) => {
      m.visible = true;
      m.scale.y = 0.32 + 3.9 * abs(sin(t * 5 + i * 0.33) * cos(t * 7.9 + i * 0.52));
    });
  wheel.rotation.z = t * 0.072;
  for (let { m, a } of booths) {
    let b = a - wheel.rotation.z;
    m.position.set(84 + sin(b) * 14.82, 18 + cos(b) * 16.8, -46 + sin(b) * 7.91);
  }
}

function art(id) {
  let titles = ['RIVIERA', 'ELECTRIC', 'SUNDAZE', 'Radio Free Bay', 'VOTE VALE', 'NITRO', 'MIDNIGHT'];
  return decal('ad' + id, 544, 268, (c, w, h) => {
    const pal = ['#fb703c', '#892bea', '#fa3c76', '#12aeab', '#3758bc', '#d42854', '#32237b'],
      space = '#211740';
    let sky = c.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, pal[id]);
    sky.addColorStop(1, id % 2 ? '#ff6754' : '#ffbd5f');
    c.fillStyle = sky;
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffed92';
    c.beginPath();
    c.arc(372, 116, 95, 0, TAU);
    c.fill();
    c.fillStyle = pal[id];
    for (let i = 0; i < 11; i++) c.fillRect(239, 105 + 12 * i, 280, 1 + i * 0.68);
    c.fillStyle = space;
    for (let i = 0; i < 39; i++)
      c.fillRect(i * 14, 216 - abs(sin(i * 0.58) * 44 * sin(i * 5)) - 19, 16, 125);
    for (let x of [34, 508]) {
      c.save();
      c.translate(x, 198);
      c.rotate(x < 250 ? -0.11 : 0.16);
      c.fillRect(-4, -99, 8, 136);
      for (let i = 0; i < 10; i++) {
        c.save();
        c.translate(0, -93);
        c.rotate((i * TAU) / 10);
        c.beginPath();
        c.moveTo(-5, 1);
        c.quadraticCurveTo(-29, -41, 14, -71);
        c.quadraticCurveTo(-10, -37, 7, 1);
        c.fill();
        c.restore();
      }
      c.restore();
    }
    c.font = id === 4 ? '76px Black' : '98px Race';
    c.textBaseline = 'middle';
    c.textAlign = 'center';
    c.translate(w * 0.49, h * 0.437);
    c.rotate(-0.096);
    c.fillStyle = space;
    c.lineWidth = 13;
    c.strokeStyle = space;
    c.strokeText(titles[id], 0, 4, 475);
    c.fillStyle = '#fff3c6';
    c.fillText(titles[id], 0, 0, 475);
    c.fillStyle = '#39ffde';
    c.fillRect(-139, 55, 303, 6);
  });
}
function billboard(g, x, z, a, h, id, w) {
  g.at(x, h, z, a);
  let d = w * 0.481;
  for (let s of [-1, 1]) {
    g.box(s * 0.36 * w, -d * 0.535, 0, 0.234, d * 0.64, 0.27, steel);
    g.box(s * 0.487 * w, -d * 0.514, 0.27, 0.184, 0.46, 0.72, black);
    g.box(s * 0.487 * w, -d * 0.409, 0.56, 0.185, 0.118, 0.12, cream, 2);
  }
  g.box(0, 0, 0, w + 0.54, d + 0.56, 0.34, black);
  g.text(0, 0, 0.19, w, d, art(id));
  g.box(0, d * 0.52, 0.18, w, 0.097, 0.086, id % 2 ? pink : aqua, 2);
}
function detailDistricts() {
  // Elevated advertisements for the local station and the mayoral election.
  let g = new Geo();
  for (let [x, z, a, h, i, w] of [
    [-17, 50, -0.71, 30, 2, 16],
    [-17, -17, -0.72, 22, 3, 16],
    [-54, -55, 0.14, 22, 4, 19],
    [-58, -87, PI - 0.4, 23, 0, 18],
    [-115, -85, 2.69, 24, 5, 21],
    [-159, -47, -2.19, 17, 1, 16],
    [-125, 25, PI - 0.21, 18, 4, 18],
    [-129, 107, 2.1, 15, 3, 14],
    [-162, 126, -1.56, 21, 6, 15],
    [-68, 161, PI, 18, 1, 18],
    [-18, 174, -2.56, 16, 2, 18],
    [-88, 56, 0.31, 24, 0, 18],
    [-234, 158, 2.87, 20, 6, 18],
    [-327, 173, PI, 13, 5, 16],
    [-344, 37, 2.29, 18, 0, 18],
    [-165, -234, -0.63, 21, 4, 17],
    [-18, -187, -1.14, 10, 1, 17],
  ]) {
    let base = walls.find((b) => abs(b.x - x) < b.w + 0.9 && abs(b.z - z) < b.d + 0.9);
    if (base && base.h > 26) {
      let xx = base.x,
        zz = base.z;
      if (abs(sin(a)) > 0.72) {
        xx -= signum(sin(a)) * (base.w + 1.14);
        a = (signum(sin(a)) * PI) / 2;
      } else {
        zz += signum(cos(a)) * (base.d + 1.14);
        a = cos(a) > 0 ? 0 : PI;
      }
      billboard(g, xx, zz, a, 16, i, min(w, base.w * 1.64));
    } else if (base) billboard(g, base.x, base.z, a, base.h + 6.5, i, w);
    else if (i === 1) {
      billboard(g, x, z, a, h, i, w);
      for (let s of [-1, 1]) g.box(s * 0.36 * w, -h * 0.5, 0, 0.29, h, 0.29, black);
    }
  }
  chunk(g, 300);
  function signum(k) {
    return k < 0 ? -1 : 1;
  }
  // Port Rosa, with gantry cranes, a container quay, and paint-striped warehouses
  g = new Geo();
  for (let k = 0; k < 5; k++) {
    let x = -354 + k * 82,
      z = 304;
    g.at(x, 0, z, k % 2 ? 0.35 : -0.29);
    const paint = k % 2 ? 0x2f8595 : 0xff7142;
    for (let s of [-1, 1]) {
      for (let q of [-1, 1]) g.beam([s * 7, 0.05, q * 6], [s * 4, 22, q * 4], 0.641, paint, 0, 6);
      g.beam([s * 4, 22, 4], [s * 4, 36, 1], 0.5, paint);
      g.beam([s * 4, 22, -5], [s * 4, 36, 1], 0.53, paint);
      g.beam([s * 4, 36, 1], [s * 4, 19, -18], 0.094, black);
      g.box(s * 4, 20, 5, 0.67, 0.98, 49, paint);
      g.box(s * 4, 36, 1, 0.36, 0.36, 0.36, red, 2);
    }
    g.box(0, 19, 0, 10, 1.6, 14, paint);
    g.box(0, 20.6, 0, 7.1, 2.4, 6.6, cream);
    g.box(0, 21.34, 0, 7.22, 1.1, 6.75, 0x174363, 1);
    g.box(0, 17, -2, 9.81, 1.23, 3.51, black);
  }
  for (let i = 0; i < 68; i++) {
    let z = -293 + i * 8.84;
    g.at(-375, 0, z);
    let cols = [0x00a1a4, 0xb93843, 0xed8d25, 0x355086];
    for (let k = 0; k < 1 + floor(2.44 * abs(sin(i * 15.36))); k++) {
      let c = cols[(i + k * 3) % 4];
      g.box(0, 1.5 + k * 3, 0, 4.66, 2.9, 8.71, c);
      for (let j = -4; j <= 4; j++)
        g.box(2.31, 1.5 + k * 3, j * 0.97, 0.17, 2.81, 0.226, tint(c, 0.74));
      g.at(-372.6, 1.53 + k * 3, z, -PI / 2);
      g.text(0, 0, 0.19, 4.6, 1.2, label('SOL CARGO', '#fff1d0', '', 'italic 800 80px Cond'), 9);
      g.at(-375, 0, z);
    }
  }
  wall(-375, 0, 5, 603, 8);
  for (let i = 0; i < 81; i++) {
    let x = -379 + i * 4.95;
    for (let s of [-1, 1]) {
      g.at(x, 0, s * 300);
      g.box(0, 0.62, 0, 4.83, 1.28, 0.71, 0xd9bda8);
      g.box(0, 0.91, 0, 4.86, 0.26, 0.736, i % 2 ? 0xe65b42 : cream);
    }
  }
  wall(-180, 300, 403, 1.05, 1.4);
  wall(-180, -300, 403, 1.05, 1.4);
  chunk(g, 340);
  // Boardwalk flags, dune grass and the lit pavilion at the wheel
  g = new Geo();
  for (let i = 0; i < 33; i++) {
    let z = -279 + i * 17.74;
    if (abs(z - 144) < 14) continue;
    let color = [0xff4174, 0x12c6cb, 0xff8d27][i % 3];
    g.at(15, 0.04, z);
    g.cyl(0, 2.7, 0, 0.058, 5.44, cream, 0, 5);
    g.box(0.56, 3.71, 0, 0.994, 3.35, 0.061, color, 3);
    g.beam([0.554, 3.96, 0.031], [0.554, 3.96, 0.074], 0.337, cream, 3, 12);
    for (let j = 0; j < 5; j++)
      g.box(0.554, 3.78 - j * 0.14, 0.092, 0.725 - j * 0.095, 0.069, 0.068, cream, 3);
    for (let s of [-1, 1]) g.box(0.55, 3.71 + s * 0.91, 0, 0.91, 0.11, 0.074, cream);
    for (let k = 0; k < 22; k++) {
      let j = k * 2.4,
        q = 1.68 * sin(k * 6.26 + i * 5),
        x = cos(j) * q,
        r = sin(j) * q;
      g.face(
        [
          [x, 0, r],
          [x + 0.22, 0.02, r],
          [x + cos(j) * 0.37, 0.55 + 0.4 * abs(q), r + sin(j) * 0.37],
        ],
        k % 2 ? 0x438358 : 0x96aa55,
        7,
      );
    }
  }
  g.at(53, 0, -46);
  g.box(0, 0.73, 0, 51, 1.6, 8.9, 0x9e554b);
  for (let i = 0; i < 8; i++) {
    g.box(-22 + i * 6, 3.45, 4.4, 0.22, 4.87, 0.22, steel);
    for (let j = 0; j < 6; j++) {
      let x = -22 + i * 6 + j,
        y = 5.78 - 0.7 * sin((j * PI) / 6);
      g.beam([x, y, 4.4], [x + 1, 5.78 - 0.7 * sin(((j + 1) * PI) / 6), 4.4], 0.062, black, 0, 4);
      g.box(x, y - 0.12, 4.4, 0.19, 0.29, 0.19, [pink, gold, aqua][j % 3], 2);
    }
  }
  chunk(g, 355);
}
