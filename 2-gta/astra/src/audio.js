import { abs, min, max, clamp, sin, TAU } from './core.js';
let A,
  master,
  score,
  fx,
  noise,
  engine,
  engineGain,
  osc2,
  osc3,
  filter,
  siren,
  sGain,
  tires,
  rush,
  throb,
  echo,
  low;
let next = 0,
  beat = 0,
  on = true,
  music = true,
  paused = false;
const note = (v) => 440 * 2 ** ((v - 69) / 12);
function gain(parent, v) {
  let n = A.createGain();
  n.gain.value = v;
  n.connect(parent);
  return n;
}
function osc(parent, type, f = 200) {
  let n = A.createOscillator();
  n.type = type;
  n.frequency.value = f;
  n.connect(parent);
  n.start();
  return n;
}
function filt(parent, type, f, q = 0.6) {
  let n = A.createBiquadFilter();
  n.type = type;
  n.frequency.value = f;
  n.Q.value = q;
  n.connect(parent);
  return n;
}
function hiss(parent, f, q) {
  let g = gain(parent, 0),
    n = A.createBufferSource();
  n.buffer = noise;
  n.loop = true;
  n.connect(filt(g, 'bandpass', f, q));
  n.start();
  return g;
}
function set(node, v, s = 0.048) {
  node.setTargetAtTime(v, A.currentTime, s);
}
export function unlock() {
  if (A) {
    if (A.state === 'suspended') A.resume();
    return;
  }
  try {
    A = new AudioContext();
    let comp = A.createDynamicsCompressor();
    comp.connect(A.destination);
    master = gain(comp, 0.54);
    fx = gain(master, 0.77);
    score = gain(master, 0.44);
    noise = A.createBuffer(1, A.sampleRate * 2, A.sampleRate);
    let d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    let del = A.createDelay();
    del.delayTime.value = 0.336;
    echo = gain(del, 0.256);
    del.connect(score);
    del.connect(echo);
    engineGain = gain(fx, 0);
    filter = filt(engineGain, 'lowpass', 280, 1.7);
    engine = osc(filter, 'sawtooth', 50);
    osc2 = osc(gain(filter, 0.45), 'sawtooth', 65);
    osc3 = osc(gain(engineGain, 0.34), 'triangle', 50);
    sGain = gain(fx, 0);
    siren = osc(sGain, 'sine', 674);
    tires = hiss(fx, 2600, 3.7);
    rush = hiss(fx, 650, 0.54);
    throb = hiss(fx, 87, 2);
    low = hiss(fx, 530, 0.4);
    low.gain.value = 0.028;
    next = A.currentTime + 0.11;
    pauseSound(paused);
  } catch (e) {
    A = null;
  }
}
export function pauseSound(v) {
  paused = v;
  if (!A) return;
  set(master.gain, paused || !on ? 0 : 0.54);
  set(score.gain, music ? 0.49 : 0);
}
export function toggleMusic() {
  music = !music;
  pauseSound(paused);
  return music;
}
export function toggleAudio() {
  on = !on;
  pauseSound(paused);
  return on;
}
function play(type, f, to, len, v, t = A.currentTime, parent = fx, attack = 0.008, wet = 0, cut = 0) {
  let g = gain(parent, 0);
  if (wet) g.connect(gain(echo, wet));
  let n = type === 'noise' ? A.createBufferSource() : A.createOscillator();
  if (type === 'noise') {
    n.buffer = noise;
    n.loop = true;
    n.connect(filt(g, 'bandpass', f, to));
  } else {
    n.type = type;
    n.frequency.setValueAtTime(f, t);
    n.frequency.exponentialRampToValueAtTime(max(1, to), t + len);
    n.connect(cut ? filt(g, 'lowpass', cut) : g);
  }
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  n.start(t);
  n.stop(t + len + 0.04);
}
export function sound(k, intensity = 1) {
  if (!A) return;
  let t = A.currentTime;
  if (k === 'door') {
    play('noise', 550, 1, 0.14, 0.54);
    play('sine', 152, 41, 0.27, 0.79);
    play('square', 69, 174, 0.51, 0.087, t + 0.11, fx, 0.13, 0, 520);
  }
  if (k === 'exit') {
    play('noise', 850, 0.5, 0.11, 0.3);
    play('sine', 142, 38, 0.14, 0.62);
  }
  if (k === 'step') play('noise', 458, 1.2, 0.12, 0.206);
  if (k === 'jump') play('noise', 551, 0.77, 0.23, 0.28);
  if (k === 'boost') {
    play('noise', 830, 0.76, 1.24, 0.64, t, fx, 0.067);
    play('triangle', 126, 964, 0.5, 0.122, t, fx, 0.068, 0.23);
  }
  if (k === 'horn')
    for (let f of [349, 442]) play('sawtooth', f, f - 0.6, 0.56, 0.154, t, fx, 0.018, 0.25, 810);
  if (k === 'hit' || k === 'boom') {
    play('noise', k === 'boom' ? 258 : 420, 0.62, k === 'boom' ? 1.64 : 0.57, intensity * 0.97);
    play('sine', 121, 24, 0.56, 0.95 * intensity);
    play('noise', 2400, 0.82, 0.227, intensity * 0.71);
    for (let i = 0; i < 11; i++)
      play('sine', 1323 + i * 281, 781 + i * 243, 0.13, 0.064 * intensity, t + i * 0.028);
  }
  if (k === 'radio') {
    play('noise', 1903, 0.68, 0.33, 0.32);
    play('sine', 879, 882, 0.197, 0.21, t + 0.06);
    play('sine', 1174, 1173, 0.18, 0.21, t + 0.155);
  }
  if (k === 'heat') {
    play('sawtooth', 443, 220, 0.42, 0.12, t, fx, 0.05, 0.25, 852);
    play('sine', 110, 55, 0.52, 0.58);
  }
  if (k === 'bust') {
    play('triangle', 173, 35, 2, 0.52);
    play('noise', 520, 1, 1.1, 0.54);
  }
  if (k === 'score' || k === 'win') {
    for (let [i, f] of (k === 'win' ? [50, 57, 62, 66, 69, 73, 74, 81, 86] : [61, 68, 73]).entries())
      play('triangle', note(f), note(f), 0.86, 0.38, t + 0.095 * i, fx, 0.015, 0.52);
  }
}
function track(s) {
  let t = A.currentTime;
  if (next < t - 0.25) next = t + 0.03;
  while (next < t + 0.18) {
    let T = next,
      k = beat % 16,
      b = (beat >> 4) % 8,
      root = [38, 38, 34, 34, 41, 41, 36, 36][b],
      hot = s.heat >= 2,
      pace = 60 / (s.stage === 5 ? 121 : hot ? 119 : 106) / 4;
    let add = (ty, f, len, v, cut = 0, w = 0.0, att = 0.009) =>
      play(ty, note(f), note(f), len, v, T, score, att, w, cut);
    if (!(k % 4)) {
      play('sine', 153, 37, 0.235, 0.91, T, score);
      play('noise', 3600, 0.8, 0.044, 0.18, T, score);
    }
    if (k === 4 || k === 12) {
      play('noise', 1810, 0.74, 0.27, 0.56, T, score, 0.004, 0.225);
      play('sine', 198, 132, 0.144, 0.3, T, score);
    }
    if (k % 2 || hot)
      play('noise', 7710, 1.12, k % 4 === 2 ? 0.16 : 0.058, k % 4 === 2 ? 0.24 : 0.124, T, score);
    if (k % 2 === 0 || k === 7 || k === 11) {
      let f = root + (k % 8 === 2 || k === 11 ? 12 : 0);
      add('sawtooth', f, 0.218, 0.31, 455);
      add('sine', f, 0.262, 0.43);
    }
    if (k === 0 || k === 10) {
      for (let f of [root + 12, root + (b < 2 ? 15 : 16), root + 19, root + 26]) {
        add('sawtooth', f, pace * 13, 0.078, 1280, 0.18, 0.185);
        add('triangle', f + 0.13, pace * 11, 0.053, 0, 0.09, 0.15);
      }
    }
    if ((hot || b % 2 === 1 || s.stage === 5) && k % 2 === 1) {
      let f = root + [24, 31, 36, 38, 36, 31, b < 2 ? 27 : 28, 31][k >> 1];
      add('triangle', f, 0.284, 0.22, 0, 0.84);
    }
    if (k === 0 || k === 6 || k === 12) {
      let f = [
        [69, 72, 69],
        [65, 64, 62],
        [65, 69, 65],
        [64, 65, 60],
        [72, 76, 77],
        [81, 76, 72],
        [67, 69, 72],
        [74, 72, 64],
      ][b][k / 6];
      add('sawtooth', f, pace * 6, 0.087, 1710, 0.59, 0.04);
      add('triangle', f + 0.08, pace * 6, 0.102, 0, 0.47, 0.044);
    }
    beat++;
    next += pace;
  }
}
export function audioTick(s) {
  if (!A || paused) return;
  if (s.dead) {
    for (let bus of [engineGain, sGain, tires, rush, throb]) set(bus.gain, 0, 0.32);
    return;
  }
  track(s);
  set(
    low.gain,
    0.014 + 0.048 * clamp((s.focus.x + 27) / 42, 0, 1) * (0.65 + 0.35 * sin(A.currentTime * 0.83)),
  );
  let c = s.car,
    v = c ? abs(c.v) : 0,
    f = 42 + v * 1.74 + (v % 10) * 6 + (s.accel ? 19 : 0),
    t = A.currentTime;
  set(engine.frequency, f);
  set(osc2.frequency, f * 1.51);
  set(osc3.frequency, f * 0.51);
  set(engineGain.gain, c ? 0.131 + (s.accel ? 0.092 : 0) : 0);
  set(filter.frequency, 180 + v * 13 + (s.boost ? 518 : 0));
  let k = s.closest || 200;
  set(sGain.gain, c?.siren ? 0.111 : s.heat ? max(0, 0.126 - k * 0.0017) : 0);
  set(siren.frequency, 737 + sin(t * (s.heat > 2 ? 5.24 : 3.55)) * 276, 0.018);
  set(tires.gain, s.drift ? 0.25 : 0);
  set(rush.gain, v * 0.0036 + 0.11 * s.boost);
  set(throb.gain, s.heat >= 3 ? (1 + sin(t * 69)) * 0.18 : 0, 0.012);
}
