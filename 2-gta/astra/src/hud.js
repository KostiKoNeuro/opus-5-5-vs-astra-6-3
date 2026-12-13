import {
  $,
  V,
  camera,
  PI,
  TAU,
  sin,
  cos,
  max,
  min,
  floor,
  round,
  atan2,
  clamp,
  dist,
  wrap,
  canvas,
} from './core.js';
import { xs, zs, walls, parks, location as area } from './city.js';
import { game as s, steps } from './sim.js';
const ctx = $('radar').getContext('2d'),
  big = $('map').getContext('2d');
const star =
  '<svg viewBox="0 0 32 32"><path d="M16 2L20.1 11.1L30.5 12.36L22.6 19.34L25.07 29.45L16 24.08L6.93 29.45L9.4 19.34L1.5 12.36L11.9 11.1Z"/></svg>';
$('stars').innerHTML = star.repeat(5);
$('segments').innerHTML = '<i></i>'.repeat(5);
const display = (e, on, v = 'block') => {
  let val = on ? v : 'none';
  if (e.style.display !== val) e.style.display = val;
};
const show = (id, on, v) => display($(id), on, v),
  text = (e, t) => {
    if (e.textContent !== t) e.textContent = t;
  },
  put = (id, t) => text($(id), t);
let last = -1;
function turnHint() {
  let [p, a, b] = s.path;
  if (!s.car || !b || s.rear || s.car.air || s.dead || s.finished) {
    show('turn', false);
    return;
  }
  let d = dist(p, a),
    k = dist(a, b);
  let cross = ((a.x - p.x) * (b.z - a.z) - (a.z - p.z) * (b.x - a.x)) / (d * k || 1);
  let front = sin(s.yaw) * (a.x - p.x) - cos(s.yaw) * (a.z - p.z);
  let visible = d < 74 && k > 11 && d > 5.4 && Math.abs(cross) > 0.67 && front > d * 0.58;
  show('turn', visible, 'flex');
  if (visible) {
    $('turn').classList.toggle('left', cross < 0);
    text($('turn').lastElementChild, round(d) + ' m');
  }
}
function map(c, large = false) {
  const p = s.focus,
    ang = large ? 0 : s.yaw + (s.rear ? PI : 0),
    w = large ? 840 : 420,
    r = w / 2,
    k = large ? 1.23 : s.car ? 1.66 : 2.97;
  let x = large ? -78 : p.x,
    z = large ? 0 : p.z;
  c.clearRect(0, 0, w, w);
  c.save();
  c.translate(r, r);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  function rect(x, y, w, h, col) {
    c.fillStyle = col;
    c.fillRect(x, y, w, h);
  }
  function dot(x, z, r, fill, stroke, width = 1) {
    c.beginPath();
    c.arc(x, z, r, 0, TAU);
    c.fillStyle = fill;
    c.fill();
    if (stroke) {
      c.lineWidth = width;
      c.strokeStyle = stroke;
      c.stroke();
    }
  }
  function label(msg, x, z, color, size = 22) {
    c.font = '700 ' + size + 'px Cond';
    c.fillStyle = color;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(msg, x, z);
  }
  if (!large) {
    dot(0, 0, 199, '#171829', '#1b142d', 5);
    c.beginPath();
    c.arc(0, 0, 187, 0, TAU);
    c.clip();
  }
  rect(-r, -r, w, w, '#176073');
  if (large) {
    c.strokeStyle = '#48b4bb3a';
    c.lineWidth = 1;
    c.beginPath();
    for (let j = -r; j < r; j += r / 10) {
      c.moveTo(j, -r);
      c.lineTo(j, r);
      c.moveTo(-r, j);
      c.lineTo(r, j);
    }
    c.stroke();
  }
  c.rotate(-ang);
  c.scale(k, k);
  c.translate(-x, -z);
  rect(-387, -319, 417, 638, '#191b33');
  rect(-377, -305, 405, 610, '#272842');
  rect(8, -304, 17, 608, '#665262');
  rect(12, -299, 8, 598, '#397061');
  rect(26, -51, 59, 10, '#7b6472');
  rect(16, 134, s.stage === 5 ? 72 : 50, 20, '#393353');
  rect(86, 134, 110, 20, '#393353');
  rect(162, 111, 55, 66, '#393353');
  for (let a of parks) rect(a.x - 27, a.z - 27, 54, 54, '#345d52');
  for (let b of walls) {
    if (!large && (Math.abs(b.x - x) > r / k + 30 || Math.abs(b.z - z) > r / k + 30)) continue;
    rect(b.x - b.w, b.z - b.d, b.w * 2, b.d * 2, '#3c3953');
  }
  for (let [q, col] of [
    [16.4, '#12152b'],
    [13, '#898099'],
  ]) {
    for (let X of xs) rect(X - q * 0.5, -288 - q * 0.5, q, 576 + q, col);
    for (let Z of zs) rect(-360 - q * 0.5, Z - q * 0.5, 360 + q, q, col);
    rect(1, 144 - q * 0.5, s.stage === 5 ? 87 : 65, q, col);
    rect(86, 144 - q * 0.5, 102, q, col);
  }
  if (s.path.length) {
    for (let [q, col] of [
      [10, '#23152a'],
      [6, '#ffcf3e'],
    ]) {
      c.lineWidth = (large ? q * 0.63 : q) / k;
      c.strokeStyle = col;
      c.beginPath();
      c.moveTo(p.x, p.z);
      for (let m of s.path) c.lineTo(m.x, m.z);
      c.stroke();
    }
  }
  if (large) {
    for (let [q, x, z] of [
      ['PORT ROSA', -274, 248],
      ['DOWNTOWN', -160, 34],
      ['THE HEIGHTS', -184, -193],
      ['RADIO PIER', 144, 92],
      ['SOLANA BEACH', 64, -119],
    ]) {
      c.font = '700 16px Cond';
      c.strokeStyle = '#141529';
      c.textAlign = 'center';
      c.lineWidth = 4;
      c.strokeText(q, x, z);
      c.fillStyle = '#ffefd8';
      c.fillText(q, x, z);
    }
  }
  for (let a of s.cars) {
    if (a === s.car || a.role === 'idle' || (!large && dist(a, p) > 118)) continue;
    if (a.role === 'police') {
      let d = a.officer || a;
      dot(
        d.x,
        d.z,
        (large ? 6 : 10) / k,
        (s.time * 3) % 1 > 0.5 ? '#ff3153' : '#41c4ff',
        '#171327',
        2 / k,
      );
    } else if (!large && !s.car) {
      c.save();
      c.translate(a.x, a.z);
      c.rotate(a.a);
      rect(-1.63, -2.66, 3.26, 5.32, a === s.near ? '#ffca39' : '#d0d6e5');
      c.restore();
    }
  }
  if (!large && s.near && !s.car) {
    let f = (s.time * 0.56) % 1;
    dot(s.near.x, s.near.z, 7.8 * f + 1, '#ffcc1320', 'rgba(255,225,107,' + (1 - f) + ')', 1.05);
  }
  if (s.goal) {
    let { x: X, z: Z } = s.goal,
      d = dist(p, s.goal),
      l = large ? 1 : min(1, 168 / (d * k));
    c.save();
    c.translate(p.x + (X - p.x) * l, p.z + (Z - p.z) * l);
    c.rotate(ang + PI / 4);
    let u = (large ? 7 : 10) / k;
    rect(-u - 2, -u - 2, 2 * u + 4, 2 * u + 4, '#1e1928');
    rect(-u, -u, 2 * u, 2 * u, '#ffdc56');
    c.restore();
  }
  c.translate(p.x, p.z);
  c.rotate(s.car ? p.a : s.yaw);
  let u = (large ? 1.21 : 1.77) / k;
  c.scale(u, u);
  c.beginPath();
  c.moveTo(0, -13);
  c.lineTo(10, 11);
  c.lineTo(0, 6);
  c.lineTo(-10, 11);
  c.closePath();
  c.lineWidth = 3.4;
  c.strokeStyle = '#16152d';
  c.stroke();
  c.fillStyle = 'white';
  c.fill();
  c.restore();
  if (!large) {
    c.save();
    c.translate(r, r);
    c.beginPath();
    c.arc(0, 0, 188, 0, TAU);
    c.lineWidth = 3.2;
    c.strokeStyle = s.heat ? (s.time % 1 > 0.5 ? '#ff4777' : '#38dbff') : '#fffbec';
    c.stroke();
    let X = -sin(ang) * 184,
      Z = -cos(ang) * 184;
    dot(X, Z, 20, '#151429', '#fff9ea', 2.6);
    label('N', X, Z - 1, 'white', 26);
    c.restore();
  }
}
function project(p, h, el, edge) {
  let a = V(p.x, h, p.z).project(camera),
    x = (1 + a.x) * innerWidth * 0.5,
    y = (1 - a.y) * innerHeight * 0.5;
  if (edge) {
    let outside =
      a.z > 1 ||
      x < 66 ||
      x > innerWidth - 66 ||
      y < Math.min(109, innerHeight * 0.2) ||
      y > innerHeight - 110;
    el.classList.toggle('edge', outside);
    if (outside) {
      let dir = wrap(atan2(p.x - s.focus.x, s.focus.z - p.z) - s.yaw - (s.rear ? PI : 0));
      el.style.setProperty('--r', dir + 'rad');
      x = innerWidth * (0.5 + 0.425 * sin(dir));
      y = innerHeight * (0.535 - 0.277 * cos(dir));
    }
  } else {
    if (a.z > 1 || y < 64 || x < -55 || x > innerWidth + 55) {
      display(el, false);
      return;
    }
    x = clamp(x, el.offsetWidth / 2 + 12, innerWidth - el.offsetWidth / 2 - 12);
    y = min(y, innerHeight - (x > innerWidth - 276 || x < 193 ? 132 : 94));
  }
  el.style.left = round(x) + 'px';
  el.style.top = round(y) + 'px';
}
export function pauseUI() {
  show('overlay', s.paused, 'flex');
  show('pause', s.paused, 'flex');
  show('result', false);
  show('hud', !s.paused);
  $('touch').style.visibility = s.paused ? 'hidden' : '';
  if (s.paused) {
    put('missionStatus', (s.stage === 5 ? 'Free ride' : 'Dead Air') + '  /  ' + steps[s.stage]);
    map(big, true);
  }
}
function endUI(win) {
  let d = floor(s.duration);
  show('hud', false);
  $('touch').style.visibility = 'hidden';
  show('overlay', true, 'flex');
  show('pause', false);
  show('result', true);
  display($('choices').lastElementChild, win || s.stage > 1);
  put(
    'label',
    win
      ? 'Dead air   /   Mission complete'
      : s.stage === 5
        ? 'Free ride'
        : 'Dead air   /   Signal lost',
  );
  put('resultTitle', win ? 'On Air' : s.reason);
  put(
    'sub',
    win
      ? 'The tape is playing on every frequency in the bay.'
      : s.reason === 'Wrecked'
        ? 'Your ride gave out.'
        : 'The patrol caught up with you.',
  );
  put(
    'primary',
    win
      ? 'Free ride'
      : s.stage > 1
        ? s.stage === 5
          ? 'Back to the bay'
          : 'Retry checkpoint'
        : 'Try again',
  );
  $('stats').innerHTML = [
    [floor(d / 60) + ':' + String(d % 60).padStart(2, '0'), 'Run time'],
    [s.thefts, s.thefts === 1 ? 'Car stolen' : 'Cars stolen'],
    [round(s.topSpeed) + ' km/h', 'Top speed'],
  ]
    .map(([v, l]) => '<div><b>' + v + '</b>' + l + '</div>')
    .join('');
}
export function hud() {
  let p = s.focus,
    c = s.car;
  if ((s.dead && s.arrest > 0.72) || (s.finished && s.celebrate < 10.56)) {
    if (last !== -2) endUI(s.finished);
    last = -2;
    return;
  }
  if (last === -2) {
    show('hud', true);
    show('overlay', false);
    $('touch').style.visibility = '';
  }
  if (s.finished) {
    show('dash', false);
    show('mission', false);
    show('mapBox', false);
    show('topright', false);
    show('tip', false);
  } else
    for (let id of ['mission', 'mapBox', 'topright'])
      show(id, true, id === 'topright' ? 'flex' : 'block');
  if (s.stage !== last) {
    put('missionName', s.stage === 5 ? 'Free ride' : 'Dead Air');
    [...$('segments').children].forEach((e, i) => e.classList.toggle('on', i <= s.stage));
    last = s.stage;
  }
  put('objective', s.stage > 0 && s.stage < 5 && !c ? 'Get in a car' : steps[s.stage]);
  $('wash').style.setProperty('--damage', String(s.damage * 0.72 + s.catch * 0.7));
  show('wantedText', !!s.heat);
  put('wantedText', s.safe > 0.12 ? 'Escaping' : 'Wanted');
  [...$('stars').children].forEach((e, i) => e.classList.toggle('lit', i < s.heat));
  $('stars').classList.toggle('warn', s.safe > 0.1);
  show('evade', s.safe > 0.1);
  $('evade').firstElementChild.style.width = (s.safe / (6.39 + s.heat * 0.54)) * 100 + '%';
  show('capture', s.catch > 0.012);
  $('capture').querySelector('i').style.width = s.catch * 100 + '%';
  show('dash', !!c && !s.finished);
  show('locale', !c);
  show('walk', !c && s.move < 32, 'flex');
  show(
    'drive',
    !!c && !c.air && (s.rideTime < 11 || (s.stage === 3 && p.x > -85)) && !s.finished,
    'flex',
  );
  put('touchSpace', c ? 'Drift' : 'Jump');
  put('touchShift', c ? 'Nitro' : 'Run');
  if (c) {
    put('speed', String(round(Math.abs(c.v) * 3.6)).padStart(3, '0'));
    put('autoName', c.name);
    $('health').style.width = c.hp + '%';
    $('fuel').style.width = s.fuel * 100 + '%';
  } else {
    let [d, r] = area(p.x, p.z);
    put('district', d);
    put('street', r);
  }
  let tip = s.tip;
  if (s.stage === 3 && c && !c.air && p.x > -33 && p.x < 64 && Math.abs(p.z - 144) < 16)
    tip = { text: 'Hold Shift  /  Nitro', type: 'gold' };
  show('tip', !!tip && !s.dead && !s.finished);
  if (tip) {
    put('tip', tip.text);
    $('tip').className = tip.type;
  }
  show('message', !!s.message);
  if (s.message) {
    text($('message').children[0], s.message.name);
    text($('message').children[1], s.message.text);
  }
  let a = s.near;
  show('prompt', !!a && !c && !s.dead);
  if (a && !c && !s.dead) {
    put('promptText', (a.own ? 'Drive ' : 'Steal ') + a.name);
    project(a, a.y + a.roof + 0.364 + 0.044 * sin(s.time * 2.92), $('prompt'), false);
  }
  let goal = s.goal;
  show(
    'marker',
    !!goal &&
      !s.dead &&
      (!c || !c.air) &&
      !a &&
      !(s.stage === 3 && p.x > -22 && Math.abs(p.z - 144) < 14),
  );
  if (goal) {
    let d = dist(p, goal);
    $('marker').innerHTML = '<b>' + round(d) + ' m</b><i></i>';
    project(
      goal,
      Math.max(s.stage === 2 ? 4.18 : s.stage === 1 ? 3.63 : 2.43, min(14, d * 0.123)) +
        0.21 * sin(s.time * 2),
      $('marker'),
      true,
    );
  }
  turnHint();
  map(ctx);
}
