'use strict';
// ---------- Pip's body. Pure function of state + input + world, so the tests can search over it ----------
const PH = { grav: 38, jump: 13.95, run: 6.6, acc: 60, airAcc: 38, fric: 55, maxFall: 17, swim: 3.9, climb: 4.4, dt: 1 / 60 };
const GUST = 2; // blocks a swipe adds, whenever it is made: kind to slow thumbs, but two can never lift Pip 7 blocks
const gustUp = vy => -Math.sqrt((vy < 0 ? vy * vy : 0) + 2 * PH.grav * GUST);
const newBody = (x, y) => ({ x, y, vx: 0, vy: 0, hw: .3, hh: .44, g: 1, face: 1, ground: false, coyote: 0, buf: 0, hops: 0, wing: 1, wall: 0, wallT: 0, air: 10, airMax: 10,
  climbing: false, wet: false, head: false, stomp: false, hurtT: 0, ev: [], ab: {}, gear: {}, lead: -1, pose: 'idle', gliding: false, flying: false, hopT: 0 });

function boxHit(w, x, y, hw, hh) {
  const x0 = Math.floor(x - hw), x1 = Math.floor(x + hw - 1e-6), y0 = Math.floor(y - hh), y1 = Math.floor(y + hh - 1e-6);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (w.solid(tx, ty)) return true;
  return false;
}
// lava counts as floor when wearing Ember Socks
const lavaFloor = (w, p, tx, ty) => p.ab.ember && w.get(tx, ty) === T.lava && w.get(tx, ty - 1) !== T.lava;

function moveX(w, p, dx) {
  if (!dx) return false;
  if (w.soft) { p.x = clamp(p.x + dx, p.hw, w.w - p.hw); return false; }        // dream ledges are jump-through
  const nx = p.x + dx, edge = dx > 0 ? nx + p.hw : nx - p.hw, tx = Math.floor(dx > 0 ? edge - 1e-6 : edge);
  for (let ty = Math.floor(p.y - p.hh + .02); ty <= Math.floor(p.y + p.hh - .02); ty++) if (w.solid(tx, ty)) { p.x = dx > 0 ? tx - p.hw : tx + 1 + p.hw; return true; }
  p.x = nx; return false;
}
function moveY(w, p, dy, drop) {
  if (!dy) return false;
  const ny = p.y + dy, down = dy > 0, edge = down ? ny + p.hh : ny - p.hh, ty = Math.floor(down ? edge - 1e-6 : edge), old = p.y + p.hh;
  for (let tx = Math.floor(p.x - p.hw + .02); tx <= Math.floor(p.x + p.hw - .02); tx++) {
    let s = w.solid(tx, ty);
    if (s && w.soft && (!down || old > ty + .05 || (drop && w.get(tx, ty) !== T.pillow))) s = false;
    if (!s && down && p.g > 0 && old <= ty + .05) {
      const t = w.get(tx, ty);
      if (ONEWAY[t] && !drop) s = true;
      else if (CLIMB[t] && !WET[t] && !drop && !CLIMB[w.get(tx, ty - 1)]) s = true;     // stand on top of ladders
      else if (lavaFloor(w, p, tx, ty)) s = true;
    }
    if (s) { p.y = down ? ty - p.hh : ty + 1 + p.hh; return true; }
  }
  p.y = ny; return false;
}
// i: {x,y,jump,press}  press = jump went down this tick
function stepBody(p, i, w) {
  const dt = PH.dt, ev = p.ev, dream = !!w.dream, ab = p.ab, G = p.g;
  const cx = Math.floor(p.x), cy = Math.floor(p.y), here = w.get(cx, cy), feet = w.get(cx, Math.floor(p.y + p.hh - .05)), headT = w.get(cx, Math.floor(p.y - p.hh + .1));
  const wasWet = p.wet; p.wet = !!WET[here]; p.head = !!WET[headT];
  if (p.wet !== wasWet) ev.push(p.wet ? 'splash' : 'unsplash');
  if (Math.abs(i.x) > .15) p.face = sign(i.x);
  p.buf = i.press ? .13 : Math.max(0, p.buf - dt); p.coyote = p.ground ? .1 : Math.max(0, p.coyote - dt); p.hurtT = Math.max(0, p.hurtT - dt); p.hopT = Math.max(0, p.hopT - dt);
  if (p.ground) { p.hops = ab.hop ? 1 : 0; p.wing = Math.min(1, p.wing + dt * 2.5); p.stomp = false; p.flying = false; }
  p.gliding = false;
  // ladders, vines, kelp in air
  const cl = CLIMB[here] && !p.wet || CLIMB[feet] && !p.wet;
  if (cl && !p.climbing && (i.y < -.45 || (i.y > .45 && !p.ground)) && p.hopT <= 0) { p.climbing = true; p.stomp = false; }
  if (!cl) p.climbing = false;
  const under = w.get(cx, Math.floor(p.y + p.hh + .1));
  if (p.ground && i.y > .55) { // drop through clouds / down ladders
    if (ONEWAY[under] || (w.soft && under !== T.pillow) || (CLIMB[under] && !WET[under])) { p.y += .12; p.ground = false; if (CLIMB[under]) p.climbing = true; p.dropT = .15; }
  }
  p.dropT = Math.max(0, (p.dropT || 0) - dt);

  if (p.climbing) {
    p.vx = approach(p.vx, i.x * 3.2, 60 * dt); p.vy = i.y * PH.climb; if (Math.abs(i.y) < .25) p.vy = 0; p.hops = ab.hop ? 1 : 0;
    if (Math.abs(i.x) < .5 && Math.abs(p.vy) > .1) { const c = cx + .5; p.x = approach(p.x, c, 2 * dt); }
    if (p.buf > 0) { p.climbing = false; p.buf = 0; p.hopT = .25; p.vy = -PH.jump * .85; p.vx = i.x * PH.run; ev.push('jump'); }
    if (i.y < -.3 && !CLIMB[here] && !CLIMB[headT]) { p.vy = -7; p.climbing = false; p.hopT = .2; }
  } else if (p.wet) {
    const sp = p.lead === 2 ? 1.25 : 1; // Tide leaders help you swim
    p.vx = approach(p.vx, i.x * PH.swim * sp, 22 * dt); const ty = Math.abs(i.y) > .2 ? i.y * PH.swim * sp : .7; p.vy = approach(p.vy, ty, 20 * dt);
    if (p.buf > 0) { p.buf = 0; const surf = !WET[w.get(cx, Math.floor(p.y - .9))]; p.vy = surf ? -PH.jump * .82 : -6.2; ev.push(surf ? 'jump' : 'stroke'); }
    p.stomp = false; p.hops = ab.hop ? 1 : 0; p.wing = 1;
  } else {
    const slip = p.ground && !p.gear.socks && TILES[w.get(cx, Math.floor(p.y + p.hh + .1))].slip;
    const run = PH.run * (p.lead === 3 ? 1.08 : 1), a = p.ground ? (slip ? 9 : i.x * p.vx < 0 ? 110 : PH.acc) : PH.airAcc, fr = p.ground ? (slip ? 4 : PH.fric) : 18;
    if (Math.abs(i.x) > .15) { const tv = clamp(i.x * 1.25, -1, 1) * run; if (Math.abs(p.vx) <= run || sign(tv) !== sign(p.vx)) p.vx = approach(p.vx, tv, a * dt); else p.vx = approach(p.vx, tv, 12 * dt); }
    else p.vx = approach(p.vx, 0, fr * dt);
    // jump family
    if (dream && w.dream.flip) { if (p.buf > 0 && p.coyote > 0) { p.g = -p.g; p.buf = 0; p.coyote = 0; p.vy = 6 * p.g; ev.push('flip'); } }
    else if (p.buf > 0 && p.coyote > 0) { p.vy = -PH.jump; p.buf = 0; p.coyote = 0; p.ground = false; p.cut = false; ev.push('jump'); }
    else if (p.buf > 0 && i.y > .55 && ab.stomp && !p.ground) { p.stomp = true; p.vy = 6; p.vx *= .3; p.buf = 0; ev.push('stomp'); }
    else if (p.buf > 0 && p.wall && ab.climb && !p.ground) { p.vy = -PH.jump * .95; p.vx = -p.wall * 7.5; p.face = -p.wall; p.wallT = 0; p.wall = 0; p.buf = 0; p.wallLock = .16; ev.push('jump'); }
    else if (p.buf > 0 && p.hops > 0 && !p.ground) { p.hops--; p.vy = -PH.jump * .92; p.buf = 0; p.cut = true; ev.push('hop'); }
    if (!p.cut && !i.jump && p.vy < -4 && !(dream && w.dream.flip)) { p.vy *= .55; p.cut = true; }       // let go early = short hop
    // gravity, wind, glide, fly
    let gr = PH.grav * G * (w.grav || 1); if (Math.abs(p.vy) < 2 && i.jump) gr *= .6;
    if (p.stomp) gr *= 2.4;
    p.flying = false;
    if (i.jump && !p.ground && !p.stomp && !dream) {
      if ((ab.wings || ab.bigwings) && p.vy > -3.5 && (p.wing > 0 || ab.bigwings) && (p.flyArm || p.flyT > 0)) { p.flying = true; p.vy = approach(p.vy, -5.6, 48 * dt); gr = 0; if (!ab.bigwings) p.wing -= dt / (p.gear.pillowpack ? 4.2 : 2.1); }
      else if (ab.kite && p.vy > 0 && (!w.bouncy || p.flyArm)) p.gliding = true;
    }
    if (i.press && !p.ground) p.flyArm = true; if (p.ground || !i.jump) p.flyArm = false; // needs a fresh press in the air
    if (here === T.wind || feet === T.wind) { if (p.gliding || p.flying || (ab.kite && i.jump)) { p.vy = approach(p.vy, -7.5, 60 * dt); gr = 0; p.gliding = true; } else if (dream) { p.vy = approach(p.vy, -6, 50 * dt); gr = 0; } else gr *= .55; }
    p.vy += gr * dt; const cap = p.stomp ? 26 : p.gliding ? 2.1 : PH.maxFall; if (p.vy * G > cap) p.vy = p.gliding ? approach(p.vy, cap, 40 * dt) : cap * G;
  }
  // sideways, with auto-hop up single blocks and wall climbing
  p.wallLock = Math.max(0, (p.wallLock || 0) - dt);
  if (p.wind) p.x += 0;
  const hit = moveX(w, p, (p.vx + (p.push || 0)) * dt); p.wall = 0;
  if (hit) {
    const s = sign(p.vx) || p.face, tx = Math.floor(p.x + s * (p.hw + .1)), ty = Math.floor(p.y + p.hh - .1 * 1);
    const into = i.x * s > .3, foot = Math.floor(p.g > 0 ? p.y + p.hh - .1 : p.y - p.hh + .1), up = -p.g;
    if (into && p.ground && !w.solid(tx, foot + up) && !w.solid(cx, foot + up) && w.solid(tx, foot)) { p.vy = 9.3 * up; p.ground = false; p.coyote = 0; p.cut = true; p.hopStep = .22; }
    else if (into && (p.hopStep || 0) > 0) { /* still hopping */ }
    else p.vx = 0;
    if (into && ab.climb && !p.wet && !p.climbing && !dream && !p.stomp && !TILES[w.get(tx, ty)].slip && w.solid(tx, ty)) {
      p.wall = s; p.wallT += dt; p.hops = ab.hop ? 1 : 0;
      if (!p.ground || p.wallT > .12) { if (p.vy > -PH.climb) { p.vy = i.y > .5 ? 3 : -PH.climb; } if (!w.solid(tx, Math.floor(p.y - p.hh + .1)) && !w.solid(tx, Math.floor(p.y))) p.vy = -7; p.stomp = false; }
    }
  }
  if (!p.wall) p.wallT = 0;
  p.hopStep = Math.max(0, (p.hopStep || 0) - dt);
  const fell = p.vy, wasG = p.ground, vh = moveY(w, p, p.vy * dt, p.dropT > 0 || (p.climbing && i.y > .2)); p.ground = false;
  if (vh) {
    if (p.vy * p.g > 0) {
      p.ground = true; const by = Math.floor(p.y + p.g * (p.hh + .1));
      let bounce = 0, slam = p.stomp;
      for (const q of [cx, Math.floor(p.x - p.hw + .05), Math.floor(p.x + p.hw - .05)]) {
        const t = w.get(q, by); bounce = Math.max(bounce, TILES[t].bounce || 0);
        if (dream && t === T.crumble) { const k = w.ix(q, by); if (!w.live[k]) w.live[k] = .55; }
      }
      if (slam) { ev.push(['slam', cx, by]); p.stomp = false; }
      if (bounce && p.g > 0) { p.vy = -bounce; p.ground = false; p.cut = true; p.hops = ab.hop ? 1 : 0; p.wing = 1; ev.push('bounce'); }
      else { if (!wasG && fell > 7) ev.push(['land', fell]); p.vy = 0; if (p.climbing) p.climbing = false; }
    } else { p.vy = 0; if (!wasG) ev.push('bonk'); }
  }
  // breath
  if (p.head && !ab.gills) { p.air -= dt * (p.lead === 2 ? .7 : 1); if (p.air <= 0) { p.air = 1.1; ev.push('drown'); } }
  else p.air = Math.min(p.airMax, p.air + dt * 12);
  if (p.wet && (here === T.vent || w.get(cx, cy + 1) === T.vent || w.get(cx, cy + 2) === T.vent)) p.air = Math.min(p.airMax, p.air + dt * 14);
  // things that sting
  const t2 = w.get(Math.floor(p.x), Math.floor(p.y));
  if (HURT[t2] || HURT[feet]) ev.push('sting');
  if (LIQ[t2] === 2 || (LIQ[feet] === 2 && !(p.ab.ember))) ev.push('burn');
  p.pose = p.climbing || (p.wall && !p.ground) ? 'climb' : p.wet && !p.ground ? 'swim' : p.gliding || p.flying ? 'glide' : p.ground ? (Math.abs(p.vx) > .6 ? 'run' : 'idle') : p.vy * p.g < 0 ? 'jump' : 'fall';
}
