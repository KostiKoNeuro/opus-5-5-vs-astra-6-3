// Обёртка только для показа двух ботов на одной странице (одинаковые имена переменных). Код бота ниже без изменений.
(function(){
// Cold Snap | Snowball Arena
// Positions in pixels, cooldowns in ticks. All tracking resets every round.
(() => {
  'use strict';
  const { min, max, sqrt, abs, sin, cos, PI, round } = Math;
  const STEP = 110 / 30;
  const REACH = 123; // Step out of the return throw as we release ours.
  const sq = x => x*x;
  const len = (x, y) => sqrt(x*x+y*y);
  const dist = (a, b) => len(b.x-a.x, b.y-a.y);
  const clamp = (x, a, b) => max(a, min(b, x));
  const dirs = [];
  for (let i = 0; i < 24; i++) dirs.push([cos(PI*i/12), sin(PI*i/12)]);

  // Separating axes for a segment and a padded wall rectangle.
  function block(x, y, dx, dy, w, r) {
    let l = w.x-r-x, a = w.y-r-y, h = l+w.w+2*r, b = a+w.h+2*r;
    if (dx >= 0 ? l > dx || h < 0 : l > 0 || h < dx) return false;
    if (dy >= 0 ? a > dy || b < 0 : a > 0 || b < dy) return false;
    let u = l*dy, v = h*dy, s = dx*a, t = dx*b;
    return min(u, v) <= max(s, t) && max(u, v) >= min(s, t);
  }

  function clear(a, b, W, r) {
    for (const w of W) if (block(a.x, a.y, b.x-a.x, b.y-a.y, w, r)) return false;
    return true;
  }
  function project(q, W, r) {
    let x = clamp(q.x, 18, 1182), y = clamp(q.y, 18, 682);
    for (const w of W) {
      let a = x-w.x+r, b = w.x+w.w+r-x, c = y-w.y+r, d = w.y+w.h+r-y;
      let k = min(a, b, c, d);
      if (k > 0) {
        if (k === a) x -= a;
        else if (k === b) x += b;
        else if (k === c) y -= c;
        else y += d;
      }
    }
    return {x, y};
  }
  // Straight paths are cheap. For detours, run A* on a shared graph of
  // wall corners. Rebuild on destruction and periodically during the thaw.
  function route(p, q, W, m) {
    const b = project(q, W, 19);
    if (clear(p, b, W, 17)) return b;
    const a = project(p, W, 17.5);
    if (clear(a, b, W, 17)) return b;
    if (!m.graph || !m.graph.length || m.nw !== W.length || m.tick >= m.refresh) {
      let g = m.graph = [];
      m.refresh = max(301, m.tick+6);
      m.nw = W.length;
      for (const w of W) for (const x of [w.x-19, w.x+w.w+19])
        for (const y of [w.y-19, w.y+w.h+19]) g.push({x, y, edges: []});
      for (let i = 0; i < g.length; i++) for (let j = 0; j < i; j++) {
        let u = g[i], v = g[j];
        if (clear(u, v, W, 17)) {
          let d = dist(u, v);
          u.edges.push([v, d]); v.edges.push([u, d]);
        }
      }
    }
    let g = m.graph;
    for (const v of g) {
      v.seen = false;
      v.h = dist(v, b);
      v.d = clear(a, v, W, 17) ? dist(a, v) : 1e6;
      v.first = v;
    }
    for (; ; ) {
      let best = 1e6, v = null;
      for (const u of g) if (!u.seen && u.d+u.h < best) { best = u.d+u.h; v = u; }
      if (!v) return b;
      if (clear(v, b, W, 17)) {
        if (dist(p, v.first) < 3) return v === v.first ? b : v;
        return v.first;
      }
      v.seen = true;
      for (const edge of v.edges) {
        const u = edge[0], d = v.d+edge[1];
        if (d < u.d) {u.d = d; u.first = v.first; }
      }
    }
  }

  // A newly seen ball has travelled one tick from the muzzle. The enemy
  // reload timer is private, so associate the launch point with a thrower.
  function observe(s, m) {
    const tick = m.tick = round(s.t*30);
    if (!m.en) {
      m.en = s.enemies.map(e => ({x: e.x, y: e.y, vx: 0, vy: 0, ready: 16}));
      m.us = s.me.map(p => ({x: p.x, y: p.y, hp: p.hp, mx: 0, my: 0, storm: 0}));
      m.last = [];
      m.focus = 1;
      m.quietUntil = 0;
      m.volley = 0; m.baitUntil = 0;
    }
    const balls = [];
    for (const b of s.balls) {
      const speed = b.big ? 340 : 420, dx = b.vx/30, dy = b.vy/30;
      let age = 1;
      for (const prev of m.last) if (prev.vx === b.vx && prev.vy === b.vy && abs(prev.x+dx-b.x) < 0.01 && abs(prev.y+dy-b.y) < 0.01) {
        age = prev.age+1;
        break;
      }
      if (age === 1 && !b.mine) {
        let best = 1e6, who = null;
        for (const e of m.en) {
          const d = len(e.x-b.x+dx+22*b.vx/speed, e.y-b.y+dy+22*b.vy/speed);
          if (d < best) {best = d; who = e; }
        }
        if (best < 1) {
          who.ready = tick+35;
          let range = 1200;
          for (const a of m.us) if (a.hp > 0) range = min(range, dist(a, who));
          m.volley = clamp(m.volley+(range > 148 ? 1 : -1), 0, 7);
          if (m.volley >= 3) m.baitUntil = tick+58;
        }
      }
      balls.push({x: b.x, y: b.y, vx: b.vx, vy: b.vy, dx, dy, age, big: b.big, mine: b.mine,
        life: (b.big ? 115 : 93)-age*2, r: b.big ? 30 : 24});
    }
    m.last = balls;
    for (const e of s.enemies) {
      const h = m.en[e.id];
      e.vx = h.vx = 0.6*h.vx+12*(e.x-h.x);
      e.vy = h.vy = 0.6*h.vy+12*(e.y-h.y);
      e.cd = max(0, h.ready-tick);
      h.x = e.x; h.y = e.y;
    }
    for (const p of s.me) {
      const h = m.us[p.id];
      h.x = p.x; h.y = p.y; h.hp = p.hp;
      h.storm = p.x < s.zone.x0 || p.x > s.zone.x1 ? (h.storm+1)%60 : 0;
      p.cd = round(p.reload*30);
    }
    return balls;
  }

  // Focus on an isolated or damaged opponent. A switching cost prevents
  // the whole team from changing direction whenever two scores cross.
  function hunt(m, U, E) {
    let best = Infinity, target = null;
    for (const e of E) {
      let cost = e.hp*82-(m.focus === e.id ? 96 : 0)-e.cd*2-(e.big ? 50 : 0), nearest = 1000, support = 500;
      for (const p of U) {
        let d = dist(e, p);
        nearest = min(nearest, d);
        cost += d/U.length;
      }
      for (const t of E) if (t !== e) support = min(support, dist(t, e));
      cost += nearest*0.35-support*0.3;
      if (cost < best) {best = cost; target = e; }
    }
    m.focus = target.id;
    return target;
  }

  // Rank teammates across the direction of pursuit. The two wings lead
  // the runner on opposite sides, then narrow their spacing as they close.
  function goal(p, s, m, U, E, f) {
    let nearest = f, close = dist(f, p);
    for (const e of E) if (dist(e, p) < close) { nearest = e; close = dist(e, p); }
    let target = close < 180 && dist(p, f) > close+180 ? nearest : f;
    let d = dist(p, target), lead = clamp((d-70)/210, 0, 1.35);
    let x = target.x+lead*target.vx, y = target.y+lead*target.vy;
    let cx = 0, cy = 0;
    for (const u of U) {cx += u.x-target.x; cy += u.y-target.y; }
    let l = max(1, len(cx, cy));
    let rank = 0;
    for (const u of U) if (u !== p) rank += ((u.x-p.x)*cy-(u.y-p.y)*cx > 0 ? -0.5 : 0.5);
    let spread = clamp((d-65)*0.6, 0, 128);
    x += rank*spread*cy/l; y -= rank*spread*cx/l;
    if (p.big) {x = target.x; y = target.y; }
    if (m.giftId === p.id) {x = m.gift.x; y = m.gift.y; }
    let limit = s.zone.x0;
    if (limit > 0) x = clamp(x, limit+16, 1200-limit-16);
    let q = route(p, {x, y}, s.walls, m);
    let dx = q.x-p.x, dy = q.y-p.y, r = max(8, len(dx, dy));
    return [dx/r, dy/r];
  }

  // Send the nearest available player, including a head start before spawn.
  function gift(s, m, U) {
    m.giftId = -1;
    let g = s.gift;
    if (!g && ((s.t > 12 && s.t <= 15) || (s.t > 32 && s.t <= 35))) {
      g = {x: 600, y: 350};
      for (const w of s.walls) if (w.x <= 600 && w.x+w.w >= 600 && w.y < 350 && w.y+w.h > 350) g.y = 40;
    }
    if (!g) return;
    let best = s.gift ? 430 : 320;
    for (const p of U) if (!p.big && dist(p, g) < best) {
      m.giftId = p.id; m.gift = g; best = dist(p, g);
    }
  }

  // Clip the forecast at the first wall impact. Keep the last half step,
  // since a snowman touching a wall can be hit on that same step.
  function predict(b, W) {
    b.end = min(42, b.life);
    let dx = b.dx/2, dy = b.dy/2;
    for (const w of W) {
      const r = b.r-18;
      if (!block(b.x, b.y, dx*b.end, dy*b.end, w, r)) continue;
      for (let k = 1; k < b.end; k++) {
        let x = b.x+k*dx, y = b.y+k*dy;
        if (sq(x-clamp(x, w.x, w.x+w.w))+sq(y-clamp(y, w.y, w.y+w.h)) < sq(r-0.6)) {
          b.end = k; break;
        }
      }
    }
  }

  // Replay both ball half-steps against a candidate path. Wall push-out
  // happens before the checks. Keep one minimum clearance per snowball.
  function danger(p, first, second, turn, frames, threats, walls) {
    let x = p.x, y = p.y, score = 0;
    for (const b of threats) b.gap = 99;
    for (let k = 1; k <= frames; k++) {
      const dir = k <= turn ? first : second;
      x += STEP*dir[0]; y += STEP*dir[1];
      for (const w of walls) {
        const dx = x-clamp(x, w.x, w.x+w.w), dy = y-clamp(y, w.y, w.y+w.h);
        const d2 = dx*dx+dy*dy;
        if (d2 < 324 && d2 > 0) {let a = 18/sqrt(d2)-1; x += dx*a; y += dy*a; }
      }
      x = clamp(x, 18, 1182); y = clamp(y, 18, 682);
      for (let j = 0; j < threats.length; j++) {
        const b = threats[j];
        if (k*2-1 > b.end) continue;
        const dx = x-(b.x+k*b.dx), dy = y-(b.y+k*b.dy);
        const d2 = min(2*k <= b.end ? dx*dx+dy*dy : 1e6, sq(dx+b.dx*0.5)+sq(dy+b.dy*0.5));
        b.gap = min(b.gap, sqrt(d2)-b.r);
      }
    }
    for (const b of threats) {
      const gap = b.gap;
      if (gap < 0.005) score -= (b.big ? 2 : 1)*(500-min(0, gap)*2);
      if (gap < 8) score -= sq(8-max(-1, gap))*0.36;
    }
    return score;
  }

  function steer(p, g, s, m, U, E, balls) {
    const h = m.us[p.id], threats = [], walls = [], friends = [], risks = [];
    let frames = 0;
    for (const b of balls) {
      const x = p.x-b.x, y = p.y-b.y;
      const l2 = b.dx*b.dx+b.dy*b.dy, t = (x*b.dx+y*b.dy)/l2;
      if (t < 0.1 || t > 29) continue;
      const k = min(b.end/2, t);
      if (sq(x-b.dx*k)+sq(y-b.dy*k) > sq(b.r+STEP*(k+1)+11)) continue;
      threats.push(b); frames = max(frames, min(21, round(t)+6));
    }
    for (const w of s.walls) if (abs(p.x-w.x-w.w/2) < 98+w.w/2 && abs(p.y-w.y-w.h/2) < 98+w.h/2) walls.push(w);
    for (const a of U) if (a !== p && dist(a, p) < 195) friends.push(a);
    for (const e of E) {
      const r = dist(p, e);
      if (r > 246) continue;
      const canStrike = p.cd+4 < e.cd;
      // Spend their reload window closing in. When our own shot is gone,
      // open the gap again before they can answer.
      let safe = 105;
      if (canStrike) safe = 138 - (e.cd-3)*4.4;
      else if (p.cd > 0) safe = 160;
      else if (m.protect) safe = 185;
      else if (m.bait) safe = 149;
      if (e.big && p.cd) safe += 8;
      if (r > safe+65) continue;
      const v = ((p.x-e.x)*e.vx+(p.y-e.y)*e.vy)/r;
      const horizon = v < -30 ? 0.086 : 0.2;
      risks.push({x: e.x+e.vx*horizon, y: e.y+e.vy*horizon, safe,
        duel: !p.cd && !e.cd && r > REACH && r < REACH+9, e});
    }
    const running = (m.protect || p.cd > 0) && risks.length > 0;
    let best = -1e10, move = g;
    for (let i = -1; i <= dirs.length; i++) {
      const dir = i === -1 ? g : i === dirs.length ? [0, 0] : dirs[i];
      const vx = dir[0], vy = dir[1];
      let score = (vx*g[0]+vy*g[1])*(running ? 5 : 10)+0.75*(vx*h.mx+vy*h.my);
      if (frames) score += danger(p, dir, dir, frames, frames, threats, walls);

      const fx = p.x+vx*36, fy = p.y+vy*36;
      for (const risk of risks) {
        // Brake on the last step into a duel. At full closing speed,
        // both players can otherwise cross the dodge limit in one tick.
        if (risk.duel) {
          const nd = len(p.x+STEP*vx-risk.e.x, p.y+STEP*vy-risk.e.y)-STEP;
          score -= 5*max(0, REACH-1.2-nd);
        }
        let d = len(p.x+vx*24-risk.x, p.y+vy*24-risk.y);
        if (d < risk.safe) score -= (risk.safe-d)*(p.cd > 0 ? 0.92 : 0.64);
      }
      const edge = min(fx-18, fy-18, 1182-fx, 682-fy);
      if (edge < 10) score += (running ? 0.52 : 0.22)*(edge-10);
      if (running) {
        const reach = min(96, p.cd*STEP+25);
        const ex = p.x+vx*reach, ey = p.y+vy*reach;
        const outer = min(ex-18, ey-18, 1182-ex, 682-ey);
        if (outer < 12) score -= 0.085*(12-outer);
        for (const w of walls) {
          let dx = ex-clamp(ex, w.x, w.x+w.w), dy = ey-clamp(ey, w.y, w.y+w.h);
          if (dx*dx+dy*dy < 900) score -= (30-len(dx, dy))*0.25;
          else if (block(p.x, p.y, vx*reach, vy*reach, w, 14)) score -= 6;
        }
        score += ((600-p.x)*vx+(350-p.y)*vy)*0.004;
      }
      if (s.zone.x0 > 0) {
        const outside = abs(fx-600)-600+min(540, s.zone.x0+7);
        if (outside > 0) score -= outside*(0.45+h.storm*h.storm*0.0015);
      }
      for (const w of walls) {
        const dx = fx-clamp(fx, w.x, w.x+w.w), dy = fy-clamp(fy, w.y, w.y+w.h);
        const d2 = dx*dx+dy*dy;
        if (d2 < 400) score -= (running ? 0.77 : 0.26)*(20-sqrt(d2));
      }
      for (const u of friends) {
        const a = m.us[u.id];
        const d = len(fx-u.x-a.mx*18, fy-u.y-a.my*18);
        if (d < 100) score -= (100-d)*(running ? 0.07 : 0.145);
        if (d < 43) score -= (43-d)*0.3;
      }
      if (score > best) {best = score; move = dir; }
    }
    // If every straight line gets hit, test a change of direction between
    // impacts. Keep the planned turning time when re-evaluating next tick.
    if (best < -395 && frames >= 2 && (threats.length > 1 || walls.length)) {
      let turn = clamp(round((frames-5)*0.63), 1, frames-1);
      if (h.escape && h.escape.until > m.tick) turn = h.escape.until-m.tick;
      let found = false, quality = 0;
      for (let i = 0; i < dirs.length; i += 2) for (let j = 0; j < dirs.length; j += 2) {
        let a = dirs[i], b = dirs[j];
        let loss = danger(p, a, b, turn, frames, threats, walls);
        if (loss < -400) continue;
        let val = loss+g[0]*b[0]+g[1]*b[1];
        if (!found || val > quality) {
          move = a; found = true; quality = val;
        }
      }
      if (found) h.escape = {until: m.tick+turn};
    }
    h.mx = move[0]; h.my = move[1];
    return move;
  }

  // A close pair brackets the target. Aim either side of its centre so
  // moving across one line takes the runner straight into the other.
  function bracket(s, U, E, cmds) {
    let best = 0, pair = null;
    for (const e of E) {
      if (e.cd > 7) continue;
      for (let i = 0; i < U.length-1; i++) for (let j = i+1; j < U.length; j++) {
        let a = U[i], b = U[j];
        if (a.cd || b.cd || a.big || b.big) continue;
        let d = dist(a, e), r = dist(b, e), near = min(d, r), far = max(d, r);
        if (near < 118 || near > 156 || far > 176 || far-near > 28) continue;
        const ax = (e.x-a.x)/d, ay = (e.y-a.y)/d, bx = (e.x-b.x)/r, by = (e.y-b.y)/r;
        if (ax*bx+ay*by < 0.28) continue;
        let side = ax*by-ay*bx > 0 ? 1 : -1;
        const w = 14;
        let p = {x: e.x+e.vx*0.03-ay*w*side, y: e.y+e.vy*0.03+ax*w*side};
        let q = {x: e.x+e.vx*0.03+by*w*side, y: e.y+e.vy*0.03-bx*w*side};
        if (!clean(a, p, s, U) || !clean(b, q, s, U)) continue;
        const value = 400-far-0.3*near-e.hp*24;
        if (value > best) {best = value; pair = {a, b, p, q}; }
      }
    }
    if (pair) {
      const {a, b, p, q} = pair;
      cmds[a.id].throw = [p.x, p.y]; cmds[b.id].throw = [q.x, q.y];
      a.cd = b.cd = 36;
    }
    return pair;
  }

  // Reject obstructed throws and widen the friendly-fire exclusion cone
  // with distance, leaving extra space beyond a target that might dodge.
  function clean(p, q, s, U) {
    let d = dist(p, q), nx = (q.x-p.x)/d, ny = (q.y-p.y)/d;
    if (!clear(p, {x: q.x-22*nx, y: q.y-22*ny}, s.walls, p.big ? 12 : 6)) return false;
    for (const u of U) if (u !== p) {
      const l = (u.x-p.x)*nx+(u.y-p.y)*ny;
      if (l < 0 || (l > d+44 && (d < 85 || l > 166))) continue;
      const off = abs((u.x-p.x)*ny-(u.y-p.y)*nx);
      if (off < (p.big ? 35 : 29)+l*0.15) return false;
    }
    return true;
  }

  function fire(p, s, m, U, E, f) {
    if (p.cd || m.tick < 16) return;
    let best = -1e6, shot;
    for (const e of E) {
      let d = dist(p, e);
      if (d > (m.lastChance ? 550 : p.big ? 115 : REACH)) continue;
      // Only the first step is taken before they see a close throw.
      const lead = d > 140 ? (d-22)/(p.big ? 340 : 420)*0.8 : 0.028;
      let x = clamp(e.x+e.vx*lead, 18, 1182), y = clamp(e.y+e.vy*lead, 18, 682);
      if (!clean(p, {x, y}, s, U)) continue;
      // Let them spend their snowballs first, then take the close shot.
      if (!m.lastChance && e.cd > 9 && d > (p.big ? 93 : 84)) continue;
      let score = (e === f ? 44 : 0)-d-e.hp*22+(d < 97 ? 450 : 0);
      if (score > best) {best = score; shot = [x, y]; }
    }
    return shot;
  }

  // One voice at a time. Save the calls for visible plays.
  function announce(s, m, U, cmds, pair) {
    if (m.tick < m.quietUntil) return;
    let speaker, line;
    for (const p of U) if (p.big && cmds[p.id].throw) {
      speaker=p; line='Make mine a double!';
    }
    if (!line && pair && !m.paired) {
      speaker=pair.a; line='Left or right?'; m.paired=true;
    }
    if (!line && !m.rushed) for (const p of U) {
      if (!cmds[p.id].throw) continue;
      if (s.enemies.some(e => e.alive && e.cd > 10 && dist(e, p) < 99)) {
        speaker=p; line='Still reloading?'; m.rushed=true; break;
      }
    }
    if (line) {
      cmds[speaker.id].say = line; m.quietUntil = m.tick+165;
    }
  }

  registerBot({
    name: 'Cold Snap',
    plan: 'Dodge the throw, rush the reload, and catch runners between two snowballs.',
    think(s, m) {
      const balls = observe(s, m);
      const U = s.me.filter(u => u.alive), E = s.enemies.filter(e => e.alive);
      m.lead = U.length-E.length;
      if (!m.lead) {
        for (const p of U) m.lead += p.hp;
        for (const e of E) m.lead -= e.hp;
      }
      // Against frequent early throws we can afford to wait outside
      // the dodge limit. Switch back as soon as they start holding.
      m.bait = m.tick < m.baitUntil && m.volley >= 2 && s.t < 49;
      m.protect = s.t > 49 && m.lead > 0;
      m.lastChance = s.t > 57.5 && m.lead <= 0;
      const f = hunt(m, U, E);
      gift(s, m, U);
      for (const b of balls) predict(b, s.walls);
      const cmds = [{}, {}, {}];
      const pair = bracket(s, U, E, cmds);
      for (const p of U) {
        const aim = fire(p, s, m, U, E, f);
        if (aim) { cmds[p.id].throw = aim; p.cd = 36; }
      }
      for (const p of U) cmds[p.id].move = steer(p, goal(p, s, m, U, E, f), s, m, U, E, balls);
      announce(s, m, U, cmds, pair);
      return cmds;
    }
  });
})();

})();
