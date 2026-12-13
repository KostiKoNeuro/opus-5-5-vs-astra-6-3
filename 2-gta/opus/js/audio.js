// ===== AUDIO: everything is synthesized live with WebAudio (no sample files) =====
const AUD = {
  ctx: null, master: null, sfx: null, musicBus: null, noiseBuf: null, muted: false,
  engine: null, siren: null, heli: null, screech: null, rain: null,
  station: 0, stationNames: ['RADIO OFF', '104.7 NIGHT DRIVE — synthwave', '88.1 BAYSIDE LO-FI', '99.9 SABLE TALK — call-in radio'],
  musicOn: false, nextNote: 0, step: 0, voices: true, talkTimer: 0,
};

AUD.init = function () {
  if (AUD.ctx) return;
  const ctx = AUD.ctx = new (window.AudioContext || window.webkitAudioContext)();
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14; comp.ratio.value = 4;
  comp.connect(ctx.destination);
  AUD.master = ctx.createGain(); AUD.master.gain.value = 0.8; AUD.master.connect(comp);
  AUD.sfx = ctx.createGain(); AUD.sfx.gain.value = 0.9; AUD.sfx.connect(AUD.master);
  AUD.musicBus = ctx.createGain(); AUD.musicBus.gain.value = 0.0; AUD.musicBus.connect(AUD.master);
  // music delay for space
  AUD.delay = ctx.createDelay(1); AUD.delay.delayTime.value = 0.36;
  const fb = ctx.createGain(); fb.gain.value = 0.32;
  AUD.delay.connect(fb); fb.connect(AUD.delay); AUD.delay.connect(AUD.musicBus);
  // noise buffer
  const len = ctx.sampleRate * 2; const b = ctx.createBuffer(1, len, ctx.sampleRate); const d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  AUD.noiseBuf = b;
  // engine
  const eg = ctx.createGain(); eg.gain.value = 0;
  const ef = ctx.createBiquadFilter(); ef.type = 'lowpass'; ef.frequency.value = 600; ef.Q.value = 4;
  const o1 = ctx.createOscillator(); o1.type = 'sawtooth'; o1.frequency.value = 50;
  const o2 = ctx.createOscillator(); o2.type = 'square'; o2.frequency.value = 25;
  const g2 = ctx.createGain(); g2.gain.value = 0.5;
  o1.connect(ef); o2.connect(g2); g2.connect(ef); ef.connect(eg); eg.connect(AUD.sfx);
  o1.start(); o2.start();
  AUD.engine = { g: eg, f: ef, o1, o2 };
  // siren
  const sg = ctx.createGain(); sg.gain.value = 0;
  const so = ctx.createOscillator(); so.type = 'square'; so.frequency.value = 800;
  const sf = ctx.createBiquadFilter(); sf.type = 'lowpass'; sf.frequency.value = 2200;
  so.connect(sf); sf.connect(sg); sg.connect(AUD.sfx); so.start();
  AUD.siren = { g: sg, o: so };
  // tire screech
  AUD.screech = AUD.loopNoise('bandpass', 1400, 6, 0);
  // helicopter
  AUD.heli = AUD.loopNoise('lowpass', 300, 1, 0);
  const lfo = ctx.createOscillator(); lfo.frequency.value = 13; const lg = ctx.createGain(); lg.gain.value = 0;
  lfo.connect(lg); lg.connect(AUD.heli.g.gain); lfo.start(); AUD.heli.lfoGain = lg;
  // rain
  AUD.rain = AUD.loopNoise('highpass', 2500, 0.5, 0);
};

AUD.loopNoise = function (type, freq, q, vol) {
  const ctx = AUD.ctx; const src = ctx.createBufferSource(); src.buffer = AUD.noiseBuf; src.loop = true;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(AUD.sfx); src.start();
  return { src, f, g };
};

AUD.noise = function (dur, type, freq, vol, q = 1, decay = true, t0 = 0) {
  if (!AUD.ctx) return;
  const ctx = AUD.ctx, t = ctx.currentTime + t0;
  const src = ctx.createBufferSource(); src.buffer = AUD.noiseBuf;
  src.playbackRate.value = 0.8 + Math.random() * 0.4;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); g.gain.setValueAtTime(vol, t);
  if (decay) g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(f); f.connect(g); g.connect(AUD.sfx);
  src.start(t, Math.random()); src.stop(t + dur + 0.05);
  return f;
};

AUD.tone = function (freq, dur, type = 'sine', vol = 0.2, t0 = 0, slideTo = 0, dest) {
  if (!AUD.ctx) return;
  const ctx = AUD.ctx, t = ctx.currentTime + t0;
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(dest || AUD.sfx); o.start(t); o.stop(t + dur + 0.05);
};

// distance attenuation helper
AUD.att = function (pos) {
  if (!pos || !window.camera) return 1;
  const d = camera.position.distanceTo(pos);
  return Math.max(0, Math.min(1, 1.4 - d / 90));
};

AUD.shot = function (pos) { const a = AUD.att(pos); if (a <= 0) return; AUD.noise(0.18, 'highpass', 900, 0.55 * a); AUD.tone(160, 0.12, 'square', 0.15 * a, 0, 50); };
AUD.crash = function (strength, pos) {
  const a = AUD.att(pos) * Math.min(1, strength); if (a <= 0.02) return;
  AUD.noise(0.35, 'lowpass', 900, 0.7 * a); AUD.noise(0.15, 'bandpass', 3000, 0.35 * a, 2);
  AUD.tone(90, 0.25, 'triangle', 0.4 * a, 0, 40);
};
AUD.explosion = function (pos) {
  const a = Math.max(0.25, AUD.att(pos));
  AUD.noise(2.2, 'lowpass', 500, 1.0 * a); AUD.noise(0.6, 'lowpass', 2500, 0.6 * a);
  AUD.tone(70, 1.4, 'sine', 0.9 * a, 0, 25);
};
AUD.splash = function () { AUD.noise(1.4, 'bandpass', 700, 0.8, 0.7); AUD.noise(0.8, 'highpass', 3000, 0.25); };
AUD.horn = function () { AUD.tone(392, 0.35, 'square', 0.12); AUD.tone(494, 0.35, 'square', 0.12); };
AUD.beep = function (hi) { AUD.tone(hi ? 1760 : 1200, 0.09, 'square', 0.12); };
AUD.pickup = function () { [660, 880, 1320].forEach((f, i) => AUD.tone(f, 0.18, 'triangle', 0.2, i * 0.07)); };
AUD.punch = function () { AUD.noise(0.12, 'lowpass', 600, 0.6); };
AUD.thunder = function () { AUD.noise(3.5, 'lowpass', 180, 1.0); AUD.noise(1.2, 'lowpass', 900, 0.4, 1, true, 0.1); };
AUD.alarm = function () {
  for (let i = 0; i < 8; i++) AUD.tone(i % 2 ? 900 : 700, 0.2, 'square', 0.12, i * 0.22);
};
AUD.phone = function () {
  for (let r = 0; r < 2; r++) for (let i = 0; i < 10; i++) AUD.tone(i % 2 ? 1300 : 1050, 0.05, 'square', 0.08, r * 0.9 + i * 0.05);
};
AUD.jingle = function () {
  const n = [523, 659, 784, 1047, 784, 1047, 1319];
  n.forEach((f, i) => { AUD.tone(f, 0.5, 'sawtooth', 0.12, i * 0.14); AUD.tone(f / 2, 0.5, 'triangle', 0.15, i * 0.14); });
  [523, 659, 784].forEach(f => AUD.tone(f, 2.2, 'triangle', 0.12, 1.0));
};
AUD.wasted = function () { AUD.tone(220, 2.5, 'sawtooth', 0.15, 0, 55); AUD.noise(2.5, 'lowpass', 300, 0.4); };
AUD.whoosh = function () { AUD.noise(0.8, 'bandpass', 500, 0.5, 0.8); };

AUD.update = function (dt, st) {
  if (!AUD.ctx) return;
  const t = AUD.ctx.currentTime;
  // engine
  const e = AUD.engine;
  if (st.inCar) {
    const spd = Math.abs(st.speed);
    const gears = [0, 9, 17, 26, 36, 48, 70];
    let gi = 0; while (gi < gears.length - 2 && spd > gears[gi + 1]) gi++;
    const rpm = Math.min(1, (spd - gears[gi]) / (gears[gi + 1] - gears[gi]));
    const base = 38 + rpm * 95 + gi * 6 + Math.abs(st.throttle) * 10;
    e.o1.frequency.setTargetAtTime(base, t, 0.05);
    e.o2.frequency.setTargetAtTime(base / 2, t, 0.05);
    e.f.frequency.setTargetAtTime(400 + Math.abs(st.throttle) * 1400 + rpm * 500, t, 0.05);
    e.g.gain.setTargetAtTime(0.06 + 0.10 * Math.abs(st.throttle) + (st.nitro ? 0.08 : 0), t, 0.08);
  } else e.g.gain.setTargetAtTime(0, t, 0.1);
  AUD.screech.g.gain.setTargetAtTime(st.inCar ? Math.min(0.35, st.slip * 0.03) : 0, t, 0.05);
  // siren
  const sv = st.sirenDist < 200 ? Math.max(0, 1 - st.sirenDist / 160) * 0.09 : 0;
  AUD.siren.g.gain.setTargetAtTime(sv, t, 0.1);
  const ph = (t % 4) / 4; const wail = ph < 0.5 ? ph * 2 : 2 - ph * 2;
  const yelp = Math.sin(t * Math.PI * 6) * 0.5 + 0.5;
  AUD.siren.o.frequency.setTargetAtTime(st.wanted >= 3 ? 750 + yelp * 600 : 650 + wail * 650, t, 0.02);
  // heli
  const hv = st.heliDist < 300 ? Math.max(0, 1 - st.heliDist / 220) * 0.35 : 0;
  AUD.heli.g.gain.setTargetAtTime(hv, t, 0.2); AUD.heli.lfoGain.gain.setTargetAtTime(hv * 0.9, t, 0.2);
  AUD.rain.g.gain.setTargetAtTime(st.rain * 0.12, t, 0.5);
  // music
  const want = st.inCar && AUD.station > 0 && AUD.station < 3 && !AUD.muted;
  AUD.musicBus.gain.setTargetAtTime(want ? (st.ducking ? 0.12 : 0.38) : 0, t, 0.3);
  if (want) AUD.scheduleMusic();
  else AUD.nextNote = 0;
  // talk radio
  if (st.inCar && AUD.station === 3 && !st.ducking) {
    AUD.talkTimer -= dt;
    if (AUD.talkTimer <= 0 && !speechSynthesis.speaking) { AUD.talkTimer = 1.5; AUD.talk(); }
  }
};

// ---------- procedural radio ----------
const NOTE = n => 440 * Math.pow(2, (n - 69) / 12);
AUD.scheduleMusic = function () {
  const ctx = AUD.ctx;
  const synth = AUD.station === 1;
  const bpm = synth ? 104 : 78;
  const s16 = 60 / bpm / 4;
  if (AUD.nextNote < ctx.currentTime) AUD.nextNote = ctx.currentTime + 0.05;
  while (AUD.nextNote < ctx.currentTime + 0.25) {
    AUD.playStep(AUD.step, AUD.nextNote, synth, s16);
    let swing = (!synth && AUD.step % 2 === 0) ? s16 * 0.18 : (!synth ? -s16 * 0.18 : 0);
    AUD.nextNote += s16 + swing;
    AUD.step = (AUD.step + 1) % 256;
  }
};
AUD.mtone = function (freq, t, dur, type, vol, cutoff, toDelay) {
  const ctx = AUD.ctx;
  const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff; f.Q.value = 2;
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(f); f.connect(g); g.connect(AUD.musicBus); if (toDelay) g.connect(AUD.delay);
  o.start(t); o.stop(t + dur + 0.05);
};
AUD.drum = function (kind, t, vol) {
  const ctx = AUD.ctx;
  if (kind === 'k') {
    const o = ctx.createOscillator(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.15);
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    o.connect(g); g.connect(AUD.musicBus); o.start(t); o.stop(t + 0.35);
  } else {
    const src = ctx.createBufferSource(); src.buffer = AUD.noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = kind === 'h' ? 'highpass' : 'bandpass'; f.frequency.value = kind === 'h' ? 7000 : 1800;
    const g = ctx.createGain(); const d = kind === 'h' ? 0.05 : 0.22;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    src.connect(f); f.connect(g); g.connect(AUD.musicBus); if (kind === 's') g.connect(AUD.delay);
    src.start(t, Math.random()); src.stop(t + d + 0.05);
  }
};
AUD.playStep = function (step, t, synth, s16) {
  const bar = Math.floor(step / 16) % 4, s = step % 16;
  if (synth) {
    // Am - F - C - G
    const roots = [57, 53, 48, 55]; const chords = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];
    const r = roots[bar], ch = chords[bar];
    if (s % 4 === 0) AUD.drum('k', t, 0.9);
    if (s === 4 || s === 12) AUD.drum('s', t, 0.5);
    if (s % 2 === 1) AUD.drum('h', t, 0.15);
    if (s % 2 === 0) AUD.mtone(NOTE(r - 24 + (s % 4 === 2 ? 12 : 0)), t, s16 * 1.8, 'sawtooth', 0.22, 500, false);
    const arp = [0, 1, 2, 1, 0, 2, 1, 2];
    AUD.mtone(NOTE(ch[arp[s % 8]] + 12), t, s16 * 1.4, 'square', 0.05, 2600, true);
    if (s === 0) ch.forEach(n => AUD.mtone(NOTE(n), t, s16 * 15, 'sawtooth', 0.035, 1200, true));
    if (step % 64 === 32 && s === 0) AUD.mtone(NOTE(76), t, s16 * 8, 'triangle', 0.08, 3000, true);
  } else {
    // Dm7 - G7 - Cmaj7 - Am7 (lo-fi)
    const chords = [[50, 53, 57, 60], [55, 59, 62, 65], [48, 52, 55, 59], [45, 48, 52, 55]];
    const ch = chords[bar];
    if (s === 0 || s === 10) AUD.drum('k', t, 0.7);
    if (s === 4 || s === 12) AUD.drum('s', t, 0.35);
    if (s % 2 === 0) AUD.drum('h', t, 0.08);
    if (s === 0 || s === 8) ch.forEach((n, i) => AUD.mtone(NOTE(n + 12), t + i * 0.012, s16 * 7, 'triangle', 0.06, 1400, true));
    if (s === 0 || s === 6 || s === 10) AUD.mtone(NOTE(ch[0] - 12), t, s16 * 3, 'sine', 0.3, 400, false);
    if (s === 14 && Math.random() < 0.6) AUD.mtone(NOTE(ch[1 + Math.floor(Math.random() * 3)] + 24), t, s16 * 3, 'sine', 0.05, 3000, true);
    if (Math.random() < 0.3) AUD.drum('h', t + 0.01, 0.02); // vinyl crackle
  }
};

const TALK_LINES = [
  "You're listening to Sable Talk, ninety nine point nine. Caller, you're on the air.",
  "Hi, long time listener. Why does every car in this city have the keys in it?",
  "Great question. Next caller.",
  "This message is brought to you by Councilman Vance. Vance: he cares. Mostly about Vance.",
  "Traffic update: the old pier is closed. Again. Somebody keeps jumping cars off it.",
  "Lucky Dragon Casino. Where the house always wins, and the house is owned by your councilman.",
  "Weather tonight: clear skies, with a ninety percent chance of a police chase.",
  "Are you tired of being chased by the police? Try driving slower. Sable P D: we're right behind you.",
  "Mama Lotus's noodle bar on the docks. Ask for the special. Don't ask what's in it.",
  "Caller says he saw a golden supercar doing two hundred down Harbor Avenue. Sure, buddy.",
  "And now, a word from our sponsor: Pico compact cars. Small. Cheap. Easy to steal.",
];
AUD.talkIdx = 0;
AUD.talk = function () {
  if (!window.speechSynthesis) return;
  const u = new SpeechSynthesisUtterance(TALK_LINES[AUD.talkIdx++ % TALK_LINES.length]);
  u.rate = 1.05; u.pitch = AUD.talkIdx % 2 ? 0.9 : 1.2; u.volume = 0.8;
  speechSynthesis.speak(u);
};
AUD.nextStation = function () {
  AUD.station = (AUD.station + 1) % 4;
  if (window.speechSynthesis && AUD.station !== 3 && !AUD.dialogSpeaking) speechSynthesis.cancel();
  AUD.talkTimer = 0.5;
  return AUD.stationNames[AUD.station];
};

// character voices via the browser's speech synthesizer (free, local)
AUD.say = function (who, text) {
  if (!AUD.voices || !window.speechSynthesis || AUD.muted) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const vs = speechSynthesis.getVoices().filter(v => /en/i.test(v.lang));
  const prof = { LOTUS: [1.25, 0.95, /zira|female|hazel|susan|samantha/i], HALE: [0.85, 1.05, /female|zira|hazel|aria|jenny/i], ROOK: [0.9, 1.0, /david|male|mark|guy/i], VANCE: [0.6, 0.95, /david|mark|george|male/i], '???': [0.5, 0.9, /david|male/i], DJ: [1, 1.05, /./] }[who] || [1, 1, /./];
  const v = vs.find(v => prof[2].test(v.name)) || vs[0];
  if (v) u.voice = v;
  u.pitch = prof[0]; u.rate = prof[1]; u.volume = 1;
  AUD.dialogSpeaking = true; u.onend = () => AUD.dialogSpeaking = false;
  speechSynthesis.speak(u);
};
