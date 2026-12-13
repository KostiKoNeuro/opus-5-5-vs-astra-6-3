import { T, V, scene, mesh, ball, group, geo, tex, box, bake, cyl, beam, triangles, litPaint } from './gfx.js'
import { white, ink, yellow, red } from './props.js'
import { route, base } from './world.js'

// Festive checkpoint bunting. Reuse the meshes and texture for each hundred.
function gate() {
  const g = group()
  for (let s of [-1, 1]) {
    cyl(g, ink, 11.32 * s, 4, 0, 0.103, 0.15, 11)
    cyl(g, red, 11.32 * s, 1.19, 0, 0.32, 0.32, 3.17)
    for (let i = 0; i < 3; i++) cyl(g, white, 11.32 * s, 1.15 + 0.6 * i, 0, 0.323, 0.323, 0.167)
    ball(g, white, 11.32 * s, 9.5, 0, 0.219)
  }
  let p = [],
    c = []
  const point = (x) => V(x, 8.29 + 0.008 * x * x, 0)
  for (let i = -11; i <= 11; i++) {
    const x = i * 0.985
    const a = point(x - 0.493),
      b = point(x + 0.493)
    beam(g, ink, a, b, 0.032, 5)
    if (Math.abs(i) < 4) continue
    const flag = new T.Color([red, white, 0x0086ff, yellow][(11 + i) % 4])
    p.push(a.x + 0.038, a.y, 0, b.x - 0.038, b.y, 0, x + 0.1, a.y - 1.11, 0.066)
    for (let j = 0; j < 3; j++) c.push(...flag.toArray())
  }
  triangles(g, p, c)
  box(g, ink, 0, 8.36, 0.066, 6.73, 1.92, 0.25, 0.16)
  box(g, white, 0, 9.34, 0.054, 6.72, 0.188, 0.34, 0.07)
  for (let i = 0; i < 2; i++)
    for (let s of [-1, 1]) {
      const x = (2.45 + 0.456 * i) * s
      for (let sign of [-1, 1])
        box(g, yellow, x, 8.36 + sign * 0.202, 0.205, 0.235, 0.562, 0.072).rotation.z = s * sign * 0.474
    }
  const root = group(scene)
  root.add(bake(g, litPaint))
  let draw
  const texture = tex(512, 180, (ctx) => (draw = ctx))
  const face = mesh(
    root,
    geo('plane', () => new T.PlaneGeometry()),
    new T.MeshBasicMaterial({ map: texture, transparent: true }),
    0,
    8.39,
    0.212,
  )
  face.scale.set(4.44, 1.56, 1)
  face.castShadow = false
  let placed = 0
  return (d) => {
    const dist = Math.max(1, Math.ceil((d - 8) / 100)) * 100
    root.visible = dist > 0
    if (placed !== dist) {
      placed = dist
      root.position.set(route(dist), base(dist), -dist)
      draw.clearRect(0, 0, 512, 180)
      draw.fillStyle = 'white'
      draw.font = 'italic 900 148px Arial'
      draw.textAlign = 'center'
      draw.fillText(dist + ' m', 256, 142, 496)
      texture.needsUpdate = true
    }
  }
}
export const gates = gate()
