import {
  T,
  V,
  PI,
  TAU,
  clamp,
  smooth,
  r,
  rand,
  sin,
  cos,
  scene,
  camera,
  mesh,
  group,
  geo,
  pick,
} from './gfx.js'
import { snow } from './world.js'

const white = new T.MeshBasicMaterial({ color: 0xffffff })
const flakeGeo = new T.IcosahedronGeometry(1)
function batch(geometry, material, n) {
  const o = new T.InstancedMesh(geometry, material, n)
  o.frustumCulled = false
  o.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(o)
  return o
}
const full = 420
const chips = batch(flakeGeo, white, full)
const tmp = new T.Object3D()
let slot = 0
const motes = Array.from({ length: full }, () => ({ t: 0, v: V(), p: V(), s: 1 }))
const rnd = rand(1234)
for (let i = 0; i < full; i++)
  chips.setColorAt(
    i,
    new T.Color().setRGB(
      ...pick([
        [0.74, 0.88, 1],
        [0.99, 1, 1],
        [0.9, 0.98, 1],
        [0.63, 0.81, 1],
        [1, 1, 1],
      ]),
    ),
  )
function particle(x, y, z, vx, vy, vz, life, size) {
  let a = motes[slot]
  a.p.set(x, y, z)
  a.v.set(vx, vy, vz)
  a.s = size
  a.t = a.life = life
  slot = (slot + 1) % full
}
export function powder(pos, k = 1, n = 56, drift = 0) {
  for (let i = 0; i < n; i++) {
    const a = r(0, TAU),
      q = r(1, 8) * k
    particle(
      pos.x,
      pos.y + r(0.1, 0.67),
      pos.z,
      cos(a) * q,
      r(1, 9) * k,
      sin(a) * q + drift,
      r(0.23, 0.85),
      r(0.024, 0.18) * k,
    )
  }
}
const flakes = Array.from({ length: 540 }, () => [rnd(-19, 19), rnd(-6, 13), rnd(-37, 6), rnd(0.006, 0.037)])
const fall = batch(
  flakeGeo,
  new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.91, depthWrite: false }),
  flakes.length,
)
const streakMat = new T.MeshBasicMaterial({
  color: 0xffffff,
  transparent: true,
  opacity: 0.43,
  depthWrite: false,
})
const streaks = batch(new T.CylinderGeometry(0.086, 1, 1, 3), streakMat, 112)
let spray = 0
const shape = new T.Shape()
for (let i = 0; i < 10; i++) {
  let a = (i * PI) / 5,
    s = i % 2 ? 0.47 : 1
  shape[i ? 'lineTo' : 'moveTo'](s * sin(a), s * cos(a))
}
shape.closePath()
const star = new T.ExtrudeGeometry(shape, { depth: 0.183, bevelEnabled: false })
const paint = new T.MeshBasicMaterial({ color: 0xffdc27 })
const junk = []
function debris(o, v, w, rest, life) {
  const a = { o, v, w, rest, life }
  junk.push(a)
}
export function burst(pos) {
  for (let i = 0; i < 11; i++) {
    let o = mesh(scene, star, paint, pos.x, pos.y + 1, pos.z)
    o.castShadow = false
    o.receiveShadow = false
    o.scale.setScalar(r(0.12, 0.286))
    const a = (i / 11) * TAU
    debris(o, V(7 * cos(a), r(3, 11), 6 * sin(a)), V(r(1, 4), 1, r(-8, 8)), 0.22, 0.95)
  }
}
export function hit(o, p) {
  let pos = o.root.position
  let type = o.kind
  powder(pos.clone().add(V(0, type === 'tree' ? 2.15 : 0.56, 0)), 1.27, 119, -3)
  burst(V(p.x, p.y + 0.5, -p.d))
  if (type === 'tree') o.hit = 1
  else {
    if (type === 'skier') {
      let skier = group(scene)
      skier.position.copy(pos)
      skier.quaternion.copy(o.root.quaternion)
      for (const m of [...o.root.children]) if (m.castShadow) skier.attach(m)
      for (const m of skier.children) m.position.y -= 1
      skier.position.y++
      const s = o.x - p.x > 0 ? 1 : -1
      debris(skier, V(s * r(3, 6), r(6, 11), -p.speed * 0.69), V(-7.2, r(-4, 3), s * 2.3), 0.94, 3.4)
    }
    for (let m of [...o.root.children]) {
      if (!m.castShadow) continue
      scene.attach(m)
      const s = o.x - p.x > 0 ? 1 : -1
      const hat = m.position.y - pos.y > 2.31
      const speed = type === 'skier' ? 0.84 : 0.53
      debris(
        m,
        V(s * r(1.6, 8), hat ? 16 : r(3.5, 11), -r(0.5, 1.27) * p.speed * speed),
        V(r(-9, 8), r(-5, 4), r(-6, 6)),
        0.48,
        4.5,
      )
    }
    o.root.clear()
    o.active = false
  }
}
export function clearEffects() {
  for (let a of junk) a.o.removeFromParent()
  junk.length = 0
  for (let a of motes) a.t = 0
  for (let m of trails) m.visible = false
  last = null
}
function stamp(o, i, p, s, sy = s, sz = s) {
  tmp.position.copy(p)
  tmp.scale.set(s, sy, sz)
  tmp.updateMatrix()
  o.setMatrixAt(i, tmp.matrix)
}
// Carved arcs stay in world space and fade out behind the camera.
const trailPaint = new T.MeshBasicMaterial({
  color: 0x7babe5,
  transparent: true,
  opacity: 0.34,
  depthWrite: false,
  polygonOffset: true,
  polygonOffsetFactor: -1,
})
const trails = []
for (let i = 0; i < 80; i++) {
  let m = mesh(
    scene,
    geo('mark', () => new T.PlaneGeometry()),
    trailPaint,
  )
  m.visible = m.castShadow = m.receiveShadow = false
  trails.push(m)
}
let last = null,
  trace = 0
function track(p) {
  let a = V(p.x, p.y + 0.045, -p.d)
  if (p.air > 0 || p.ramp) {
    last = null
    return
  }
  if (!last) {
    last = a
    return
  }
  const dr = V().subVectors(a, last)
  if (dr.length() > 0.38) {
    let turn = -Math.atan2(dr.x, -dr.z)
    for (let s of [-1, 1]) {
      let m = trails[trace]
      m.position.lerpVectors(a, last, 0.5)
      m.position.x += s * 0.77 * cos(turn)
      m.position.z -= s * 0.77 * sin(turn)
      m.rotation.set(-PI / 2 + Math.asin(dr.y / dr.length()), turn, 0, 'YXZ')
      m.scale.set(0.132, dr.length() + 0.036, 1)
      m.visible = true
      trace = (trace + 1) % trails.length
    }
    last = a
  }
}
const origin = V()
const lineDir = V(0, 0, -1)
const q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), lineDir)
export function effects(dt, t, p, ride) {
  for (let i = junk.length - 1; i >= 0; i--) {
    const a = junk[i],
      m = a.o
    m.visible = m.position.distanceTo(camera.position) > (m.geometry === star ? 1.92 : 2.15)
    a.life -= dt
    if (a.life <= 0) {
      m.removeFromParent()
      junk.splice(i, 1)
      continue
    }
    a.v.y -= 22 * dt
    let x = m.position.addScaledVector(a.v, dt),
      h = snow(x.x, -x.z) + a.rest
    m.rotation.x += a.w.x * dt
    m.rotation.y += a.w.y * dt
    m.rotation.z += a.w.z * dt
    if (x.y < h) {
      x.y = h
      a.v.y = Math.abs(a.v.y) * 0.54
      a.v.multiplyScalar(0.88)
      a.w.multiplyScalar(0.83)
    }
    if (a.life < 0.25) m.scale.multiplyScalar(Math.exp(-12 * dt))
  }
  if (ride) {
    track(p)
    if (!p.air) {
      spray += dt * p.speed * (4.9 + Math.abs(p.lean) * 5.8)
      while (spray > 1) {
        spray--
        let side = r(-1, 1) > p.lean * 0.71 ? 1 : -1
        particle(
          p.x + side * r(0.65, 1.07),
          p.y + 0.1,
          -p.d + r(-0.24, 0.67),
          side * r(0.5, 4) - p.lean * 4,
          r(0.65, 3.55) + 2 * Math.abs(p.lean),
          r(-5, 1),
          r(0.14, 0.39),
          r(0.021, 0.129),
        )
      }
    }
  }
  tmp.quaternion.identity()
  let k = 0
  for (let a of motes) {
    if ((a.t -= dt) <= 0) continue
    a.p.addScaledVector(a.v, dt)
    a.v.y -= 15 * dt
    const size = a.s * smooth(0, 0.64, a.t / a.life) * smooth(1.26, 4.36, a.p.distanceTo(camera.position))
    if (a.p.y < snow(a.p.x, -a.p.z) - 0.1) a.t = 0
    stamp(chips, k++, a.p, size)
  }
  chips.count = k
  chips.instanceMatrix.needsUpdate = true
  const cam = camera.position
  k = 0
  for (let [x, y, z, s] of flakes) {
    const u = ((((x + cam.x * -1 + t * 0.46 + 114) % 38) + 38) % 38) - 19
    const v = ((((y - t * 0.73) % 19) + 19) % 19) - 6 + cam.y - 2
    const w = ((((z - cam.z) % 43) + 43) % 43) - 44
    origin.set(u + cam.x, v, cam.z + w)
    if (v < snow(origin.x, -origin.z) || Math.abs(u) > -w * 1.41) continue
    stamp(fall, k++, origin, s * clamp(-w * 0.2, 0.24, 1))
  }
  fall.count = k
  fall.instanceMatrix.needsUpdate = true
  streaks.visible = ride && p.speed > 12
  if (streaks.visible) {
    const rt = smooth(12, 35, p.speed)
    streakMat.opacity = 0.23 + 0.258 * rt + (p.boost > 0 ? 0.174 : 0)
    tmp.quaternion.copy(q)
    for (let i = 0; i < streaks.count; i++) {
      let angle = i * 13.726,
        z = ((i * 43.65 + p.d * 1.46) % 12) - 13.1
      let radius = 2.45 + sin(i * 931) * 0.78
      let ux = cos(angle) * radius * camera.aspect
      origin.set(cam.x + ux + p.yaw * z, cam.y + sin(angle) * radius + z * 0.192, cam.z + z)
      stamp(streaks, i, origin, 0.012 + rt * 0.004, (0.65 + rt * 1.52) * (1 + 0.58 * sin(i * 11)))
    }
    streaks.instanceMatrix.needsUpdate = true
  }
}
