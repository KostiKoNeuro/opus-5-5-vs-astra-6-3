import {
  T,
  V,
  group,
  box,
  mesh,
  cyl,
  ball,
  beam,
  rand,
  PI,
  TAU,
  sin,
  cos,
  clamp,
  smooth,
  mix,
  tex,
  scene,
  shadow,
  instances,
  dispose,
  camera,
} from './gfx.js'
import { white, ink, red, trees, forest, houses, lift, flags, fence, frosty, skiGear, ramp } from './props.js'

const length = 48,
  chunks = new Map()
export const objects = []
export const route = (d) => (10 * sin((d - 48) * 0.016) + 5.6 * sin((d - 48) * 0.031)) * smooth(26, 108, d)
export const width = (d) => 11.5 + 1.5 * cos(0.038 * d)
export const base = (d) => 1.26 * (cos(d * 0.029) - 1) + 0.61 * sin(d * 0.079) * smooth(32, 90, d)
export function snow(x, d) {
  const m = x - route(d),
    a = Math.abs(m)
  let y =
    base(d) +
    (0.099 * sin(0.64 * x + 0.14 * d) + 0.096 * cos(0.29 * x - 0.27 * d) + 0.17 * sin(0.21 * x - 0.034 * d)) *
      smooth(2, 12, a)
  let bank = Math.max(0, a - width(d))
  return y + Math.min(bank * 0.236, 7) * (1.07 + 0.45 * sin(0.077 * d + 0.11 * x)) + 0.49 * smooth(0, 4, bank)
}
export function slope(o, x, d, heading = 0) {
  const ax = Math.atan((snow(x, d + 0.32) - snow(x, d - 0.32)) / 0.64)
  const az = Math.atan((snow(x + 0.32, d) - snow(x - 0.32, d)) / 0.64)
  o.rotation.set(ax, 0, az, 'ZXY')
  if (heading) o.rotateY(heading)
}
const frost = tex(1024, 1024, (ctx, w, h) => {
  const rnd = rand(5)
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, w, h)
  // Scuffed snow, wind streaks and glitter in a seamless, repeating swatch.
  for (let i = 0; i < 29000; i++) {
    let x = rnd(0, w),
      y = rnd(0, h),
      q = i < 100 ? rnd(15, 43) : i < 2800 ? rnd(1, 7) : rnd(0.35, 1.3)
    ctx.fillStyle =
      i < 100 ? 'rgba(125,163,209,.046)' : i < 2800 ? 'rgba(100,142,192,.048)' : 'rgba(104,140,195,.12)'
    ctx.beginPath()
    ctx.ellipse(x, y, q, q * rnd(1, 3), 0.16, 0, TAU)
    ctx.fill()
  }
  for (let i = 0; i < 17; i++) {
    let x = rnd(0, w)
    ctx.fillStyle = 'rgba(112,140,185,.12)'
    ctx.fillRect(x, 0, rnd(1.5, 4.5), h)
    ctx.fillStyle = 'white'
    ctx.fillRect(x + 5, 0, 2, h)
  }
})
frost.wrapS = frost.wrapT = T.RepeatWrapping
const snowMat = new T.MeshLambertMaterial({ color: 0xffffff, map: frost, vertexColors: true })
const rock = ball(null, 0x6a7693, 0, 0, 0, 1)
const drift = ball(null, white, 0, 0, 0, 1)
function terrain(parent, start, rnd) {
  const xsteps = [
    -94, -63, -47, -36, -28, -24, -22, -20, -18, -17, -16, -15, -14, -13, -12, -11, -10, -9, -8, -7, -6, -5,
    -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 20, 22, 24, 28, 36, 47,
    63, 94,
  ]
  const count = xsteps.length,
    v = [],
    colors = [],
    uv = [],
    ids = []
  for (let j = 0; j <= length; j++) {
    let d = start + j
    for (let i = 0; i < count; i++) {
      const dx = xsteps[i],
        x = route(d) + dx,
        edge = Math.abs(dx) - width(d)
      const shade = smooth(-3, 10, edge) * (0.23 + 0.14 * sin(0.53 * x + 0.73 * d)) + rnd(0, 0.019)
      v.push(x, snow(x, d), -d)
      colors.push(1 - shade, 0.991 - shade * 0.61, 1 - shade * 0.28)
      uv.push(x / 18, d / 18)
      if (i && j) {
        let k = j * count + i
        ids.push(k - count - 1, k - count, k, k - count - 1, k, k - 1)
      }
    }
  }
  let g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(ids)
  g.computeVertexNormals()
  let m = mesh(parent, g, snowMat)
  m.castShadow = false
  m.userData.disposeGeo = true
  // Pairs of engraved, winding ski tracks, broken up by the banks.
  const pos = [],
    col = [],
    ix = []
  for (let i = 0; i < 5; i++)
    for (let s = -1; s <= 1; s += 2) {
      for (let j = 0; j <= length * 2; j++) {
        let d = start + j * 0.5
        let x =
          route(d) +
          (i - 2) * 4.45 +
          sin(d * 0.083 + i * 4) * 2.17 +
          cos(d * 0.147 + 2 * i) * 1.47 +
          s * 0.191
        let k = pos.length / 3
        for (let t of [-1, 0, 1]) {
          let a = x + t * 0.079
          pos.push(a, snow(a, d) + 0.019, -d)
          col.push(...(t === -1 ? [0.75, 0.836, 0.977] : t === 0 ? [0.57, 0.696, 0.871] : [1, 1, 1]))
        }
        if (j) ix.push(k - 3, k - 2, k + 1, k - 3, k + 1, k, k - 2, k - 1, k + 2, k - 2, k + 2, k + 1)
      }
    }
  const tracks = new T.BufferGeometry()
  tracks.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  tracks.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  tracks.setIndex(ix)
  tracks.computeVertexNormals()
  const o = mesh(parent, tracks, trackPaint)
  o.castShadow = false
  o.userData.disposeGeo = true
}
const trackPaint = new T.MeshLambertMaterial({
  vertexColors: true,
  transparent: true,
  depthWrite: false,
  opacity: 0.56,
  polygonOffset: true,
  polygonOffsetFactor: -1,
})
const baseOfTree = shadow(null, 1, 1, 0.35)
function scenery(c, start, n, rnd) {
  const batches = new Map()
  function put(model, x, y, d, s = 1, yaw = 0, sy = s, sz = s) {
    let o = new T.Object3D()
    o.position.set(x, y, -d)
    o.scale.set(s, sy, sz)
    o.rotation.y = yaw
    if (!batches.has(model)) batches.set(model, [])
    batches.get(model).push(o)
    return o
  }
  for (let side of [-1, 1]) {
    const row = (s, d) => route(d) + s * side
    function pine(d, offset, s, lod = false) {
      let x = row(offset, d),
        y = snow(x, d)
      const a = lod ? forest : trees
      let o = put(a[Math.floor(rnd() * a.length)], x, y - 0.19, d, s, rnd(0, TAU))
      o.rotation.z = rnd(-0.078, 0.078)
      if (!lod) {
        let sh = put(baseOfTree, x, y + 0.096, d, 4 * s, 0, 3.5 * s, 1)
        sh.rotation.x = -PI / 2
        sh.rotation.y = -side * 0.26
      }
    }
    const lodge = n === 0 ? (side === 1 ? 22 : 44) : n % 3 === (side === 1 ? 2 : 1) ? rnd(14, 36) : 0
    if (lodge) {
      let d = start + lodge,
        x = row(width(d) + 5.55, d)
      put(houses[+(side === 1)], x, snow(x, d) - 0.44, d, 1.32, -side * rnd(0.46, 0.87))
    }
    for (let j = 0; j < 14; j++) {
      let d = start + rnd(0, length),
        dx = rnd(1, 11)
      if (lodge && Math.abs(d - start - lodge) < 8.8) continue
      pine(d, width(d) + dx, rnd(0.65, 1.67))
    }
    for (let j = 0; j < 40; j++) {
      let d = start + rnd(0, length)
      pine(d, width(d) + rnd(9, 47), rnd(0.69, 1.78), true)
    }
    for (let j = 0; j < 25; j++) {
      let d = start + rnd(0, length),
        x = row(width(d) + rnd(0.34, 5), d),
        s = rnd(0.63, 2.67)
      put(drift, x, snow(x, d) - 0.51, d, s, rnd(), s * rnd(0.28, 0.62), s * rnd(0.66, 1.72))
    }
    if (n === 0) {
      if (side < 0) {
        pine(2, 7.19, 1.16)
        pine(8, 9.62, 1.32)
        pine(13, 10.26, 1.41)
        pine(19, 11.08, 0.9)
      } else {
        pine(3.4, 7.69, 1.1)
        pine(10, 10.3, 1.27)
      }
      put(flags[+(side > 0)], side * 3.19, snow(side * 3.19, 19), 19, 0.9)
    }
    for (let j = 0; j < 10; j++) {
      let d = start + rnd(0, length),
        x = row(width(d) + rnd(14, 55), d),
        s = rnd(2, 8)
      put(rock, x, snow(x, d) - s * 0.51, d, s, rnd(), s * 1.26, s)
      put(drift, x, snow(x, d) + s * 0.11, d, s * 1.006, rnd(), s * 0.82, s * 1.051)
    }
    if (n === 0 || rnd() > 0.29) {
      const q = n === 0 ? 10.31 : 11.86
      for (let j = 0; j < 4; j++) {
        let d = start + 5 + j * 6.94,
          x = row(q, d)
        const dx = (route(d + 3.47) - route(d - 3.47)) / 6.94
        let o = put(fence, x, snow(x, d) - 0.034, d, 1, -Math.atan(dx), 1, Math.hypot(1, dx))
        o.rotation.x = Math.atan((snow(x + dx * 3.47, d + 3.47) - snow(x - dx * 3.47, d - 3.47)) / 6.94)
      }
    }
    if (n > 0)
      for (let j = 0; j < 3; j++) {
        let d = start + j * 16 + 6,
          x = row(width(d) - 0.18, d)
        put(flags[+(side > 0)], x, snow(x, d), d, 0.72)
      }
  }
  for (let [model, poses] of batches) instances(c.root, model, poses)
}
function cable(c, start) {
  const x = route(start),
    line = group(c.root, x, base(start), -start)
  line.rotation.y = 0.49
  line.rotation.z = -0.105
  for (let s of [-1, 1]) {
    const z = s * 2.35
    box(line, ink, 0, 13.25, z, 181, 0.067, 0.066)
    for (let i = -3; i <= 3; i++) {
      const car = lift.clone()
      line.add(car)
      car.rotation.z = 0.105
      car.position.set(i * 22, 10.72, z)
      c.cars.push({ car, i, s })
    }
    let dx = 24 * s
    cyl(line, 0x526784, dx, 5, 0, 0.352, 0.544, 16, 8)
    box(line, 0x3c516c, dx, 12.86, 0, 0.48, 0.48, 6.44)
    for (let z of [-2.3, 2.3]) beam(line, ink, V(dx, 11, 0), V(dx, 13, z), 0.1)
    cyl(line, red, dx, 2.33, 0, 0.72, 0.72, 5.67)
  }
}

function create(c, kind, x, d, size = 1, p = 0) {
  let o = {
    c,
    kind,
    x: route(d) + x,
    d,
    size,
    p,
    root: group(c.root),
    active: true,
    origin: d,
    offset: x,
    base: route(d) + x,
  }
  const root = o.root
  root.position.set(o.x, snow(o.x, d), -d)
  root.scale.setScalar(size)
  if (kind === 'tree') {
    const m = trees[Math.floor(c.rnd() * trees.length)].clone()
    root.add(m)
    m.rotation.y = c.rnd(0, TAU)
    m.position.y = -0.082
    shadow(root, 3.8, 3.6)
    o.radius = 0.69 * size
  } else if (kind === 'snowman') {
    for (const [m, h] of frosty) {
      const a = m.clone()
      a.position.y = h
      root.add(a)
    }
    root.rotation.y = -Math.sign(x) * 0.29 + c.rnd(-0.12, 0.12)
    shadow(root, 2.78, 1.78)
    o.radius = 0.63 * size
  } else if (kind === 'skier') {
    const gear = skiGear[Math.floor(c.rnd() * skiGear.length)]
    root.add(gear[0].clone(), gear[1].clone())
    root.children[1].position.set(0, 1, 0.074)
    shadow(root, 1.9, 3.2)
    o.radius = 0.57 * size
    o.phase = p || c.rnd(0, TAU)
    o.amp = Math.min(5.3, 10.7 - Math.abs(x))
    o.dir = 1
    o.age = 0
  } else if (kind === 'ramp') {
    root.add(ramp.clone())
    slope(root, o.x, d)
  }
  objects.push(o)
  c.items.push(o)
  return o
}
function course(c, n) {
  const start = n * length,
    rnd = c.rnd
  function add(...args) {
    return create(c, ...args)
  }
  if (n === 0) {
    add('snowman', -4.86, 6.32, 1.04)
    add('skier', 5.57, 5.89, 1.12, -0.38).first = true
    add('tree', 7.82, 15, 1.03)
    add('ramp', 0, 17.88)
    add('snowman', 5.35, 23.5, 0.98)
    add('skier', -6.86, 20.47, 1, 0.35)
    add('snowman', -0.48, 29.9, 0.92)
    add('tree', -6.26, 32.68, 1.16)
    add('tree', 6.37, 37.86, 0.74)
    add('tree', -8.26, 44, 1.19)
    return
  }
  if (n === 1) {
    add('snowman', 4.8, 49)
    add('tree', -5.6, 56, 0.95)
    add('skier', 4.65, 61, 1, -0.4).amp = 2.4
    add('tree', 1.15, 72, 1.1)
    add('tree', 7.9, 74, 1.23)
    add('ramp', -5, 79.9)
    add('snowman', -5.46, 92)
    add('snowman', 4.74, 89)
    return
  }
  // Obstacles are placed in loose rows, always leaving a wide lane open.
  const difficulty = clamp((n - 2) / 13)
  const prev = chunks.get(n - 1)
  let lastGap = prev?.lastGap ?? 1,
    lastRamp = prev?.lastRamp ?? { d: 79.9, offset: -5 }
  const count = n > 9 && n % 3 !== 0 ? 3 : 2
  for (let j = 0; j < count; j++) {
    const d = start + ((j + 0.47) * length) / count + rnd(-2, 2)
    const lane = rnd(-0.54, 0.54)
    const hasRamp = (n % 2 === 0 && j === 0) || (n % 7 === 3 && j === 0)
    const options = [0, 1, 2, 3, 4].filter(
      (k) => Math.abs(k - lastGap) <= 1 && (!hasRamp || (k >= 1 && k <= 3)),
    )
    let gap = options[Math.floor(rnd() * options.length)]
    if (gap === lastGap && rnd() > 0.26) gap = options.find((k) => k !== lastGap)
    if (d - lastRamp.d < 38) gap = clamp(Math.round(lastRamp.offset / 4) + 2, 0, 4)
    if (hasRamp) {
      lastRamp = add('ramp', (gap - 2) * 4.02 + lane, d)
      lastRamp.flip = n % 4 === 0
    }
    const nextToJump = d - lastRamp.d < 39
    lastGap = gap
    const skier = !hasRamp && rnd() > 0.41 ? Math.floor(rnd(0, 5)) : -1
    for (let k = 0; k < 5; k++) {
      if (k === gap) {
        if (!hasRamp && d - lastRamp.d > 11 && d - lastRamp.d < 21) add('snowman', lastRamp.offset, d, 0.94)
        continue
      }
      let offset = (k - 2) * 4.11 + lane + rnd(-0.41, 0.41)
      if (nextToJump && Math.abs(offset - lastRamp.offset) < 3.42) continue
      if (k === skier && !nextToJump) {
        add('skier', offset, d, rnd(0.91, 1.08))
      } else if (rnd() < 0.61 + 0.21 * difficulty || k === 2) {
        let type = nextToJump && Math.abs(k - 2) <= 1 ? 'snowman' : rnd() < 0.41 ? 'snowman' : 'tree'
        add(type, offset, d + rnd(-2, 2), rnd(0.79, 1.15))
      }
    }
  }
  c.lastGap = lastGap
  c.lastRamp = { d: lastRamp.d, offset: lastRamp.offset }
}
let runSeed = 1
export function resetWorld(seed) {
  runSeed = seed
  for (let c of chunks.values()) dispose(c.root)
  chunks.clear()
  objects.length = 0
  stream(0)
}
function stream(d) {
  let idx = Math.floor(d / length)
  for (let [key, c] of chunks)
    if (key < idx - 1 || key > idx + 5) {
      dispose(c.root)
      for (const o of c.items) objects.splice(objects.indexOf(o), 1)
      chunks.delete(key)
    }
  for (let n = idx - 1; n <= idx + 5; n++)
    if (!chunks.has(n)) {
      const root = group(scene),
        start = n * length
      const c = { root, rnd: rand(n * 82827 + (n > 1 ? runSeed : 9689)), cars: [], items: [] }
      chunks.set(n, c)
      terrain(root, start, rand(n * 123 + 328))
      scenery(c, start, n, rand(7394 + n * 671))
      if (n % 4 === 0) cable(c, start + 46)
      if (n >= 0) course(c, n)
    }
}
export function advanceWorld(d, time, dt, ride) {
  stream(d)
  for (const [key, c] of chunks) {
    c.root.visible = key * length + length > d - 35 && key * length < d + 237
    if (!c.root.visible) continue
    for (let { car, s, i } of c.cars) {
      car.position.x = i * 22 + (((time * 2.53) % 22) - 11) * s + 3
      car.rotation.x = 0.061 * sin(time + i)
    }
    for (let o of c.items) {
      let g = o.root
      g.visible = o.d > d - 6 && o.d < d + 165
      if (!g.visible || !o.active) continue
      if (o.kind === 'skier') {
        if (ride && o.d - d < 72) o.age += dt
        o.d = o.origin + o.age * (o.first ? 3.3 : 5.8)
        const f = o.phase + o.age * 1.3
        const center = route(o.d)
        let sx = o.first ? o.base + 0.88 * sin(f) : center + o.offset + sin(f) * o.amp
        // Pick a side before a fixed obstacle comes into reach and keep it
        // until past it. In particular the skiers leave jump faces clear.
        for (const fixed of objects) {
          if (!fixed.active || fixed.kind === 'skier') continue
          const gap = Math.abs(o.d - fixed.d)
          if (gap > 10) continue
          const ramp = fixed.kind === 'ramp'
          const pad = ramp ? 3.63 : fixed.radius + 1.01
          let side = Math.sign(route(fixed.d) + o.offset - fixed.x) || 1
          if (Math.abs(fixed.x + side * pad - route(fixed.d)) > 9.61) side = -side
          const weight = smooth(ramp ? 10 : 6, ramp ? 3.63 : 1.56, gap)
          sx += side * weight * Math.max(0, pad - side * (sx - fixed.x))
        }
        sx = clamp(sx, center - 9.51, center + 9.51)
        o.dir =
          dt > 0 && o.age > dt
            ? mix(o.dir, clamp((sx - o.x) / (dt * 6), -1, 1), 1 - Math.exp(-dt * 10))
            : cos(f)
        o.x = sx
        g.position.set(o.x, snow(o.x, o.d), -o.d)
        slope(g, o.x, o.d, -o.dir * 0.88)
        g.children[1].rotation.z = -sin(f) * 0.39
        g.children[1].rotation.x = -0.08 + 0.08 * cos(f * 2)
      }
      if (o.hit > 0) {
        o.hit -= dt
        g.rotation.z = sin(o.hit * 23) * Math.max(o.hit, 0) * 0.16
      }
    }
  }
}
// Hide anything already passed that would block the chase camera.
export function sightline(p, crashed) {
  const a = camera.position,
    dx = a.x - p.x,
    dz = a.z - p.z
  for (const o of objects) {
    const g = o.root
    if (!g.visible || (!crashed && o.kind === 'ramp')) continue
    let x = o.x - p.x,
      z = -o.d - p.z,
      t = (x * dx + z * dz) / (dx * dx + dz * dz)
    let pad = o.kind === 'tree' ? 2.16 : o.kind === 'ramp' ? 3.48 : 1.4
    if (
      crashed &&
      ((o.kind === 'ramp' && Math.abs(x) < 3.11 && Math.abs(z) < 3.9) || Math.hypot(x, z) < 1.35)
    )
      g.visible = false
    if (t > (crashed ? -0.014 : 0.053) && t < 1.36 && Math.hypot(x - dx * t, z - dz * t) < pad * o.size)
      g.visible = false
  }
}
