import {
  T,
  V,
  Geo,
  scene,
  camera,
  U,
  PI,
  TAU,
  cos,
  sin,
  max,
  min,
  abs,
  sign,
  pow,
  atan2,
  hypot,
  clamp,
  mix,
  damp,
  rand,
  pick,
  range,
  wrap,
  dist,
  round,
  floor,
} from './core.js';
import { xs, zs, walls, props, posts, terrain, inSea, signBoard, relay, bridgeOut } from './city.js';
import {
  paints,
  vehicle,
  person,
  pose,
  stepCar,
  beginEntry,
  animateEntry,
  seatDriver,
} from './actors.js';
import { sound } from './audio.js';
import { burst, splash, shatter } from './fx.js';
export const keys = {},
  game = {
    time: 0,
    started: false,
    paused: false,
    dead: false,
    finished: false,
    stage: 0,
    player: null,
    car: null,
    cars: [],
    peds: [],
    heat: 0,
    stars: 0,
    closest: 200,
    safe: 0,
    catch: 0,
    grace: 0,
    alert: 0,
    night: 0,
    boost: false,
    fuel: 1,
    drift: false,
    goal: null,
    path: [],
    yaw: 0.292,
    pitch: 0.115,
    look: 0,
    focus: null,
    damage: 0,
    flash: 0,
    shake: 0,
    slow: 0,
    celebrate: 0,
    leg: 0,
    duration: 0,
    thefts: 0,
    crimes: 0,
    evaded: 0,
    topSpeed: 0,
    wipe: 0,
    arrest: 0,
    crash: 0,
    tip: null,
    message: null,
    near: null,
    rideTime: 0,
    brake: false,
    help: 1,
    move: 0,
    mode: '',
    rear: false,
  };
const S = game,
  player = { x: -7.9, y: 0.167, z: 118, a: 0.36, vy: 0, v: 0, vx: 0, vz: 0 },
  cars = S.cars,
  walkers = S.peds;
S.player = player;
export const target = [
  null,
  { x: 0, z: -27, name: 'Stereo Club' },
  { x: -144, z: 81, name: 'Jammer' },
  { x: 51, z: 144, name: 'Ramp' },
  { x: 184, z: 144, name: 'Radio 97.6' },
  null,
];
export const steps = [
  'Steal any car',
  'Pick up the tape',
  'Ram the jammer',
  'Jump the causeway',
  'Reach the radio tower',
  'Explore the city',
];
export function tip(text, life = 2.65, type = '') {
  S.tip = { text, life, max: life, type };
}
function radio(text, life = 5.3, name = 'LUX') {
  S.message = { text, life, max: life, name };
  sound('radio');
}
const nearestX = (x) => clamp(round(x / 72) * 72, -360, 0),
  nearestZ = (z) => clamp(round(z / 72) * 72, -288, 288);
function street(p) {
  let x = nearestX(p.x),
    z = nearestZ(p.z);
  if (p.x > 14 && abs(p.z - 144) < 21) return { x: p.x, z: 144, h: true };
  return abs(x - p.x) < abs(z - p.z)
    ? { x, z: clamp(p.z, -288, 288), h: false }
    : { x: clamp(p.x, -360, 0), z, h: true };
}
function roadPath(p, goal) {
  let a = street(p),
    b = street(goal),
    path = [p];
  if (dist(p, a) > 6.3) path.push(a);
  if (a.h !== b.h) path.push(a.h ? { x: b.x, z: a.z } : { x: a.x, z: b.z });
  else if (a.h && a.z !== b.z) {
    let x = nearestX(a.x);
    path.push({ x, z: a.z }, { x, z: b.z });
  } else if (!a.h && a.x !== b.x) {
    let z = nearestZ(a.z);
    if (goal === target[2] && a.x > -133 && a.z < -12 && a.z > -76 && cos(p.a) > 0.2) z = -72;
    path.push({ x: a.x, z }, { x: b.x, z });
  }
  if (dist(b, goal) > 9) path.push(b);
  path.push(goal);
  for (let j = 1; j < path.length - 1; )
    if (dist(path[j - 1], path[j]) < 4) path.splice(j, 1);
    else j++;
  return path;
}
function spawn(type, x, z, a, col = pick(paints), role = 'park') {
  let c = vehicle(type, col);
  Object.assign(c, {
    x,
    z,
    y: terrain(x, z),
    a,
    role,
    active: role !== 'park',
    stun: 0,
    aim: null,
    last: 0,
    own: false,
    steer: 0,
    stuck: 0,
    pitch: 0,
  });
  cars.push(c);
  return c;
}
function citizen(x, z, a, flee = 0) {
  let m;
  if (flee && walkers.length >= 70) {
    m = walkers.find((v) => !v.cop && dist(v, player) > 55);
    if (!m) return;
  }
  if (!m) {
    m = { obj: person() };
    walkers.push(m);
  }
  Object.assign(m, {
    x,
    z,
    a,
    axis: abs(sin(a)) > 0.5 ? 1 : 0,
    startX: x,
    startZ: z,
    v: range(0.88, 1.55),
    range: range(16, 37),
    flee,
    fallen: 0,
  });
  return m;
}
function traffic(x, z, a, type = pick([1, 1, 0, 2, 2, 3, 4, 6])) {
  let c = spawn(type, x, z, a, pick(paints), 'traffic');
  c.v = c.cruise = range(6.7, 11.7);
  let horiz = abs(sin(a)) > 0.5;
  c.aim = {
    x: horiz ? nearestX(x + sin(a) * 39) : nearestX(x),
    z: horiz ? nearestZ(z) : nearestZ(z - cos(a) * 39),
  };
  c.dir = a;
  return c;
}
export function setup() {
  player.obj = person(true);
  S.focus = player;
  spawn(0, -4.3, 116.19, 0.054, 0xffaa02);
  spawn(1, -5.24, 88, PI, 0xf23e47);
  spawn(3, 5.27, 93, 0);
  spawn(6, 5.24, 127, 0, 0x14daca);
  spawn(5, -5.12, -13, PI, 0x243460);
  for (let x of xs)
    for (let z of zs.slice(0, -1)) {
      if (x === 0 && z === 72) continue;
      let s = pick([-1, 1]),
        Z = z + range(15, 48);
      if (x !== -144 || z !== 72) spawn(pick([0, 1, 2, 3, 4, 6]), x + s * 5.14, Z, s > 0 ? 0 : PI);
      if (x < 0 && rand() < 0.72)
        spawn(pick([0, 1, 2, 3, 4, 6, 5]), x + range(16, 56), z + 5.14, PI / 2);
      for (let i = 0; i < 1 + (x === 0); i++)
        citizen(x + pick([-1, 1]) * range(8.4, 9.92), z + range(5, 66), pick([PI, 0]));
      if ((round(x / 72) + round(z / 72)) % 2 === 0 && (x < 0 || z !== 0)) {
        if (rand() < 0.52) traffic(x + 2.53, z + 34, 0);
        else if (x < 0) traffic(x + 41, z - 2.54, -PI / 2);
      }
    }
  citizen(-9.46, 99, PI);
  citizen(9.2, 110, 0);
  citizen(10, 89, PI);
  traffic(2.46, 80, 0, 2);
  traffic(-2.34, -61, PI, 6);
  for (let j = 0; j < 5; j++) {
    let c = spawn(5, 0, -999, 0, 0x19366c, 'idle');
    c.root.visible = false;
    c.runner = person(false, true);
    c.runner.root.visible = false;
  }
  tick(0);
  setCamera(0, true);
}
function blocked(x, z, r) {
  return walls.some((b) => abs(x - b.x) < b.w + r && abs(z - b.z) < b.d + r);
}
function canStand(x, z, omit = null) {
  if (
    blocked(x, z, 0.42) ||
    inSea(x, z) ||
    posts.some((b) => abs(x - b.x) < 0.65 && abs(z - b.z) < 0.65)
  )
    return false;
  return !cars.some(
    (c) => c !== omit && c.role !== 'idle' && dist(c, { x, z }) < 3 && circleCar(x, z, c, 0.38),
  );
}
function closest() {
  let best = null,
    r = 4.32;
  for (let c of cars) {
    if (c.role === 'idle' || c.y - player.y > 2.4 || c.hp <= 0) continue;
    let d = dist(player, c);
    if (d < r) {
      best = c;
      r = d;
    }
  }
  return best;
}
function crime(amount, what = '') {
  if (S.dead) return;
  S.safe = 0;
  S.alert = max(S.alert, 7);
  S.crimes++;
  let old = S.heat;
  S.heat = clamp(old + amount, 1, 5);
  if (old !== S.heat) {
    sound('heat');
    S.flash = 0.078;
  }
  if (what) tip(what, 2.56, 'crime');
}
function dismiss(c) {
  c.role = 'idle';
  c.active = false;
  c.root.visible = false;
  c.v = 0;
  c.z = -999;
  c.officer = null;
  if (c.runner) c.runner.root.visible = false;
}
function clearCops() {
  for (let c of cars) if (c.role === 'police') dismiss(c);
  Object.assign(S, { heat: 0, safe: 0, catch: 0, grace: 0, alert: 0, closest: 200 });
}
function checkpoint(stage) {
  S.stage = stage;
  S.leg = 0;
  S.path = [];
  S.goal = target[stage];
  S.flash = 0.19;
  if (stage === 1) radio('Vega. Get to Stereo Club. Our last tape is out by the curb.', 5.3);
  if (stage === 2) {
    sound('score');
    crime(max(1, 2 - S.heat), 'Evidence stolen');
    S.alert = 13;
    radio(
      'That tape names every dirty cop in the bay. Wreck their signal jammer so we can go live.',
      6.2,
    );
  }
  if (stage === 3) {
    sound('boom');
    S.flash = 1.16;
    S.shake = 0.51;
    S.slow = 0.56;
    S.fuel = 1;
    if (S.car) S.car.hp = 100;
    crime(max(1, 3 - S.heat), 'Grid down');
    S.alert = 17;
    radio('They blew the bridge. Hit the ramp on Signal Street and punch the nitro!', 6.4);
  }
  if (stage === 4) {
    tip(round(S.car.x - 66) + ' m  /  Causeway jump', 2.13, 'gold');
    sound('score');
    radio('Straight to the tower. I’ll put you on air.', 4.28);
  }
  if (stage === 5) {
    clearCops();
    S.celebrate = 18;
    S.flash = 0.63;
    S.finished = true;
    S.tip = null;
    radio(
      '“Of course I rigged the vote. Every badge in this city is on my payroll.”',
      3.35,
      'MAYOR  /  TAPE',
    );
    sound('win');
    S.boost = false;
  }
}
export function enterExit() {
  if (S.dead || S.paused || S.finished) return;
  if (S.car) {
    let c = S.car;
    if (c.air || abs(c.v) > 17) {
      tip('Slow down to exit');
      return;
    }
    let side;
    for (let [u, v] of [
      [-1.69, 0],
      [1.69, 0],
      [-1.87, 1],
      [1.87, 1],
      [0, -3.22],
      [0, 3.22],
    ]) {
      let x = c.x + cos(c.a) * u - sin(c.a) * v,
        z = c.z + sin(c.a) * u + cos(c.a) * v;
      if (canStand(x, z, c)) {
        side = { x, z };
        break;
      }
    }
    if (!side) {
      tip('Clear the door first');
      return;
    }
    Object.assign(player, side, { y: terrain(side.x, side.z), a: c.a, vx: 0, vz: 0, v: 0, vy: 0 });
    c.role = 'park';
    c.v = 0;
    c.active = false;
    c.siren = false;
    c.vx = c.vz = c.roll = c.steer = 0;
    S.car = null;
    S.grace = 1.17;
    S.boost = S.drift = false;
    S.rear = false;
    S.focus = player;
    S.look = 0;
    S.pitch = 0.14;
    sound('exit');
    S.near = closest();
  } else {
    let c = closest();
    if (!c) {
      tip('Move closer to a car');
      return;
    }
    let police = c.type === 5;
    if (c.role === 'traffic' || (c.role === 'police' && !c.officer)) {
      let x = c.x + cos(c.a) * 1.83,
        z = c.z + sin(c.a) * 1.83;
      citizen(x, z, c.a + PI / 2, 4.56);
    }
    if (c.runner) {
      c.runner.root.visible = false;
      c.officer = null;
    }
    if (!c.own) {
      S.thefts++;
      crime(police ? 2 : 1, police ? 'Police vehicle stolen' : 'Vehicle stolen');
      c.own = true;
      S.fuel = 1;
    }
    beginEntry(c, player);
    S.car = c;
    c.role = 'player';
    c.active = true;
    S.rideTime = 0;
    S.near = null;
    c.steer = 0;
    c.v = clamp(c.v, 0, 6);
    c.vx = c.v * sin(c.a);
    c.vz = -c.v * cos(c.a);
    S.grace = 1.55;
    S.look = 0;
    S.pitch = 0.198;
    S.focus = c;
    S.catch = 0;
    sound('door');
    if (S.stage === 0) checkpoint(1);
  }
}
export function jump() {
  if (S.car || S.dead || S.paused || S.finished) return;
  if (player.y - terrain(player.x, player.z) < 0.04) {
    player.vy = 6.2;
    sound('jump');
  }
}
export function horn() {
  if (S.car && !S.dead) {
    S.honk = 1.07;
    sound('horn');
    if (S.car.type === 5) S.car.siren = !S.car.siren;
  }
}
export function recover(missed = false) {
  let c = S.car;
  if (!c || S.dead || S.finished) return;
  let s = street(c);
  let pier = S.stage === 4 && (c.x > 80 || missed);
  if (missed || s.x > 22 || (S.stage === 3 && c.x > 7 && abs(c.z - 144) < 22))
    s = { x: 3, z: 144, h: true };
  if (pier) s = { x: 111, z: 144, h: true };
  if (S.stage === 5 && !missed && c.x > 20) s = { x: clamp(c.x, 11, 174), z: 144, h: true };
  let a;
  if (S.goal) {
    let p = roadPath(s, S.goal),
      n = p[1] || S.goal;
    a = atan2(n.x - s.x, s.z - n.z);
  } else a = s.h ? PI / 2 : 0;
  Object.assign(c, {
    x: s.x,
    z: s.z,
    y: 0,
    a,
    v: 0,
    vx: 0,
    vz: 0,
    vy: 0,
    steer: 0,
    air: false,
    roll: 0,
    pitch: 0,
  });
  S.fuel = 1;
  S.slow = 0;
  S.grace = 1.26;
  S.yaw = a;
  S.look = 0;
  S.catch = 0;
  if (missed && pier) {
    S.wipe = 0;
    tip('Almost there  /  Reach the tower', 3.4);
  } else if (missed && S.stage === 5) {
    S.wipe = 0;
    tip('Back on the road');
  } else if (missed) {
    S.wipe = 0;
    signBoard.visible = true;
    tip('Line up and hold SHIFT for nitro', 4.34);
  } else tip('Back on the road', 1.6);
}
function busted(reason) {
  if (S.dead || S.finished) return;
  S.dead = true;
  S.reason = reason;
  S.boost = false;
  S.message = S.tip = null;
  S.arrest = 0;
  S.flash = 0.38;
  S.shake = 0.23;
  sound('bust');
}
export function retry() {
  if (!S.dead) return;
  let stage = S.stage;
  if (stage <= 1) {
    window.location.reload();
    return;
  }
  clearCops();
  let c = S.car;
  if (!c) c = cars.find((v) => v.own);
  if (!c) {
    window.location.reload();
    return;
  }
  let pos = stage === 2 ? { x: 2, z: -34, a: 0 } : { x: -142, z: 91, a: PI };
  if (stage === 4) pos = { x: 111, z: 144, a: PI / 2 };
  if (stage === 5) pos = { x: 0, z: 117, a: 0 };
  Object.assign(c, pos, {
    y: 0,
    hp: 100,
    v: 0,
    vx: 0,
    vz: 0,
    vy: 0,
    air: false,
    roll: 0,
    steer: 0,
    pitch: 0,
    role: 'player',
    active: true,
  });
  Object.assign(S, {
    car: c,
    focus: c,
    dead: false,
    boost: false,
    drift: false,
    grace: 3.5,
    damage: 0,
    shake: 0,
    slow: 0,
    tip: null,
    look: 0,
    yaw: c.a,
    pitch: 0.206,
    catch: 0,
    fuel: 1,
    wipe: 0,
    rideTime: 2,
  });
  S.heat = stage === 5 ? 0 : stage > 2 ? 3 : 2;
  S.alert = 9;
  tip('Checkpoint restored', 2.1);
  sound('score');
}
// Collision queries use two overlapping circular supports along the wheelbase.
function circleCar(x, z, c, r) {
  let dx = x - c.x,
    dz = z - c.z,
    sa = sin(c.a),
    ca = cos(c.a);
  let u = dx * ca + dz * sa,
    v = dz * ca - dx * sa;
  let a = clamp(u, -c.width * 0.5, c.width * 0.5),
    b = clamp(v, -c.length * 0.5, c.length * 0.5),
    X = u - a,
    Z = v - b,
    h = hypot(X, Z);
  if (h >= r) return null;
  if (h < 0.0001) {
    if (c.width * 0.5 - abs(u) < c.length * 0.5 - abs(v)) {
      X = sign(u) || 1;
      Z = 0;
      h = 1;
      r += 1 + c.width * 0.5 - abs(u);
    } else {
      X = 0;
      Z = sign(v) || 1;
      h = 1;
      r += 1 + c.length * 0.5 - abs(v);
    }
  }
  return { x: (X * ca - Z * sa) / h, z: (X * sa + Z * ca) / h, d: r - h };
}
function wallHit(x, z, r, w) {
  let dx = x - w.x,
    dz = z - w.z,
    ax = w.w + r - abs(dx),
    az = w.d + r - abs(dz);
  if (ax <= 0 || az <= 0) return null;
  let X = dx - clamp(dx, -w.w, w.w),
    Z = dz - clamp(dz, -w.d, w.d),
    l = hypot(X, Z);
  if (l > r) return null;
  if (l <= 0.0001)
    return ax < az ? { x: sign(dx) || 1, z: 0, d: ax } : { x: 0, z: sign(dz) || 1, d: az };
  return { x: X / l, z: Z / l, d: r - l };
}
function damage(c, n, where, hard = false) {
  if (n < 3.65 || S.crash > 0) return;
  S.crash = 0.39;
  S.shake = min(0.45, n * 0.021);
  S.damage = min(0.86, n * 0.035);
  sound('hit', min(1.3, 0.32 + n * 0.036));
  burst(where.x, 0.7, where.z, round(min(n * 2, 52)));
  if (n > 7.4) c.hp = max(0, c.hp - min(21, (n - 6) * (hard ? 0.66 : 0.418)));
  if (c.hp <= 0) busted('Wrecked');
}
function walking(dt) {
  let p = player,
    dx = +!!keys.KeyD - !!keys.KeyA,
    dz = +!!(keys.KeyW || keys.ArrowUp) - !!(keys.KeyS || keys.ArrowDown);
  let v = keys.ShiftLeft || keys.ShiftRight ? 7.64 : 3.92,
    L = hypot(dx, dz),
    k = L ? v / L : 0;
  let vx = (dx * cos(S.yaw) + dz * sin(S.yaw)) * k,
    vz = (dx * sin(S.yaw) - dz * cos(S.yaw)) * k;
  if (L) p.a += wrap(atan2(vx, -vz) - p.a) * (1 - Math.exp(-15 * dt));
  p.vx = damp(p.vx, vx, 16, dt);
  p.vz = damp(p.vz, vz, 16, dt);
  p.v = hypot(p.vx, p.vz);
  p.x += p.vx * dt;
  p.z += p.vz * dt;
  for (let w of walls) {
    let hit = wallHit(p.x, p.z, 0.419, w);
    if (hit) {
      p.x += hit.x * hit.d;
      p.z += hit.z * hit.d;
    }
  }
  for (let b of posts) {
    let x = p.x - b.x,
      z = p.z - b.z;
    if (abs(x) > 0.86 || abs(z) > 0.86) continue;
    let l = max(0.001, hypot(x, z)),
      k = max(0, b.r + 0.309 - l) / l;
    p.x += k * x;
    p.z += k * z;
  }
  for (let b of props) {
    if (b.broken || p.y > 1.01 || abs(p.x - b.x) > 1.61 || abs(p.z - b.z) > 1.61) continue;
    let q = wallHit(p.x, p.z, 0.296, { x: b.x, z: b.z, w: 0.28, d: b.type === 'bench' ? 1.09 : 0.29 });
    if (q) {
      p.x += q.x * q.d;
      p.z += q.z * q.d;
    }
  }
  for (let c of cars) {
    if (c.role === 'idle' || abs(c.y - p.y) > 1.29 || dist(c, p) > 3.34) continue;
    let q = circleCar(p.x, p.z, c, 0.39);
    if (q) {
      p.x += q.x * q.d;
      p.z += q.z * q.d;
      if (c.role === 'traffic') {
        c.v *= 0.04;
        c.stun = 1;
      }
    }
  }
  p.x = clamp(p.x, -374, 216);
  p.z = clamp(p.z, -301, 301);
  let ground = terrain(p.x, p.z);
  p.vy -= 17 * dt;
  p.y += p.vy * dt;
  if (p.y <= ground) {
    p.vy = 0;
    p.y = ground;
  }
  if (inSea(p.x, p.z)) {
    splash(p.x, p.z);
    sound('hit', 0.4);
    p.x = p.x > 86 && abs(p.z - 144) < 36 ? 181 : 22;
    p.z = p.x > 86 ? 144 : p.z;
    p.y = 0;
    tip('Back on dry land');
  }
  if (
    p.v > 1 &&
    p.y === ground &&
    floor((p.obj.phase + dt * (4.3 + p.v * 1.22)) / PI) !== floor(p.obj.phase / PI)
  )
    sound('step');
  pose(p.obj, S.time, dt, p.v, clamp((p.y - ground) * 3, 0, 1));
  p.obj.sh.position.y = ground - p.y + 0.029;
  S.near = closest();
  S.move += p.v * dt;
}
function drive(dt) {
  const c = S.car,
    acc = keys.KeyW || keys.ArrowUp,
    rev = keys.KeyS || keys.ArrowDown,
    turn = +!!(keys.KeyD || keys.ArrowRight) - !!(keys.KeyA || keys.ArrowLeft),
    hand = keys.Space,
    gas = keys.ShiftLeft || keys.ShiftRight;
  if (S.wipe > 0) {
    S.wipe -= dt;
    c.y -= 6 * dt;
    if (S.wipe <= 0) recover(true);
    return;
  }
  S.rideTime += dt;
  let v = c.v,
    ab = abs(v),
    f = smooth(ab / 7),
    t = c.a,
    sa = sin(t),
    ca = cos(t);
  let boost = !!gas && S.fuel > 0 && !rev && !hand && (acc || v > 3) && !S.finished;
  if (boost && !S.boost) sound('boost');
  S.boost = boost;
  S.accel = !!acc;
  S.brake = !!(rev || hand);
  S.fuel = clamp(S.fuel + (boost ? -0.326 : gas ? 0 : 0.103) * dt, 0, 1);
  c.steer = damp(c.steer, turn, turn ? 8.9 : 13, dt);
  if (!c.air) {
    if (acc || boost)
      v += dt * (v < -0.4 ? 26 : c.acc * (1 - 0.69 * min(1, ab / c.top) ** 2) + (boost ? 18.24 : 0));
    if (rev) v -= dt * (v > 0 ? 26 : 10.4);
    if (hand || (!acc && !rev && !boost))
      v = sign(v) * max(0, abs(v) - dt * (hand ? 16 : 2.8 + ab * 0.076));
    if (v > c.top && !boost) v = max(c.top, v - 8.84 * dt);
    v = clamp(v, -11.65, c.top + (boost ? 13 : 15));
    let rate = (2.11 - 0.69 * clamp(ab / 31, 0, 1)) * (hand ? 1.71 : 1) * min(1, ab * 0.205);
    const assist = bridgeOut && c.x > 42 && c.x < 66 && abs(c.z - 144) < 9 && v > 14 && sin(c.a) > 0.84;
    c.a += c.steer * sign(v) * dt * rate * (assist ? 0.23 : 1);
    if (assist)
      c.a += wrap(PI / 2 + clamp((144 - c.z) * 0.026, -0.1, 0.1) - c.a) * (1 - Math.exp(-dt * 6.5));
    let lateral = c.vx * ca + c.vz * sa;
    lateral = damp(
      lateral,
      -c.steer * ab * (assist ? 0.028 : hand ? 0.56 : 0.129),
      hand ? 4.8 : 9.16,
      dt,
    );
    c.vx = sin(c.a) * v + cos(c.a) * lateral;
    c.vz = -cos(c.a) * v + sin(c.a) * lateral;
    S.drift = ab > 6.66 && (hand || abs(lateral) > 4.27 || (rev && v > 14));
    c.roll = damp(c.roll, c.steer * f * (hand ? 0.109 : 0.062), 7, dt);
    c.lean = damp(c.lean, acc ? 0.011 : rev ? -0.029 : 0, 5.4, dt);
  }
  c.v = v;
  S.topSpeed = max(S.topSpeed, abs(v) * 3.6);
  let oldX = c.x;
  c.x += c.vx * dt;
  c.z += c.vz * dt;
  let ramp = bridgeOut && abs(c.z - 144) < 9 && c.x > 44 && c.x <= 66.05;
  if (bridgeOut && !c.air && oldX <= 66.05 && c.x > 66.05 && abs(c.z - 144) < 9 && c.vx > 0) {
    c.air = true;
    c.y = 5.336;
    c.vy = 5.8 + c.vx * 0.174;
    c.flight = 0;
    c.flightTime = (c.vy + Math.sqrt(c.vy ** 2 + 190)) / 17.8;
    S.slow = 1.23;
    if (c.vx > 14 && abs(c.vz) < c.vx * 0.46) {
      c.vz = clamp((144 - c.z) / c.flightTime + clamp(c.vz, -2.1, 2.1) * 0.28, -5.8, 5.8);
      c.a += wrap(PI / 2 - c.a);
    }
    if (c.vx > 14) {
      sound('boost');
      S.shake = 0.12;
    }
  }
  if (c.air) {
    c.flight += dt;
    c.vy -= 17.8 * dt;
    c.y += c.vy * dt;
    c.pitch = damp(c.pitch, clamp(atan2(c.vy, max(2, c.vx)), -0.22, 0.29), 4.63, dt);
    if (c.x >= 74.74 && oldX < 74.74 && c.y > 3 && signBoard.visible) {
      shatter();
      signBoard.visible = false;
      S.shake = 0.34;
      S.flash = 0.53;
      sound('boom');
    }
    if (c.y <= 0.064 && !inSea(c.x, c.z)) {
      c.y = 0;
      c.vy = 0;
      c.air = false;
      c.steer = 0;
      c.roll = 0;
      S.shake = 0.3;
      sound('hit', 0.83);
      burst(c.x, 0.25, c.z, 36);
      S.slow = 0;
      if (S.stage === 3 && c.x >= 86) checkpoint(4);
    }
  } else {
    c.pitch = damp(c.pitch, ramp ? sin(c.a) * 0.229 : 0, 12, dt);
    c.y = terrain(c.x, c.z);
    if (c.y > 1 && !ramp) c.y = 0;
  }
  if (inSea(c.x, c.z) && (!c.air || c.y < 0.13)) {
    splash(c.x, c.z);
    S.wipe = 0.82;
    c.air = false;
    S.slow = 0;
    c.v = c.vx = c.vz = 0;
    sound('hit', 0.87);
    return;
  }
  if (c.air) return;
  let circles = [-0.253 * c.length, 0, 0.253 * c.length],
    r = c.width * 0.484;
  for (let b of posts) {
    if (abs(c.x - b.x) > 3.15 || abs(c.z - b.z) > 3.15) continue;
    let q = circleCar(b.x, b.z, c, b.r);
    if (!q) continue;
    let speed = c.vx * q.x + c.vz * q.z,
      side = cos(c.a) * q.x + sin(c.a) * q.z;
    c.x -= q.x * q.d;
    c.z -= q.z * q.d;
    if (speed > 0) {
      damage(c, speed * 0.57, b);
      // Let a glancing hit push the car along the curb.
      let strength = sign(side || 1) * min(1, speed / 10) * dt * 2.7;
      c.a -= strength * sign(c.v);
      c.v *= 1 - min(1, speed / max(1, ab)) * 0.42;
    }
  }
  for (let l of circles) {
    let x = c.x + l * sin(c.a),
      z = c.z - l * cos(c.a);
    for (let b of walls) {
      let q = wallHit(x, z, r, b);
      if (!q) continue;
      c.x += q.x * (q.d + 0.009);
      c.z += q.z * (q.d + 0.009);
      let approach = -(c.vx * q.x + c.vz * q.z);
      if (approach > 0) {
        damage(c, approach, { x, z }, true);
        c.vx += 1.23 * q.x * approach;
        c.vz += 1.23 * q.z * approach;
        c.v = c.vx * sin(c.a) - c.vz * cos(c.a);
        if (abs(c.v) < 2 && approach > 7) c.v = -2.3 * sign(v);
      }
    }
    for (let a of cars) {
      if (c === a || a.role === 'idle' || abs(a.x - x) > 4 || abs(a.z - z) > 4 || abs(a.y - c.y) > 1.6)
        continue;
      let q = circleCar(x, z, a, r);
      if (!q) continue;
      let aligned = abs(q.x * sin(c.a) - q.z * cos(c.a)) > 0.7;
      let f = a.role === 'police' ? 0.315 : 0.16;
      c.x += q.x * q.d * f;
      c.z += q.z * q.d * f;
      a.x -= q.x * q.d * (1 - f);
      a.z -= q.z * q.d * (1 - f);
      let approach = -((c.vx - a.vx) * q.x + (c.vz - a.vz) * q.z);
      if (approach > 0) {
        if (approach > 8.2 && S.crash <= 0 && ab > 7.2 && S.legal <= 0) {
          crime(1, a.type === 5 ? 'Police collision' : 'Hit and run');
          S.legal = 5.4;
        }
        damage(c, approach, { x, z });
        a.stun = 0.67;
        a.v *= 0.36;
        if (aligned && approach > 6.9 && ab > 4.1) {
          let side = sign((a.x - c.x) * cos(c.a) + (a.z - c.z) * sin(c.a)) || 1;
          a.pushX = side * cos(c.a) * 8.76;
          a.pushZ = side * sin(c.a) * 8.76;
          a.a += 0.256 * side * sign(v);
          a.stun = 1.42;
        }
        c.vx += q.x * approach * 0.19;
        c.vz += q.z * approach * 0.19;
        c.v = c.vx * sin(c.a) - c.vz * cos(c.a);
        if (approach > 4.3) {
          a.pushX = (a.pushX || 0) - q.x * min(9, approach * 0.45);
          a.pushZ = (a.pushZ || 0) - q.z * min(9, approach * 0.45);
        }
      }
    }
  }
  if (c.x < -374 || abs(c.z) > 301) {
    c.x = clamp(c.x, -374, 220);
    c.z = clamp(c.z, -301, 301);
    c.v *= -0.38;
  }
  for (let p of props) {
    if (p.broken || abs(c.x - p.x) > 3 || abs(c.z - p.z) > 3 || !circleCar(p.x, p.z, c, 0.39)) continue;
    p.broken = true;
    p.m.visible = false;
    burst(p.x, 0.68, p.z, 29, 1, p.type === 'hydrant' ? 0x55eafb : 0xffbd42);
    sound('hit', 0.43);
    S.shake = 0.12;
    if (S.legal <= 0) {
      crime(1, 'Property damage');
      S.legal = 4.5;
    }
  }
}
function smooth(a) {
  return clamp(a, 0, 1) ** 2 * (3 - 2 * clamp(a, 0, 1));
}

function patrolSpawn(c, i, p) {
  let a = street(p),
    v = i === 1 || i === 3 ? 1 : -1,
    h = a.h,
    dir = (h ? sign(sin(p.a)) : sign(-cos(p.a))) || 1;
  let r = 68 + i * 7 + rand() * 10;
  if (!i) r = 45;
  let lane = pick([-2.34, 2.34]);
  let x = a.x + (h ? dir * r * v : lane),
    z = a.z + (h ? lane : dir * r * v);
  if (x < -363 || x > 5) x = h ? a.x - dir * r * v : x;
  if (abs(z) > 291) z = h ? z : a.z - dir * r * v;
  if (x > 6 || abs(z) > 295 || x < -363 || blocked(x, z, 1.13)) {
    x = nearestX(a.x);
    z = a.z + (a.z > 0 ? -r : r);
  }
  Object.assign(c, {
    x,
    z,
    y: 0,
    v: 8,
    a: atan2(p.x - x, z - p.z),
    role: 'police',
    active: true,
    officer: null,
    stuck: 0,
    stun: 0,
    age: 0,
    pushX: 0,
    pushZ: 0,
    aim: null,
    rank: i,
    hp: 100,
    own: false,
    siren: true,
    last: 0,
  });
  c.root.visible = true;
}
function chase(c, p, dt, d) {
  c.age += dt;
  if (c.officer) {
    let o = c.officer,
      dd = dist(o, p);
    o.a = atan2(p.x - o.x, o.z - p.z);
    let step = min(max(0, dd - 0.89), dt * 5.39);
    o.x += sin(o.a) * step;
    o.z -= cos(o.a) * step;
    for (let b of walls) {
      let q = wallHit(o.x, o.z, 0.31, b);
      if (q) {
        o.x += q.x * q.d;
        o.z += q.z * q.d;
      }
    }
    c.runner.root.position.set(o.x, terrain(o.x, o.z), o.z);
    c.runner.root.rotation.y = -o.a;
    pose(c.runner, S.time, dt, dd < 1.16 ? 0 : 5.39, 0);
    if (S.car || dd > 20) {
      c.officer = null;
      c.runner.root.visible = false;
    }
  }
  if (!S.car && d < 10.6 && !c.officer) {
    c.officer = { x: c.x + cos(c.a) * 1.66, z: c.z + sin(c.a) * 1.66, a: c.a };
    c.runner.root.visible = true;
    c.v = 0;
  }
  if (c.officer) {
    c.v = c.vx = c.vz = 0;
    return;
  }
  let look = { x: p.x, z: p.z },
    lead = min(0.72, d * 0.023);
  if (d > 14 && S.car) {
    look.x += p.vx * lead;
    look.z += p.vz * lead;
  }
  let path = roadPath(c, look),
    aim = path[1];
  if (d < 15 || !aim || abs(c.x - p.x) < 6.1 || abs(c.z - p.z) < 6.1) aim = look;
  if (path.length >= 3 && dist(c, aim) < 7.7) aim = path[2];
  if (c.x > 1 && c.z > 129 && c.z < 155 && p.x > 18) aim = { x: 61, z: 144 };
  let turn = wrap(atan2(aim.x - c.x, c.z - aim.z) - c.a);
  c.steer = clamp(turn * 1.77, -1, 1);
  let speed = 19.8 + S.heat * 2.62 + min(9, d * 0.162);
  if (!S.car) speed = min(speed, 6 + d * 0.32);
  if (abs(turn) > 0.41) speed = min(speed, 17 - 6 * min(1.67, abs(turn)));
  if (path.length > 2 && dist(c, aim) < 18) speed = min(speed, 13);
  if (d < 9 && S.car) speed = min(speed, abs(p.v) + d * 1.46);
  if (c.stun > 0) speed = 0;
  c.v += clamp(speed - c.v, -30 * dt, 16.8 * dt);
  c.a += clamp(turn, -1, 1) * (2.59 + max(0, 13 - c.v) * 0.182) * dt;
  c.vx = c.v * sin(c.a);
  c.vz = -c.v * cos(c.a);
  let ox = c.x,
    oz = c.z;
  c.x += c.vx * dt;
  c.z += c.vz * dt;
  for (let b of walls) {
    let q = wallHit(c.x, c.z, 1.53, b);
    if (q) {
      c.x += q.x * q.d;
      c.z += q.z * q.d;
      c.v *= 0.83;
    }
  }
  for (let b of cars) {
    if (
      c === b ||
      (b.role !== 'police' && b.role !== 'park' && b.role !== 'traffic') ||
      abs(c.x - b.x) > 4.2 ||
      abs(c.z - b.z) > 4.2
    )
      continue;
    let l = dist(c, b);
    if (l > 3.05 || l < 0.01) continue;
    let nx = (c.x - b.x) / l,
      nz = (c.z - b.z) / l;
    if (b.role === 'police') {
      c.x += nx * (3.05 - l) * 0.51;
      c.z += nz * (3.05 - l) * 0.51;
    } else {
      b.x -= nx * (3.05 - l) * 0.71;
      b.z -= nz * (3.05 - l) * 0.71;
      c.x += nx * (3.05 - l) * 0.29;
      c.z += nz * (3.05 - l) * 0.29;
    }
  }
  if (hypot(ox - c.x, oz - c.z) < dt * 1.91 && d > 9) c.stuck += dt;
  else c.stuck = 0;
  if (c.stuck > 0.76) {
    c.a += PI * 0.58;
    c.stuck = 0;
    c.stun = 0.4;
  }
  if (c.x > 58 || abs(c.z) > 312 || inSea(c.x, c.z)) {
    dismiss(c);
    return;
  }
  c.y = terrain(c.x, c.z);
  c.roll = damp(c.roll, c.steer * 0.054, 6, dt);
}
function trafficTick(c, dt) {
  let a = c.aim;
  let remain = (a.x - c.x) * sin(c.dir) - (a.z - c.z) * cos(c.dir);
  if (remain < 1.6 || dist(c, a) < 3.14) {
    let possible = [c.dir, c.dir, c.dir + PI / 2, c.dir - PI / 2].filter((t) => {
      let x = a.x + sin(t) * 72,
        z = a.z - cos(t) * 72;
      return x >= -360.1 && x <= 0.1 && abs(z) < 288.1;
    });
    let d = possible.length ? pick(possible) : c.dir + PI;
    c.aim = a = { x: round(a.x + sin(d) * 72), z: round(a.z - cos(d) * 72) };
    c.dir = wrap(d);
  }
  let dx = cos(c.dir),
    dz = sin(c.dir);
  let yieldLane = S.car && (S.honk || S.car.siren) && dist(c, S.car) < 27;
  let shift = (a.x - c.x) * dx + (a.z - c.z) * dz + (yieldLane ? 4.41 : 2.31);
  let diff = wrap(c.dir - clamp(0 - shift * 0.216, -1.33, 1.33) - c.a);
  c.a += clamp(diff, -3.04 * dt, 3.04 * dt);
  let v = c.stun > 0 ? 0 : yieldLane ? 5 : c.cruise * (abs(diff) > 0.6 ? 0.53 : 1);
  for (let b of cars) {
    if (b === c || b.role === 'idle' || abs(b.z - c.z) > 8 || abs(b.x - c.x) > 8) continue;
    let X = b.x - c.x,
      Z = b.z - c.z,
      along = X * sin(c.a) - Z * cos(c.a);
    if (along > 1 && along < 6.9 && abs(X * cos(c.a) + Z * sin(c.a)) < 1.68) v = 0;
  }
  if (!S.car && dist(c, player) < 5.9) v = 0;
  c.v += clamp(v - c.v, -29 * dt, 5.5 * dt);
  c.vx = sin(c.a) * c.v;
  c.vz = -cos(c.a) * c.v;
  c.x += c.vx * dt;
  c.z += c.vz * dt;
  for (let b of walls) {
    let q = wallHit(c.x, c.z, 1.21, b);
    if (q) {
      c.x += q.x * q.d;
      c.z += q.z * q.d;
    }
  }
  c.y = terrain(c.x, c.z);
}
function police(dt, p) {
  let count = 0,
    near = 999,
    closest = null,
    capture = false,
    seen = false;
  for (let c of cars) {
    if (c.role === 'player' || c.role === 'idle') continue;
    c.stun = max(0, c.stun - dt);
    if (c.pushX || c.pushZ) {
      c.x += c.pushX * dt;
      c.z += c.pushZ * dt;
      c.pushX = damp(c.pushX, 0, 3.4, dt);
      c.pushZ = damp(c.pushZ, 0, 3.4, dt);
      for (let b of walls) {
        let q = wallHit(c.x, c.z, 1.37, b);
        if (q) {
          c.x += q.x * q.d;
          c.z += q.z * q.d;
        }
      }
      if (inSea(c.x, c.z)) {
        c.x = 24;
        c.z = nearestZ(c.z);
      }
      c.y = terrain(c.x, c.z);
    }
    if (c.role === 'traffic') trafficTick(c, dt);
    if (c.role !== 'police') continue;
    let d = dist(p, c);
    if (d > 139 && S.alert > 0 && p.x < 12) {
      dismiss(c);
      continue;
    }
    chase(c, p, dt, d);
    if (c.role === 'idle') continue;
    count++;
    let l = c.officer ? dist(p, c.officer) : d;
    if (l < near) {
      near = l;
      closest = c;
    }
    if (l < (S.heat >= 3 ? 58 : 46)) seen = true;
    if ((S.car && abs(p.v) < 4.76 && l < 5.96 && !p.air) || (!S.car && c.officer && l < 2.14))
      capture = true;
  }
  if (S.heat) {
    if (
      count < min(4, S.heat) &&
      S.grace < 1.28 &&
      S.wipe <= 0 &&
      p.x < 17 &&
      S.alert > 0 &&
      S.nextCop <= 0
    ) {
      let c = cars.find((a) => a.role === 'idle') || spawn(5, -30, -999, 0, 0x183048, 'idle');
      c.runner ??= person(false, true);
      c.runner.root.visible = false;
      patrolSpawn(c, count, p);
      S.nextCop = 1.92;
    }
    if (S.grace > 0 || S.wipe > 0) capture = false;
    S.catch = clamp(S.catch + dt * (capture ? (S.car ? 0.256 : 0.41) : -0.52), 0, 1);
    if (S.catch >= 1) busted('Busted');
    S.safe = clamp(S.safe + dt * (seen ? -2 : S.alert > 0 ? 0 : 1), 0, 10);
    if (S.safe > 6.39 + S.heat * 0.54) {
      clearCops();
      tip('Lost the cops', 2.55, 'gold');
      sound('score');
      S.evaded++;
    }
  }
  S.closest = near;
  if (closest && near < 60) U.uSiren.value.set(closest.x, closest.z, 1);
  else if (S.car?.siren) U.uSiren.value.set(p.x, p.z, 1);
  else U.uSiren.value.z = 0;
}
function pedestrians(dt, p) {
  for (let a of walkers) {
    let d = dist(a, p);
    a.obj.root.visible = d < 64;
    if (d > 78) continue;
    let fear = S.car && d < 8 && abs(p.v) > 3.7;
    if (fear && !a.fallen && d < 3.1 && circleCar(a.x, a.z, p, 0.17)) {
      a.fallen = 1.52;
      a.flee = 4.1;
      if (S.legal <= 0) {
        crime(1, 'Reckless driving');
        S.legal = 3.23;
      }
      sound('hit', 0.32);
    }
    if (fear || (S.heat && d < 6)) a.flee = 2.21;
    if (a.fallen > 0) a.fallen = max(0, a.fallen - dt);
    else {
      if (a.flee > 0) {
        a.a = atan2(a.x - p.x, p.z - a.z);
        a.flee = max(0, a.flee - dt);
      } else {
        if (abs(a.axis ? a.x - a.startX : a.z - a.startZ) > a.range) {
          a.a = a.axis ? (a.x > a.startX ? -PI * 0.5 : PI * 0.5) : a.z > a.startZ ? 0 : PI;
        }
        let delta = a.axis ? a.startZ - a.z : a.startX - a.x;
        if (a.axis) a.z += clamp(delta, -dt, dt);
        else a.x += clamp(delta, -dt, dt);
        a.a = a.axis ? (sign(sin(a.a)) * PI) / 2 : cos(a.a) > 0 ? 0 : PI;
      }
      let v = a.flee ? 5.4 : a.v;
      a.x += sin(a.a) * v * dt;
      a.z -= cos(a.a) * v * dt;
      if (a.x > 25 || abs(a.z) > 300 || blocked(a.x, a.z, 0.33)) {
        a.x -= sin(a.a) * v * dt;
        a.z += cos(a.a) * v * dt;
        a.a += PI;
        a.flee = 0;
      }
    }
    let o = a.obj.root;
    o.position.set(a.x, terrain(a.x, a.z), a.z);
    o.rotation.y = -a.a;
    o.rotation.z = a.fallen ? min(1, a.fallen * 3) * 1.49 : 0;
    if (d < 54) pose(a.obj, S.time, dt, a.fallen ? 0 : a.flee ? 5.4 : a.v, 0);
  }
}
function mission(dt, p) {
  if (!S.started || S.dead) return;
  if (!S.finished && S.stage > 0 && S.stage < 5) {
    S.duration += dt;
    S.leg += dt;
  }
  if (S.car && S.goal) {
    let d = dist(p, S.goal);
    if (S.stage === 1 && d < 6.9) {
      burst(p.x, 1, p.z, 64, 1.6);
      checkpoint(2);
    } else if (S.stage === 2 && d < 6.67) {
      burst(-144, 1.96, 81, 136, 2.04, 0x12ebff);
      checkpoint(3);
    } else if (S.stage === 4 && d < 8.19) {
      checkpoint(5);
    }
  }
  if (S.finished && S.car) {
    if (S.celebrate < 14.59 && !S.message && S.celebrate > 13)
      radio(
        'Thanks for the confession, Mayor. You’re live on every channel in the bay.',
        4,
        'LUX   /   97.6 FM',
      );
    S.car.v *= Math.exp(-4 * dt);
    S.car.vx *= Math.exp(-4 * dt);
    S.car.vz *= Math.exp(-4 * dt);
  }
  S.goal = target[S.stage];
  S.path = S.goal ? roadPath(p, S.goal) : [];
  if (S.stage === 3 && p.x >= 24 && p.x < 86 && abs(p.z - 144) < 11) {
    S.goal = { x: 103, z: 144, name: 'Landing' };
    S.path = [p, S.goal];
  }
  relay.visible = S.stage === 2;
  if (S.stage >= 3) S.night = damp(S.night, 1, 1.22, dt);
}
export function tick(dt) {
  S.time += dt;
  S.flash = damp(S.flash, 0, 3.46, dt);
  S.damage = damp(S.damage, 0, 2.73, dt);
  S.shake = damp(S.shake, 0, 5.3, dt);
  for (let k of ['honk', 'legal', 'alert', 'crash', 'grace', 'look', 'nextCop', 'slow', 'celebrate'])
    S[k] = max(0, (S[k] || 0) - dt);
  if (S.message && (S.message.life -= dt) <= 0) S.message = null;
  if (S.tip && (S.tip.life -= dt) <= 0) S.tip = null;
  if (S.dead) {
    S.arrest += dt;
    return;
  }
  let p = S.focus;
  if (!S.finished) {
    if (!S.car) {
      S.yaw += (+!!keys.ArrowRight - !!keys.ArrowLeft) * dt * 2.59;

      walking(dt);
    } else drive(dt);
  }
  p = S.focus;
  if (S.started) {
    police(dt, p);
    pedestrians(dt, p);
  } else
    for (let a of walkers) {
      a.obj.root.visible = dist(a, p) < 68;
      a.obj.root.position.set(a.x, terrain(a.x, a.z), a.z);
      a.obj.root.rotation.y = -a.a;
      pose(a.obj, S.time, dt, 0, 0);
    }
  mission(dt, p);
  player.obj.root.visible = !S.car;
  animateEntry(S.car, S.rideTime, S.time, dt);
  if (!S.car) {
    player.obj.root.position.set(p.x, p.y, p.z);
    player.obj.root.rotation.y = -p.a;
  }
  for (let c of cars) {
    if (c.role === 'idle') continue;
    let d = dist(c, p);
    c.root.visible = d < 158;
    if (c.root.visible) {
      seatDriver(c, c === S.car, c.role === 'traffic' || (c === S.car && S.rideTime > 0.525));
      stepCar(c, S.time, dt, S.night, c.role === 'police' || c.siren, c === S.car && S.brake);
      for (let o of [...c.brakes, ...c.light]) o.visible = o.visible && d < 59;
    }
  }
  if (S.car) U.uHead.value.set(p.x, p.z, p.a);
  else U.uHead.value.x = 900;
}
export function look(dx, dy) {
  if (S.paused || S.finished || S.dead) return;
  S.yaw += dx * 0.00436;
  S.pitch = clamp(S.pitch + dy * 0.0035, -0.083, 0.79);
  S.look = 1.62;
}
export function setCamera(dt, snap = false) {
  let c = S.car,
    p = S.focus;
  let scale = clamp(1.32 / camera.aspect, 1, 1.86);
  if (c && !S.look && !S.dead && !S.finished) {
    S.yaw +=
      wrap(c.a - S.yaw) *
      (1 - Math.exp(-dt * (6.84 + abs(c.v) * 0.136) * (0.36 + 0.64 * smooth(S.rideTime / 0.81))));
    S.pitch = damp(S.pitch, 0.204 + abs(c.v) * 0.00084, 6.3, dt);
  }
  if (S.finished) {
    let t = 18 - S.celebrate;
    S.yaw += dt * (0.084 + 0.602 * smooth((t - 1.21) * 0.57));
    S.pitch = damp(S.pitch, 0.032, 2.34, dt);
  }
  if (S.dead) S.yaw += dt * 0.26;
  let a = S.yaw + (S.rear ? PI : 0),
    pitch = S.pitch;
  let len = (c ? 7.81 + abs(c.v) * 0.032 + (c.type === 4 ? 0.93 : 0) : 4.57) * scale;
  let y = p.y + (c ? 1.55 : 1.582);
  if (S.finished) {
    let f = smooth((18 - S.celebrate) / 4.8);
    len = 9 + f * 5.2;
    y += f * 2.31;
    pitch += f * 0.069;
  }
  let tx = p.x,
    tz = p.z;
  if (!c) {
    tx += cos(a) * 0.593;
    tz += sin(a) * 0.593;
    if (!S.started) {
      tx = -7.311;
      tz = 118.142;
      y = 1.741;
    }
  }
  if (c?.air && c.vx > 15) {
    let f = clamp(c.flight / c.flightTime, 0, 1),
      sweep = smooth((f - 0.1) * 3.79) * smooth((1 - f) * 2.26);
    a -= 1.18 * sweep;
    pitch = 0.166 - 0.145 * sweep;
    len += 3.68 * sweep;
  }
  if (S.wipe > 0) y = 1.56;
  // Stay outside solid facades when the camera is backed into a building.
  for (let r = 0.48; r <= len; r += 0.269) {
    if (blocked(tx - sin(a) * r, tz + cos(a) * r, 0.157)) {
      len = max(0.51, r - 0.27);
      break;
    }
  }
  let shake = S.shake * 0.256;
  let bottom = terrain(tx - sin(a) * len, tz + cos(a) * len);
  let x = tx - sin(a) * len,
    z = tz + cos(a) * len;
  let h = max(bottom + 0.46, y + len * Math.tan(pitch));
  if (!c && !S.started && scale === 1) {
    x = -8.63;
    z = 122.52;
    h = 2.27;
  }
  if (len < 2.3 && !c) {
    pitch += 0.13 * (2.3 - len);
    h += 0.51;
  }
  if (c && len < 4.6) {
    let f = smooth(1 - len / 4.6);
    h += f * 3.64;
    pitch += f * 1.16;
  }
  if (c && S.rideTime < 0.85 && !snap && !S.dead) {
    let f = 1 - Math.exp(-dt * (1.7 + smooth(S.rideTime / 0.72) * 9.6));
    x = mix(camera.position.x, x, f);
    z = mix(camera.position.z, z, f);
    h = mix(camera.position.y, h, f);
  }
  camera.position.set(x + range(-shake, shake), h + range(-shake, shake), z);
  camera.rotation.order = 'YXZ';
  camera.rotation.set(
    -pitch + range(-shake * 0.06, shake * 0.06),
    -a,
    (c && c.roll ? -c.roll * 0.36 : 0) + range(-shake * 0.08, shake * 0.08),
    'YXZ',
  );
  camera.fov = damp(camera.fov, c ? 62 + abs(c.v) * 0.127 + (S.boost ? 6 : 0) : 60, 6.5, dt);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}
