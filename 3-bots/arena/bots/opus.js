// Обёртка только для показа двух ботов на одной странице (одинаковые имена переменных). Код бота ниже без изменений.
(function(){
// "Avalanche Orchestra": every snowball in the air is simulated tick by tick.
// Movement: 49 candidate paths per snowman are tested against every ball (enemy AND friendly) and the storm,
// then scored for position (range to target, threat from loaded enemies, cover, spacing, zone, gift).
// Throwing: every aim point is tested against ~18 possible enemy reactions; teammates' balls in flight
// are counted, so throws in the same moment become a volley that covers the escape routes.
// Enemy reloads are inferred from the balls they throw, so we know when it is safe to step in.
'use strict';

const DT = 1 / 30;
const ND = 16;
const DIRS = [];
for (let i = 0; i < ND; i++) { const a = i * Math.PI * 2 / ND; DIRS.push([Math.cos(a), Math.sin(a)]); }
const HZ = 30;                 // dodge horizon, ticks
const POS_K = 8;               // tick at which the position is scored
const VAR_FULL = [30, 12, 5];
const VAR_STAND = [30];
const SPREAD_S = [-0.0466, 0, 0.0466];   // +-2.67 deg: centres of thirds of the +-4 deg spread
const FF_S = [-0.0698, -0.035, 0, 0.035, 0.0698];

function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

let PX = 0, PY = 0;
function pushOut(x, y, r, walls) {
  for (let i = 0; i < walls.length; i++) {
    const w = walls[i];
    if (x < w.x - r || x > w.x + w.w + r || y < w.y - r || y > w.y + w.h + r) continue;
    const nx = clamp(x, w.x, w.x + w.w), ny = clamp(y, w.y, w.y + w.h);
    const dx = x - nx, dy = y - ny, d2 = dx * dx + dy * dy;
    if (d2 >= r * r) continue;
    if (d2 > 1e-9) { const d = Math.sqrt(d2); x += dx / d * (r - d); y += dy / d * (r - d); }
    else {
      const l = x - w.x, rr = w.x + w.w - x, t = y - w.y, b = w.y + w.h - y, m = Math.min(l, rr, t, b);
      if (m === l) x -= l + r; else if (m === rr) x += rr + r; else if (m === t) y -= t + r; else y += b + r;
    }
  }
  PX = x; PY = y;
}

function circleHitsRect(cx, cy, r, w) {
  const nx = clamp(cx, w.x, w.x + w.w), ny = clamp(cy, w.y, w.y + w.h);
  const dx = cx - nx, dy = cy - ny;
  return dx * dx + dy * dy < r * r;
}

// segment vs rectangle (Liang-Barsky); returns entry fraction or -1
function segRect(ax, ay, bx, by, rx, ry, rw, rh) {
  let t0 = 0, t1 = 1;
  const dx = bx - ax, dy = by - ay;
  for (let i = 0; i < 4; i++) {
    const P = i === 0 ? -dx : i === 1 ? dx : i === 2 ? -dy : dy;
    const Q = i === 0 ? ax - rx : i === 1 ? rx + rw - ax : i === 2 ? ay - ry : ry + rh - ay;
    if (P === 0) { if (Q < 0) return -1; continue; }
    const r = Q / P;
    if (P < 0) { if (r > t1) return -1; if (r > t0) t0 = r; }
    else { if (r < t0) return -1; if (r < t1) t1 = r; }
  }
  return t0;
}

function losBlocked(ax, ay, bx, by, walls, pad) {
  for (let i = 0; i < walls.length; i++) {
    const w = walls[i];
    if (segRect(ax, ay, bx, by, w.x - pad, w.y - pad, w.w + 2 * pad, w.h + 2 * pad) >= 0) return true;
  }
  return false;
}

// distance along the ray (ox,oy)+(dx,dy)*s at which a ball of radius r meets a wall (Infinity if none)
function wallDist(ox, oy, dx, dy, maxS, walls, r) {
  let best = Infinity;
  const ex = ox + dx * maxS, ey = oy + dy * maxS;
  for (let i = 0; i < walls.length; i++) {
    const w = walls[i];
    const f = segRect(ox, oy, ex, ey, w.x - r, w.y - r, w.w + 2 * r, w.h + 2 * r);
    if (f >= 0) { const s = f * maxS; if (s < best) best = s; }
  }
  return best;
}

function zoneHalf(t) {
  if (t <= 25) return 600;
  return 600 - 540 * Math.min(1, (t - 25) / 25);
}

function wallsAt(walls, dtAhead, t) {
  // predicted walls after dtAhead seconds of thaw
  const k0 = t <= 10 ? 1 : Math.max(0, 1 - (t - 10) / 20);
  const t1 = t + dtAhead;
  const k1 = t1 <= 10 ? 1 : Math.max(0, 1 - (t1 - 10) / 20);
  if (k0 >= 0.999 && k1 >= 0.999) return walls;
  const out = [];
  for (const w of walls) {
    if (k0 <= 0) continue;
    const f = k1 / k0;
    const nw = w.w * f, nh = w.h * f;
    if (Math.min(nw, nh) < 6) continue;
    out.push({ x: w.x + (w.w - nw) / 2, y: w.y + (w.h - nh) / 2, w: nw, h: nh, hp: w.hp });
  }
  return out;
}

const TAUNTS_START = ['Let it snow!', 'Conductor, raise the baton!', 'Tonight: a symphony in white.', 'Hope you brought mittens.', 'Final movement. Fortissimo!'];
const TAUNTS_KO = ['Encore!', 'Snow-vember rain!', 'That one melted.', 'Bravo, bravo!', 'Cold finish.', 'Brr-illiant!'];
const TAUNTS_GIFT = ['Big one loaded!', 'Thanks, Santa!', 'Cannonball ready.'];

registerBot({
  name: 'Avalanche Orchestra',
  plan: 'Simulate every snowball, dodge like ghosts, strike with synchronized 3-ball volleys.',
  think(s, mem) {
    const R = s.rules, W = s.field.w, H = s.field.h;
    const UR = R.unitRadius, SPD = R.speed * DT, t = s.t;
    const me = s.me, en = s.enemies;
    const allWalls = s.walls;

    // ---------------- memory / tracking ----------------
    if (!mem.init) {
      mem.init = true;
      mem.eRel = [0.5, 0.5, 0.5];
      mem.prevE = en.map(e => ({ x: e.x, y: e.y }));
      mem.balls = [];
      mem.storm = [0, 0, 0];
      mem.sayT = -10;
      mem.prevAlive = en.map(e => e.alive);
      mem.prevBig = me.map(u => u.big);
      mem.stats = { nC: 0, hC: 0 };
      mem.wasReady = {};
      mem.shots = [];
      mem.prevEhp = en.map(e => e.hp);
    }
    const eVel = en.map((e, i) => {
      const p = mem.prevE[i];
      let vx = (e.x - p.x) / DT, vy = (e.y - p.y) / DT;
      const sp = Math.hypot(vx, vy);
      if (sp > R.speed) { vx *= R.speed / sp; vy *= R.speed / sp; }
      return [vx, vy];
    });
    for (let i = 0; i < 3; i++) mem.eRel[i] -= DT;

    // ball tracking: distance flown, and enemy throw detection
    const nb = [];
    for (const b of s.balls) {
      let found = null;
      for (const p of mem.balls) {
        if (Math.abs(p.vx - b.vx) < 1e-6 && Math.abs(p.vy - b.vy) < 1e-6 &&
            Math.abs(p.x + p.vx * DT - b.x) < 0.6 && Math.abs(p.y + p.vy * DT - b.y) < 0.6) { found = p; break; }
      }
      const sp = Math.hypot(b.vx, b.vy);
      let dist;
      if (found) dist = found.dist + sp * DT;
      else {
        dist = sp * DT;
        if (!b.mine) {
          const ox = b.x - b.vx / sp * (UR + 4) - b.vx * DT, oy = b.y - b.vy / sp * (UR + 4) - b.vy * DT;
          let bi = -1, bd = 30;
          for (let i = 0; i < en.length; i++) {
            const d = Math.hypot(mem.prevE[i].x - ox, mem.prevE[i].y - oy);
            if (d < bd) { bd = d; bi = i; }
          }
          if (bi >= 0) mem.eRel[bi] = R.reload - DT;
        }
      }
      nb.push({ x: b.x, y: b.y, vx: b.vx, vy: b.vy, dist, mine: b.mine, big: b.big, sp });
    }
    // which of my balls vanished next to an enemy that lost hp -> a hit on that enemy
    for (let ei = 0; ei < en.length; ei++) {
      if (en[ei].hp < mem.prevEhp[ei]) {
        for (const sh of mem.shots) if (!sh.done && sh.ei === ei && t <= sh.tEnd + 0.1) { sh.done = true; sh.hit = true; break; }
      }
    }
    mem.prevEhp = en.map(e => e.hp);
    for (const sh of mem.shots) {
      if (!sh.done && t > sh.tEnd) sh.done = true;
      if (sh.done && !sh.counted) {
        sh.counted = true;
        if (sh.pc >= 0.66) { mem.stats.nC++; if (sh.hit) mem.stats.hC++; }
      }
    }
    if (mem.shots.length > 40) mem.shots = mem.shots.filter(x => !x.counted);
    mem.balls = nb;
    mem.prevE = en.map(e => ({ x: e.x, y: e.y }));

    // storm timers (engine checked last tick's zone against our current position)
    const halfPrev = zoneHalf(t - DT);
    for (let i = 0; i < me.length; i++) {
      const u = me[i];
      if (!u.alive) { mem.storm[i] = 0; continue; }
      if (Math.abs(u.x - 600) > halfPrev) mem.storm[i] += DT; else mem.storm[i] = 0;
    }

    const ours = me.filter(u => u.alive), foes = en.filter(e => e.alive);
    const cmds = me.map(() => ({ move: [0, 0] }));
    if (!ours.length || !foes.length) return cmds;

    // ---------------- strategy ----------------
    const myHP = ours.reduce((a, u) => a + u.hp, 0), enHP = foes.reduce((a, e) => a + e.hp, 0);
    const lead = (ours.length - foes.length) * 10 + (myHP - enHP);
    let mode = 'normal';
    if (t > 42 && lead > 0) mode = 'safe';
    else if (t > 38 && lead < 0) mode = 'push';
    else if (lead >= 10 && t > 30) mode = 'safe';

    let cx = 0, cy = 0;
    for (const u of ours) { cx += u.x; cy += u.y; }
    cx /= ours.length; cy /= ours.length;
    let focus = null, fs = Infinity;
    for (const e of foes) {
      const sc = e.hp * 110 + Math.hypot(e.x - cx, e.y - cy) + (e.big ? -40 : 0);
      if (sc < fs) { fs = sc; focus = e; }
    }

    // gift runner
    let giftRunner = -1, giftPt = null;
    const wallsNow = allWalls;
    if (s.gift) giftPt = { x: s.gift.x, y: s.gift.y };
    else {
      for (const gt of R.giftTimes) {
        if (t < gt && t > gt - 3.5) {
          const wf = wallsAt(allWalls, gt - t + DT, t);
          let gy = 350;
          for (const w of wf) if (circleHitsRect(600, 350, R.giftRadius, w)) { gy = 40; break; }
          giftPt = { x: 600, y: gy, pre: gt - t };
        }
      }
    }
    if (giftPt && !me.some(u => u.alive && u.big)) {
      let best = Infinity, bestE = Infinity;
      for (const u of ours) { const d = Math.hypot(u.x - giftPt.x, u.y - giftPt.y); if (d < best) { best = d; giftRunner = u.id; } }
      for (const e of foes) bestE = Math.min(bestE, Math.hypot(e.x - giftPt.x, e.y - giftPt.y));
      if (best > bestE + 60 && !giftPt.pre) giftRunner = -1;
    }

    // ---------------- ball paths for dodging ----------------
    const wallsDodge = wallsAt(allWalls, 0.5, t);
    const paths = [];
    for (const b of nb) {
      const r = b.big ? R.bigBallRadius : R.ballRadius;
      const xs = [], ys = [];
      let x = b.x, y = b.y, d = b.dist;
      const n = HZ * 2;
      for (let j = 1; j <= n; j++) {
        x += b.vx * DT / 2; y += b.vy * DT / 2; d += b.sp * DT / 2;
        xs.push(x); ys.push(y);
        let dead = d > R.range || x < -20 || x > W + 20 || y < -20 || y > H + 20;
        if (!dead) for (const w of wallsDodge) if (circleHitsRect(x, y, r, w)) { dead = true; break; }
        if (dead) break;
      }
      paths.push({ xs, ys, hr: UR + r, dmg: b.big ? 2 : 1, mine: b.mine });
    }

    // ---------------- movement ----------------
    const HALF = [];
    for (let k = 0; k <= HZ; k++) HALF.push(zoneHalf(t + (k - 1) * DT));
    const planned = {};   // id -> {x,y} at POS_K
    const order = ours.slice().sort((a, b) => a.id - b.id);
    for (const u of order) {
      const i = me.indexOf(u);
      // relevant balls
      const rel = [];
      const reach = SPD * HZ + 40;
      for (const p of paths) {
        let close = false;
        for (let j = 0; j < p.xs.length; j += 3) {
          if (Math.abs(p.xs[j] - u.x) < reach && Math.abs(p.ys[j] - u.y) < reach) { close = true; break; }
        }
        if (close) rel.push(p);
      }
      // target for this snowman
      let tgt = focus;
      if (tgt) {
        const dF = Math.hypot(tgt.x - u.x, tgt.y - u.y);
        for (const e of foes) { const d = Math.hypot(e.x - u.x, e.y - u.y); if (d < dF - 220) tgt = e; }
      }

      let best = null, bestScore = -Infinity;
      const nearW = [];
      for (const w of wallsDodge) {
        if (u.x > w.x - reach && u.x < w.x + w.w + reach && u.y > w.y - reach && u.y < w.y + w.h + reach) nearW.push(w);
      }
      const stormOn = t + HZ * DT > 25 && Math.abs(u.x - 600) > zoneHalf(t + HZ * DT) - SPD * HZ - 5;
      const needFull = rel.length > 0 || stormOn;
      const KK = needFull ? HZ : POS_K;
      const pxs = new Float64Array(KK + 1), pys = new Float64Array(KK + 1);
      for (let di = -1; di < ND; di++) {
        const ddx = di < 0 ? 0 : DIRS[di][0], ddy = di < 0 ? 0 : DIRS[di][1];
        let x = u.x, y = u.y;
        pxs[0] = x; pys[0] = y;
        for (let k = 1; k <= KK; k++) {
          if (di >= 0) {
            x += ddx * SPD; y += ddy * SPD;
            if (nearW.length) { pushOut(x, y, UR, nearW); x = PX; y = PY; }
            x = clamp(x, UR, W - UR); y = clamp(y, UR, H - UR);
          }
          pxs[k] = x; pys[k] = y;
        }
        const vars = di < 0 ? VAR_STAND : (needFull ? VAR_FULL : VAR_STAND);
        for (const nv of vars) {
          let danger = 0;
          if (needFull) {
            let storm = mem.storm[i];
            for (let k = 1; k <= HZ; k++) {
              const kk = k < nv ? k : nv;
              const x = pxs[kk], y = pys[kk];
              for (let pi = 0; pi < rel.length; pi++) {
                const p = rel[pi];
                if (p.hitK === k * 1000 + nv || p.done) continue;
                for (let jj = 2 * k - 2; jj <= 2 * k - 1 && jj < p.xs.length; jj++) {
                  const dx = p.xs[jj] - x, dy = p.ys[jj] - y, d2 = dx * dx + dy * dy;
                  if (d2 < p.hr * p.hr) { danger += p.dmg * 10 * (1 + (HZ - k) / HZ); p.done = true; break; }
                  const m = p.hr + 5;
                  if (d2 < m * m) danger += 0.15 * (m - Math.sqrt(d2));
                }
              }
              if (stormOn) {
                if (Math.abs(x - 600) > HALF[k]) { storm += DT; if (storm >= 2) { danger += 10; storm -= 2; } } else storm = 0;
              }
            }
            for (const p of rel) p.done = false;
          }
          const kp = POS_K < nv ? POS_K : nv;
          const posX = pxs[kp], posY = pys[kp];
          const sc = -danger + posScore(u, i, posX, posY, tgt);
          if (sc > bestScore) { bestScore = sc; best = [ddx, ddy]; best.px = posX; best.py = posY; }
        }
      }
      cmds[i].move = [best[0], best[1]];
      planned[u.id] = { x: best.px, y: best.py, mx: best[0], my: best[1] };
    }

    function posScore(u, i, x, y, tgt) {
      const tA = POS_K * DT;
      let sc = 0;
      // zone
      const half = zoneHalf(t + tA);
      const out = Math.abs(x - 600) - half;
      if (out > -10) sc -= (out + 10) * 0.03 + 0.3;
      if (out > 0) {
        const stormAt = (Math.abs(u.x - 600) > zoneHalf(t) ? mem.storm[i] : 0) + tA;
        const back = out / (R.speed - (t > 24 && t < 50 ? 21.6 : 0));
        if (stormAt + back > 1.55) sc -= 20 + out * 0.1;
      }
      // edges
      const m = Math.min(x - UR, W - UR - x, y - UR, H - UR - y);
      if (m < 40) sc -= (40 - m) * 0.015;
      // friends
      for (const f of ours) {
        if (f.id === u.id) continue;
        const pf = planned[f.id] || f;
        const d = Math.hypot(pf.x - x, pf.y - y);
        if (d < 90) sc -= (90 - d) * 0.02;
      }
      // gift
      if (u.id === giftRunner && giftPt) {
        let gx = giftPt.x, gy = giftPt.y;
        if (giftPt.pre && giftPt.pre > 0.4) { gx -= 45; }
        sc -= Math.hypot(gx - x, gy - y) * 0.03;
      }
      // threat of loaded enemies
      const thW = mode === 'safe' ? 5 : mode === 'push' ? 1.8 : 3;
      let nLos = 0;
      for (let ei = 0; ei < en.length; ei++) {
        const e = en[ei];
        if (!e.alive) continue;
        const ready = clamp(1 - (mem.eRel[ei] - tA) / 0.45, 0, 1);
        const d = Math.hypot(e.x - x, e.y - y);
        if (d > 520) continue;
        const blocked = losBlocked(e.x, e.y, x, y, allWalls, 2);
        if (blocked) continue;
        if (ready > 0) nLos++;
        const k = clamp((270 - d) / 170, 0, 1);
        sc -= ready * thW * k * k * (e.big ? 1.6 : 1);
        if (d < 120) sc -= (120 - d) * 0.02;
      }
      if (nLos >= 2) sc -= 0.25 * (nLos - 1);
      // escape room: hugging a wall that does not shield us from a loaded enemy blocks half the dodges
      if (nLos > 0) {
        for (const w of allWalls) {
          const nx = clamp(x, w.x, w.x + w.w), ny = clamp(y, w.y, w.y + w.h);
          const g = Math.hypot(x - nx, y - ny) - UR;
          if (g < 22) sc -= 0.35 * (22 - Math.max(0, g)) / 22 * Math.min(2, nLos);
        }
      }
      // range to target
      if (tgt) {
        const d = Math.hypot(tgt.x - x, tgt.y - y);
        let want = u.reload < 0.55 ? 230 : 330;
        if (mode === 'safe') want += 120;
        if (mode === 'push') want -= 40;
        if (t < 3) want = 260;
        sc -= Math.abs(d - want) * 0.01;
        const blocked = losBlocked(x, y, tgt.x, tgt.y, allWalls, 3);
        if (u.reload < 0.45 && blocked) sc -= 0.5;
        if (u.reload > 0.6 && !blocked) sc -= 0.15;
      }
      return sc;
    }

    // ---------------- throwing ----------------
    // enemy behaviour trajectories: continue, stand, 16 dirs (1 tick delay)
    const shooters = ours.filter(u => u.reload <= 0);
    // nothing worth throwing last tick and nobody new is ready: think about it again next tick
    const newReady = shooters.some(u => !mem.wasReady[u.id]);
    for (const u of me) mem.wasReady[u.id] = u.alive && u.reload <= 0;
    if (!shooters.length) return finish();
    if (!newReady && mem.skipNext) { mem.skipNext = false; return finish(); }
    mem.skipNext = true;
    const KMAX = 48;
    const wallsShot = wallsAt(allWalls, 0.4, t);
    const eTraj = [];
    for (let ei = 0; ei < en.length; ei++) {
      const e = en[ei];
      if (!e.alive) { eTraj.push(null); continue; }
      const v = eVel[ei];
      const trajs = [];
      for (let b = 0; b < 2 + ND; b++) {
        const xs = new Float64Array(KMAX + 1), ys = new Float64Array(KMAX + 1);
        let x = e.x, y = e.y;
        xs[0] = x; ys[0] = y;
        for (let k = 1; k <= KMAX; k++) {
          let mx, my;
          if (k === 1 || b === 0) { mx = v[0] * DT; my = v[1] * DT; }
          else if (b === 1) { mx = 0; my = 0; }
          else { mx = DIRS[b - 2][0] * SPD; my = DIRS[b - 2][1] * SPD; }
          if (mx || my) {
            x += mx; y += my;
            pushOut(x, y, UR, wallsShot); x = clamp(PX, UR, W - UR); y = clamp(PY, UR, H - UR);
          }
          xs[k] = x; ys[k] = y;
        }
        trajs.push({ xs, ys });
      }
      eTraj.push(trajs);
    }

    // coverage by my balls already in flight
    const cover = en.map((e, ei) => {
      const c = new Float64Array(2 + ND);
      if (!eTraj[ei]) return c;
      for (const b of nb) {
        if (!b.mine) continue;
        const sp = b.sp, dx = b.vx / sp, dy = b.vy / sp;
        const r = b.big ? R.bigBallRadius : R.ballRadius;
        const maxS = Math.max(0, R.range - b.dist);
        const sw = Math.min(maxS, wallDist(b.x, b.y, dx, dy, maxS, wallsShot, r));
        for (let bh = 0; bh < 2 + ND; bh++) {
          if (c[bh] >= 1) continue;
          if (rayHits(b.x, b.y, dx, dy, sp, 0, sw, eTraj[ei][bh], UR + r)) c[bh] = 1;
        }
      }
      return c;
    });

    // returns true if a ball starting at (ox,oy) (+off along dir) hits trajectory tr
    function rayHits(ox, oy, dx, dy, sp, off, maxS, tr, hr) {
      const stepS = sp * DT / 2;
      const hr2 = hr * hr;
      const a0 = (tr.xs[0] - ox) * dx + (tr.ys[0] - oy) * dy;
      const k0 = Math.max(1, Math.floor((a0 - hr - off) / (2 * stepS + SPD)) - 1);
      for (let k = k0; k <= KMAX; k++) {
        const tx = tr.xs[k], ty = tr.ys[k];
        const a = (tx - ox) * dx + (ty - oy) * dy;
        const s2 = off + stepS * 2 * k;
        if (s2 + hr < a) continue;
        const s1 = s2 - stepS;
        if (s1 - hr > a) return false;
        for (let q = 0; q < 2; q++) {
          const ss = q ? s2 : s1;
          if (ss > maxS + stepS) return false;
          const bx = ox + dx * ss, by = oy + dy * ss;
          const ex = bx - tx, ey = by - ty;
          if (ex * ex + ey * ey < hr2) return true;
        }
      }
      return false;
    }

    function friendRisk(u, ang, sp, r) {
      // would this ball hit a teammate (planned move then standing)?
      for (const f of ours) {
        if (f.id === u.id) continue;
        const pl = planned[f.id];
        for (const da of FF_S) {
          const dx = Math.cos(ang + da), dy = Math.sin(ang + da);
          const off = UR + 4;
          for (let mode2 = 0; mode2 < 2; mode2++) {
            let x = f.x, y = f.y;
            const stepS = sp * DT / 2;
            for (let k = 1; k <= KMAX; k++) {
              if (mode2 === 0 && pl && k <= 10) { x += pl.mx * SPD; y += pl.my * SPD; }
              const a = (x - u.x) * dx + (y - u.y) * dy;
              const s2 = off + stepS * 2 * k;
              if (s2 + 40 < a) continue;
              if (s2 - stepS - 40 > a) break;
              for (let q = 0; q < 2; q++) {
                const ss = q ? s2 : s2 - stepS;
                const bx = u.x + dx * ss, by = u.y + dy * ss;
                if (Math.hypot(bx - x, by - y) < UR + r + 8) return true;
              }
            }
          }
        }
      }
      return false;
    }

    // ---- candidate shots: per shooter, per enemy, per aim -> hit probability per enemy reaction ----
    const NB = 2 + ND;
    const st = mem.stats;
    const est = (st.hC + 1) / (st.nC + 2);          // how often a "would hit if he keeps walking" ball really hits
    const aC = 0.6 * est, aS = 0.6 * (1 - est), aR = 0.4;
    const Ev = P => {
      let mn = 1, sm = 0;
      for (let k = 0; k < NB; k++) { const v = P[k]; sm += v; if (v < mn) mn = v; }
      return aC * P[0] + aR * sm / NB + aS * mn;
    };
    const cands = new Map();
    for (const u of shooters) {
      const sp = u.big ? R.bigBallSpeed : R.ballSpeed;
      const r = u.big ? R.bigBallRadius : R.ballRadius;
      const hr = UR + r;
      for (let ei = 0; ei < en.length; ei++) {
        const e = en[ei];
        const list = [];
        cands.set(u.id * 10 + ei, list);
        if (!e.alive || !eTraj[ei]) continue;
        const d0 = Math.hypot(e.x - u.x, e.y - u.y);
        if (d0 > R.range + 40) continue;
        const trajs = eTraj[ei];
        const aims = [];
        for (let bh = 0; bh < trajs.length; bh++) {
          const tr = trajs[bh];
          let k = Math.min(KMAX, Math.round(Math.max(0, d0 - UR - 4) / (sp * DT)));
          for (let it = 0; it < 3; it++) {
            const dd = Math.hypot(tr.xs[k] - u.x, tr.ys[k] - u.y);
            k = Math.min(KMAX, Math.max(1, Math.round(Math.max(0, dd - UR - 4) / (sp * DT))));
          }
          const ax = tr.xs[k], ay = tr.ys[k];
          let dup = false;
          for (const q of aims) if (Math.abs(q[0] - ax) < 8 && Math.abs(q[1] - ay) < 8) { dup = true; break; }
          if (!dup) aims.push([ax, ay]);
        }
        for (const q of aims) {
          const ang0 = Math.atan2(q[1] - u.y, q[0] - u.x);
          const pv = new Float64Array(NB);
          let any = false;
          for (const da of SPREAD_S) {
            const ang = ang0 + da, dx = Math.cos(ang), dy = Math.sin(ang);
            const ox = u.x + dx * (UR + 4), oy = u.y + dy * (UR + 4);
            const sw = Math.min(R.range, wallDist(ox, oy, dx, dy, R.range, wallsShot, r));
            for (let bh = 0; bh < NB; bh++) {
              if (rayHits(ox, oy, dx, dy, sp, 0, sw, trajs[bh], hr)) { pv[bh] += 1 / SPREAD_S.length; any = true; }
            }
          }
          if (any) list.push({ u, ei, a: q, ang0, pv, sp, r });
        }
      }
    }

    // ---- greedy volley building ----
    let avail = shooters.slice();
    for (let pass = 0; pass < 3 && avail.length; pass++) {
      let bestT = null;
      for (let ei = 0; ei < en.length; ei++) {
        const e = en[ei];
        if (!e.alive || !eTraj[ei]) continue;
        let P = Float64Array.from(cover[ei]);
        let E0 = Ev(P);
        const plan = [];
        const used = new Set();
        let total = 0;
        for (;;) {
          let bm = 0, bc = null, bP = null;
          for (const u of avail) {
            if (used.has(u.id)) continue;
            for (const c of cands.get(u.id * 10 + ei) || []) {
              const NP = new Float64Array(NB);
              for (let k = 0; k < NB; k++) NP[k] = 1 - (1 - P[k]) * (1 - c.pv[k]);
              const dm = (u.big ? 2 : 1);
              const kill = e.hp <= dm ? 1.3 : 1;
              let m = (Ev(NP) - E0) * dm * kill * (e.big ? 1.15 : 1);
              if (u.big) m -= 0.45;          // big balls only for very good chances
              if (m > bm) { bm = m; bc = c; bP = NP; }
            }
          }
          const thr = mode === 'push' ? 0.24 : 0.3;
          if (!bc || bm < thr) break;
          plan.push({ c: bc, m: bm }); used.add(bc.u.id); total += bm; P = bP; E0 = Ev(P);
        }
        if (plan.length && (!bestT || total > bestT.total)) bestT = { ei, plan, total, P };
      }
      if (!bestT) break;
      // hold a lone, unconvincing shot if a teammate is about to reload: fire together instead
      if (bestT.plan.length === 1 && bestT.plan[0].m < 0.6) {
        const sh = bestT.plan[0].c.u;
        const soon = ours.some(f => f.id !== sh.id && f.reload > 0 && f.reload < 0.3);
        if (soon) { avail = avail.filter(u => u.id !== sh.id); continue; }
      }
      for (const pl of bestT.plan) {
        const c = pl.c, u = c.u;
        if (friendRisk(u, c.ang0, c.sp, c.r)) continue;
        cmds[me.indexOf(u)].throw = [c.a[0], c.a[1]];
        mem.skipNext = false;
        mem.shots.push({ ei: c.ei, pc: c.pv[0], t: t, tEnd: t + Math.hypot(c.a[0] - u.x, c.a[1] - u.y) / c.sp + 0.25, hit: false });
      }
      cover[bestT.ei] = bestT.P;
      const usedIds = new Set(bestT.plan.map(pl => pl.c.u.id));
      avail = avail.filter(u => !usedIds.has(u.id));
    }

    return finish();

    function finish() {
    for (let ei = 0; ei < en.length; ei++) {
      if (mem.prevAlive[ei] && !en[ei].alive && t - mem.sayT > 1.5) {
        const u = ours[Math.floor(t * 7) % ours.length];
        cmds[me.indexOf(u)].say = TAUNTS_KO[(s.round + ei + Math.floor(t)) % TAUNTS_KO.length]; mem.sayT = t;
      }
    }
    mem.prevAlive = en.map(e => e.alive);
    for (let i = 0; i < me.length; i++) {
      if (me[i].alive && me[i].big && !mem.prevBig[i] && t - mem.sayT > 1) { cmds[i].say = TAUNTS_GIFT[s.round % TAUNTS_GIFT.length]; mem.sayT = t; }
    }
    mem.prevBig = me.map(u => u.big);
    if (t < DT * 1.5 && me[1].alive) cmds[1].say = TAUNTS_START[(s.round - 1) % TAUNTS_START.length];
    return cmds;
    }
  }
});

})();
