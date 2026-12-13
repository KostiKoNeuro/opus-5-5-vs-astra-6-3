import {
  T,
  V,
  PI,
  TAU,
  clamp,
  smooth,
  r,
  sin,
  cos,
  scene,
  mesh,
  ball,
  group,
  geo,
  tex,
  box,
  pick,
  bake,
  cyl,
} from './gfx.js'
import { white, ink, yellow } from './props.js'
import { headPos } from './hero.js'
import { route, snow } from './world.js'

const birds = group(scene)
function duck() {
  const g = group()
  ball(g, 0xffc112, 0, 0, 0, 0.19, 0.15, 0.231, 12)
  ball(g, 0xffdf22, 0, 0.132, -0.117, 0.169, 0.171, 0.168, 12)
  ball(g, 0xf66505, 0, 0.08, -0.288, 0.103, 0.047, 0.09, 10)
  for (let s of [-1, 1]) {
    ball(g, ink, 0.091 * s, 0.16, -0.254, 0.026, 0.041, 0.028, 10)
    ball(g, white, 0.092 * s, 0.178, -0.274, 0.009)
  }
  ball(g, 0xffe637, 0, 0.052, 0.172, 0.121, 0.092, 0.152, 8).rotation.x = -0.56
  const bird = group(birds)
  bird.add(bake(g))
  for (let s of [-1, 1]) {
    let arm = group(bird, s * 0.146, 0.025, 0)
    ball(arm, 0xffeb5c, s * 0.076, 0, 0, 0.154, 0.045, 0.104, 10)
  }
  return bird
}
const ducks = [duck(), duck(), duck()]

const signRoot = group(scene)
const bannerTex = tex(512, 224, (c, w, h) => {
  c.fillStyle = '#ffcf15'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#0e244d'
  c.fillRect(10, 10, w - 20, h - 20)
  c.fillStyle = '#ffe42d'
  c.font = 'italic 1000 127px Arial'
  c.textAlign = 'center'
  c.fillText('BEST', w / 2, h * 0.702)
})
const bannerPaint = new T.MeshBasicMaterial({ map: bannerTex })
const linePaint = new T.MeshBasicMaterial({ color: 0xffc71b, polygonOffset: true, polygonOffsetFactor: -2 })
const stripe = group(signRoot)
for (const s of [-1, 1]) {
  const post = group(signRoot, s * 9.83, 0, 0)
  cyl(post, ink, 0, 1.56, 0, 0.075, 0.108, 3.74)
  ball(post, yellow, 0, 3.55, 0, 0.158, 0.158, 0.158, 10)
  const panel = mesh(
    post,
    geo('plane', () => new T.PlaneGeometry()),
    bannerPaint,
    0,
    2.69,
    0.153,
  )
  panel.scale.set(3.03, 1.323, 1)
  panel.rotation.y = -s * 0.296
  cyl(post, yellow, 0, 0.65, 0, 0.166, 0.17, 1.6)
}
for (let i = -14; i <= 14; i++) {
  let seg = box(stripe, linePaint, i * 0.666, 0, 0, 0.44, 0.016, 0.22)
  seg.castShadow = false
  seg.rotation.y = 0.21
}

let old = 0
export function setRecord(distance) {
  old = distance
  signRoot.position.set(route(old), 0, -old)
  for (const part of [...signRoot.children.slice(1), ...stripe.children])
    part.position.y = snow(route(old) + part.position.x, old) + 0.052
  signRoot.visible = false
  birds.visible = false
}

const count = 220
const confetti = new T.InstancedMesh(
  new T.PlaneGeometry(0.073, 0.183),
  new T.MeshBasicMaterial({ side: T.DoubleSide }),
  count,
)
confetti.frustumCulled = false
scene.add(confetti)
const stream = Array.from({ length: count }, (_, i) => {
  confetti.setColorAt(i, new T.Color([0xf01c32, 0xffd918, 0x009bff, 0x17d4b6, 0xfe5e22][i % 5]))
  return { m: new T.Object3D(), vel: V() }
})
let life = 0
export function celebrate(p) {
  life = 1.68
  for (const a of stream) {
    const side = pick([-1, 1])
    a.m.position.set(p.x + side * r(5, 9), p.y + r(0.4, 2.9), -p.d - r(4, 25))
    a.vel.set(-side * r(4, 16), r(4, 16), r(-7, 3))
    a.m.rotation.set(r(0, 6), r(0, 6), r(0, 6))
  }
}
export function arcade(dt, t, p, elapsed, ride) {
  signRoot.visible = old >= 16 && ride && p.d < old + 4 && p.d > old - 82
  birds.visible = elapsed > 1.82
  if (birds.visible) {
    let q = smooth(1.82, 2.35, elapsed)
    birds.position.copy(headPos)
    for (let i = 0; i < 3; i++) {
      const a = elapsed * 3.32 + (i * TAU) / 3,
        d = ducks[i]
      d.scale.setScalar(q)
      d.position.set(0.891 * sin(a), 1.089 + 0.082 * sin(a * 4), 0.891 * cos(a))
      d.rotation.set(0.14 * sin(t * 14), a - PI / 2, 0.115 * cos(t * 9))
      d.children[1].rotation.z = 0.69 * sin(elapsed * 29 + i)
      d.children[2].rotation.z = -d.children[1].rotation.z
    }
  }
  if (!ride) life = 0
  life -= dt
  confetti.visible = life > 0
  if (confetti.visible) {
    for (let i = 0; i < count; i++) {
      let { m, vel } = stream[i]
      m.position.addScaledVector(vel, dt)
      vel.y -= 19 * dt
      m.rotation.x += dt * 8
      m.rotation.y += dt * 12
      m.rotation.z += dt * 5
      m.scale.setScalar(clamp(life * 4))
      m.updateMatrix()
      confetti.setMatrixAt(i, m.matrix)
    }
    confetti.instanceMatrix.needsUpdate = true
  }
}
