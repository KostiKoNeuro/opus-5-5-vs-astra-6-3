import {
  T,
  Geo,
  V,
  glow,
  noShadow,
  group,
  U,
  scene,
  PI,
  TAU,
  sin,
  cos,
  rand,
  range,
  pick,
  clamp,
  min,
  max,
  abs,
  hypot,
  rgb,
  tint,
  dist,
  wrap,
} from './core.js';
import { terrain } from './city.js';
const orange = 0xffb72a,
  red = 0xff234d,
  blue = 0x15ebff;
let pool = [],
  panels,
  shards = [],
  head = 0,
  particles,
  jet,
  marker,
  ring,
  arrows = [],
  heli,
  blades,
  tail,
  search,
  disc,
  firework = 0,
  trail;
export function initEffects() {
  let geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(new Float32Array(1152 * 3), 3));
  geo.setAttribute('tint', new T.BufferAttribute(new Float32Array(1152 * 4), 4));
  geo.setAttribute('radius', new T.BufferAttribute(new Float32Array(1152), 1));
  let mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `attribute vec4 tint;attribute float radius;varying vec4 c;void main(){c=tint;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(radius*690./max(.2,-p.z),.1,179.);}`,
    fragmentShader: `varying vec4 c;void main(){float a=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c.rgb,c.a*(1.-smoothstep(.42,1.,a)));}`,
  });
  particles = new T.Points(geo, mat);
  particles.frustumCulled = false;
  scene.add(particles);
  noShadow.push(particles);
  const shardGeo = new T.BufferGeometry();
  shardGeo.setAttribute(
    'position',
    new T.Float32BufferAttribute([-0.97, -0.34, 0, 0.8, -0.76, 0, 0.1, 0.87, 0], 3),
  );
  panels = new T.InstancedMesh(shardGeo, new T.MeshBasicMaterial({ side: T.DoubleSide }), 174);
  panels.frustumCulled = false;
  panels.count = 0;
  scene.add(panels);
  noShadow.push(panels);
  trail = new T.InstancedMesh(
    new T.PlaneGeometry(0.159, 1.24),
    new T.MeshBasicMaterial({ color: 0x100d24, transparent: true, opacity: 0.43, depthWrite: false }),
    258,
  );
  trail.count = 0;
  trail.frustumCulled = false;
  scene.add(trail);
  noShadow.push(trail);
  jet = group();
  let g = new Geo();
  for (let s of [-1, 1]) {
    g.beam([s * 0.74, 0.23, 0], [s * 0.74, 0.239, 1.27], 0.136, 0x1eeaff, 2, 8, 0.003);
    g.beam([s * 0.74, 0.235, 0], [s * 0.74, 0.24, 0.55], 0.14, 0xffefdf, 2, 8, 0.006);
    glow(jet, s * 0.74, 0.249, 0.63, 2.4, 0x15acff, 1.3);
  }
  g.mesh(jet);
  noShadow.push(jet);
  marker = group();
  ring = group(marker);
  g = new Geo();
  for (let j = 0; j < 64; j++) {
    let a = (TAU * j) / 64,
      b = (TAU * (j + 1)) / 64,
      pt = (t, r, y = 0.142) => [r * cos(t), y, r * sin(t)];
    g.face([pt(a, 4.91), pt(a, 5.33), pt(b, 5.33), pt(b, 4.91)], orange, 2);
    if (j % 4) g.face([pt(a, 5.49), pt(a, 5.64), pt(b, 5.64), pt(b, 5.49)], 0xffeb85, 2);
  }
  g.mesh(ring);
  let beam = new T.Mesh(
    new T.CylinderGeometry(5.48, 5.48, 2, 48, 1, true),
    new T.ShaderMaterial({
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying float t;void main(){t=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying float t;void main(){gl_FragColor=vec4(1.,.45,.03,.56*pow(1.-t,2.));}`,
    }),
  );
  beam.position.y = 1.07;
  marker.add(beam);
  g = new Geo();
  for (let s of [-1, 1])
    g.face(
      [
        [0, 0, -0.247],
        [s * 0.786, 0, 0.21],
        [s * 0.76, 0, 0.54],
        [0, 0, 0.123],
      ],
      0xffd552,
      2,
    );
  let m = g.mesh(null);
  for (let i = 0; i < 15; i++) {
    let a = m.clone();
    scene.add(a);
    arrows.push(a);
    noShadow.push(a);
  }
  noShadow.push(marker);
  buildChopper();
}
function buildChopper() {
  heli = group();
  blades = group(heli);
  tail = group(heli);
  let g = new Geo(),
    c = 0x17243e;
  g.ball(0, 0, 0, 1.36, 1.32, 2.33, c, 5, 10);
  g.ball(0, 0.11, -1.01, 1.24, 1.11, 1.92, 0x22588b, 6, 10);
  g.beam([0, 0.18, 1.35], [0, 0.76, 6.53], 0.66, c, 5, 9, 0.18);
  g.box(0, 0.92, 5.57, 2.4, 0.143, 0.43, 0xc13339);
  g.box(0, 1.25, 6.37, 0.28, 1.91, 0.63, c);
  g.cyl(0, 1.6, 0, 0.17, 1.33, 0x282235);
  for (let s of [-1, 1]) {
    g.beam([s * 0.53, -0.7, -0.92], [s * 1.07, -1.58, -0.92], 0.087, c);
    g.beam([s * 0.53, -0.7, 0.92], [s * 1.07, -1.58, 0.92], 0.087, c);
    g.beam([s * 1.07, -1.58, -2], [s * 1.07, -1.58, 1.88], 0.097, c);
    g.box(s * 1.267, -0.24, 0, 0.086, 0.49, 2.76, 0xfaf5e4);
    g.box(s * 0.39, -0.85, -1.88, 0.53, 0.18, 0.34, s > 0 ? red : blue, 2);
    glow(heli, s * 0.39, -0.96, -1.98, 2.8, s > 0 ? red : blue, 0.86);
  }
  g.mesh(heli);
  g = new Geo();
  g.box(0, 0, 0, 0.29, 0.061, 12.34, c);
  g.box(0, 0, 0, 12.34, 0.061, 0.29, c);
  g.mesh(blades);
  blades.position.y = 2.19;
  g = new Geo();
  g.box(0, 0, 0, 0.06, 2.2, 0.176, c);
  g.box(0, 0, 0, 0.06, 0.176, 2.2, c);
  g.mesh(tail);
  tail.position.set(0.26, 1.19, 6.34);
  search = new T.Mesh(
    new T.CylinderGeometry(0.18, 4.42, 1, 20, 1, true),
    new T.MeshBasicMaterial({
      color: 0xa0c7ff,
      opacity: 0.084,
      blending: T.AdditiveBlending,
      depthWrite: false,
      transparent: true,
    }),
  );
  scene.add(search);
  disc = new T.Mesh(
    new T.CircleGeometry(5.12, 32),
    new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      vertexShader: `varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 p;void main(){gl_FragColor=vec4(.57,.68,.99,.39*(1.-smoothstep(.04,.5,length(p-.5))));}`,
    }),
  );
  scene.add(disc);
  disc.rotation.x = -PI / 2;
  noShadow.push(disc, search);
}
function particle(x, y, z, vx, vy, vz, color, size, life, g = 7, expand = 0, fade = 1) {
  if (pool.length >= 1152) pool.shift();
  pool.push({ x, y, z, vx, vy, vz, c: rgb(color), size, life, total: life, g, expand, fade });
}
export function burst(x, y, z, n = 21, k = 1, color = orange) {
  for (let j = 0; j < n; j++) {
    let a = range(0, TAU),
      b = range(2, 11) * k;
    particle(
      x,
      y,
      z,
      cos(a) * b,
      range(1, 8) * k,
      sin(a) * b,
      pick([color, color, 0xffea97, 0xff671f]),
      range(0.046, 0.18) * k,
      range(0.22, 1.04),
      16,
    );
  }
}
export function splash(x, z) {
  for (let j = 0; j < 130; j++)
    particle(
      x + range(-2, 2),
      -0.2,
      z + range(-2, 2),
      range(-5, 5),
      range(1, 14),
      range(-6, 6),
      pick([blue, 0xffffff, 0x54ccff]),
      range(0.08, 0.46),
      range(0.68, 1.34),
      13,
      0.3,
    );
}
export function shatter() {
  shards = [];
  for (let j = 0; j < 174; j++) {
    let color = pick([0x463a79, 0x392348, red, 0xffcc59, 0xff135a, 0x1a1835]);
    panels.setColorAt(j, new T.Color(color));
    shards.push({
      x: 76,
      y: range(5.5, 15.5),
      z: range(132, 156),
      vx: range(4, 36),
      vy: range(-8, 13),
      vz: range(-7, 7),
      a: range(0, 5),
      spin: range(-9, 9),
      r: range(0.12, 0.917),
    });
  }
  panels.instanceColor.needsUpdate = true;
  for (let i = 0; i < 206; i++) {
    particle(
      76,
      range(5.4, 15.4),
      range(132, 155),
      range(0, 26),
      range(-3, 9),
      range(-8, 8),
      pick([0x372750, red, 0xffc466, 0x372750]),
      range(0.068, 0.53),
      range(0.5, 2.2),
      15,
    );
  }
  burst(77, 10, 144, 130, 1.64, red);
}
const tmp = new T.Object3D();
let lastMark = null;
function skid(c) {
  if (lastMark && dist(lastMark, c) < 0.39) return;
  lastMark = { x: c.x, z: c.z };
  for (let s of [-1, 1]) {
    let x = c.x - sin(c.a) * c.length * 0.315 + cos(c.a) * s * 0.92,
      z = c.z + cos(c.a) * c.length * 0.315 + sin(c.a) * s * 0.92;
    tmp.position.set(x, terrain(x, z) + 0.059, z);
    tmp.rotation.set(-PI / 2, -c.a, 0, 'YXZ');
    tmp.updateMatrix();
    trail.setMatrixAt(head, tmp.matrix);
    head = (head + 1) % 258;
    trail.count = min(258, trail.count + 1);
    particle(
      x,
      0.25,
      z,
      range(-0.44, 0.44),
      1,
      range(-0.44, 0.44),
      0xe5ceed,
      0.38,
      range(0.33, 0.75),
      0,
      1.52,
      0.38,
    );
  }
  trail.instanceMatrix.needsUpdate = true;
}
function fireworks(s) {
  let a = s.yaw + range(-0.91, 0.91),
    r = range(10, 22);
  let x = s.car.x + sin(a) * r,
    z = s.car.z - cos(a) * r,
    y = range(6, 12),
    c = pick([red, orange, blue, 0xad54ff]);
  for (let i = 0; i < 126; i++) {
    let a = range(0, TAU),
      b = range(0, PI),
      k = range(5, 12);
    particle(
      x,
      y,
      z,
      k * cos(a) * sin(b),
      k * cos(b),
      k * sin(a) * sin(b),
      i % 4 ? c : 0xffffa8,
      range(0.14, 0.43),
      range(0.64, 1.98),
      5,
    );
  }
}
export function tickEffects(s, dt) {
  let c = s.car,
    p = c || s.player,
    t = s.time;
  jet.visible = !!s.boost;
  if (s.boost && c) {
    jet.position.set(c.x - sin(c.a) * 0.51 * c.length, c.y, c.z + cos(c.a) * 0.51 * c.length);
    jet.rotation.y = -c.a;
    jet.scale.z = range(0.81, 1.58);
    for (let j of [-1, 1])
      particle(
        jet.position.x + cos(c.a) * 0.74 * j,
        c.y + 0.21,
        jet.position.z + sin(c.a) * 0.74 * j,
        -3 * sin(c.a),
        0.83,
        3 * cos(c.a),
        blue,
        0.16,
        0.24,
        -2,
      );
  }
  if (s.drift && c && !c.air && s.wipe <= 0) skid(c);
  if (c && c.hp < 33)
    particle(
      c.x + sin(c.a) * 1.31,
      c.y + 0.94,
      c.z - cos(c.a) * 1.31,
      0.2,
      2,
      0.13,
      0x281a38,
      0.51,
      1.3,
      -2,
      0.72,
      0.77,
    );
  marker.visible = !!s.goal;
  if (s.goal) {
    let { x, z } = s.goal;
    marker.position.set(x, terrain(x, z), z);
    ring.rotation.y = -t * 0.68;
    let a = t * 6;
    particle(x + 5.34 * cos(a), 0.08, z + 5.34 * sin(a), 0, range(1, 4), 0, 0xffd34d, 0.153, 1.15, 0);
  }
  let n = 0;
  if (s.path.length) {
    let offset = 5.8 + ((t * 2) % 5);
    for (let i = 1; i < s.path.length && n < arrows.length; i++) {
      let a = s.path[i - 1],
        b = s.path[i],
        l = dist(a, b);
      if (l < 0.01) continue;
      for (; offset < l && n < arrows.length; offset += 5.24) {
        let x = a.x + ((b.x - a.x) * offset) / l,
          z = a.z + ((b.z - a.z) * offset) / l;
        if (dist(p, { x, z }) < 5 || dist({ x, z }, s.goal) < 6) continue;
        let o = arrows[n++];
        o.visible = true;
        o.position.set(x, terrain(x, z) + 0.096, z);
        o.rotation.y = -Math.atan2(b.x - a.x, a.z - b.z);
      }
      offset -= l;
    }
  }
  for (; n < arrows.length; n++) arrows[n].visible = false;
  heli.visible = s.heat >= 3;
  search.visible = disc.visible = heli.visible && !p.air && s.wipe <= 0;
  if (heli.visible) {
    let o = heli.position;
    let phi = t * 0.37,
      dx = 18 * sin(phi),
      dz = 18 * cos(phi);
    o.set(p.x + dx, 13 + 2 * sin(t * 1.72), p.z + dz);
    heli.rotation.y = Math.atan2(dx, dz);
    heli.rotation.z = sin(t) * 0.14;
    blades.rotation.y = t * 26;
    tail.rotation.x = t * 31;
    let end = V(p.x + sin(t * 1.7) * 2.71, p.y, p.z + cos(t * 1.8) * 2.71),
      v = o.clone().sub(end);
    search.position.copy(o).lerp(end, 0.5);
    search.scale.y = v.length();
    search.quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize());
    disc.position.copy(end);
    disc.position.y += 0.09;
  }
  if (s.stage === 5 && (firework -= dt) < 0 && s.celebrate > 0) {
    fireworks(s);
    firework = range(0.25, 0.48);
  }
  panels.count = 0;
  for (let j = 0; j < shards.length; j++) {
    let q = shards[j];
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    q.z += q.vz * dt;
    q.vy -= dt * 16.4;
    q.a += dt * q.spin;
    if (q.y < 0) continue;
    tmp.position.set(q.x, q.y, q.z);
    tmp.rotation.set(q.a * 0.69, q.a, q.a * 1.34);
    tmp.scale.setScalar(q.r);
    tmp.updateMatrix();
    panels.setMatrixAt(panels.count++, tmp.matrix);
  }
  if (panels.count) panels.instanceMatrix.needsUpdate = true;
  else shards.length = 0;
  let att = particles.geometry.attributes,
    nAlive = 0;
  for (let i = pool.length - 1; i >= 0; i--) {
    let a = pool[i];
    a.life -= dt;
    if (a.life <= 0 || a.y < -1) {
      pool.splice(i, 1);
      continue;
    }
    a.vy -= a.g * dt;
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.z += a.vz * dt;
    let f = a.life / a.total;
    att.position.setXYZ(nAlive, a.x, a.y, a.z);
    att.tint.setXYZW(nAlive, ...a.c, min(1, 2 * f) * a.fade);
    att.radius.setX(nAlive++, a.size + (1 - f) * a.expand);
  }
  particles.geometry.setDrawRange(0, nAlive);
  for (let a of Object.values(att)) a.needsUpdate = true;
}
