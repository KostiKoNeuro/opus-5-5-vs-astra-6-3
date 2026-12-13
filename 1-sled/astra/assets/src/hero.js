import {
  T,
  V,
  group,
  ball,
  box,
  mesh,
  bake,
  cyl,
  scene,
  shadow,
  PI,
  TAU,
  sin,
  cos,
  clamp,
  smooth,
  r,
} from './gfx.js'
import { white, ink } from './props.js'
import { snow, slope, route, objects, width } from './world.js'

const blue = 0x1357a6,
  mitt = 0x112040,
  gold = 0xffb20c,
  sun = 0xffc507,
  orange = 0xff8110,
  cherry = 0xf62d28,
  wine = 0x961635
const shaft = group(scene),
  body = group(scene)
export const tube = group(shaft),
  heroShadow = shadow(scene, 3.78, 3.51, 0.65)
function shapeTube() {
  let g = group()
  function arc(c, angle = TAU, from = 0, radius = 0.367, y = 0) {
    const t = mesh(g, new T.TorusGeometry(0.87, radius, 16, Math.ceil(angle * 14), angle), c, 0, y, 0)
    t.rotation.order = 'YXZ'
    t.rotation.x = PI / 2
    t.rotation.y = -from
    t.scale.z = 0.855
  }
  arc(0x172043, TAU, 0, 0.358, -0.072)
  arc(cherry)
  for (let k = 0; k < 4; k++) {
    const a = (k * PI) / 2
    arc(white, 0.452, a - 0.226, 0.37)
    arc(blue, 0.3, a - 0.15, 0.373)
    for (let s of [-1, 1]) arc(0xffb916, 0.041, a + s * 0.284 - 0.02, 0.369)
  }
  cyl(g, 0x272542, 0, 0, 0, 0.68, 0.65, 0.23, 36)
  for (let s of [-1, 1]) {
    box(g, ink, 0.934 * s, 0.301, 0.022, 0.095, 0.102, 0.48, 0.04)
    for (let k of [-1, 1]) box(g, ink, 0.934 * s, 0.34, 0.198 * k, 0.084, 0.127, 0.094, 0.026)
    box(g, 0x2b3654, 0.934 * s, 0.414, 0.026, 0.107, 0.084, 0.453, 0.036)
  }
  const rubber = new T.MeshPhongMaterial({
    vertexColors: true,
    shininess: 38,
    specular: 0x65586c,
    emissive: 0x110306,
  })
  tube.add(bake(g, rubber))
}
shapeTube()
function torso() {
  let g = group()
  ball(g, ink, 0, -0.026, 0, 0.426, 0.258, 0.363, 16)
  for (let i = 0; i < 4; i++) {
    const h = 0.081 + 0.167 * i
    let w = [0.438, 0.466, 0.508, 0.538][i]
    ball(g, orange, 0, h - 0.036, 0, w, 0.161, 0.343 + i * 0.008, 20)
    ball(g, i === 0 ? gold : sun, 0, h, 0, w + 0.009, 0.16, 0.35 + i * 0.009, 20)
  }
  box(g, orange, 0, 0.369, -0.359, 0.039, 0.607, 0.049, 0.012)
  for (let s of [-1, 1]) {
    box(g, ink, 0.267 * s, 0.199, -0.294, 0.045, 0.201, 0.059, 0.015).rotation.z = -s * 0.38
    ball(g, gold, s * 0.283, 0.628, 0.076, 0.283, 0.196, 0.271, 16)
  }
  // Hood and knitted scarf
  ball(g, 0xff9a0e, 0, 0.63, 0.171, 0.512, 0.229, 0.307, 20)
  ball(g, wine, 0, 0.706, 0, 0.467, 0.153, 0.44, 20)
  ball(g, cherry, 0, 0.752, 0, 0.47, 0.148, 0.45, 20)
  return bake(g)
}
function face() {
  let g = group()
  ball(g, 0x54253a, 0, 0.04, 0.032, 0.408, 0.431, 0.413, 22)
  ball(g, 0xffb178, 0, -0.046, -0.089, 0.388, 0.37, 0.391, 24)
  for (let s of [-1, 1]) {
    ball(g, 0xef894e, s * 0.384, -0.067, 0, 0.081, 0.121, 0.098, 14)
    ball(g, 0xfc6950, 0.226 * s, -0.157, -0.384, 0.093, 0.05, 0.035, 10)
  }
  ball(g, 0xfa8846, 0, -0.114, -0.469, 0.081, 0.074, 0.08, 16)
  ball(g, 0x652035, 0, -0.236, -0.411, 0.114, 0.072, 0.053, 14)
  box(g, white, 0, -0.21, -0.448, 0.143, 0.035, 0.037, 0.012)
  ball(g, ink, 0, 0.045, 0, 0.458, 0.156, 0.458, 24)
  box(g, ink, 0, 0.006, -0.39, 0.797, 0.302, 0.264, 0.114)
  box(g, 0x0075ad, 0, 0.007, -0.42, 0.727, 0.239, 0.24, 0.106)
  box(g, 0x27daff, 0, 0.042, -0.437, 0.698, 0.137, 0.226, 0.058)
  for (let s of [-1, 1]) box(g, white, s * 0.15, 0.045, -0.552, 0.048, 0.126, 0.009).rotation.z = -0.55
  ball(g, cherry, 0, 0.247, 0.006, 0.486, 0.395, 0.476, 24)
  let hat = group(g, 0, 0.175, 0.009)
  cyl(hat, wine, 0, -0.082, 0, 0.498, 0.466, 0.094, 32)
  cyl(hat, cherry, 0, 0.022, 0, 0.501, 0.498, 0.179, 32)
  cyl(hat, white, 0, 0.061, 0, 0.503, 0.504, 0.081, 32)
  for (let i = 0; i < 24; i++) {
    const a = (i * TAU) / 24
    const b = ball(hat, 0xe2242e, 0.495 * sin(a), -0.025, 0.495 * cos(a), 0.017, 0.054, 0.016, 8)
  }
  ball(g, white, 0, 0.707, 0.036, 0.179, 0.176, 0.176, 12)
  for (let i = 0; i < 9; i++)
    ball(g, white, 0.117 * sin(6 * i), 0.717 + 0.111 * sin(5 * i), 0.117 * cos(6 * i), 0.079)
  return bake(g)
}
function segment(i, side) {
  const g = group()
  if (i === 0) {
    ball(g, gold, 0, 0.158, 0, 0.185, 0.285, 0.189, 14)
    ball(g, sun, 0, 0.323, 0, 0.184, 0.238, 0.187, 14)
    cyl(g, ink, 0, 0.175, 0, 0.188, 0.188, 0.071, 16)
  } else if (i === 1) {
    ball(g, orange, 0, 0.166, 0, 0.178, 0.258, 0.18, 14)
    ball(g, gold, 0, 0.208, 0, 0.17, 0.244, 0.171, 14)
    cyl(g, ink, 0, 0.341, 0, 0.156, 0.159, 0.091)
    ball(g, mitt, 0, 0.488, 0, 0.165, 0.197, 0.165, 16)
    ball(g, 0x233c68, side * 0.089, 0.504, 0, 0.077, 0.132, 0.147, 12)
    ball(g, mitt, -side * 0.126, 0.448, -0.053, 0.098, 0.106, 0.096, 12)
  } else if (i === 2) {
    ball(g, 0x223564, 0, 0.241, 0, 0.211, 0.394, 0.201, 16)
  } else {
    ball(g, ink, 0, 0.199, 0, 0.185, 0.348, 0.18, 16)
    cyl(g, mitt, 0, 0.347, 0, 0.195, 0.178, 0.232)
    box(g, 0x25355b, 0, 0.484, -0.071, 0.347, 0.262, 0.554, 0.077)
    box(g, mitt, 0, 0.612, -0.078, 0.354, 0.074, 0.556, 0.03)
    box(g, 0xff6024, 0, 0.362, 0, 0.353, 0.075, 0.341, 0.03)
    for (let j = 0; j < 4; j++) box(g, 0x243c5f, 0, 0.661, -0.262 + j * 0.123, 0.286, 0.032, 0.067)
  }
  return bake(g)
}
const chest = torso(),
  head = face()
const cloth = new T.MeshPhongMaterial({
  vertexColors: true,
  shininess: 16,
  specular: 0x302331,
  emissive: 0x0c0303,
})
chest.material = head.material = cloth
body.add(chest, head)
const limbs = [-1, 1].map((s) =>
  [0, 1, 2, 3].map((i) => {
    let m = segment(i, s)
    m.material = cloth
    body.add(m)
    return m
  }),
)
// Wind-blown scarf tail, anchored to the collar.
const tail = []
for (let i = 0; i < 9; i++) {
  let m = box(body, [5, 7].includes(i) ? white : cherry, 0, 0, 0, 0.202, 0.065, 0.164, 0.021)
  tail.push(m)
}

const Y = V(0, 1, 0),
  X = V(1, 0, 0),
  Z = V(0, 0, 1),
  q = new T.Quaternion(),
  q2 = new T.Quaternion(),
  matrix = new T.Matrix4()
const pts = Array.from({ length: 15 }, () => V()),
  prev = pts.map(() => V())
const [hip, neck, skull] = pts
export const headPos = skull
export function hideCloseTube(camera) {
  shaft.visible = shaft.position.distanceTo(camera.position) > 2.42
}
function orient(m, base, top, left, right) {
  let up = V().subVectors(top, base).normalize(),
    ax = V().subVectors(right, left).normalize()
  let back = V().crossVectors(ax, up).normalize()
  ax.crossVectors(up, back)
  m.position.copy(base)
  m.quaternion.setFromRotationMatrix(matrix.makeBasis(ax, up, back))
}
function link(m, a, b, len) {
  m.position.copy(a)
  const vec = V().subVectors(b, a)
  m.scale.y = vec.length() / len
  m.quaternion.setFromUnitVectors(Y, vec.normalize())
}
function drawBody(time, steer, rag, speed, glance = 0) {
  orient(chest, hip, neck, pts[3], pts[9])
  head.position.copy(skull)
  q.setFromUnitVectors(Y, V().subVectors(skull, neck).normalize())
  q2.copy(chest.quaternion)
  head.quaternion.setFromUnitVectors(Y.clone().applyQuaternion(q2), Y.clone().applyQuaternion(q)).multiply(q2)
  if (!rag) head.rotateY(-steer * 0.44 + 0.091 * sin(time * 2.2) + glance * 2.21)
  for (let i = 0; i < 2; i++) {
    let [a, b, c, d] = limbs[i],
      j = i * 6 + 3
    link(a, pts[j], pts[j + 1], 0.449)
    link(b, pts[j + 1], pts[j + 2], 0.46)
    link(c, pts[j + 3], pts[j + 4], 0.51)
    link(d, pts[j + 4], pts[j + 5], 0.514)
    d.rotateY(i === 0 ? 0.32 : -0.32)
  }
  let base = V(-0.26, 0.774, 0.32).applyQuaternion(chest.quaternion).add(hip)
  const flutter = clamp(speed / 16)
  for (let i = 0; i < tail.length; i++) {
    let m = tail[i],
      f = i / 9
    let a = -0.59 - 0.7 * (1 - flutter) - steer * f + 0.16 * sin(time * 7 - i * 0.61)
    let dy = 0.07 * flutter - 0.61 * (1 - flutter) + 0.22 * sin(time * (5 + flutter * 10) - i * 0.94)
    let dr = V(sin(a), dy, cos(a)).normalize()
    if (rag) dr.lerp(V(0, 0.1, 1), f * 0.656)
    else dr.applyQuaternion(chest.quaternion)
    m.position.copy(base).addScaledVector(dr, 0.059)
    m.quaternion.setFromUnitVectors(Z, dr.normalize())
    m.rotateZ(0.34 * sin(i * 0.65 - time * 6))
    base.addScaledVector(dr, 0.119)
  }
}
export function pose(p, time, dt, intro = false) {
  let { x, d, y, lean, speed, air, spin, squash } = p
  let lift = Math.min(air * 6, 1),
    angle = p.yaw + (p.flip ? 0 : spin)
  shaft.position.set(x, y + 0.393 - 0.092 * squash, -d)
  shaft.rotation.set(p.pitch, angle, -lean * 0.186, 'YXZ')
  if (p.flip && spin) {
    // Rotate around the seated rider, not the bottom of the inner tube.
    shaft.position.y += 0.77
    shaft.rotateX(Math.abs(spin))
    shaft.translateY(-0.77)
  }
  tube.scale.set(1 + 0.057 * squash, 1 - 0.22 * squash, 1 + 0.057 * squash)
  body.position.copy(shaft.position)
  body.quaternion.copy(shaft.quaternion)
  hip.set(0, 0.158, 0)
  const h = 0.037 * sin(time * 4) + 0.016 * sin(d * 2.24)
  const cycle = time % 7.5
  const glance = intro ? smooth(2.2, 2.97, cycle) * smooth(5.23, 4.33, cycle) : 0
  neck.set(
    0.177 * lean - 0.067 * glance,
    0.9 + h - 0.074 * squash,
    0.02 + 0.075 * lift + sin(time * 2) * 0.034,
  )
  skull.set(0.233 * lean - 0.156 * glance, neck.y + 0.332, neck.z + 0.023 + 0.026 * sin(time * 3))
  for (let i = 0; i < 2; i++) {
    let s = i * 2 - 1,
      j = 3 + i * 6
    let wave = intro ? 0.027 * sin(time * 3.4 + i) : 0
    pts[j].copy(neck).add(V(0.421 * s, -0.15 - s * 0.069 * lean, 0))
    pts[j + 1].set(
      0.719 * s + 0.118 * lean,
      0.517 + 0.048 * sin(time * 4 + i) + wave + lift * 0.394 + s * 0.14 * lean,
      0.113,
    )
    pts[j + 2].set(0.925 * s + 0.1 * lean, 0.441 + wave + lift * 0.888 + s * 0.15 * lean, 0.03 - 0.139 * lift)
    if (s < 0 && glance > 0) {
      pts[j + 1].lerp(V(-0.82, 0.83, 0.257), glance)
      pts[j + 2].lerp(V(-0.963 + 0.141 * sin(time * 15), 1.26, 0.374), glance)
    }
    pts[j + 3].copy(hip).add(V(s * 0.24, 0, 0))
    pts[j + 4].set(s * 0.364, 0.615 + lift * 0.1, -0.487)
    pts[j + 5].set(s * 0.535, 0.47 + 0.078 * cos(time * 6 + i) + lift * 0.362, -0.984)
  }
  drawBody(time, lean, false, speed, glance)
  chest.rotateY(glance * 0.372)
  locateShadow(x, d)
}
function locateShadow(x, d) {
  heroShadow.position.set(x, snow(x, d) + 0.049, -d)
  slope(heroShadow, x, d)
  heroShadow.rotateX(-PI / 2)
}

// Particle rig. A braced chest and pelvis carry four independently folding limbs.
// Fixed timesteps and repeated distance projections make the joints stay attached.
const constraints = [],
  radii = [0.32, 0.35, 0.47, 0.17, 0.17, 0.163, 0.2, 0.2, 0.227, 0.17, 0.17, 0.163, 0.2, 0.2, 0.227]
const weights = [0.35, 0.29, 0.63, 0.54, 0.94, 1, 0.5, 0.79, 0.86, 0.54, 0.94, 1, 0.5, 0.79, 0.86]
const bind = (a, b, len, min = len, strength = 1) => constraints.push([a, b, len, min, strength])
bind(0, 1, 0.73)
bind(1, 2, 0.355)
bind(0, 2, 1.086, 0.94)
bind(3, 9, 0.843)
bind(6, 12, 0.477)
bind(3, 12, 0.862)
bind(9, 6, 0.862)
for (let j of [3, 9]) {
  bind(0, j, 0.728)
  bind(1, j, 0.451)
  bind(0, j + 3, 0.243)
  bind(1, j + 3, 0.77)
  bind(j, j + 3, 0.61)
  bind(2, j, 0.697, 0.535)
  bind(j, j + 1, 0.44)
  bind(j + 1, j + 2, 0.451)
  bind(j, j + 2, 0.894, 0.26)
  bind(j + 3, j + 4, 0.54)
  bind(j + 4, j + 5, 0.547)
  bind(j + 3, j + 5, 1.08, 0.368)
  bind(0, j + 1, 1.27, 0.49)
  bind(2, j + 1, 1.68, 0.621)
  bind(2, j + 2, 2, 0.59)
  bind(1, j + 4, 1.46, 0.623)
  bind(0, j + 4, 0.74, 0.465)
  bind(0, j + 5, 1.38, 0.636)
  bind(1, j + 5, 1.93, 0.64)
  bind(0, j + 2, 1.65, 0.53)
  bind(j, j + 2, 0.89, 0.56, 0.12)
  bind(j + 3, j + 5, 1.08, 0.82, 0.18)
  bind(1, j + 5, 1.89, 1.04, 0.31)
  bind(j + 2, j + 5, 2.68, 0.51, 0.6)
}
bind(7, 13, 1.48, 0.374)
bind(8, 14, 2.36, 0.54)
bind(5, 11, 2.67, 0.78, 0.24)
const vTube = V(),
  wTube = V(),
  dr = V(),
  vel = V(),
  shift = V()
export const ragPos = V()
export function eject(speed, vx, object) {
  body.updateMatrix()
  for (const pt of pts) pt.applyMatrix4(body.matrix)
  body.position.set(0, 0, 0)
  body.quaternion.identity()
  let s = Math.sign(hip.x - object.x) || 1
  object.bumped = true
  let power = object.kind === 'tree' ? 1 : 0.8
  const bend = (route(-hip.z + 14) - route(-hip.z)) / 14
  const v = V(
    bend * speed * 0.72 + vx * 0.29 + s * r(1.6, 3.8),
    power * r(8.48, 11.28),
    -speed * r(0.62, 0.81),
  )
  const w = V(r(-12.8, -8), s * r(-5.52, 4), -s * r(3, 9))
  for (let i = 0; i < pts.length; i++) {
    let a = pts[i]
    const extra = i > 2 ? 2.68 : 0.75
    const impulse = dr.copy(a).sub(neck).addScaledVector(Y, 0.32).cross(w).negate().add(v)
    impulse.x += r(-extra, extra)
    impulse.y += r(-extra, extra)
    if (i === 5 || i === 11) {
      impulse.y += r(4, 8)
      impulse.x += i === 5 ? -5 : 5
    }
    if (i === 8 || i === 14) impulse.x += i === 8 ? -3.5 : 3.5
    prev[i].copy(a).addScaledVector(impulse, -1 / 120)
  }
  ragPos.copy(neck)
  drawBody(0, 0, true, speed)
  vTube.set(-s * r(5, 7) + vx * 0.44 + bend * speed * 0.66, r(5.5, 8), -speed * r(0.71, 0.98))
  wTube.set(r(-7, 4), r(-6, 7), s * r(5, 12))
}
function redirect(x, y, z) {
  shift.set(x, y, z)
  for (let i = 0; i < pts.length; i++) prev[i].addScaledVector(shift, -1 / 120)
}
export function flop(dt, time, bounce, chain) {
  const g = 26 * dt * dt
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i],
      b = prev[i]
    vel.copy(a).sub(b).multiplyScalar(0.9973)
    vel.y -= g
    b.copy(a)
    a.add(vel)
  }
  let impact = 0
  for (let pass = 0; pass < 10; pass++) {
    for (const [i, j, max, min, f] of constraints) {
      const a = pts[i],
        b = pts[j]
      dr.copy(a).sub(b)
      const dist = dr.length()
      if (dist < 0.0001 || (dist >= min && dist <= max)) continue
      dr.multiplyScalar(((clamp(dist, min, max) - dist) * f) / ((weights[i] + weights[j]) * dist))
      a.addScaledVector(dr, weights[i])
      b.addScaledVector(dr, -weights[j])
    }
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i],
        b = prev[i],
        h = snow(a.x, -a.z) + radii[i]
      if (a.y < h) {
        vel.copy(a).sub(b)
        a.y = h
        if (pass === 0) {
          impact = Math.max(impact, -vel.y / dt)
          b.y = h + Math.min(vel.y, 0) * 0.622
          b.x += vel.x * 0.05
          b.z += vel.z * 0.054
        }
      }
    }
  }
  if (impact > 3.2) bounce(hip, impact)
  ragPos.lerpVectors(neck, hip, 0.44)
  const d = -ragPos.z,
    offset = ragPos.x - route(d),
    bound = width(d) - 2.78
  if (Math.abs(offset) > bound) {
    let change = clamp(offset, -bound, bound) - offset
    const speed = (hip.x - prev[0].x) / dt
    for (let i = 0; i < pts.length; i++) {
      pts[i].x += change
      prev[i].x += change
    }
    if (speed * offset > 0) redirect(-speed * 1.42, Math.abs(speed) * 0.19, 0)
  }
  for (const o of objects) {
    if (o.bumped || o.kind === 'ramp' || !o.active) continue
    const dx = ragPos.x - o.x,
      dz = o.d - d
    if (Math.abs(dz) > 2 || Math.hypot(dx, dz) > o.radius + 0.68) continue
    if (o.kind !== 'tree' && ragPos.y > o.root.position.y + 2.21) continue
    o.bumped = true
    chain(o)
    let fwd = Math.max(0, (prev[0].z - hip.z) / dt)
    if (o.kind === 'tree') {
      redirect((Math.sign(dx) || 1) * 5, 5.5, 0.87 * fwd)
    } else redirect(-Math.sign(dx) * 1.4, 4, 0.14 * fwd)
  }
  drawBody(time, 0, true, 22)
  let a = shaft.position
  a.addScaledVector(vTube, dt)
  shaft.rotation.x += wTube.x * dt
  shaft.rotation.y += wTube.y * dt
  shaft.rotation.z += wTube.z * dt
  vTube.y -= 21 * dt
  let h =
    snow(a.x, -a.z) +
    0.327 +
    0.82 * Math.sqrt(Math.max(0, 1 - Y.clone().applyQuaternion(shaft.quaternion).y ** 2))
  if (a.y < h) {
    a.y = h
    vTube.y = Math.abs(vTube.y) * 0.725
    wTube.multiplyScalar(0.958)
    vTube.multiplyScalar(0.969)
  }
  locateShadow(hip.x, -hip.z)
}
