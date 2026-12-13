import { $, initRenderer, U, render, clamp } from './core.js';
import { buildCity, cull, cityTick } from './city.js';
import {
  game as s,
  keys,
  setup,
  tick,
  look,
  setCamera,
  tip,
  enterExit,
  recover,
  horn,
  jump,
  retry,
} from './sim.js';
import { hud, pauseUI } from './hud.js';
import { initEffects, tickEffects } from './fx.js';
import { audioTick, unlock, pauseSound, toggleMusic, toggleAudio } from './audio.js';
const game = $('game');
function release() {
  for (let k in keys) keys[k] = false;
  s.rear = false;
}
function pause() {
  if (s.dead || s.finished) return;
  s.paused = !s.paused;
  release();
  pauseUI();
  pauseSound(s.paused);
}
function next() {
  release();
  if (s.dead) retry();
  else if (s.finished) {
    s.finished = false;
    s.celebrate = 0;
    s.message = null;
    Object.assign(s.car, { v: 0, vx: 0, vz: 0, hp: 100, a: -Math.PI / 2 });
    s.yaw = -Math.PI / 2;
    s.fuel = 1;
    tip('Bridge restored  /  Free ride', 3);
  }
}
function input(k, v) {
  if (!v) {
    keys[k] = false;
    if (k === 'KeyC') s.rear = false;
    return;
  }
  unlock();
  if (k === 'Escape' || k === 'KeyM' || k === 'KeyP') {
    pause();
    return;
  }
  if (k === 'Enter' && (s.paused || s.dead || s.finished)) {
    if (s.paused) pause();
    else if ((s.dead && s.arrest > 0.72) || (s.finished && s.celebrate < 10.56)) next();
    return;
  }
  if (s.dead || s.paused || s.finished || keys[k]) return;
  if (!/^(Arrow\w+|Shift\w+|Key[WASDEHRFC]|Space|Enter)$/.test(k)) return;
  s.started = true;
  keys[k] = true;
  if (k === 'KeyE' || k === 'KeyF') enterExit();
  if (k === 'Space') jump();
  if (k === 'KeyR') recover();
  if (k === 'KeyH') horn();
  if (k === 'KeyC') s.rear = true;
}
function bind() {
  window.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    input(e.code, true);
  });
  window.addEventListener('keyup', (e) => input(e.code, false));
  window.addEventListener('blur', () => {
    release();
    if (s.started && !s.paused && !s.finished && !s.dead) pause();
  });
  let drag;
  game.onpointerdown = (e) => {
    unlock();
    s.started = true;
    game.setPointerCapture(e.pointerId);
    drag = [e.clientX, e.clientY, e.pointerId];
  };
  game.onpointermove = (e) => {
    if (drag && e.pointerId === drag[2]) {
      look(e.clientX - drag[0], e.clientY - drag[1]);
      drag = [e.clientX, e.clientY, e.pointerId];
    }
  };
  game.oncontextmenu = (e) => e.preventDefault();
  game.onlostpointercapture = () => (drag = null);
  $('prompt').onclick = () => {
    input('KeyE', true);
    input('KeyE', false);
  };
  for (let b of document.querySelectorAll('#touch button')) {
    b.onpointerdown = (e) => {
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      b.classList.add('pressed');
      input(b.dataset.key, true);
    };
    b.onlostpointercapture = () => {
      b.classList.remove('pressed');
      input(b.dataset.key, false);
    };
  }
  for (let el of ['menu', 'mapBox', 'resume'])
    $(el).onclick = (e) => {
      unlock();
      pause();
      e.currentTarget.blur();
    };
  $('music').onclick = (e) => {
    e.target.textContent = 'Music ' + (toggleMusic() ? 'on' : 'off');
    e.target.blur();
  };
  $('sound').onclick = (e) => {
    e.target.textContent = 'Sound ' + (toggleAudio() ? 'on' : 'off');
    e.target.blur();
  };
  $('primary').onclick = next;
  for (let b of document.querySelectorAll('.replay')) b.onclick = () => location.reload();
}
let previous,
  step = 1 / 90;
function frame(now) {
  let elapsed = previous ? clamp((now - previous) * 0.001, 0.0001, 0.082) : 0.016;
  previous = now;
  if (!s.paused) {
    let dt = elapsed * (s.slow > 0 ? (s.car?.air ? 0.39 : 0.51) : 1);
    let n = Math.ceil(dt / step);
    for (let i = 0; i < n; i++) tick(dt / n);
    setCamera(dt);
    tickEffects(s, dt);
    cityTick(s.time, s.stage);
    U.uTime.value = s.time;
    U.uNight.value = s.night;
    U.uFlash.value = s.flash;
    cull(s.focus.x, s.focus.z, s.night);
    render(s.focus.x, s.focus.z);
    hud();
    audioTick(s);
  }
  requestAnimationFrame(frame);
}
async function init() {
  await Promise.all([...document.fonts].map((f) => f.load().catch(() => {})));
  initRenderer();
  buildCity();
  initEffects();
  setup();
  bind();
  frame(performance.now());
  $('loader').style.display = 'none';
}
init().catch((e) => {
  console.error(e);
  $('loadText').textContent = 'Unable to start. Enable WebGL 2 and reload.';
});
