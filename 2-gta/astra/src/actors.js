import {
  T,
  V,
  Geo,
  group,
  scene,
  shade,
  glow,
  label,
  decal,
  range,
  pick,
  sin,
  cos,
  TAU,
  PI,
  clamp,
  min,
  max,
  abs,
  sign,
  tint,
} from './core.js';
export const paints = [
  0xff3d25, 0xffaf0c, 0x26c6be, 0x49a5e4, 0xead9c2, 0x7537b7, 0xd92556, 0x358596, 0x444259,
];
const black = 0x1a1525,
  rubber = 0x191727,
  chrome = 0xd7e2df,
  glass = 0x123152,
  white = 0xfff6eb,
  red = 0xfe1628,
  gold = 0xffb42c;
const specs = [
  ['Comet GT', 2.22, 4.74, 0.79, 1.28, 36, 13.8],
  ['Baron V8', 2.17, 4.99, 0.94, 1.47, 33, 12.4],
  ['Metro', 2.02, 4.38, 0.93, 1.49, 30, 11],
  ['Yellow Cab', 2.09, 4.96, 0.94, 1.51, 31, 11.4],
  ['Roadie', 2.24, 5.1, 1.1, 2.34, 27, 10],
  ['Interceptor', 2.16, 5, 0.98, 1.51, 37, 14.6],
  ['Riviera', 2.18, 4.82, 0.92, 1.26, 34, 12.9],
];
const wheelCache = [],
  carsCache = {};
function wheel(type) {
  if (wheelCache[type]) return wheelCache[type];
  let g = new Geo();
  function disk(x, len, r, c, k = 0, n = 16) {
    g.beam([x - len / 2, 0, 0], [x + len / 2, 0, 0], r, c, k, n);
  }
  disk(0, 0.297, 0.369, rubber);
  disk(0.002, 0.308, 0.335, 0x262234);
  disk(0, 0.319, 0.264, 0x847f87, 5);
  for (let s of [-1, 1]) {
    disk(0.16 * s, 0.01, 0.238, black);
    disk(0.17 * s, 0.02, 0.101, chrome, 5, 10);
    disk(0.185 * s, 0.018, 0.061, black, 0, 8);
    for (let i = 0; i < (type === 5 ? 7 : 5); i++) {
      let a = (i * TAU) / (type === 5 ? 7 : 5),
        pt = (r, t) => [0.174 * s, sin(t) * r, cos(t) * r];
      g.face(
        [pt(0.077, a - 0.48), pt(0.247, a - 0.13), pt(0.247, a + 0.19), pt(0.08, a + 0.35)],
        type === 5 ? 0x6f7083 : chrome,
        5,
      );
    }
  }
  return (wheelCache[type] = g.mesh(null));
}
function coach(type, color) {
  let key = type + '-' + color;
  if (carsCache[key]) return carsCache[key];
  let [name, width, length, h, roof] = specs[type],
    w = width / 2,
    d = length / 2,
    gt = !type,
    van = type === 4,
    cop = type === 5,
    cab = type === 3,
    topless = type === 6;
  let g = new Geo(),
    trim = 0x232033;
  let cc = cop ? 0x172140 : color;
  // Sculpted body. Sections travel from nose to tail.
  function panels(rows, cols, k = 5) {
    let prev;
    for (let [z, y, r, b = 0.085] of rows) {
      let ring = [
        [-r + 0.071, 0.218, z],
        [-r, 0.34, z],
        [-r, y - b, z],
        [-r + 0.103, y, z],
        [r - 0.103, y, z],
        [r, y - b, z],
        [r, 0.34, z],
        [r - 0.071, 0.218, z],
      ];
      if (prev)
        for (let j = 0; j < 8; j++) {
          let n = (j + 1) % 8,
            c = cols[j] ?? cc;
          g.face([prev[j], ring[j], ring[n], prev[n]], c, k);
        }
      if (z === -d || z === d)
        for (let i = 0; i < 7; i++)
          g.face([ring[i], ring[i + 1], [0, 0.32, z]], cc, 5, undefined, z === -d);
      prev = ring;
    }
  }
  panels(
    [
      [-d, h - (gt ? 0.235 : 0.096), w * 0.89],
      [-d + 0.22, h - (gt ? 0.161 : 0.067), w * 0.985],
      [-d * 0.59, h, w],
      [0, h + 0.012, w * 0.968],
      [d * 0.6, h + 0.046, w],
      [d - 0.16, h + 0.025, w],
      [d, h - 0.011, w * 0.946],
    ],
    [trim, cc, cc, cc, cc, cc, trim, trim],
  );
  let z0 = van ? -1.93 : gt ? -1.25 : -1.32,
    z1 = van ? -1.39 : gt ? -0.425 : -0.61,
    z2 = van ? d - 0.15 : gt ? 0.47 : 0.79,
    z3 = van ? d - 0.055 : gt ? 1.56 : 1.45,
    W = w * 0.877,
    W2 = w * (van ? 0.839 : 0.715);
  // Windshield, side panes, pillars and roof
  for (let s of [-1, 1]) {
    let A = [W * s, h, z0],
      B = [W2 * s, roof, z1],
      C = [W2 * s, roof, z2],
      D = [W * s, h, z3];
    if (topless) {
      g.box(0.44 * s, 1.004, 0.32, 0.545, 0.49, 0.284, trim);
      g.box(0.44 * s, 1.21, 0.29, 0.355, 0.23, 0.184, 0x603028);
      g.box(0, 0.97, 1.36, 1.74, 0.21, 0.53, black);
      g.beam(B, [-W2 * s, roof, z1], 0.04, chrome);
    } else {
      g.face([A, B, C, D], glass, 6);
      g.beam(B, C, 0.037, cc, 5, 5);
      g.beam(C, D, gt ? 0.115 : 0.071, cc, 5, 5);
      if (van) {
        g.face([[W * s, h, -0.31], [W2 * s, roof, -0.31], C, D], cc, 5);
        g.box(w * 0.866 * s, 1.32, 0.99, 0.034, 0.25, 2.35, 0xf66537);
      }
      if (!gt) g.beam([W * s, h, 0.163], [W2 * s, roof, 0.163], 0.063, trim);
      g.beam(A, D, 0.044, black, 0, 5);
    }
    g.beam(A, B, 0.051, cc, 5, 5);
    g.box((w + 0.017) * s, h + 0.084, -0.74, 0.256, 0.125, 0.226, cc, 5);
    g.box((w + 0.036) * s, h + 0.09, -0.619, 0.184, 0.083, 0.017, glass, 6);
    g.box(s * w, 0.254, 0, 0.061, 0.103, length * 0.46, trim);
    g.box(s * w * 0.988, 0.491, 0, 0.035, 0.046, length * 0.437, trim);
    g.box(s * w * 0.994, h - 0.117, 0.39, 0.029, 0.041, 0.214, trim);
    if (gt) {
      g.face(
        [
          [w * s, 0.299, 0.37],
          [w * 1.008 * s, 0.629, 0.31],
          [w * 1.008 * s, 0.686, 1.01],
          [w * s, 0.446, 0.77],
        ],
        black,
      );
      for (let j = 0; j < 3; j++)
        g.box(s * w * 1.012, 0.492 + 0.065 * j, 0.692, 0.026, 0.027, 0.61, cc, 5);
    }
    if (cop) {
      g.box(s * w, 0.637, 0, 0.039, 0.631, 2.01, white);
      g.at(s * (w + 0.026), 0.628, 0, (-s * PI) / 2);
      g.text(0, 0, 0, 1.8, 0.48, label('POLICE', '#13152a', '#fff4df', 'italic 800 85px Cond'), 13);
      g.at();
    }
  }
  g.face(
    [
      [-W, h, z0],
      [W, h, z0],
      [W2, roof, z1],
      [-W2, roof, z1],
    ],
    glass,
    6,
  );
  if (!topless) {
    g.box(0, roof + 0.016, (z1 + z2) / 2, W2 * 2.08, 0.09, z2 - z1 + 0.085, cop ? white : cc, 5);
    g.face(
      [
        [W, h, z3],
        [-W, h, z3],
        [-W2, roof, z2],
        [W2, roof, z2],
      ],
      glass,
      6,
    );
    if (gt)
      for (let j = 0; j < 7; j++) {
        let t = j / 7;
        g.box(
          0,
          roof + 0.043 - t * (roof - h),
          z2 + 0.103 + t * (z3 - z2),
          W2 * 2 + 0.26 * t,
          0.045,
          0.127,
          trim,
        );
      }
  }
  if (van) {
    g.box(0, 1.49, d - 0.039, 0.062, 1.61, 0.076, chrome);
    g.box(0, 1.074, d, 1.97, 0.38, 0.053, cc, 5);
  }
  if (gt || cop) {
    for (let s of [-1, 1]) g.box(s * 0.771, h + 0.144, d - 0.233, 0.076, 0.29, 0.24, black);
    g.box(0, h + 0.303, d - 0.231, w * 2, 0.079, 0.301, cc, 5);
    g.box(0, h + 0.263, d - 0.27, w * 2, 0.044, 0.23, black);
    for (let s of [-1, 1]) g.box(s * (w - 0.042), h + 0.291, d - 0.203, 0.074, 0.163, 0.412, trim);
  }
  g.box(0, h - 0.155, d, w * 1.885, 0.265, 0.059, trim);
  g.box(0, 0.281, 0, w * 1.736, 0.327, d * 1.91, black);
  g.box(0, 0.286, d - 0.016, w * 1.87, 0.128, 0.125, trim);
  g.box(0, 0.32, -d + 0.012, w * 1.84, 0.189, 0.087, trim);
  g.box(0, 0.233, -d + 0.064, w * 1.93, 0.072, 0.224, black);
  g.box(0, 0.236, d - 0.018, w * 1.8, 0.061, 0.132, black);
  for (let s of [-1, 1]) {
    g.box(s * w * 0.64, h - 0.149, d + 0.038, w * 0.555, 0.143, 0.033, red, 2);
    for (let j = 0; j < 4; j++)
      g.box(s * w * (0.454 + j * 0.133), h - 0.139, d + 0.056, w * 0.099, 0.071, 0.023, 0xff6b45, 2);
    g.box(s * w * 0.64, gt ? 0.486 : h - 0.228, -d - 0.018, w * 0.512, 0.121, 0.032, 0xffedba, 2);
    g.box(s * w * 0.889, gt ? 0.486 : h - 0.228, -d - 0.023, 0.105, 0.106, 0.039, gold, 2);
    g.beam([s * 0.748, 0.21, d - 0.14], [s * 0.748, 0.21, d + 0.12], 0.074, chrome, 5, 8);
    g.beam([s * 0.748, 0.21, d + 0.123], [s * 0.748, 0.21, d + 0.131], 0.055, black);
    if (gt || type === 1) {
      g.box(s * w * 0.611, h - 0.052, -d * 0.69, 0.394, 0.037, 0.31, black);
      for (let j = 0; j < 3; j++)
        g.box(s * w * 0.611, h - 0.027, -d * 0.69 + 0.097 * (j - 1), 0.378, 0.034, 0.035, cc, 5);
    }
  }
  g.box(0, 0.435, d + 0.053, 0.532, 0.19, 0.068, black);
  g.text(
    0,
    0.435,
    d + 0.09,
    0.495,
    0.165,
    label(cop ? 'UNIT 07' : gt ? 'BAY 86' : 'HWT 97', '#15152a', '#ffcf74', '700 80px Cond', 192, 80),
    10,
  );
  g.text(
    0,
    h - 0.14,
    d + 0.038,
    0.661,
    0.123,
    label(
      gt ? 'C O M E T' : cop ? 'POLICE' : name.toUpperCase(),
      '#ffeccf',
      '#1a192a',
      '700 70px Cond',
      270,
      76,
    ),
    9,
  );
  if (topless) {
    g.box(0, h + 0.037, 0.055, 1.755, 0.043, 1.95, 0x241f27);
    g.box(0, h + 0.081, -0.738, 1.698, 0.149, 0.331, 0x37323e);
    g.box(0, h + 0.039, 0.778, 1.793, 0.108, 0.486, 0x4a3438);
    g.box(0, h + 0.076, 0.116, 0.228, 0.108, 0.772, 0x181222);
  }
  if (type === 1)
    for (let s of [-1, 1]) g.box(s * 0.188, roof + 0.066, 0.096, 0.24, 0.013, 1.455, black);
  if (cab) {
    g.box(0, roof + 0.175, 0, 0.816, 0.298, 0.31, gold, 2);
    g.text(
      0,
      roof + 0.186,
      0.168,
      0.713,
      0.235,
      label('TAXI', '#1d1b24', '#ffc040', '80px Black', 184),
      10,
    );
  }
  if (cop) {
    g.box(0, roof + 0.114, 0, 1.44, 0.125, 0.38, black);
    g.box(-0.352, roof + 0.239, 0, 0.653, 0.139, 0.35, 0xff1539, 2);
    g.box(0.352, roof + 0.239, 0, 0.653, 0.139, 0.35, 0x1287ff, 2);
    g.box(0, 0.43, -d - 0.117, 1.12, 0.128, 0.174, black);
  }
  return (carsCache[key] = g.mesh(null));
}
export function vehicle(type, color) {
  if (type === 3) color = 0xffbb19;
  let [name, width, length, h, roof, top, acc] = specs[type],
    root = group(),
    susp = group(root),
    wheels = [];
  let body = coach(type, color).clone();
  susp.add(body);
  let car = {
    root,
    susp,
    body,
    type,
    name,
    width,
    length,
    top,
    acc,
    color,
    wheels,
    h,
    roof,
    hp: 100,
    flashes: [],
    brakes: [],
    jets: [],
    light: [],
    v: 0,
    vx: 0,
    vz: 0,
    y: 0,
    vy: 0,
  };
  car.shadow = shade(root, 0, 0.054, 0, width * 1.87, length * 1.62, 0.96);
  for (let s of [-1, 1]) {
    for (let i of [-1, 1]) {
      let m = wheel(type).clone();
      m.position.set(s * (width * 0.5 - 0.114), 0.35, i * length * 0.315);
      root.add(m);
      wheels.push(m);
    }
    if (type === 5)
      car.flashes.push(glow(susp, s * 0.42, roof + 0.32, 0, 4.1, s > 0 ? 0x2574ff : 0xff1233, 0));
    car.brakes.push(glow(susp, s * width * 0.32, h - 0.11, length * 0.5 + 0.096, 1.15, 0xff1634, 0.28));
    car.light.push(glow(susp, s * width * 0.32, h - 0.21, -length * 0.5 - 0.079, 1.5, 0xffedc2, 0.39));
  }
  return car;
}
export function stepCar(c, t, dt, night, loud, brake) {
  let { x, y, z, a, root, susp, wheels } = c;
  c.shadow.visible = !c.air && c.y > -0.1;
  root.position.set(x, y, z);
  root.rotation.order = 'YXZ';
  root.rotation.y = -a;
  root.rotation.x = c.pitch || 0;
  susp.rotation.z = c.roll || 0;
  susp.rotation.x = c.lean || 0;
  for (let i = 0; i < 4; i++) {
    let m = wheels[i];
    m.rotation.order = 'YXZ';
    m.rotation.x -= (c.v * dt) / 0.37;
    m.rotation.y = i % 2 ? 0 : -(c.steer || 0) * 0.36;
  }
  for (let i = 0; i < 2; i++) {
    c.light[i].material.opacity = c.active ? 0.25 + night * 0.56 : 0.115;
    c.light[i].visible = !!c.active;
    c.brakes[i].material.opacity = brake ? 0.94 : 0.3 + 0.18 * night;
    c.brakes[i].visible = !!c.active || c.type === 0;
    if (c.flashes[i]) {
      c.flashes[i].visible = loud;
      c.flashes[i].material.opacity = (t * 3.2) % 1 > 0.5 === (i === 0) ? 1.16 : 0.05;
    }
  }
}
const hair = 0x261729,
  skin = 0xc87245,
  shirt = 0xff4125,
  pants = 0x2c2b46,
  sole = 0xf4dbc2,
  band = 0xffebb9;
function badge() {
  return decal('vega', 384, 384, (c, w, h) => {
    c.translate(192, 191);
    const ink = '#ffe9b3',
      dark = '#51203b';
    for (let i = 0; i < 13; i++) {
      let y = -124 + i * 19,
        b = sqrt2(130 * 130 - y * y);
      c.fillStyle = i < 6 ? ink : '#ffaf45';
      c.fillRect(-b, y, 2 * b, 16 - i * 0.6);
    }
    function sqrt2(h) {
      return Math.sqrt(h);
    }
    c.fillStyle = dark;
    for (let s of [-1, 1]) {
      c.save();
      c.scale(s, 1);
      c.beginPath();
      c.moveTo(-8, 67);
      c.quadraticCurveTo(100, -42, 44, -125);
      c.quadraticCurveTo(124, -42, -2, 91);
      c.fill();
      for (let j = 0; j < 10; j++) {
        c.save();
        c.translate(55, -83);
        c.rotate(j * 0.628);
        c.beginPath();
        c.moveTo(-5, 0);
        c.quadraticCurveTo(-34, -56, 5, -85);
        c.quadraticCurveTo(-18, -38, 8, 3);
        c.fill();
        c.restore();
      }
      c.restore();
    }
    c.rotate(-0.16);
    c.font = '138px Script';
    c.lineWidth = 19;
    c.strokeStyle = dark;
    c.textBaseline = 'middle';
    c.textAlign = 'center';
    c.strokeText('Vega', 0, 61, 355);
    c.fillStyle = '#fff2cb';
    c.fillText('Vega', 0, 61, 355);
  });
}
export function person(hero = false, police = false) {
  const root = group(),
    base = group(root),
    chest = group(base),
    head = group(chest),
    arms = [],
    legs = [],
    r = hero
      ? shirt
      : police
        ? 0x1e3459
        : pick([0xfc885c, 0x50ceb4, 0xe9b31e, 0xde2760, 0x507fc2, 0xffedd5, 0xce714e]),
    p = hero ? pants : police ? 0x222740 : pick([0x4c5070, 0x372654, 0x302942, 0xefc786]),
    sk = hero ? skin : pick([0xe49360, 0x904b36, 0x6c3a30, 0xffbf90]),
    hc = hero ? hair : pick([0x361d20, hair, 0x60332b, 0xf6a452]),
    n = hero ? 12 : 7;
  let sh = shade(root, 0, 0.026, 0, 1.14, 0.84, 0.93);
  let g = new Geo();
  chest.position.y = 0.927;
  g.loft(
    [
      [-0.13, 0.186, 0.139],
      [0.005, 0.207, 0.133],
      [0.09, 0.18, 0.115],
    ],
    p,
    0,
    n,
  );
  g.loft(
    [
      [0, 0.209, 0.15],
      [0.097, 0.221, 0.153],
      [0.23, 0.217, 0.149],
      [0.45, 0.262, 0.166],
      [0.539, 0.229, 0.134],
      [0.59, 0.117, 0.099],
    ],
    r,
    0,
    n,
  );
  g.cyl(0, 0.601, 0, 0.097, 0.171, sk, 0, n, 0.094);
  if (hero) {
    g.loft(
      [
        [0.002, 0.219, 0.155],
        [0.041, 0.231, 0.166],
        [0.047, 0.23, 0.165, 0, 0, band],
        [0.078, 0.254, 0.179, 0, 0, shirt],
        [0.164, 0.223, 0.155],
      ],
      0xb72026,
      0,
      n,
    );
    g.loft(
      [
        [0.5, 0.245, 0.15],
        [0.526, 0.215, 0.14],
        [0.585, 0.102, 0.108],
      ],
      0xdc2c27,
      0,
      n,
    );
    g.loft(
      [
        [0.548, 0.132, 0.119],
        [0.588, 0.154, 0.134],
        [0.636, 0.145, 0.128],
      ],
      0x94192b,
      0,
      n,
    );
    g.box(0, 0.302, -0.165, 0.036, 0.481, 0.018, band);
    g.text(0, 0.322, 0.17, 0.379, 0.362, badge(), 9);
    for (let s of [-1, 1]) {
      g.beam([s * 0.117, 0.559, 0.068], [s * 0.252, 0.476, 0.122], 0.021, band, 0, 6);
      g.beam([s * 0.137, 0.54, -0.104], [s * 0.254, 0.481, -0.12], 0.021, band, 0, 6);
    }
  }
  if (police) {
    g.box(0.099, 0.409, -0.164, 0.07, 0.088, 0.027, gold);
    g.text(
      0,
      0.345,
      0.174,
      0.388,
      0.115,
      label('POLICE', '#ffffff', '#13172b', '800 82px Cond', 200),
      9,
    );
  }
  g.mesh(chest);
  g = new Geo();
  head.position.set(0, 0.625, -0.009);
  g.loft(
    [
      [0.001, 0.078, 0.081, 0, -0.046],
      [0.05, 0.116, 0.116, 0, -0.021],
      [0.153, 0.128, 0.14],
      [0.235, 0.121, 0.128],
      [0.262, 0.081, 0.078],
    ],
    sk,
    0,
    n,
  );
  for (let s of [-1, 1]) {
    g.ball(s * 0.12, 0.116, 0.001, 0.026, 0.048, 0.027, sk, 0, 5);
    g.box(s * 0.061, 0.14, -0.127, 0.04, 0.014, 0.018, black);
    if (hero) {
      g.box(s * 0.069, 0.146, -0.133, 0.12, 0.062, 0.035, 0x1c2034, 6);
      g.box(s * 0.123, 0.149, -0.061, 0.016, 0.023, 0.145, black);
      g.ball(s * 0.127, 0.073, 0.009, 0.015, 0.017, 0.016, gold, 3, 6);
    }
  }
  g.box(0, 0.119, -0.143, 0.037, 0.068, 0.039, sk);
  g.box(0, 0.064, -0.133, 0.071, 0.012, 0.011, 0x893a32);
  g.loft(
    [
      [0.051, 0.093, 0.074, 0, 0.063],
      [0.12, 0.129, 0.082, 0, 0.057],
      [0.18, 0.145, 0.142],
      [0.267, 0.143, 0.157],
      [0.319, 0.076, 0.082],
    ],
    hc,
    0,
    n,
  );
  if (hero) {
    for (let i = 0; i < 13; i++) {
      let a = i * 2.39;
      g.ball(
        sin(a) * 0.088,
        0.283 + 0.022 * cos(a * 3),
        cos(a) * 0.091,
        0.073,
        0.068,
        0.088,
        tint(hair, 1 + (i % 3) * 0.14),
        0,
        7,
      );
    }
    g.loft(
      [
        [0.08, 0.125, 0.059, 0, 0.067],
        [0.121, 0.142, 0.079, 0, 0.071],
        [0.196, 0.145, 0.118, 0, 0.043],
      ],
      0x181524,
      0,
      10,
    );
    g.beam([-0.14, 0.178, -0.012], [-0.106, 0.167, 0.126], 0.011, 0xa95237);
    g.beam([0.14, 0.178, -0.012], [0.106, 0.167, 0.126], 0.011, 0xa95237);
  } else if (police) {
    g.cyl(0, 0.272, 0, 0.164, 0.101, 0x19263f);
    g.box(0, 0.237, -0.114, 0.232, 0.037, 0.202, black);
  }
  g.mesh(head);
  for (let s of [-1, 1]) {
    let a = group(chest),
      b = group(a),
      l = group(base),
      k = group(l);
    a.position.set(s * 0.246, 0.439, 0.002);
    b.position.y = -0.293;
    l.position.set(s * 0.106, 0.876, 0);
    k.position.y = -0.407;
    g = new Geo();
    g.loft(
      [
        [-0.347, 0.076, 0.078, 0, 0],
        [-0.243, 0.089, 0.094],
        [-0.068, 0.097, 0.11],
        [0.031, 0.098, 0.096],
        [0.081, 0.055, 0.066],
      ],
      r,
      0,
      n,
    );
    if (hero) {
      g.cyl(0, -0.126, 0, 0.105, 0.049, band, 0, n);
      g.cyl(0, -0.178, 0, 0.103, 0.017, band, 0, n);
      g.box(0.094 * s, -0.033, 0, 0.014, 0.085, 0.068, 0x912029);
    }
    g.mesh(a);
    g = new Geo();
    g.loft(
      [
        [-0.255, 0.064, 0.061, 0, 0],
        [-0.241, 0.071, 0.074],
        [-0.181, 0.085, 0.087],
        [-0.085, 0.075, 0.076],
        [0.039, 0.079, 0.081],
      ],
      hero ? r : sk,
      0,
      n,
    );
    g.cyl(0, -0.256, 0, 0.065, 0.065, hero ? 0x752036 : sk, 0, n);
    g.ball(0, -0.333, -0.008, 0.059, 0.097, 0.057, sk, 0, 7);
    if (hero) {
      g.cyl(0, -0.322, 0, 0.061, 0.091, black, 0, n);
      g.cyl(0, -0.25, 0, 0.066, 0.014, band, 0, n);
      g.ball(-s * 0.038, -0.316, -0.049, 0.03, 0.046, 0.029, sk, 0, 5);
    }
    g.mesh(b);
    g = new Geo();
    g.loft(
      [
        [-0.47, 0.084, 0.084],
        [-0.377, 0.088, 0.105],
        [-0.181, 0.104, 0.118],
        [0.019, 0.108, 0.122],
        [0.072, 0.088, 0.094],
      ],
      p,
      0,
      n,
    );
    if (hero) {
      g.box(0.084 * s, -0.184, 0.002, 0.054, 0.142, 0.171, 0x38334e);
      g.box(0.09 * s, -0.146, 0.002, 0.055, 0.049, 0.19, 0x48415c);
    }
    g.mesh(l);
    g = new Geo();
    g.loft(
      [
        [-0.356, 0.07, 0.068],
        [-0.272, 0.081, 0.086],
        [-0.156, 0.089, 0.095, 0, 0.009],
        [0.026, 0.085, 0.09],
      ],
      p,
      0,
      n,
    );
    g.cyl(0, -0.33, 0, 0.074, 0.049, p, 0, n);
    g.loft(
      [
        [-0.463, 0.092, 0.153, 0, -0.036],
        [-0.416, 0.092, 0.157, 0, -0.038],
        [-0.387, 0.091, 0.143, 0, -0.037, hero ? red : 0x352844],
        [-0.359, 0.079, 0.08, 0, 0, hero ? white : 0x352844],
        [-0.328, 0.077, 0.066],
      ],
      sole,
      0,
      n,
    );
    if (hero) {
      g.box(0, -0.388, 0.083, 0.123, 0.043, 0.029, band);
      g.box(s * 0.087, -0.402, -0.031, 0.014, 0.025, 0.121, white);
    }
    g.mesh(k);
    arms.push([a, b, s]);
    legs.push([l, k, s]);
  }
  return { root, base, chest, head, arms, legs, sh, phase: 0 };
}
export function pose(p, t, dt, speed, jump) {
  let k = clamp(speed / 2.3, 0, 1),
    run = clamp((speed - 3) * 0.31, 0, 1),
    walk = (p.phase += dt * (4.3 + speed * 1.22) * min(1, k * 3));
  p.chest.rotation.x = -0.05 - run * 0.25 + 0.014 * sin(t * 2.71);
  p.chest.rotation.y = 0.086 * sin(t * 1.4) * (1 - k) + sin(walk) * k * 0.169;
  p.head.rotation.y = -0.14 * sin(t * 0.74) * (1 - k);
  p.base.position.y = abs(sin(walk)) * k * (0.041 + 0.036 * run) + 0.007 * sin(t * 2.54) - 0.017;
  for (let [a, b, s] of p.arms) {
    a.rotation.z = s * (0.157 + 0.026 * sin(t * 2.4) + jump * 0.97);
    a.rotation.x = -s * sin(walk) * k * (0.416 + 0.42 * run) - 0.136;
    b.rotation.x = 0.231 + run * 0.99 + 0.09 * k;
  }
  for (let [l, b, s] of p.legs) {
    l.rotation.z = s * (0.107 - 0.069 * k);
    l.rotation.x =
      s * sin(walk) * k * (0.558 + 0.49 * run) + 0.106 * k + s * 0.092 + jump * (s > 0 ? 1.1 : -0.23);
    b.rotation.x = -0.093 - k * max(0, s * cos(walk)) * (0.733 + run * 0.64) - jump * 0.68;
  }
}

// The camera stays beside the curb until the driver ducks behind the door.
let entry;
export function beginEntry(c, player) {
  endEntry();
  let side = sign((player.x - c.x) * cos(c.a) + (player.z - c.z) * sin(c.a)) || -1,
    w = c.width * 0.5;
  let door = group(c.susp),
    g = new Geo(),
    paint = c.type === 5 ? white : c.color;
  door.position.set(side * (w - 0.038), 0, -0.837);
  g.box(0, (0.28 + c.h) / 2, 0.76, 0.094, c.h - 0.28, 1.54, paint, 5);
  g.box(0, 0.292, 0.76, 0.115, 0.088, 1.56, black);
  g.box(-side * 0.051, (0.3 + c.h) * 0.5, 0.76, 0.061, c.h - 0.29, 1.51, 0x3b3242);
  g.box(-side * 0.104, 0.615, 0.72, 0.108, 0.062, 0.42, black);
  g.box(0, c.h, 0.76, 0.135, 0.089, 1.58, 0x241a26);
  g.box(side * 0.063, c.h - 0.136, 1.19, 0.061, 0.047, 0.256, black);
  let roof = c.roof - 0.028;
  if (c.type !== 6) {
    g.face(
      [
        [0, c.h, 0],
        [0, roof, 0.37],
        [0, roof, 1.45],
        [0, c.h, 1.53],
      ],
      glass,
      6,
    );
    g.beam([0, c.h, 0], [0, roof, 0.37], 0.04, paint, 5, 6);
    g.beam([0, roof, 0.37], [0, roof, 1.45], 0.042, paint, 5, 6);
    g.beam([0, roof, 1.45], [0, c.h, 1.53], 0.042, black, 0, 6);
  }
  g.box(side * 0.13, c.h + 0.084, 0.11, 0.241, 0.123, 0.204, paint, 5);
  g.mesh(door);
  let liner = new Geo();
  liner.box(side * (w + 0.019), (0.262 + c.h) / 2, -0.08, 0.032, c.h - 0.249, 1.52, black);
  let m = liner.mesh(c.susp);
  entry = { c, door, liner: m, side, x: player.x, y: player.y, z: player.z, actor: player.obj };
}
function endEntry() {
  if (!entry) return;
  for (let m of [entry.door.children[0], entry.liner]) m.geometry.dispose();
  entry.door.removeFromParent();
  entry.liner.removeFromParent();
  entry.actor.chest.rotation.z = 0;
  entry.actor.root.visible = false;
  entry = null;
}
export function animateEntry(c, t, time, dt) {
  if (!entry) return;
  if (c !== entry.c || t > 0.75) {
    endEntry();
    return;
  }
  let { side, actor: p, x, y, z, door } = entry;
  let f = clamp(t / 0.39, 0, 1),
    bend = clamp((t - 0.284) / 0.308, 0, 1);
  f = f * f * (3 - 2 * f);
  let offset = side * (1.58 - 0.95 * bend);
  door.rotation.y = side * 1.126 * clamp((t - 0.13) * 6.22, 0, 1) * clamp((0.75 - t) * 5.4, 0, 1);
  if (t > 0.542 && t - dt <= 0.542) entry.liner.visible = false;
  if (t > 0.526) return;
  p.root.visible = true;
  pose(p, time, dt, 3.3 * (1 - f), 0);
  p.root.position.set(
    x + (c.x + offset * cos(c.a) - x) * f,
    y + (c.y - y) * f - 0.66 * bend,
    z + (c.z + offset * sin(c.a) - z) * f,
  );
  p.root.rotation.y = -c.a + side * 1.16 * (1 - bend);
  p.chest.rotation.x = -0.31 - 0.74 * bend;
  p.chest.rotation.z = 0.32 * side * bend;
  p.arms[side > 0 ? 1 : 0][0].rotation.x = 1.27 * clamp(t / 0.16, 0, 1);
}

export function seatDriver(c, isVega, occupied) {
  if (c.type !== 6) return;
  if (!occupied) {
    if (c.driver) c.driver.root.visible = false;
    return;
  }
  if (!c.driver || c.driver.isVega !== isVega) {
    if (c.driver) c.driver.root.removeFromParent();
    const p = (c.driver = person(isVega));
    p.isVega = isVega;
    p.sh.visible = false;
    p.root.scale.setScalar(0.885);
    c.susp.add(p.root);
    p.root.position.set(-0.434, -0.16, 0.064);
    p.chest.rotation.x = -0.083;
    for (let [a, b, s] of p.arms) {
      a.rotation.z = 0.076 * s;
      a.rotation.x = 1.05;
      b.rotation.x = 0.756;
    }
    for (let [a, b] of p.legs) {
      a.rotation.x = 1.39;
      b.rotation.x = -1.12;
    }
  }
  c.driver.root.visible = true;
}
