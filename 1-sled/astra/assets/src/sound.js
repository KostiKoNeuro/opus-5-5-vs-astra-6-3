import { clamp, r } from './gfx.js'

// All sound is synthesized in the browser. Two moving bands of noise model
// the wind past the rider and the friction between the tube and the snow.
let ac,
  master,
  noise,
  wind,
  rub,
  enabled = true,
  beat = 0,
  nextBeat = 0
export function unlock() {
  if (!window.AudioContext) return
  if (!ac) {
    ac = new AudioContext()
    master = ac.createGain()
    const lim = ac.createDynamicsCompressor()
    lim.threshold.value = -9
    lim.ratio.value = 6
    master.connect(lim).connect(ac.destination)
    master.gain.value = enabled ? 0.59 : 0
    noise = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate)
    const buf = noise.getChannelData(0)
    for (let i = 0; i < buf.length; i++) buf[i] = r(-1, 1)
    wind = bed('lowpass', 400)
    rub = bed('bandpass', 1800)
  }
  if (ac.state === 'suspended') ac.resume().catch(() => {})
}
export function sound(on) {
  enabled = on
  if (master) master.gain.setTargetAtTime(on ? 0.59 : 0, ac.currentTime, 0.026)
}
function bed(type, hz) {
  let s = ac.createBufferSource(),
    f = ac.createBiquadFilter(),
    g = ac.createGain()
  s.buffer = noise
  s.loop = true
  f.type = type
  f.frequency.value = hz
  f.Q.value = 0.64
  g.gain.value = 0
  s.connect(f).connect(g).connect(master)
  s.start()
  return { f, g }
}
export function ambience(p, ride) {
  if (!ac) return
  const v = ride ? clamp(p.speed / 39) : 0
  const t = ac.currentTime
  if (ride) groove(p)
  wind.g.gain.setTargetAtTime(v * (p.air ? 0.92 : 0.61), t, 0.14)
  wind.f.frequency.setTargetAtTime(218 + v * 558 + 71 * Math.sin(t * 5), t, 0.12)
  rub.g.gain.setTargetAtTime(p.air ? 0 : v * (0.19 + 0.29 * Math.abs(p.lean)), t, 0.06)
  rub.f.frequency.setTargetAtTime(1150 + v * 649 + 451 * Math.sin(t * 12), t, 0.046)
}
// A tiny sixteen-step sequencer. Leave the wind and collisions out in front.
function groove(p) {
  if (!enabled || !ac) return
  const t = ac.currentTime
  if (nextBeat < t - 0.2) nextBeat = t
  const beatLength = 15 / (136 + Math.min(16, p.speed * 0.43))
  while (nextBeat < t + 0.046) {
    const step = beat % 16
    const delay = Math.max(0, nextBeat - t)
    const root = [55, 65.406, 49, 73.416][Math.floor(beat / 16) % 4]
    if (step % 4 === 0) tone(122, 39, 0.316, 0.23, 'sine', delay)
    if (step === 4 || step === 12) {
      crunch(4600, 0.112, 0.15, delay)
      tone(193, 126, 0.081, 0.12, 'triangle', delay)
    }
    if (step % 2 === 0) crunch(10406, step % 4 ? 0.041 : 0.024, 0.06, delay)
    if (step % 4 === 2 || step === 7 || step === 15) {
      tone(root * 2, root * 2, 0.087, 0.214, 'triangle', delay)
      tone(root, root, 0.19, 0.23, 'sine', delay)
    }
    if ((p.boost || p.air) && step % 2 === 1) {
      const f = root * [8, 12, 16, 12, 8, 12, 14.25, 12][(step - 1) / 2]
      tone(f, f, 0.067, 0.19, 'triangle', delay)
    }
    nextBeat += beatLength
    beat++
  }
}
function tone(f0, f1, amp, len, type = 'sine', delay = 0) {
  if (!ac || !enabled) return
  let s = ac.createOscillator(),
    g = ac.createGain(),
    t = ac.currentTime + delay
  s.type = type
  s.frequency.setValueAtTime(f0, t)
  s.frequency.exponentialRampToValueAtTime(f1, t + len)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(amp, t + 0.007)
  g.gain.exponentialRampToValueAtTime(0.0001, t + len)
  s.connect(g).connect(master)
  s.start(t)
  s.stop(t + len + 0.01)
}
function crunch(hz, amp, duration, delay = 0) {
  if (!ac || !enabled) return
  let s = ac.createBufferSource(),
    f = ac.createBiquadFilter(),
    g = ac.createGain(),
    t = ac.currentTime + delay
  s.buffer = noise
  f.type = 'lowpass'
  f.frequency.value = hz
  g.gain.setValueAtTime(amp, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  s.connect(f).connect(g).connect(master)
  s.start(t, r(0, 1))
  s.stop(t + duration)
}
function notes(notes, step, length, volume, shape = 'triangle') {
  notes.forEach((f, i) => tone(f, f, volume, length, shape, step * i))
}
export function fx(type, value) {
  if (!ac || !enabled) return
  switch (type) {
    case 'start':
      nextBeat = ac.currentTime + 0.41
      beat = 0
      notes([392, 523.25, 659.25, 784, 1046.5], 0.061, 0.36, 0.28)
      tone(61, 134, 0.45, 0.43)
      crunch(1530, 0.38, 0.6)
      break
    case 'ramp':
      tone(265, 1195, 0.4, 0.54, 'triangle')
      tone(387, 1306, 0.2, 0.54, 'sine', 0.058)
      crunch(1297, 0.61, 0.67)
      break
    case 'hop':
      tone(203, 678, 0.37, 0.24, 'triangle')
      crunch(1777, 0.24, 0.34)
      break
    case 'land':
      tone(116, 35, 0.67, 0.29)
      crunch(2592, 0.58, 0.44)
      if (value) notes([784, 988, 1318], 0.07, 0.33, 0.23)
      break
    case 'pass':
      notes([1046, 1568], 0.058, 0.23, 0.14)
      break
    case 'badge':
      notes([523, 784, 1046, 1568], 0.08, 0.35, 0.19)
      break
    case 'hit':
      crunch(2536, 1, 0.44)
      tone(189, 39, 0.95, 0.323)
      tone(745, 176, 0.65, 0.44, 'triangle')
      if (value === 'tree') {
        tone(344, 231, 0.39, 0.2, 'square')
        tone(233, 106, 0.48, 0.35, 'triangle', 0.07)
      } else if (value === 'skier') notes([247, 220, 185], 0.12, 0.38, 0.16, 'square')
      else for (let i = 0; i < 7; i++) tone(r(310, 710), 140, 0.27, 0.22, 'sine', 0.073 * i)
      // A quick upward squeal, then a falling whistle.
      tone(590, 1250, 0.19, 0.32, 'sine', 0.14)
      tone(1183, 137, 0.28, 1.18, 'sine', 0.38)
      break
    case 'bounce':
      tone(170, 53, 0.63, 0.22)
      tone(r(368, 515), 119, 0.34, 0.26, 'triangle')
      crunch(1968, 0.39, 0.27)
      break
    case 'finish':
      for (let i = 0; i < 3; i++) tone(1320 + 180 * i, 2060, 0.048, 0.147, 'sine', 0.53 + i * 0.147)
      if (value) notes([523, 659, 784, 1046, 784, 1046, 1318], 0.091, 0.49, 0.23)
      else notes([330, 293, 220, 164], 0.126, 0.46, 0.18)
      break
    case 'button':
      tone(566, 823, 0.27, 0.13, 'triangle')
      break
  }
}
