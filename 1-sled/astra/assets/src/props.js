import { T, V, group, box, cyl, ball, beam, bake, triangles, litPaint, rand, TAU, sin, cos } from './gfx.js'

export const white = 0xf9fcff,
  ice = 0xd8eeff,
  ink = 0x162546,
  coal = 0x1e2542,
  red = 0xfa3038,
  yellow = 0xffbf12,
  aqua = 0x13b5c3
const wood = 0x704140
// Layered boughs with a separate drooping cap of snow.
function fir(seed, shaggy) {
  let g = group(),
    rnd = rand(66 + seed),
    p = [],
    c = []
  const trunk = seed % 2 ? wood : 0x583947
  cyl(g, trunk, 0, 1.35, 0, 0.11, 0.235, 2.95, 8)
  const n = shaggy ? 13 : 8,
    tiers = shaggy ? 5 : 4
  const pine = [0x0b5763, 0x116376, 0x0d485c, 0x13636a, 0x175060][seed % 5]
  function tri(a, b, d, col) {
    p.push(...a, ...b, ...d)
    let shade = new T.Color(col).multiplyScalar(rnd(0.92, 1.04))
    for (let i = 0; i < 3; i++) c.push(...shade.toArray())
  }
  let scale = rnd(0.81, 1.08)
  for (let i = 0; i < tiers; i++) {
    let t = i / tiers,
      h = 0.83 + t * 4.65,
      radius = (1.55 - t * 1.12) * scale,
      height = 2.52 - 0.84 * t
    let offset = rnd(),
      points = []
    const cap = shaggy ? 0.48 : 0.37
    for (let j = 0; j < n; j++) {
      let angle = (TAU * j) / n + offset
      const rad = radius * rnd(0.85, 1.12),
        delta = rnd(-0.2, 0.23) * radius
      const pt = (s, y, a = 0) => [sin(angle + a) * rad * s, h + y, cos(angle + a) * rad * s]
      points.push([
        pt(0.15, 0.31),
        pt(1, delta),
        pt(0.63, 0.76 + delta * 0.4),
        pt(0.87, delta + cap + 0.16),
        pt(1.015, delta + cap - 0.08 + rnd(-0.16, 0.1)),
        pt(0.95, delta + cap + 0.19),
        pt(0.43, height * 0.7 + delta * 0.3, 0.065),
      ])
    }
    for (let j = 0; j < n; j++) {
      let a = points[j],
        b = points[(j + 1) % n]
      const strip = (j, k, col) => {
        tri(a[j], b[j], a[k], col)
        tri(a[k], b[j], b[k], col)
      }
      if (shaggy) strip(0, 1, 0x143951)
      strip(1, 2, pine)
      tri(a[2], b[2], [0, h + height, 0], pine)
      if (shaggy) strip(3, 4, 0xbad4eb)
      strip(4, 5, 0xdfedff)
      if (shaggy) {
        strip(5, 6, white)
        tri(a[6], b[6], [0.06, h + height + 0.13, 0], white)
      } else tri(a[5], b[5], [0.06, h + height + 0.12, 0], white)
    }
  }
  triangles(g, p, c)
  return bake(g, litPaint)
}
export const trees = Array.from({ length: 5 }, (_, i) => fir(i, true))
export const forest = Array.from({ length: 2 }, (_, i) => fir(i + 2, false))
export function snowman() {
  const parts = []
  let g = group()
  ball(g, white, 0, 0, 0, 0.72, 0.73, 0.7, 12)
  for (let i = 0; i < 2; i++) ball(g, ink, 0, 0.37 - i * 0.24, 0.61 + i * 0.074, 0.067)
  parts.push([bake(g), 0.61])
  g = group()
  ball(g, white, 0, 0, 0, 0.54, 0.555, 0.53, 12)
  for (let i = 0; i < 2; i++) ball(g, ink, 0, 0.08 - i * 0.26, 0.53, 0.068)
  for (let s of [-1, 1]) {
    const y = s === 1 ? 0.45 : 0.24
    beam(g, wood, V(s * 0.33, 0, 0), V(s * 1.1, y, 0), 0.044)
    beam(g, wood, V(s * 0.89, y * 0.72, 0), V(s * 0.93, y + 0.17, 0), 0.036)
  }
  const scarf = group(g, 0, 0.325, 0)
  cyl(scarf, red, 0, 0, 0, 0.48, 0.52, 0.235, 16)
  const tail = group(scarf, 0.27, 0, 0.436)
  tail.rotation.z = 0.34
  box(tail, red, 0, -0.27, 0, 0.203, 0.66, 0.084, 0.03)
  box(tail, 0xffdb3d, 0, -0.495, 0, 0.205, 0.07, 0.087)
  parts.push([bake(g), 1.46])
  g = group()
  ball(g, white, 0, 0, 0, 0.44, 0.45, 0.435, 14)
  for (let s of [-1, 1]) {
    ball(g, coal, s * 0.176, 0.057, 0.395, 0.064, 0.078, 0.053, 10)
    ball(g, 0xfa8d80, s * 0.258, -0.046, 0.342, 0.084, 0.047, 0.045)
  }
  for (let i = -2; i <= 2; i++) ball(g, ink, i * 0.071, -0.18 + 0.019 * i * i, 0.396, 0.028)
  cyl(g, 0xff7118, 0, -0.019, 0.595, 0.012, 0.086, 0.44).rotation.x = 1.49
  parts.push([bake(g), 2.118])
  g = group()
  g.rotation.z = -0.14
  cyl(g, ink, 0, 0, 0, 0.54, 0.54, 0.092, 16)
  cyl(g, ink, 0, 0.25, 0, 0.37, 0.33, 0.5, 16)
  cyl(g, red, 0, 0.145, 0, 0.36, 0.347, 0.13, 16)
  cyl(g, white, 0, 0.501, 0, 0.318, 0.385, 0.075, 16)
  parts.push([bake(g), 2.453])
  return parts
}
export const frosty = snowman()
export const skiPaint = [
  [0xe43153, 0x154777, yellow],
  [0x2c8afc, 0x183070, red],
  [0xff8625, 0x432754, 0x47dfc6],
  [0xa245e6, 0x261d60, 0x00ffd9],
  [0x14c59e, 0x1b3562, 0xffdd23],
]
export const skiGear = skiPaint.map(([coat, pants, trim]) => {
  const bottom = group(),
    top = group()
  for (let s of [-1, 1]) {
    let ski = group(bottom, 0.247 * s, 0.08, 0)
    box(ski, coat, 0, 0, 0, 0.188, 0.084, 2.06)
    box(ski, ink, 0, -0.04, 0, 0.19, 0.047, 2.09)
    box(ski, trim, 0, 0.08, -1.09, 0.187, 0.085, 0.28).rotation.x = 0.6
    box(ski, trim, 0, 0, 0.92, 0.19, 0.09, 0.17)
    box(ski, ink, 0, 0.135, 0, 0.22, 0.28, 0.44, 0.054)
    beam(ski, pants, V(0, 0.19, 0), V(-0.047 * s, 0.62, -0.14), 0.138)
    beam(ski, pants, V(-0.047 * s, 0.62, -0.14), V(-0.084 * s, 0.93, 0.108), 0.17)
    ball(ski, pants, -0.047 * s, 0.617, -0.14, 0.15)
    let elbow = V(s * 0.51, 0.24, 0.04),
      hand = V(s * 0.642, 0.273, -0.28)
    beam(top, coat, V(s * 0.27, 0.51, -0.066), elbow, 0.137)
    beam(top, coat, elbow, hand, 0.115)
    ball(top, ink, hand.x, hand.y, hand.z, 0.135, 0.135, 0.15)
    beam(top, ink, V(s * 0.607, 0.47, -0.39), V(s * 0.87, -1, 0.52), 0.021, 6)
    cyl(top, trim, s * 0.86, -0.87, 0.434, 0.09, 0.09, 0.04)
  }
  ball(top, pants, 0, 0, 0, 0.356, 0.22, 0.235, 10)
  box(top, coat, 0, 0.304, -0.044, 0.689, 0.72, 0.491, 0.16).rotation.x = -0.21
  box(top, trim, 0, 0.4, -0.068, 0.696, 0.124, 0.502, 0.062).rotation.x = -0.21
  ball(top, trim, 0, 0.614, -0.117, 0.37, 0.13, 0.318, 10)
  ball(top, ink, 0, 0.905, -0.157, 0.285, 0.316, 0.291, 12)
  ball(top, coat, 0, 1.008, -0.163, 0.321, 0.28, 0.331, 12)
  box(top, 0x55ecff, 0, 0.902, -0.384, 0.539, 0.184, 0.19, 0.08)
  cyl(top, white, 0, 0.935, -0.153, 0.326, 0.321, 0.079)
  return [bake(bottom), bake(top)]
})
export const rampLen = 5.4,
  rampHeight = 1.66,
  rampW = 2.42
function kicker() {
  let g = group(),
    slope = Math.atan(rampHeight / rampLen),
    l = Math.hypot(rampLen, rampHeight)
  const plank = group(g, 0, rampHeight * 0.5, 0)
  plank.rotation.x = slope
  box(plank, 0xbe2929, 0, -0.125, 0, rampW * 2, 0.24, l)
  box(plank, 0xff5030, 0, 0, 0, rampW * 2, 0.106, l)
  for (let i = -3; i <= 3; i++) box(plank, 0xda3424, i * 0.6, 0.054, 0, 0.024, 0.007, l)
  for (let i = -1; i <= 1; i++) {
    for (let s of [1, -1]) {
      box(plank, 0xffe33c, s * 0.69, 0.066, 1.57 * i, 1.93, 0.024, 0.566).rotation.y = -s * 0.497
    }
  }
  for (let s of [-1, 1]) {
    box(plank, white, s * (rampW - 0.126), 0.062, 0, 0.202, 0.04, l)
    box(plank, 0x812e2e, s * (rampW - 0.06), -0.22, 0, 0.097, 0.182, l)
    for (let i = 0; i < 6; i++) {
      const h = ((i + 1) * rampHeight) / 6
      box(
        g,
        i % 2 ? 0xbd422d : 0x9e322c,
        s * (rampW - 0.17),
        h / 2 - 0.315,
        rampLen / 2 - ((i + 0.5) * rampLen) / 6,
        0.22,
        h + 0.02,
        rampLen / 6,
      )
    }
  }
  box(g, 0xa13325, 0, rampHeight * 0.46, -rampLen * 0.47, rampW * 2 - 0.2, rampHeight * 0.92, 0.15)
  return bake(g)
}
export const ramp = kicker()
function chalet(seed) {
  let g = group(),
    wall = seed ? 0x995032 : 0x773b2c,
    beam = 0x482739
  box(g, wall, 0, 1.62, 0, 6.4, 4.44, 5.4)
  box(g, 0xc6bed4, 0, 0.19, 0, 6.66, 1.22, 5.6)
  for (let i = 0; i < 9; i++) box(g, 0x652d21, 0, i * 0.363 + 0.86, 0, 6.45, 0.048, 5.46)
  box(g, beam, 0, 2.28, 0, 6.75, 0.24, 6.21)
  box(g, wall, 0, 3.464, 0, 4.43, 4.43, 5.33).rotation.z = 0.785
  for (let s of [-1, 1]) {
    const roof = group(g, s * 1.89, 4.7, 0)
    roof.rotation.z = -s * 0.59
    box(roof, beam, 0, 0, 0, 4.86, 0.36, 7.43)
    box(roof, white, 0, 0.335, 0, 4.92, 0.42, 7.52, 0.134)
    box(g, beam, s * 3.16, 2.23, 0, 0.31, 3.15, 5.55)
    for (let j = 0; j < 2; j++) {
      for (let i = -1; i <= 1; i++) {
        let win = group(g, i * 2.13, 1.445 + j * 1.58, s * 2.741)
        box(win, beam, 0, 0, 0, 1.2, 1.22, 0.15)
        box(win, 0xffcf5b, 0, 0, 0.04 * s, 0.986, 0.952, 0.16)
        box(win, beam, 0, 0, 0.13 * s, 0.084, 1, 0.045)
        box(win, beam, 0, 0, 0.13 * s, 1, 0.085, 0.046)
        box(win, white, 0, -0.565, 0.112 * s, 1.32, 0.117, 0.22)
      }
      for (let i = -1; i <= 1; i++) {
        let win = group(g, s * 3.36, 1.441 + j * 1.58, i * 1.82)
        box(win, 0xffc44a, 0, 0, 0, 0.123, 1.06, 0.977)
        box(win, beam, 0, 0, 0, 0.129, 1.094, 0.086)
      }
    }
    box(g, white, 0, 2.32, s * 3, 6.75, 0.107, 0.38)
    box(g, wall, 0, 2.87, s * 3.068, 6.58, 0.113, 0.106)
    for (let i = -7; i <= 7; i++) box(g, wall, i * 0.433, 2.58, s * 3.068, 0.092, 0.61, 0.092)
    ball(g, white, s * 2, 0.22, 2.89, 1.69, 0.92, 0.85)
    box(g, 0xffb243, 0, 4.54, s * 2.666, 0.84, 0.787, 0.098)
  }
  box(g, 0x874945, -1.8, 5.88, 0.89, 0.79, 2.33, 0.83)
  box(g, beam, -1.8, 7.02, 0.89, 0.976, 0.23, 0.92)
  box(g, white, -1.8, 7.17, 0.89, 1.024, 0.16, 0.981)
  return bake(g)
}
export const houses = [chalet(0), chalet(1)]
function gondola() {
  let g = group()
  box(g, red, 0, 0, 0, 2.16, 2.23, 2, 0.295)
  box(g, 0x153050, 0, 0.225, 0, 2.198, 1.035, 2.03, 0.192)
  box(g, 0x327393, 0, 0.345, 0, 2.207, 0.7, 2.048, 0.118)
  for (let i = -1; i <= 1; i++) box(g, ink, i * 0.94, 0.213, 0, 0.109, 1.049, 2.058)
  box(g, red, 0, 0.26, 0, 2.221, 1.043, 0.14)
  box(g, white, 0, 1.085, 0, 2.24, 0.178, 2.06, 0.082)
  box(g, ink, 0, -1.095, 0, 1.98, 0.171, 1.86, 0.06)
  box(g, white, 0, -0.52, 0, 2.174, 0.11, 2.01, 0.04)
  box(g, ink, 0, 1.821, 0, 0.117, 1.45, 0.14)
  box(g, ink, 0, 2.54, 0, 1.027, 0.174, 0.186)
  return bake(g)
}
export const lift = gondola()
export function makeFence() {
  let g = group()
  for (let i = -1; i <= 1; i++) {
    cyl(g, 0xfe3d2b, 0, 0.6, i * 3.5, 0.073, 0.073, 1.81)
    cyl(g, white, 0, 1.27, i * 3.5, 0.077, 0.077, 0.22)
  }
  for (let i = 0; i < 2; i++) {
    box(g, 0xfa4729, 0, i * 0.694 + 0.36, 0, 0.09, 0.083, 7)
  }
  for (let i = 0; i < 25; i++) box(g, 0xff592d, 0, 0.72, (i * 7) / 24 - 3.5, 0.034, 0.69, 0.027)
  box(g, 0xff6631, 0, 0.714, 0, 0.029, 0.03, 7)
  return bake(g)
}
export const fence = makeFence()
function pennant(side) {
  let g = group()
  cyl(g, ink, 0, 1, 0, 0.055, 0.073, 3.42)
  for (let j = 0; j < 3; j++) cyl(g, 0xff4434, 0, 0.375 + j * 0.462, 0, 0.076, 0.076, 0.25)
  ball(g, red, 0, 2.74, 0, 0.106)
  const p = [0, 2.64, 0, 0, 1.66, 0, 1.38 * side, 2.16, 0.08],
    col = []
  for (let j = 0; j < 3; j++) col.push(...new T.Color(0xfa3232).toArray())
  triangles(g, p, col)
  box(g, white, 0.258 * side, 2.157, 0.019, 0.136, 0.724, 0.04)
  return bake(g, litPaint)
}
export const flags = [pennant(-1), pennant(1)]
