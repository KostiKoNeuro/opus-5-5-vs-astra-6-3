import { T, V, group, scene, camera, rand, mix, clamp, smooth, mesh, triangles, sin, cos, PI } from './gfx.js'

const world = group(scene)
const sky = mesh(
  world,
  new T.SphereGeometry(925, 36, 24),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: { dusk: { value: 0 } },
    vertexShader: `varying vec3 v;
    void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 v;
    uniform float dusk;
    void main(){
      vec3 n=normalize(v);
      vec3 s=normalize(vec3(.51,.294-.104*dusk,-1.));
      float a=length(n-s);
      float h=clamp(n.y*2.34,0.,1.);
      vec3 col=mix(vec3(.78,.938,1.),vec3(.106,.639,.976),pow(h,.53));
      col=mix(col,vec3(.02,.25,.77),smoothstep(.19,.65,n.y)*.8);
      vec3 sunset=mix(vec3(1.,.639,.467),vec3(.435,.3,.774),smoothstep(.09,.43,n.y));
      sunset=mix(sunset,vec3(.135,.102,.431),smoothstep(.41,.68,n.y));
      col=mix(col,sunset,dusk);
      col+=vec3(.67,.51,.28)*pow(max(0.,1.-a),6.);
      col+=vec3(.16,.1,.02)*max(0.,1.-a*5.);
      col=mix(col,vec3(1.,1.,.951),1.-smoothstep(.048,.0495,a));
      gl_FragColor=vec4(col,1.);
    }`,
  }),
)
sky.renderOrder = -20
sky.receiveShadow = sky.castShadow = false

function ridge(seed, distance, peaks, layer) {
  const rnd = rand(seed)
  const N = 210,
    M = 18,
    p = [],
    c = [],
    rows = []
  const width = 2.9
  // Fractured folded slopes, painted in three bands of atmospheric perspective.
  const snow = new T.Color(0xfffcf8),
    shade = new T.Color(0x8eabdf),
    rock = new T.Color(0x465b96)
  const fog = new T.Color(layer === 0 ? 0x95ceff : 0xb7ddff)
  for (let i = 0; i <= N; i++) {
    const t = i / N,
      u = (2 * t - 1) * width
    let j = 1
    while (j < peaks.length - 1 && u > peaks[j][0]) j++
    const [x0, h0] = peaks[j - 1],
      [x1, h1] = peaks[j]
    const h = mix(h0, h1, (u - x0) / (x1 - x0)) + rnd(-0.018, 0.018)
    let crest = 0.076 * sin(17 * u) + 0.024 * sin(53 * u) + rnd(-0.023, 0.023)
    rows[i] = []
    for (let k = 0; k <= M; k++) {
      const s = k / M,
        amp = Math.sin(s * PI) * 0.033
      const x = u + rnd(-0.01, 0.01) + amp * sin(31 * u + s * 3)
      const y = mix(h, -0.34, s) + rnd(-0.014, 0.014) + 0.035 * sin(15 * u + s * 5) * sin(s * PI)
      const z = -1 + crest + 0.4 * s + rnd(-0.02, 0.02) + amp * sin(50 * u + 4 * s)
      rows[i][k] = V(x, y, z)
    }
  }
  function tri(a, b, e) {
    const n = V().subVectors(b, a).cross(V().subVectors(e, a)).normalize()
    if (n.y < 0) n.negate()
    const direct = clamp(0.42 + n.x * 0.75 + n.y * 0.48 - n.z * 0.5)
    let col = shade.clone().lerp(snow, direct)
    const y = (a.y + b.y + e.y) / 3
    if (n.y < 0.49 + rnd(-0.12, 0.17) && y < 0.335 && y > 0) col.lerp(rock, 0.4 + (0.5 - n.y) * 0.84)
    if (layer == 2) col.lerp(new T.Color(0x3567a3), 0.62)
    col.multiplyScalar(rnd(0.92, 1.05))
    for (const point of [a, b, e]) {
      p.push(point.x * distance, point.y * distance * 0.81, point.z * distance)
      const t = clamp([0.42, 0.066, 0.12][layer] + 0.86 * smooth(0.19, -0.18, point.y))
      c.push(...col.clone().lerp(fog, t).toArray())
    }
  }
  for (let i = 0; i < N; i++)
    for (let k = 0; k < M; k++) {
      let a = rows[i][k],
        b = rows[i + 1][k],
        d = rows[i][k + 1],
        e = rows[i + 1][k + 1]
      if (rnd() > 0.5) {
        tri(a, d, b)
        tri(d, e, b)
      } else {
        tri(a, d, e)
        tri(a, e, b)
      }
    }
  let m = triangles(world, p, c, false)
  m.material.fog = false
  return m
}
ridge(
  432,
  240,
  [
    [-3, 0.6],
    [-1.32, 0.42],
    [-0.88, 0.32],
    [-0.5, 0.44],
    [-0.24, 0.25],
    [-0.12, 0.31],
    [0.02, 0.16],
    [0.18, 0.32],
    [0.3, 0.24],
    [0.54, 0.42],
    [0.74, 0.23],
    [1.43, 0.54],
    [3, 0.6],
  ],
  0,
)
const mid = ridge(
  22,
  151,
  [
    [-3, 0.25],
    [-1.2, 0.32],
    [-0.85, 0.17],
    [-0.62, 0.235],
    [-0.5, 0.19],
    [-0.405, 0.35],
    [-0.32, 0.24],
    [-0.266, 0.285],
    [-0.16, 0.182],
    [-0.1, 0.259],
    [-0.024, 0.173],
    [0.1, 0.19],
    [0.2, 0.141],
    [0.35, 0.33],
    [0.4, 0.235],
    [0.49, 0.37],
    [0.56, 0.22],
    [0.68, 0.14],
    [0.89, 0.25],
    [1.1, 0.2],
    [2, 0.47],
    [3, 0.38],
  ],
  1,
)
const near = ridge(
  115,
  107,
  [
    [-3, 0.2],
    [-1, 0.16],
    [-0.7, 0.12],
    [-0.4, 0.04],
    [-0.26, 0.095],
    [-0.08, -0.038],
    [0.09, 0.02],
    [0.15, -0.021],
    [0.4, 0.13],
    [0.67, 0.08],
    [0.99, 0.28],
    [3, 0.13],
  ],
  2,
)
// The ranges render at infinity, so the piste can never run through them.
for (const o of world.children.slice(1)) {
  o.material.depthWrite = false
  o.renderOrder = -14 + world.children.indexOf(o)
  o.material.depthTest = false
}
function cloudLayer() {
  const p = [],
    c = [],
    rnd = rand(251)
  for (let i = 0; i < 42; i++) {
    let x = rnd(-2.3, 2.3),
      h = rnd(0.127, 0.269),
      w = rnd(0.09, 0.34)
    for (let k = -3; k <= 3; k++) {
      let cx = x + (w * k) / 4,
        cy = h + 0.016 * rnd(),
        rx = w * rnd(0.19, 0.52),
        ry = (1 - Math.abs(k / 4)) ** 2 * rnd(0.018, 0.041) + 0.008
      let a = V(cx, h - 0.006, -1)
      const point = (t) => V(cx + rx * cos(t), cy + ry * sin(t), -1)
      for (let j = 0; j < 8; j++) {
        let b = point((PI * j) / 8),
          d = point((PI * (j + 1)) / 8)
        for (let v of [a, b, d]) {
          p.push(v.x * 300, v.y * 300, v.z * 300)
          c.push(
            ...new T.Color(0xc5eaff).lerp(new T.Color(0xfffffa), smooth(h - 0.015, h + 0.036, v.y)).toArray(),
          )
        }
      }
    }
  }
  let o = triangles(world, p, c, false)
  o.renderOrder = -16
  return o
}
const clouds = cloudLayer()
const peach = new T.Color(0xffb2a2)
export function skyTime(t, dusk) {
  sky.material.uniforms.dusk.value = dusk
  mid.material.color.set(0xffffff).lerp(peach, dusk * 0.86)
  world.position.copy(camera.position)
  world.rotation.x = -0.113
  mid.position.x = -camera.position.x * 0.13
  near.position.x = -camera.position.x * 0.27
  clouds.position.x = 12 * sin(t * 0.016)
}
