import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export { T }
export const PI = Math.PI,
  TAU = 2 * PI,
  sin = Math.sin,
  cos = Math.cos,
  V = (x, y, z) => new T.Vector3(x, y, z)
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  mix = (a, b, t) => a + (b - a) * t
export const smooth = (a, b, x) => {
  let t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const damp = (a, b, rate, dt) => mix(a, b, 1 - Math.exp(-rate * dt))
export function rand(seed = 1) {
  return (a = 0, b = 1) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return a + ((b - a) * seed) / 4294967296
  }
}
export const r = (a = 0, b = 1) => a + Math.random() * (b - a)
export const pick = (a) => a[Math.floor(Math.random() * a.length)]
export const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(57, 1, 0.08, 1100)
export const canvas = document.getElementById('game')
export const renderer = new T.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: false,
  powerPreference: 'high-performance',
})
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
renderer.setClearColor(0x87d8ff)
scene.fog = new T.FogExp2(0xc4e2ff, 0.0067)
const sun = new T.DirectionalLight(0xffeed5, 1.93)
sun.castShadow = true
sun.shadow.mapSize.set(2048, 2048)
Object.assign(sun.shadow.camera, { left: -32, right: 32, bottom: -32, top: 32, near: 3, far: 135 })
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.bias = -0.00022
sun.shadow.normalBias = 0.035
const sunDir = V(42, 58, -26)
const fill = new T.DirectionalLight(0xfff9ff, 1.077)
fill.position.set(-2, 1.6, 6)
const hemi = new T.HemisphereLight(0xabcaff, 0xdbccff, 1.828)
scene.add(hemi, fill, sun, sun.target)
const duskSun = new T.Color(0xffb66a),
  duskFog = new T.Color(0xffc1b9),
  duskLight = new T.Color(0xa5a9ff)
export function lighting(x, y, d, dusk) {
  sun.color.set(0xffeed5).lerp(duskSun, dusk)
  hemi.color.set(0xabcaff).lerp(duskLight, dusk)
  scene.fog.color.set(0xc4e2ff).lerp(duskFog, dusk)
  sun.target.position.set(x, y, -d - 14)
  sun.position.copy(sun.target.position).add(sunDir)
}

export function group(parent, x = 0, y = 0, z = 0) {
  const m = new T.Group()
  if (parent) parent.add(m)
  m.position.set(x, y, z)
  return m
}
const materials = new Map(),
  geos = new Map()
export function mat(color) {
  if (color?.isMaterial) return color
  if (!materials.has(color)) materials.set(color, new T.MeshLambertMaterial({ color }))
  return materials.get(color)
}
export function geo(key, fn) {
  if (!geos.has(key)) geos.set(key, fn())
  return geos.get(key)
}
export function mesh(parent, geometry, color, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geometry, mat(color))
  if (parent) parent.add(m)
  m.position.set(x, y, z)
  m.castShadow = m.receiveShadow = true
  return m
}
export function box(p, c, x, y, z, w, h, d, bevel = 0) {
  if (bevel)
    return mesh(
      p,
      geo(['r', w, h, d, bevel].join(), () => new RoundedBoxGeometry(w, h, d, 1, bevel)),
      c,
      x,
      y,
      z,
    )
  const m = mesh(
    p,
    geo('cube', () => new T.BoxGeometry()),
    c,
    x,
    y,
    z,
  )
  m.scale.set(w, h, d)
  return m
}
export function ball(p, c, x, y, z, w, h = w, d = w, detail = 0) {
  const m = mesh(
    p,
    geo('s' + detail, () =>
      detail > 0 ? new T.SphereGeometry(1, detail, Math.ceil(detail * 0.72)) : new T.DodecahedronGeometry(1),
    ),
    c,
    x,
    y,
    z,
  )
  m.scale.set(w, h, d)
  return m
}
export function cyl(p, c, x, y, z, top, base, len, n = 12) {
  const k = base ? top / base : top
  const m = mesh(
    p,
    geo('c' + k + '_' + n + '_' + (base > 0), () => new T.CylinderGeometry(k, base ? 1 : 0, 1, n)),
    c,
    x,
    y,
    z,
  )
  m.scale.set(base || 1, len, base || 1)
  return m
}
const up = V(0, 1, 0)
export function beam(p, c, a, b, rad, n = 8) {
  const q = b.clone().sub(a),
    m = cyl(p, c, 0, 0, 0, rad, rad, q.length(), n)
  m.position.lerpVectors(a, b, 0.5)
  m.quaternion.setFromUnitVectors(up, q.normalize())
  return m
}
export function triangles(p, positions, colors, lit = true) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.computeVertexNormals()
  const m = mesh(p, g, lit ? litPaint : flatPaint)
  if (!lit) m.castShadow = m.receiveShadow = false
  return m
}
export const litPaint = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
export const flatPaint = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
const paint = new T.MeshLambertMaterial({ vertexColors: true })
// Collapse static model parts into a single draw call with per-vertex paint.
export function bake(root, material = paint) {
  root.updateMatrixWorld(true)
  const parts = []
  root.traverse((o) => {
    if (!o.isMesh) return
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    g.applyMatrix4(o.matrixWorld)
    g.deleteAttribute('uv')
    if (!g.getAttribute('color')) {
      const count = g.attributes.position.count,
        colors = new Float32Array(count * 3)
      for (let i = 0; i < count; i++) o.material.color.toArray(colors, i * 3)
      g.setAttribute('color', new T.BufferAttribute(colors, 3))
    }
    parts.push(g)
  })
  const merged = mergeGeometries(parts, false)
  for (let part of parts) part.dispose()
  return mesh(null, merged, material)
}
export function tex(w, h, fn) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  fn(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
const softSpot = tex(128, 128, (ctx) => {
  let f = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  f.addColorStop(0, 'white')
  f.addColorStop(0.46, 'rgba(255,255,255,.65)')
  f.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = f
  ctx.fillRect(0, 0, 128, 128)
})
const shadowMat = new Map()
export function shadow(parent, w, d, opacity = 0.42) {
  if (!shadowMat.has(opacity))
    shadowMat.set(
      opacity,
      new T.MeshBasicMaterial({
        map: softSpot,
        color: 0x3f65a6,
        transparent: true,
        opacity,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
    )
  let m = mesh(
    parent,
    geo('plane', () => new T.PlaneGeometry()),
    shadowMat.get(opacity),
    0,
    0.028,
    0,
  )
  m.rotation.x = -PI / 2
  m.scale.set(w, d, 1)
  m.castShadow = m.receiveShadow = false
  return m
}
export function dispose(obj) {
  obj.removeFromParent()
  obj.traverse((o) => {
    if (o.isInstancedMesh) o.dispose()
    if (o.userData.disposeGeo) o.geometry.dispose()
  })
}
export function instances(parent, model, transforms) {
  if (!transforms.length) return
  const obj = new T.InstancedMesh(model.geometry, model.material, transforms.length)
  obj.castShadow = model.castShadow
  obj.receiveShadow = model.receiveShadow
  for (let i = 0; i < transforms.length; i++) {
    let t = transforms[i]
    t.updateMatrix()
    obj.setMatrixAt(i, t.matrix)
  }
  parent.add(obj)
  return obj
}
