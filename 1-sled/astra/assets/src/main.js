import {
  V,
  TAU,
  clamp,
  mix,
  smooth,
  damp,
  r,
  pick,
  sin,
  cos,
  scene,
  camera,
  renderer,
  lighting,
  canvas,
} from './gfx.js'
import { skyTime } from './sky.js'
import { snow, route, width, resetWorld, advanceWorld, objects, sightline } from './world.js'
import { rampW, rampLen, rampHeight } from './props.js'
import { pose, eject, flop, ragPos, hideCloseTube } from './hero.js'
import { effects, powder, clearEffects, hit } from './effects.js'
import { gates } from './gates.js'
import { arcade, setRecord, celebrate } from './arcade.js'
import { unlock, ambience, sound, fx } from './sound.js'

const $ = (id) => document.getElementById(id)
function get(key) {
  try {
    return localStorage.getItem('tube-rush-' + key)
  } catch {
    return null
  }
}
function set(key, val) {
  try {
    localStorage.setItem('tube-rush-' + key, val)
  } catch {}
}
const step = 1 / 120,
  keys = new Set(),
  touches = new Map()
let chainCount = 0,
  impactAt = 0
let best = Math.max(0, Number(get('best')) || 0),
  previous = best,
  muted = get('muted') === 'true'
let time = 0,
  prevTime = performance.now(),
  state = 'loading',
  acc = 0,
  run = 0,
  sinceCrash = 0,
  bounceCd = 0
let jumpBuffer = 0,
  hitType = '',
  cameraSide = 1,
  shake = 0,
  yaw = 0,
  bank = 0,
  level = 0
let p,
  runTime = 0,
  shoutCd = 0,
  peak = 0
const look = V(),
  target = V(),
  temp = V(),
  deathCamera = V(),
  deathLook = V()
const names = {
  tree: ['PINE HUG!', 'TIMBERRR!', 'TREE MAGNET!', 'FIR REAL?!'],
  snowman: ['SNOW K.O.!', 'FROSTED!', 'CARROT DOWN!', 'SNOW MUCH PAIN!'],
  skier: ['YARD SALE!', 'SKI CRASH!', 'DOUBLE TROUBLE!', 'PILE UP!'],
}

function fresh() {
  p = {
    x: 0,
    y: 0,
    d: 0,
    lane: 0,
    lean: 0,
    air: 0,
    speed: 0,
    spin: 0,
    squash: 0,
    yaw: 0,
    pitch: 0,
    vx: 0,
    vy: 0,
    boost: 0,
    flip: false,
    turn: 1,
    spinTime: 0,
    ramp: null,
    cool: 0,
  }
  acc = runTime = sinceCrash = jumpBuffer = peak = shoutCd = level = shake = yaw = bank = 0
  prevTime = performance.now()
  clearEffects()
  previous = best
  setRecord(previous)
  $('shout').classList.remove('show')
  $('flash').classList.remove('hit')
  $('metres').textContent = '0'
  $('best').textContent = best
  $('kmh').textContent = '0'
}
function transition(next) {
  state = next
  document.body.dataset.state = next
}
function start() {
  unlock()
  if (run++) resetWorld(Math.floor(r(1, 10000000)))
  fresh()
  p.speed = 12
  p.squash = 0.89
  fx('start')
  transition('ride')
  advanceWorld(0, time, 0, true)
  powder(V(), 0.68, 47)
}
function pause() {
  if (state !== 'ride') return
  keys.clear()
  touches.clear()
  jumpBuffer = 0
  ambience(p, false)
  transition('paused')
  fx('button')
}
function resume() {
  if (state !== 'paused') return
  unlock()
  transition('ride')
  fx('button')
  prevTime = performance.now()
}
function shout(text, color = '#ffdf21', force = false) {
  if (!force && shoutCd > 0.03) return
  shoutCd = 1.04
  const label = $('shout')
  label.textContent = text
  label.style.color = color
  label.classList.remove('show')
  void label.offsetWidth
  label.classList.add('show')
}
function crash(o) {
  hitType = o.kind
  chainCount = 0
  impactAt = time
  sinceCrash = bounceCd = 0
  transition('crash')
  cameraSide = Math.abs(p.lane) > 3 ? -Math.sign(p.lane) : -(Math.sign(p.x - o.x) || 1)
  deathCamera.copy(camera.position)
  deathLook.copy(look)
  $('flash').classList.add('hit')
  shout(pick(['BONK!', 'KAPOW!', 'WHAM!', 'OOF!', 'SPLAT!']), '#ffda1e', true)
  if (Math.floor(p.d) >= best) {
    best = Math.floor(p.d)
    set('best', best)
  }
  pose(p, time, step)
  eject(p.speed, p.vx, o)
  hit(o, p)
  fx('hit', hitType)
  shake = 0.253
}
function over() {
  const pb = best > previous
  $('badge').style.display = pb ? 'flex' : 'none'
  $('wreck').textContent = chainCount ? chainCount + 1 + 'x WIPEOUT!' : pick(names[hitType])
  $('results').innerHTML =
    '<b>' + Math.floor(p.d) + ' m</b> &nbsp; / &nbsp; ' + Math.round(peak * 3.6) + ' KM/H'
  fx('finish', pb)
  transition('over')
}
function chain(o) {
  if (time - impactAt < 0.1) return
  chainCount++
  hit(o, { x: ragPos.x, y: ragPos.y, d: -ragPos.z, speed: p.speed * 0.58 })
  shake = 0.13
  fx('bounce')
  if (state === 'crash')
    shout(chainCount === 1 ? 'DOUBLE BONK!' : chainCount + 1 + 'x BONK!', '#ffdb22', true)
}
function bounce(pt, impulse) {
  if (bounceCd > 0) return
  bounceCd = 0.165
  shake = 0.1
  fx('bounce')
  powder(pt, clamp(impulse * 0.061, 0.42, 1.27), 64)
}
function launch(large) {
  jumpBuffer = 0
  p.air = step
  p.vy = large ? 11.21 : 11.68
  p.spinTime = large ? 0.935 : 0
  p.flip = large && p.ramp.flip
  p.turn = Math.abs(p.lean) > 0.1 ? Math.sign(p.lean) : Math.random() > 0.5 ? 1 : -1
  p.ramp = null
  fx(large ? 'ramp' : 'hop')
  powder(V(p.x, p.y, -p.d), 0.5, 32)
}
function drive(dt, input) {
  runTime += dt
  shoutCd -= dt
  p.boost = Math.max(0, p.boost - dt)
  p.cool = Math.max(0, p.cool - dt)
  p.squash = damp(p.squash, 0, 9, dt)
  jumpBuffer -= dt
  const cruise = 19.7 + 16.9 * (1 - Math.exp(-p.d / 340))
  p.speed = damp(p.speed, cruise + (p.boost > 0 ? 6.8 : 0), p.boost > 0 ? 3.2 : 1.94, dt)
  peak = Math.max(peak, p.speed)
  p.lean = damp(p.lean, input, 9.8, dt)
  p.vx = damp(p.vx, input * (10.73 + p.speed * 0.194), input ? 8.84 : 12.92, dt)
  p.d += dt * p.speed
  p.lane += p.vx * dt
  let bound = Math.min(9.19, width(p.d) - 1.58, 8.5 + smooth(20, 36, p.d))
  if (Math.abs(p.lane) > bound) {
    p.lane = clamp(p.lane, -bound, bound)
    if (p.vx * p.lane > 0) p.vx *= 0.5
  }
  p.x = route(p.d) + p.lane
  let floor = snow(p.x, p.d)
  let pitch = Math.atan((snow(p.x, p.d + 0.37) - snow(p.x, p.d - 0.37)) / 0.74)
  const bend = (route(p.d + 9) - route(p.d)) / 9
  p.yaw = damp(p.yaw, -Math.atan(bend + p.vx * 0.029), 9, dt)
  if (!p.air) {
    if (!p.ramp) {
      for (const o of objects)
        if (
          o.kind === 'ramp' &&
          p.d > o.d - rampLen / 2 - 0.18 &&
          p.d < o.d + 0.32 &&
          Math.abs(o.x - p.x) < rampW + 0.33
        ) {
          p.ramp = o
          break
        }
    }
    if (p.ramp) {
      const o = p.ramp
      let rise = clamp((p.d - o.d) / rampLen + 0.5)
      p.y = floor + rise * rampHeight + 0.096
      pitch += 0.287
      if (rise >= 1 || Math.abs(p.x - o.x) > rampW + 0.48) launch(true)
    } else {
      p.y = floor
      if (jumpBuffer > 0 && p.cool === 0) launch(false)
    }
  } else {
    p.air += dt
    p.vy -= dt * 26.8
    p.y += dt * p.vy
    pitch += clamp(p.vy * 0.024, -0.27, 0.287)
    if (p.spinTime > 0) p.spin = TAU * smooth(0.039, p.spinTime - 0.083, p.air) * p.turn
    if (p.y <= floor) {
      const big = p.spinTime > 0
      p.y = floor
      p.air = 0
      p.vy = 0
      p.spin = 0
      p.spinTime = 0
      p.squash = big ? 1.46 : 0.81
      p.cool = 0.15
      if (big) {
        p.boost = 1.83
        shout(
          p.flip ? 'BACKFLIP!' : pick(['RAD 360!', 'TUBE SPIN!', 'STUCK IT!', 'NICE 360!']),
          '#ffdb13',
          shoutCd < 0.68,
        )
      }
      shake = big ? 0.089 : 0.041
      fx('land', big)
      powder(V(p.x, floor, -p.d), big ? 1 : 0.72, big ? 94 : 53)
    }
  }
  p.pitch = damp(p.pitch, pitch, 17, dt)
  for (let o of objects) {
    if (!o.active || o.kind === 'ramp' || o.d > p.d + 2.1 || o.d < p.d - 2.65) continue
    let dx = Math.abs(o.x - p.x),
      dz = o.d - p.d,
      dist = Math.hypot(dx, dz)
    const clearance = o.kind === 'tree' ? o.size * 5.34 : o.size * (o.kind === 'skier' ? 1.69 : 1.74)
    if (dist < o.radius + 0.82 && p.y - floor < clearance) {
      crash(o)
      return
    }
    if (!o.near && dz < -0.25) {
      o.near = true
      if (!p.air && dx < o.radius + 1.75 && dx > o.radius + 0.8) {
        p.boost = Math.max(p.boost, 0.78)
        shout(pick(['SO CLOSE!', 'THREAD IT!', 'JUST MADE IT!']), '#fff')
        fx('pass')
      } else if (p.air && p.spinTime === 0 && dx < 1.25) {
        shout('CLEAN HOP!', '#fff')
        p.boost = Math.max(p.boost, 0.94)
        fx('pass')
      }
    }
  }
  if (previous >= 16 && p.d >= previous + 1 && p.d - p.speed * dt < previous + 1) {
    shout('NEW BEST!', '#ffdf1e', true)
    celebrate(p)
    fx('badge')
  }
  if (Math.floor(p.d / 100) > level) {
    level++
    shout(level * 100 + ' m!', '#fff')
    fx('badge')
  }
}
function score() {
  let d = Math.floor(p.d),
    v = Math.round(p.speed * 3.6)
  if (d > best) {
    best = d
    if (d % 10 === 0) set('best', d)
  }
  if ($('metres').textContent != d) $('metres').textContent = d
  if ($('best').textContent != best) $('best').textContent = best
  if ($('kmh').textContent != v) $('kmh').textContent = v
  $('meter').style.transform = 'scaleX(' + clamp(v / 155) + ')'
  $('speed').classList.toggle('boost', p.boost > 0)
}
function view(dt) {
  const riding = state === 'ride',
    intro = state === 'ready'
  const zoom = smooth(0, 1, runTime),
    narrow = clamp((1.51 - camera.aspect) * 1.03)
  const v = clamp((p.speed - 9) / 30)
  const portrait = smooth(0.89, 0.48, camera.aspect)
  const short = smooth(484, 332, innerHeight)
  let fov = 57 + narrow * 7 + portrait * (11 - zoom * 7) + short * (1 - zoom) * 2.2

  if (intro || riding) {
    const turn = Math.atan((route(p.d + 16) - route(p.d)) * 0.0625)
    yaw = damp(yaw, -turn - p.lean * 0.122, 7.8, dt)
    bank = damp(bank, p.lean * 0.075, 6, dt)
    let altitude = p.y - snow(p.x, p.d)
    const back = mix(6.78 + portrait * 1.04, 5.36 + v * 0.81, zoom) + narrow * 0.52
    const height = mix(3.65 + portrait * 1.73, 3.37 + v * 0.59, zoom)
    const pitch = 0.243 + 0.034 * zoom + 0.032 * altitude + 0.015 * short * (1 - zoom)
    camera.position.set(
      p.x + sin(yaw) * back,
      snow(p.x, p.d) + height + altitude * 0.796,
      -p.d + cos(yaw) * back,
    )
    let camBound = 8.47 + smooth(23, 40, p.d) * 0.91
    const path = route(-camera.position.z)
    camera.position.x = clamp(camera.position.x, path - camBound, path + camBound)
    const headOn = Math.atan2(camera.position.x - p.x, camera.position.z + p.d)
    camera.rotation.set(-pitch, headOn, bank, 'YXZ')
    look.set(p.x, p.y + 1, -p.d)
    fov += zoom * (6 + v * 10 + (p.boost > 0 ? 3.8 : 0))
  } else {
    let u = smooth(0.044, 0.46, sinceCrash),
      out = smooth(1.41, 2.52, sinceCrash)
    const angle = cameraSide * (0.095 + 0.993 * smooth(0.171, 2.64, sinceCrash))
    let distance = 5.56 + out * 1.02
    let h = snow(ragPos.x, -ragPos.z)
    target.copy(ragPos)
    target.y += 0.062 - out * 2.11
    look.lerpVectors(deathLook, target, u)
    temp.set(
      ragPos.x + sin(angle) * distance,
      h + 2.23 + 0.56 * (ragPos.y - h) + out * 2.86,
      ragPos.z + cos(angle) * distance,
    )
    const center = route(-temp.z)
    temp.x = clamp(temp.x, center - 9.43, center + 9.43)
    camera.position.lerpVectors(deathCamera, temp, u)
    camera.lookAt(look)
    camera.rotateZ(sin(sinceCrash * 4) * 0.091 * (1 - out))
    fov += 6 * (1 - u)
  }
  if (shake > 0.001) {
    shake *= Math.exp(-dt * 12.5)
    camera.position.x += r(-shake, shake)
    camera.position.y += r(-shake, shake)
  }
  camera.fov = intro ? fov : damp(camera.fov, fov, 7.3, dt)
  camera.updateProjectionMatrix()
  hideCloseTube(camera)
  const sunset = smooth(0.42, 1, 0.5 - 0.5 * cos(p.d * 0.0084))
  skyTime(time, sunset)
  lighting(p.x, p.y, p.d, sunset)
  sightline(riding || intro ? look : ragPos, !riding && !intro)
}

function steer() {
  let l = keys.has('ArrowLeft') || keys.has('KeyA'),
    rt = keys.has('ArrowRight') || keys.has('KeyD')
  for (let s of touches.values()) {
    if (s < 0) l = true
    else rt = true
  }
  $('touch').firstElementChild.classList.toggle('pressed', l)
  $('touch').lastElementChild.classList.toggle('pressed', rt)
  return Number(rt) - Number(l)
}
function loop(now) {
  requestAnimationFrame(loop)
  let dt = clamp((now - prevTime) / 1000, 0, 0.0667)
  prevTime = now
  if (state === 'paused') return
  const move = steer()
  let crashed = state === 'crash' || state === 'over'
  if (crashed) {
    sinceCrash += dt
    if (state === 'crash' && sinceCrash > 2.36) over()
    dt *= sinceCrash < 0.071 ? 0 : 0.525 + 0.475 * smooth(0.73, 2.31, sinceCrash)
    bounceCd -= dt
  }
  time += dt
  acc += dt
  gates(crashed ? -ragPos.z : p.d)
  advanceWorld(crashed ? -ragPos.z : p.d, time, dt, state === 'ride' || crashed)
  while (acc >= step) {
    acc -= step
    if (state === 'ride') drive(step, move)
    else if (crashed && sinceCrash < 7.4) flop(step, time, bounce, chain)
  }
  if (state === 'ride' || state === 'ready') pose(p, time, dt, state === 'ready')
  score()
  view(dt)
  ambience(p, state === 'ride')
  effects(dt, time, p, state === 'ride')
  arcade(dt, time, p, sinceCrash, state === 'ride')
  renderer.render(scene, camera)
}
function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7, Math.sqrt(2600000 / (innerWidth * innerHeight))))
  renderer.setSize(innerWidth, innerHeight, false)
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  if (state === 'paused') renderer.render(scene, camera)
}
function toggleSound() {
  muted = !muted
  set('muted', muted)
  applySound()
  unlock()
  fx('button')
}
function applySound() {
  sound(!muted)
  document.body.classList.toggle('muted', muted)
  $('sound').setAttribute('aria-pressed', String(!muted))
}
function fullscreen() {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
  else document.documentElement.requestFullscreen?.().catch(() => {})
}
function action() {
  if (state === 'ready' || state === 'over' || (state === 'crash' && sinceCrash > 0.24)) start()
  else if (state === 'paused') resume()
  else if (state === 'ride') jumpBuffer = 0.16
}
for (const [name, fn] of Object.entries({
  start,
  retry: start,
  pause,
  resume,
  restart: start,
  sound: toggleSound,
  full: fullscreen,
})) {
  $(name).addEventListener('click', (e) => {
    e.currentTarget.blur()
    fn()
  })
}
if (!document.fullscreenEnabled) $('full').style.display = 'none'
window.addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey) return
  const k = e.code
  if (
    ![
      'ArrowLeft',
      'ArrowRight',
      'KeyA',
      'KeyD',
      'Space',
      'ArrowUp',
      'KeyW',
      'KeyP',
      'Escape',
      'Enter',
      'KeyR',
      'KeyM',
      'KeyF',
    ].includes(k)
  )
    return
  if ((k === 'Space' || k === 'Enter') && e.target.tagName === 'BUTTON') return
  e.preventDefault()
  if (e.repeat) return
  keys.add(k)
  if (k === 'KeyM') toggleSound()
  else if (k === 'KeyF') fullscreen()
  else if (k === 'KeyP' || k === 'Escape') {
    if (state === 'paused') resume()
    else pause()
  } else if (k === 'KeyR') start()
  else if (['Space', 'ArrowUp', 'KeyW', 'Enter'].includes(k) || state === 'ready') action()
})
window.addEventListener('keyup', (e) => keys.delete(e.code))
canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return
  canvas.setPointerCapture(e.pointerId)
  if (state === 'ride') touches.set(e.pointerId, e.clientX < innerWidth / 2 ? -1 : 1)
  else if (state !== 'paused') action()
})
canvas.addEventListener('pointermove', (e) => {
  if (touches.has(e.pointerId)) touches.set(e.pointerId, e.clientX < innerWidth / 2 ? -1 : 1)
})
for (let evt of ['pointerup', 'pointercancel', 'lostpointercapture'])
  window.addEventListener(evt, (e) => touches.delete(e.pointerId))
$('hop').addEventListener('pointerdown', (e) => {
  e.preventDefault()
  action()
})
window.addEventListener('resize', resize)
function leave() {
  keys.clear()
  touches.clear()
  set('best', best)
  pause()
}
window.addEventListener('blur', leave)
window.addEventListener('pagehide', leave)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) leave()
})
resize()
applySound()
resetWorld(21)
fresh()
transition('ready')
loop(performance.now())
