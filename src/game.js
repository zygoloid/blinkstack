'use strict';
// ---------- the game itself: state, digging, mobs, wild Blinks, people, powers, dreams, saving ----------
const SAVE_KEY = 'blinkstack.save.1';
const G = { mode: 'title', w: null, tower: null, p: null, t: 0, cam: { x: 0, y: 0, shake: 0 }, fingers: new Map(), look: null, input: { x: 0, y: 0, jump: false, press: false }, parts: [], texts: [], loose: [], mobs: [], wild: [], cracks: [], s: null };

function newState(seed) {
  return {
    v: 1, seed, inv: {}, mine: [], seen: {}, got: {}, ab: {}, gear: {}, tier: 0, hp: 5, hpMax: 5, bed: null, top: 0, day: .15, time: 0, pets: 0, steps: 0, dug: 0, flicks: 0, tussles: 0, best: 0, falls: 0,
    f: Array.from({ length: FLOORS }, () => ({ a: 0, b: 0, c: 0, st: 0, met: 0, asked: 0, boss: 0, wink: 0 })), chests: {}, regrow: [], made: {}, tips: {}, sel: null, order: [], pos: null, done: 0, trip: null, trips: {}, old: {}, home: null, woke: [], hide: {}, told: {}, gotGold: {}, diff: [], last: Date.now(), mute: 0, rumble: 1, lefty: 0, goal: 0,
  };
}
const S = () => G.s;
const has = (k, n = 1) => (G.s.inv[k] || 0) >= n;
function give(k, n = 1, quiet) {
  const s = G.s; s.inv[k] = (s.inv[k] || 0) + n; if (s.inv[k] <= 0) { delete s.inv[k]; if (s.sel === k) s.sel = null; }
  if (n > 0) { const i = s.order.indexOf(k); if (i < 0) { s.order.unshift(k); if (!quiet && ITEM_INFO[k]) tip('i_' + k, `${ITEMS[k]}. ${ITEM_INFO[k]}`, k); } if (!s.sel && placeable(k) && !['torch', 'bed', 'bun'].includes(k)) s.sel = k; }
  G.uiDirty = true;
}
const placeable = k => T[k] !== undefined && TILES[T[k]].pl;
function tip(key, text, icon) { const s = G.s; if (s.tips[key]) return; s.tips[key] = 1; UI.toast(text, icon); }

// ---- set-up, save, load ----
function startWorld(state) {
  G.s = state; dress(); Away.tables(state.trip, state.seed); const w = G.tower = Away.on ? Away.build() : genTower(state.seed); w.diff = new Map();
  for (let i = 0; i < state.diff.length; i += 2) { w.t[state.diff[i]] = state.diff[i + 1]; w.diff.set(state.diff[i], state.diff[i + 1]); }
  G.w = w; G.mobs = []; G.wild = []; G.loose = []; G.parts = []; G.texts = []; G.cracks = []; G.trail = []; G.bombs = []; G.grow = [];
  const b = state.bed || w.spots[Away.low()].bed, at = state.pos || [b.x - 2.5, b.y + .5];
  G.p = newBody(at[0], at[1]); G.p.ab = state.ab; G.p.gear = state.gear; G.p.airMax = G.p.air = state.gear.helmet ? 30 : 10;
  G.floor = floorOf(G.p.y); G.cam.x = G.p.x; G.cam.y = G.p.y; G.glowT = 0; G.power = 0; G.spawnT = 2; G.wildT = 0; G.regen = 0; G.trainX = 0; G.sneeze = 20; G.bannerFloor = -1; G.fol = null; Away.unhop(); G.hic = 9; G.ah = 0;
  if (boxHit(w, G.p.x, G.p.y, G.p.hw, G.p.hh)) { G.p.x = b.x + .5; G.p.y = b.y + .55; }
  Render.reset(w); w.onset = Render.dirty;
}
function saveGame() {
  const s = G.s; if (!s || !G.tower) return; if (!G.w.dream && G.mode !== 'end') s.pos = [mod(G.p.x, W), G.p.y];
  s.diff = []; for (const [k, v] of G.tower.diff) s.diff.push(k, v); s.last = Date.now();
  G.lastSave = JSON.stringify(s); try { localStorage.setItem(SAVE_KEY, G.lastSave); } catch (e) { G.noStore = true; }
  if (typeof Cloud !== 'undefined') Cloud.push(G.lastSave, document.hidden);
  return G.lastSave;
}
function loadSave(txt) {
  try { const s = JSON.parse(txt); if (!s || s.v !== 1 || !Array.isArray(s.f)) return null; if (!s.old) s.old = Away.oldFloors(s); return Object.assign(newState(s.seed), s); } catch (e) { return null; }
}
function dress() { const o = {}; if (G.s) for (const k of WEAR) if (G.s.gear[k] && !G.s.hide[k]) o[k] = 1; A.dress(o); } // hiding is only for looks
function wipeSave() { // forget this tower everywhere, so that the title offers a new one
  G.wiped = G.s ? G.s.seed : -1; G.s = null; dress(); G.hotSave = null; G.lastSave = null; try { localStorage.removeItem(SAVE_KEY); } catch (e) { G.noStore = true; } Cloud.clear();
}
function readSave() { let t = null; try { t = localStorage.getItem(SAVE_KEY); } catch (e) { G.noStore = true; } return t ? loadSave(t) : G.hotSave ? loadSave(G.hotSave) : null; }

// ---- Blinks you own ----
const mkBlink = (id, lv, gold) => ({ id, lv, xp: 0, gold: gold ? 1 : 0, love: 0 });
const team = () => G.s.mine.slice(0, 3);
const lead = () => G.s.mine[0];
function befriend(id, lv, gold) { const b = mkBlink(id, lv, gold); G.s.mine.push(b); G.s.got[id] = 1; if (gold) G.s.gotGold[id] = 1; G.s.seen[id] = 1; G.uiDirty = true; return b; }
const isNew = (id, gold) => id !== NIGHTMARE && (gold ? !G.s.gotGold[id] && !G.s.mine.some(b => b.id === id && b.gold) : !G.s.got[id]); // not collected yet: silver edge, or gold for a golden one
function gainXP(b, n) { // returns list of things that happened
  const out = []; b.xp += Math.round(n); while (b.xp >= xpNeed(b.lv) && b.lv < 99) { b.xp -= xpNeed(b.lv); b.lv++; out.push('lv'); }
  const evo = DEX[b.id].evo; if (evo && b.lv >= evo[1]) out.push('evo'); return out;
}

// ---- small effects ----
function burst(x, y, c, n = 8, sp = 5, o = {}) { for (let i = 0; i < n && G.parts.length < 260; i++) { const a = Math.random() * TAU, v = sp * (.4 + Math.random() * .8); G.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 2), g: o.g === undefined ? 22 : o.g, t: 0, life: (o.life || .5) * (.6 + Math.random() * .7), c: Array.isArray(c) ? c[i % c.length] : c, s: o.s || (Math.random() < .5 ? 2 : 3), k: o.k }); } }
function say(x, y, txt, c = '#fff2d8', big) { G.texts = G.texts.filter(q => q.txt !== txt); if (G.texts.length > 14) G.texts.shift(); G.texts.push({ x, y, txt, c, t: 0, big }); }
const shake = v => G.cam.shake = Math.max(G.cam.shake, v);
const buzz = ms => { if (G.s && G.s.rumble && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { } };
const wrapD = d => mod(d + W / 2, W) - W / 2;
const dX = (a, b) => G.w && !G.w.wrap ? a - b : wrapD(a - b);
const tileColor = t => TILES[t].col || ({ grass: '#8fd45e', dirt: '#a06b47', stone: '#a39dac', log: '#93643f', leaves: '#66b84e', redleaves: '#dd7a3c', sand: '#ecd59a', cloud: '#fff', snow: '#fff', ice: '#c8ecff', crystal: '#d07bff', star: '#ffd84f', brain: '#f59abf', gold: '#f2c14e', bone: '#efe6cd', magma: '#ff6a2b', coral: '#ff8f9f', copper: '#ee8a4a' }[TNAME[t]] || '#b8a8d0');

// ---- digging and placing: The Thumb at work ----
const reach = () => (G.s.gear.mitten ? 6.6 : 4.7);
const inReach = (x, y) => Math.hypot(dX(x + .5, G.p.x), y + .5 - G.p.y) <= reach();
const digSpeed = () => [1, 1.6, 2.3, 3.2, 4.6, 7][G.s.tier] * (lead() && DEX[lead().id].e === 4 ? 1.35 : 1);
const canDig = t => t && TILES[t].h < 9;
function pickTile(wx, wy) { // what is the finger on? snaps to the nearest diggable block
  const x = Math.floor(wx), y = Math.floor(wy); if (canDig(G.w.get(x, y))) return { x, y };
  let best = null, bd = .34; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (canDig(G.w.get(x + i, y + j)) && SOLID[G.w.get(x + i, y + j)]) { const d = Math.hypot(Math.max(0, Math.abs(wx - x - i - .5) - .5), Math.max(0, Math.abs(wy - y - j - .5) - .5)); if (d < bd) { bd = d; best = { x: x + i, y: y + j }; } } return best;
}
function breakTile(x, y, byHand = true) {
  const w = G.w, t = w.get(x, y), d = TILES[t], s = G.s; if (!canDig(t)) return false;
  const wet = WET[w.get(x, y - 1)] || WET[w.get(x - 1, y)] && w.get(x - 1, y) !== T.shell || WET[w.get(x + 1, y)];
  w.set(x, y, wet ? T.water : 0); burst(x + .5, y + .5, [tileColor(t), shade(tileColor(t), -.25)], 9, 5); s.dug++;
  if (d.d) { let n = t === T.berrybush ? 2 : 1; if (s.gear.magnet && Math.random() < .3) n++; for (let i = 0; i < n; i++) G.loose.push({ k: d.d, x: x + .5, y: y + .5, vx: (Math.random() - .5) * 5, vy: -4 - Math.random() * 3, t: 0 }); }
  if (t === T.berrybush || t === T.shell || t === T.bulb) s.regrow.push([w.ix(x, y), t, s.time + 100]);
  const up = w.get(x, y - 1); if (SOLID[t] && [T.berrybush, T.mushroom, T.flower, T.tuft, T.thorns].includes(up)) breakTile(x, y - 1, false); // plants need ground
  if (byHand) Sound.dig(d.n); if (Math.random() < .015 && lead() && SOLID[t]) { G.wild.push(mkWild(pickWild(), x + .5, y + .5)); say(x + .5, y, 'It was asleep in there!', '#ffd166'); }
  for (const b of G.wild) if (b.hid && b.tx === mod(x, W) && b.ty === y) wake(b);
  return true;
}
function placeTile(x, y) {
  const s = G.s, k = s.sel, w = G.w, p = G.p; if (!k || !has(k) || w.dream) return false;
  const t = T[k], cur = w.get(x, y); if (!(cur === 0 || WET[cur] && cur !== T.kelp && cur !== T.vent || cur === T.tuft || cur === T.wind)) return false;
  const nb = SOLID[w.get(x, y + 1)] || SOLID[w.get(x, y - 1)] || SOLID[w.get(x - 1, y)] || SOLID[w.get(x + 1, y)] || ONEWAY[w.get(x - 1, y)] || ONEWAY[w.get(x + 1, y)] || CLIMB[w.get(x, y - 1)] || CLIMB[w.get(x, y + 1)] || w.bg[w.ix(x, y)];
  if (!nb) { say(x + .5, y + .5, 'Needs a neighbour', '#ffd0d8'); return false; }
  if (SOLID[t] && Math.abs(dX(x + .5, p.x)) < .5 + p.hw - .06 && Math.abs(y + .5 - p.y) < .5 + p.hh - .06) return false;
  if (k === 'bun') { G.bombs.push({ x: x + .5, y: y + .5, t: 1.6 }); give(k, -1); Sound.play('fuse'); return true; }
  w.set(x, y, t); give(k, -1); Sound.play('place'); burst(x + .5, y + .8, '#fff2d8', 4, 2, { life: .25 }); buzz(8);
  if (k === 'bed') { s.bed = { x: mod(x, W), y }; UI.toast('You will wake up here now.', 'bed'); }
  return true;
}
function boom(x, y) {
  shake(.5); Sound.play('boom'); buzz(60); burst(x, y, ['#ffd06b', '#ff7a2b', '#fff', '#5a4a6a'], 40, 11, { life: .7 });
  for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (i * i + j * j < 9.5) { const X = Math.floor(x) + i, Y = Math.floor(y) + j, t = G.w.get(X, Y); if (t === T.cracked) G.w.set(X, Y, 0); else if (canDig(t) && TILES[t].h <= Math.max(3, G.s.tier + 1)) breakTile(X, Y, false); }
  for (const m of G.mobs) if (Math.hypot(dX(m.x, x), m.y - y) < 4) popMob(m);
  if (Math.hypot(dX(G.p.x, x), G.p.y - y) < 2.4) hurt(1, x);
}

// ---- fingers on the world ----
const POKE = ['High five!', 'Hee hee.', 'That tickles!', 'Hello, Thumb.', 'Boop.', 'Onwards!', 'You are very big.', 'Again!'];
function poke(who) { // The Thumb says hello
  const p = who === 'pip' ? G.p : G.fol; Sound.play(who === 'pip' ? 'peep' : 'purr'); buzz(14); burst(p.x, p.y - .6, ['#ff6f9f', '#ffb3c7', '#fff'], 9, 4, { g: -2, life: .7 }); if (who === 'pip' && p.ground) p.vy = -6.5; say(p.x, p.y - 1.1, who === 'pip' ? POKE[Math.floor(Math.random() * POKE.length)] : ['Prrrp', 'Blink.', 'Blink blink!', 'Mrrf'][Math.floor(Math.random() * 4)], '#ffd0e0'); if (G.s) G.s.boops = (G.s.boops || 0) + 1;
}
function coach() { // one gentle hint at a time, each only once
  const s = G.s, p = G.p, w = G.w; if (w.dream || !lead() || document.querySelector('.toast')) return; const f = G.floor, seen = (o, r) => Math.abs(dX(o.x, p.x)) < r && Math.abs(o.y - p.y) < r;
  if (s.dug < 1 && s.time > 12) return tip('dig', 'Touch a block and hold to dig. Red bushes have berries.', 'berry');
  if (!s.tips.blink && G.wild.some(b => seen(b, 5))) return tip('blink', 'Did that block just BLINK? Tap it.', '@npc0');
  if (!s.tips.newblink && G.wild.some(b => !b.hid && isNew(b.id, b.gold) && seen(b, 6))) return tip('newblink', 'A silver edge means you do not have that Blink yet. A gold edge is a golden one!', 'bell');
  if (!s.tips.night && night() > .6 && G.mobs.some(m => seen(m, 7))) return tip('night', 'Smudges! Swipe them off the screen with a finger.', 'goo');
  if (!s.tips.shark && G.mobs.some(m => m.k === 'shark' && seen(m, 7))) return tip('shark', 'A shark! It stays in the water. Swipe it to send it flying.', 'shell');
  if (!s.tips.climb && CLIMB[w.get(Math.floor(p.x), Math.floor(p.y))]) return tip('climb', 'Push the moon up to climb.', 'ladder');
  if (!s.tips.air && p.head) return tip('air', 'Ten seconds of air! Push the moon to swim. Bubbles refill you.', 'glass');
  if (!s.tips.map && s.f[0].b && s.time > 200) return tip('map', 'Pinch the world to see the whole tower.', '@up');
  if (!s.tips.power && s.time > 100) return tip('power', 'The middle button is your Blink\'s power. Go on, press it.', '@npc0');
  if (!s.tips.house && s.made.bed) return tip('house', 'A bed with walls, a roof and a light is a house. Sleep in one for two extra hearts.', 'bed');
  if (!s.tips.shard && s.f[f].st && !s.f[f].a && f === 0) return tip('shard', 'You can climb walls now. Something shiny is up high. Tap the goal at the top to see others.', '@shard');
}
function fingerDown(id, wx, wy) {
  const f = { id, x: wx, y: wy, sx: wx, sy: wy, t: 0, moved: 0, vx: 0, vy: 0, mode: 'none' }; G.fingers.set(id, f); G.look = f;
  if (G.w.dream) { f.mode = 'dream'; return; }
  const m = nearest(G.mobs, wx, wy, 1.1); if (m && !m.fl) { f.mode = 'mob'; f.mob = m; m.held = true; return; }
  const b = nearest(G.wild, wx, wy, 1); if (b) { f.mode = 'tap'; f.act = () => tapWild(b); return; }
  const it = interactables().find(o => Math.abs(dX(o.x, wx)) < 1 && Math.abs(o.y - wy) < 1.1); if (it) { f.mode = 'tap'; f.act = () => near(it) ? it.go() : say(it.x, it.y - 1, 'Come closer', '#fff2d8'); return; }
  const own = Math.abs(dX(wx, G.p.x)) < .45 && Math.abs(wy - G.p.y + .1) < .6 && (G.p.ground || !G.s.sel) ? 'pip' : G.fol && lead() && Math.hypot(dX(wx, G.fol.x), wy - G.fol.y) < .5 && G.p.ground ? 'fol' : null; if (own) { f.mode = 'tap'; f.act = () => poke(own); return; }
  const q = pickTile(wx, wy); if (q) { f.mode = 'dig'; return; }
  f.mode = 'place'; const x = Math.floor(wx), y = Math.floor(wy); f.lx = x; f.ly = y; tryPlace(f, x, y);
}
function tryPlace(f, x, y) {
  const p = G.p; if (!G.s.sel) { if (!f.told) { f.told = 1; } return; }
  if (!p.ground && Math.abs(dX(x + .5, p.x)) < .8 && y === Math.floor(p.y) && !p.wet) { x = Math.floor(p.x); y = Math.floor(p.y + p.hh + .05); if (y === Math.floor(p.y)) y++; } // pillar up
  if (!inReach(x, y)) { if (!f.far) { f.far = 1; G.rangeT = .8; } return; } placeTile(x, y);
}
function fingerMove(id, wx, wy, dt) {
  const f = G.fingers.get(id); if (!f) return; const dx = wx - f.x, dy = wy - f.y; f.moved += Math.hypot(dx, dy); const k = dt > 0 ? 1 / dt : 60; f.vx = lerp(f.vx, dx * k, .5); f.vy = lerp(f.vy, dy * k, .5);
  if (f.mode === 'place') { const steps = Math.ceil(Math.hypot(dx, dy) / .4) || 1; for (let i = 1; i <= steps; i++) { const x = Math.floor(f.x + dx * i / steps), y = Math.floor(f.y + dy * i / steps); if (x !== f.lx || y !== f.ly) { f.lx = x; f.ly = y; tryPlace(f, x, y); } } }
  f.x = wx; f.y = wy; const sp = Math.hypot(f.vx, f.vy);
  // a breeze is measured on the screen, not in the dream, because the view moves while Pip rises and falls
  const px = wx - G.cam.x, py = wy - G.cam.y; if (f.px === undefined) { f.px = f.sx - G.cam.x; f.py = f.sy - G.cam.y; f.gm = f.gx = f.gy = 0; } const ex = px - f.px, ey = py - f.py; f.px = px; f.py = py; f.gm += Math.hypot(ex, ey); f.gx = lerp(f.gx, ex * k, .5); f.gy = lerp(f.gy, ey * k, .5); const gs = Math.hypot(f.gx, f.gy);
  if (G.w.dream && G.w.dream.gust && f.mode === 'dream' && !f.gusted && f.gm > .9 && gs > 7) { f.gusted = true; gust(f.gx / gs, f.gy / gs); }
  if (f.mode !== 'dream' && sp > 13) for (const m of G.mobs) if (!m.fl && Math.hypot(dX(m.x, wx), m.y - wy) < 1.1) flick(m, f.vx, f.vy);
}
function fingerUp(id) {
  const f = G.fingers.get(id); if (!f) return; G.fingers.delete(id);
  if (f.mode === 'mob' && f.mob) { f.mob.held = false; if (!f.mob.fl && !f.mob.dead) { const sp = Math.hypot(f.vx, f.vy); if (sp > 4) flick(f.mob, f.vx, f.vy); else flick(f.mob, sign(dX(f.mob.x, G.p.x)) * 7, -8); } }
  if (f.mode === 'tap' && f.moved < 1.2) f.act();
}
function gust(ux, uy) { const p = G.p; if (G.gusts >= 2) { say(p.x, p.y - 1, 'Out of puff', '#d8c8ff'); return; } G.gusts++; if (uy < -.35) { p.vy = gustUp(p.vy); p.cut = true; p.ground = false; } p.vx = clamp(p.vx + ux * 7, -9, 9); Sound.play('whoosh'); burst(p.x, p.y + .4, ['#ecdcff', '#fff'], 14, 6, { g: 0, life: .4 }); buzz(12); }
const nearest = (arr, x, y, r) => { let b = null, bd = r; for (const o of arr) { if (o.dead) continue; const d = Math.hypot(dX(o.x, x), (o.y - .1) - y); if (o.k === 'chest' || o.k === 'bed') d += .6; if (d < bd) { bd = d; b = o; } } return b; };

// ---- Smudges ----
function flick(m, vx, vy) { const s = Math.hypot(vx, vy) || 1, k = clamp(s, 14, 26) / s; m.fl = true; m.held = false; m.vx = vx * k; m.vy = vy * k; m.ft = 0; m.spin = sign(vx) * 14; G.s.flicks++; Sound.play('flick'); buzz(15); tip('flick', 'Fling! They burst when they hit something.', 'goo'); }
function popMob(m) {
  if (m.dead) return; m.dead = true; breather(); Sound.play('pop'); burst(m.x, m.y, m.k === 'shark' ? ['#a3adbd', '#ffffff', '#bfefff'] : ['#4a2f78', '#8f5fd8', '#23153f'], 14, 7);
  const f = G.floor, drop = (k, n = 1) => { for (let i = 0; i < n; i++) G.loose.push({ k, x: m.x, y: m.y, vx: (Math.random() - .5) * 6, vy: -5, t: 0 }); };
  if (m.k === 'flit') { drop('fluff', 1 + (Math.random() < .5 ? 1 : 0)); if (th(f) >= 5 && Math.random() < .75 || th(f) === 1 && Math.random() < .15) drop('feather'); } else { drop('goo', m.k === 'spike' ? 2 : 1); if (m.k === 'puff' || m.k === 'shark') drop('fluff'); }
}
function hurt(n, fromX) {
  const p = G.p, s = G.s; if (p.hurtT > 0 || G.mode !== 'play') return; p.hurtT = 1.3; breather(); s.hp -= n; G.regen = -6; shake(.25); buzz(40); Sound.play('ouch'); burst(p.x, p.y, ['#ff6f9f', '#ffd0e0'], 8, 5);
  if (fromX !== undefined) { p.vx = sign(dX(p.x, fromX)) * 6 || 4; p.vy = -7; } G.uiDirty = true; if (s.hp <= 0) faint();
}
function faint() {
  const s = G.s; s.falls++; G.mode = 'faint'; Sound.play('sleep');
  UI.fade(HINTS[s.falls % HINTS.length], () => { s.hp = s.hpMax; const b = s.bed || G.tower.spots[Away.low()].bed; Object.assign(G.p, { x: b.x + .5, y: b.y + .55, vx: 0, vy: 0, wet: false, climbing: false, hurtT: 2, stomp: false }); G.p.air = G.p.airMax; G.cam.x = G.p.x; G.cam.y = G.p.y; G.mobs = []; G.trail = []; G.mode = 'play'; G.uiDirty = true; });
}
function lit(x, y, r = 7) { for (let j = -r; j <= r; j += 1) for (let i = -r; i <= r; i += 1) { const t = G.w.get(x + i, y + j); if (t === T.torch || t === T.lamp || t === T.bed) return true; } return false; }
// how busy each floor is: most Smudges at once (one more after dark on the first floors, two higher up), and seconds between arrivals.
// A Blink's power takes 6 seconds to come back, so low down they arrive slower than that, with a rest after each one goes or hurts you
const BUSY = [[1, 7], [2, 6.5], [2, 6.5], [3, 4.5]], busy = f => BUSY[f] || [4, 2.6];
const breather = () => { if (G.floor < 3) G.spawnT = Math.max(G.spawnT, 7); };
function spawnMob() {
  const p = G.p, f = G.floor, fl = FLOOR[f], cap = busy(f)[0] + (night() > .5 ? f > 3 ? 2 : 1 : 0); if (G.mobs.length >= cap || !lead()) return;
  const b = G.w.spots[f].bed; if (Math.abs(wrapD(p.x - b.x)) < 9 && Math.abs(p.y - b.y) < 6) return;
  for (let i = 0; i < 14; i++) {
    const a = Math.random() * TAU, d = 9 + Math.random() * 5, x = Math.floor(p.x + Math.cos(a) * d * .8), y = Math.floor(p.y + Math.sin(a) * d); if (Math.abs(x - p.x) < 7 && Math.abs(y - p.y) < 10 || floorOf(y) !== f) continue;
    let k = fl.mobs[Math.floor(Math.random() * fl.mobs.length)]; const t = G.w.get(x, y), wet = t === T.water; if (wet) k = 'shark'; else if (t !== 0) continue;
    if ((k === 'blob' || k === 'spike') && !SOLID[G.w.get(x, y + 1)]) { if (fl.mobs.includes('flit') && th(f) !== 0) k = 'flit'; else continue; } if (th(f) === 2 && !wet && k === 'puff') continue; if (lit(x, y)) continue;
    G.mobs.push({ k, x: x + .5, y: y + .5, vx: 0, vy: 0, hw: .4, hh: .36, g: 1, t: Math.random() * 9, ab: {}, gear: {}, face: 1, spin: 0, rot: 0 }); return;
  }
}
function updateMob(m, dt) {
  const p = G.p, w = G.w; m.t += dt; const dx = dX(p.x, m.x), dy = p.y - m.y, dist = Math.hypot(dx, dy);
  if (m.fl) {
    m.ft += dt; m.vy += 26 * dt; m.rot += m.spin * dt; const hx = moveX(w, m, m.vx * dt), hy = moveY(w, m, m.vy * dt);
    for (const o of G.mobs) if (o !== m && !o.dead && Math.hypot(dX(o.x, m.x), o.y - m.y) < .9) { popMob(o); popMob(m); say(m.x, m.y - .5, 'Strike!', '#ffd166'); }
    if ((hx || hy) && m.ft > .06 || m.ft > 2.2) { popMob(m); if (hx || hy) shake(.12); } return;
  }
  if (m.held) return;
  if (m.k === 'blob') {
    m.vy += 30 * dt; if (moveY(w, m, m.vy * dt)) { if (m.vy > 0) { if (!m.gr) m.sq = .2; m.gr = true; m.vx = approach(m.vx, 0, 40 * dt); m.hop = (m.hop || 1) - dt; if (m.hop <= 0 && dist < 10) { m.vy = -9; m.vx = sign(dx) * 3.2; m.hop = .9 + Math.random() * .6; m.gr = false; } } m.vy = Math.min(m.vy, 0); }
    moveX(w, m, m.vx * dt);
  } else if (m.k === 'spike') { m.vy += 30 * dt; if (moveY(w, m, m.vy * dt)) m.vy = 0; if (moveX(w, m, m.face * 1.7 * dt) || !SOLID[w.get(Math.floor(m.x + m.face * .6), Math.floor(m.y + .8))]) m.face *= -1; m.rot = Math.sin(m.t * 4) * .15; }
  else if (m.k === 'flit') { const a = dist < 9 ? 1 : 0; m.vx = approach(m.vx, a * sign(dx) * 2.7 + Math.sin(m.t * 1.3) * 1.2, 6 * dt); m.vy = approach(m.vy, a * clamp(dy, -1, 1) * 1.8 + Math.sin(m.t * 5) * 2, 14 * dt); moveX(w, m, m.vx * dt); moveY(w, m, m.vy * dt); m.face = sign(m.vx) || 1; }
  else if (m.k === 'shark') { // cruises, turns at walls, and only follows somebody who is in the water with it
    const sea = (x, y) => w.get(Math.floor(x), Math.floor(y)) === T.water, hunt = p.wet && dist < 7; if (hunt && Math.abs(dx) > .5) m.face = sign(dx); else if (!hunt && !sea(m.x + m.face * 1.1, m.y)) m.face *= -1;
    m.vx = approach(m.vx, m.face * (hunt ? 1.5 : 1.1), 3 * dt); m.vy = approach(m.vy, hunt ? clamp(dy, -1, 1) * 1.1 : Math.sin(m.t * 1.5) * .35, 3 * dt);
    if (!sea(m.x, m.y)) m.vy = 3; else { if (!sea(m.x + sign(m.vx) * .6, m.y)) m.vx = 0; if (!sea(m.x, m.y + sign(m.vy) * .5)) m.vy = 0; } moveX(w, m, m.vx * dt); moveY(w, m, m.vy * dt); m.rot = clamp(m.vy * .25, -.35, .35) * m.face;
  }
  else { const wet = WET[w.get(Math.floor(m.x), Math.floor(m.y))]; m.vx = approach(m.vx, sign(dx) * (dist < 7 ? .9 : .3), 2 * dt); m.vy = approach(m.vy, (dist < 7 ? clamp(dy, -1, 1) * .8 : 0) + Math.sin(m.t * 2) * .7 + (th(G.floor) === 2 && !wet ? 3 : 0), 3 * dt); moveX(w, m, m.vx * dt); moveY(w, m, m.vy * dt); }
  if (dist > 24) m.dead = true;
  if (dist < .78 && Math.abs(dx) < .72 && !m.dead) {
    if (m.k !== 'spike' && (p.vy > 2 && dy < -.25 || p.stomp)) { popMob(m); p.vy = p.stomp ? p.vy : G.input.jump ? -14 : -9; p.cut = true; p.hops = p.ab.hop ? 1 : 0; Sound.play('bounce'); }
    else hurt(1, m.x);
  }
}

// ---- wild Blinks ----
function pickWild() { const f = G.floor, l = FLOOR[f].wild, un = l.filter(i => !G.s.got[i]); return un.length && Math.random() < .5 ? un[Math.floor(Math.random() * un.length)] : l[Math.floor(Math.random() * l.length)]; }
function mkWild(id, x, y, o) { return Object.assign({ id, lv: Math.max(2, wildLevel(G.floor, Math.random()) + (DEX[id].evo ? 0 : 1)), gold: Math.random() < (Away.tw('gold') ? 1 / 6 : 1 / 40), x, y, vx: 0, vy: 0, hw: .4, hh: .42, g: 1, t: Math.random() * 9, ab: {}, gear: {}, face: 1, blink: 0, hopT: 1 }, o); }
function spawnWild(nearP) {
  const p = G.p, f = G.floor, w = G.w; if (G.wild.length >= 6 && !nearP) return null;
  for (let i = 0; i < 60; i++) {
    const r = nearP ? 4 : 18, x = Math.floor(p.x + (Math.random() - .5) * 2 * r), y = Math.floor(p.y + (Math.random() - .5) * (nearP ? 6 : 30)); if (!nearP && Math.abs(x - p.x) < 7 && Math.abs(y - p.y) < 9 || floorOf(y) !== f) continue;
    const t = w.get(x, y), wetF = th(f) === 2;
    if (!nearP && Math.random() < .5) { // hide inside a block that has an open side
      if (SOLID[t] && canDig(t) && t !== T.leaves && (!SOLID[w.get(x, y - 1)] || !SOLID[w.get(x + 1, y)] || !SOLID[w.get(x - 1, y)])) { const b = mkWild(pickWild(), x + .5, y + .5, { hid: true, tx: mod(x, W), ty: y }); G.wild.push(b); return b; } continue;
    }
    if ((t === 0 || wetF && t === T.water) && SOLID[w.get(x, y + 1)] && w.get(x, y + 1) !== T.tough) { const b = mkWild(pickWild(), x + .5, y + .5); G.wild.push(b); if (nearP) { burst(b.x, b.y, ['#fff', '#ffd166'], 12, 5); } return b; }
  } return null;
}
function wake(b) { b.hid = false; b.vy = -7; b.y -= .4; burst(b.x, b.y, ['#fff2d8', '#ffd166'], 10, 5); Sound.play('peep'); say(b.x, b.y - 1, '!', '#ffd166', 1); }
function tapWild(b) {
  if (Math.hypot(dX(b.x, G.p.x), b.y - G.p.y) > 7.5) { say(b.x, b.y - .8, 'Too far away', '#fff2d8'); return; }
  if (!lead()) { say(b.x, b.y - .8, 'Talk to Granny first', '#fff2d8'); return; }
  if (b.hid) { wake(b); return; } b.dead = true; Battle.start({ kind: 'wild', foes: [{ id: b.id, lv: b.lv, gold: b.gold }], floor: G.floor });
}
function updateWild(b, dt) {
  b.t += dt; const dx = dX(G.p.x, b.x), d = Math.hypot(dx, G.p.y - b.y); if (d > 30) { b.dead = true; return; } if (b.hid) return;
  const wet = WET[G.w.get(Math.floor(b.x), Math.floor(b.y))]; b.vy = Math.min(b.vy + (wet ? 6 : 30) * dt, wet ? 2 : 14); if (moveY(G.w, b, b.vy * dt)) { if (b.vy > 0) { b.gr = true; b.vx = 0; b.hopT -= dt; if (b.hopT <= 0) { b.hopT = .8 + Math.random() * 2; const s = d < 5 && Math.random() < .55 ? sign(dx) : Math.random() < .5 ? -1 : 1, X = Math.floor(b.x + s * 1.2), Y = Math.floor(b.y); let ok = false; for (let j = -1; j < 4; j++) if (SOLID[G.w.get(X, Y + j)] && !LIQ[G.w.get(X, Y + j - 1)]) ok = true; b.face = s; if (ok || wet) { b.vy = -7.5; b.vx = s * 2.6; } } } b.vy = Math.min(b.vy, 0); }
  moveX(G.w, b, b.vx * dt); if (d < 5) b.face = sign(dx) || 1;
}

// ---- things you can touch: people, beds, chests, doors, statues, guardians ----
let interCache = null, interT = -1;
function interactables() {
  if (interT === G.t && interCache) return interCache; interT = G.t; const o = [], w = G.w, s = G.s; if (w.dream) return interCache = o; const f = G.floor, sp = w.spots[f], fs = s.f[f]; if (!sp) return interCache = o;
  o.push({ k: 'npc', x: sp.npc.x, y: sp.npc.y + .5, label: 'Talk', go: () => talk(f) });
  if (!fs.c || s.done) o.push({ k: 'door', x: sp.door.x + .5, y: sp.door.y + .5, label: 'Dream', go: () => enterDream(f) }); else o.push({ k: 'door', x: sp.door.x + .5, y: sp.door.y + .5, label: 'Again', go: () => enterDream(f) });
  if (!fs.st) o.push({ k: 'statue', x: sp.statue.x + .5, y: sp.statue.y + .5, label: 'Touch', go: () => touchStatue(f) });
  if (!fs.boss) o.push({ k: 'gate', x: sp.gate.x + 1, y: sp.gate.y + .3, r: 4.2, label: 'Wake', go: () => wakeGuardian(f) });
  if (RIVAL[f] && !fs.wink) { const r = sp.route[Math.floor(sp.route.length * .3)]; o.push({ k: 'wink', x: r.x, y: r.y + .5, label: 'Wink', go: () => talkWink(f) }); }
  const px = Math.floor(G.p.x), py = Math.floor(G.p.y); for (let j = -8; j <= 8; j++) for (let i = -7; i <= 7; i++) { const t = w.get(px + i, py + j); if (t === T.bed) o.push({ k: 'bed', x: px + i + .5, y: py + j + .5, label: 'Rest', go: () => rest(px + i, py + j) }); else if (t === T.chest) o.push({ k: 'chest', x: px + i + .5, y: py + j + .5, label: 'Open', go: () => openChest(px + i, py + j) }); }
  return interCache = o;
}
const near = o => Math.hypot(dX(o.x, G.p.x), o.y - G.p.y) < (o.r || 2.2);
function context() { let b = null, bd = 9; for (const o of interactables()) if (near(o)) { let d = Math.hypot(dX(o.x, G.p.x), o.y - G.p.y) / (o.r || 2.2); if (o.k === 'chest' || o.k === 'bed') d += .6; if (d < bd) { bd = d; b = o; } } return b; }

function talk(f) {
  const n = NPC[f], fs = G.s.f[f], s = G.s, face = A.npc[f];
  if (!lead()) { UI.dialog(n.n, face, n.hi.concat(['You will want a friend. These three were asleep in my slippers. Pick one. They will pick you back.']), () => UI.starter()); fs.met = 1; return; }
  const deal = () => { const [k, c] = n.want; if (has(k, c)) { give(k, -c); fs.b = 1; UI.dialog(n.n, face, [n.done], () => { shardGet(f); if (f === 0) tip('mix', 'New trick: open the bag and use the mixing bowl. Try log + log.', 'planks'); }); return true; } return false; };
  if (fs.b && favour(f)) return;
  if (fs.b) { fs.met = 1; UI.dialog(n.n, face, [n.after[(G.chat = (G.chat || 0) + 1) % n.after.length]]); return; }
  const lines = fs.met && fs.asked ? [] : n.hi.slice(); if (f === 0 && fs.asked === 0) lines.length = 0; fs.met = 1;
  if (fs.asked && deal()) return; fs.asked = 1; lines.push(n.ask + ` (${Math.min(s.inv[n.want[0]] || 0, n.want[1])}/${n.want[1]})`);
  UI.dialog(n.n, face, lines, () => { if (has(n.want[0], n.want[1])) deal(); else if (th(f) === 6 && n.want[0] === 'jam') say(G.p.x, G.p.y - 1, 'Berries grow on the glacier. Really.', '#ffd0d8'); });
}
// three favours per person, once their shard is yours. The last one earns a golden Blink.
function favOf(f) { const i = G.s.f[f].fav || 0; if (i > 2) return null; const k = (i + f) % 3, q = FAVOUR[f]; if (k === 0) return { k: 'bring', n: q.bring[1], it: q.bring[0], t: q.t }; if (k === 1) return { k: 'flicks', n: 4 + (f >> 1), t: FAVOUR_FLICK[f % 3] }; return { k: 'pets', n: 2 + (f > 3 ? 1 : 0), t: FAVOUR_PET[f % 3] }; }
function favHave(f, q) { return Math.max(0, Math.min(q.n, q.k === 'bring' ? G.s.inv[q.it] || 0 : G.s[q.k] - (G.s.f[f].fb || 0))); }
function favour(f) {
  const s = G.s, fs = s.f[f], q = favOf(f), n = NPC[f], face = A.npc[f], loud = t => n.n === 'Smith Snorey' ? t.toUpperCase() : t; if (!q) return false; fs.met = 1;
  if (!fs.fq) { fs.fq = 1; fs.fb = q.k === 'bring' ? 0 : s[q.k]; G.uiDirty = true; UI.dialog(n.n, face, [n.after[(fs.fav || 0) % n.after.length], loud(q.t.replace('#', q.n))]); return true; }
  const h = favHave(f, q); if (h < q.n) { UI.dialog(n.n, face, [loud(q.t.replace('#', q.n)) + ` (${h}/${q.n})`]); return true; }
  if (q.k === 'bring') give(q.it, -q.n); fs.fav = (fs.fav || 0) + 1; fs.fq = 0; G.uiDirty = true;
  UI.dialog(n.n, face, [loud(fs.fav < 3 ? ['You did it! Both of you. Here, a little something.', 'Splendid. I knew I could count on ten fingers. Well. One.'][fs.fav - 1] : 'That was everything I needed. Somebody shiny has been hiding in my house. I think it wants to go with you.')], () => {
    Sound.play('chest'); buzz([20, 40, 20]); if (fs.fav < 3) { const g = FAVOUR[f].gift; for (const [k, c] of g) give(k, c); UI.toast('A present: ' + g.map(([k, c]) => c + ' ' + ITEMS[k]).join(' and ') + '.', g[0][0]); } else { const id = FLOOR[f].wild[(s.seed + f) % FLOOR[f].wild.length], b = befriend(id, wildLevel(f) + 2, 1); UI.card({ title: 'Golden ' + DEX[id].n + '!', text: DEX[id].d + (s.mine.length > 3 ? ' It is waiting at home. Swap your team in the bag.' : ' It joined your team.'), glow: '#ffd166', blink: id, gold: b.gold }); } saveGame();
  }); return true;
}
function talkWink(f) {
  const r = RIVAL[f]; UI.dialog('Wink', A.wink, r.say, () => Battle.start({ kind: 'rival', foes: r.team.map(([id, lv]) => ({ id, lv })), floor: f, name: 'Wink', win: () => { G.s.f[f].wink = 1; G.s.f[f].tries = 0; UI.dialog('Wink', A.wink, [r.lose], () => { r.gift.forEach(([k, n]) => give(k, n)); UI.toast('Wink gave you ' + r.gift.map(([k, n]) => n + ' ' + ITEMS[k]).join(' and ') + '.', r.gift[0][0]); }); } }));
}
function shardCount(f) { const s = G.s.f[f]; return s.a + s.b + s.c; }
function shardGet(f) { Sound.play('shard'); buzz([20, 40, 60]); burst(G.p.x, G.p.y - .5, ['#8ff0ff', '#fff'], 26, 8, { g: 4, life: .9 }); const n = shardCount(f); UI.toast(n < 3 ? `Dream Shard ${n} of 3` : 'All three shards! The guardian is stirring at the top of this floor.', '@shard'); G.uiDirty = true; G.s.goal = 0; saveGame(); }
function touchStatue(f) {
  const fs = G.s.f[f], ab = FLOOR[f].ab; fs.st = 1; Sound.play('power'); buzz([30, 30, 80]); burst(G.w.spots[f].statue.x + .5, G.w.spots[f].statue.y, ['#ffd166', '#fff', '#ffb3c7'], 34, 9, { g: 5, life: 1 });
  if (!ab) { G.s.hpMax += 2; G.s.hp = G.s.hpMax; UI.card({ title: 'A Very Big Heart', text: 'Two more hearts, from the statue at the top of everything.', glow: '#ff6f9f', icon: A.el[5] }); return; }
  if (Away.on) { G.s.ab[ab] = 1; const a = ABILITY[ab]; UI.card({ title: a.n + ' again', text: { kite: 'The statue blinks, and the air feels lighter. Your kite works here now. Two more statues and you will fly.', wings: 'The statue yawns. Your Pillow Wings work here now, until they get tired.', bigwings: 'The last statue winks. You can fly here, as long as you like.' }[ab], glow: a.c, pip: ab }); saveGame(); return; }
  G.s.ab[ab] = 1; if (ab === 'gills') G.p.air = G.p.airMax; const a = ABILITY[ab]; G.s.hpMax++; G.s.hp = G.s.hpMax; UI.card({ title: a.n, text: a.d + ' You also gain a heart.', glow: a.c, pip: ab }); saveGame();
}
function openChest(x, y) {
  const s = G.s, f = G.floor, key = G.w.ix(x, y); if (s.chests[key]) return; const r = RNG(key + s.seed); G.w.set(x, y, 0);
  if (r() < .2 && lead()) { say(x + .5, y - .5, 'That is no chest!', '#ffd166', 1); s.chests[key] = 1; Battle.start({ kind: 'wild', foes: [{ id: CHESTNUT, lv: wildLevel(f) + 2 }], floor: f, chest: 1 }); return; }
  s.chests[key] = 1; Sound.play('chest'); burst(x + .5, y + .5, ['#ffd257', '#fff'], 18, 7);
  const loot = [[['torch', 4], ['jam', 2], ['goo', 2]], [['jam', 2], ['pad', 2], ['copper', 3]], [['copper', 4], ['cocoa', 2], ['bell', 1]], [['bun', 3], ['jam', 3], ['crystal', 2]], [['crystal', 3], ['cocoa', 2], ['bun', 3]], [['cloud', 6], ['fluff', 4], ['bell', 1]], [['crystal', 4], ['jam', 3], ['cocoa', 2]], [['star', 2], ['fluff', 5], ['bell', 2]], [['star', 3], ['jam', 4], ['cloud', 6]]][th(f)] || [['jam', 4], ['star', 2], ['bell', 2], ['cocoa', 3], [FLOOR[f].want[0][0], 10], ['feather', 3]];
  const a = r.pick(loot), b = r.pick(loot.filter(q => q !== a)); for (const [k, n] of [a, b]) for (let i = 0; i < n; i++) G.loose.push({ k, x: x + .5, y: y + .5, vx: (Math.random() - .5) * 8, vy: -6 - Math.random() * 3, t: 0 }); UI.toast('Chest: ' + [a, b].map(q => q[1] + ' ' + ITEMS[q[0]]).join(', '), a[0]);
}
// a bed with walls, a roof and a light around it counts as a house, and a night in a house gives two extra hearts
function cosy(x, y) {
  const w = G.w, seen = new Set(), q = [[x, y]]; let lit = false; while (q.length) { const [a, b] = q.pop(), k = w.ix(a, b); if (k < 0 || seen.has(k)) continue; const t = w.t[k]; if (LIGHT[t] > .4) lit = true; if (SOLID[t]) continue; seen.add(k); if (seen.size > 70) return 0; q.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); } return lit ? 2 : 1;
}
function rest(x, y) { const s = G.s; s.bed = { x: mod(x, W), y }; const c = cosy(x, y); s.hp = Math.max(s.hp, s.hpMax + (c === 2 ? 2 : 0)); G.cosy = c; if (c === 2) s.house = 1; G.uiDirty = true; Sound.play('sleep'); saveGame(); UI.bedMenu(); }
function wakeGuardian(f) {
  const n = shardCount(f), id = FLOOR[f].boss; if (n < 3) { say(G.p.x, G.p.y - 1.2, `Zzz... (needs ${3 - n} more shard${n === 2 ? '' : 's'})`, '#8ff0ff', 1); Sound.play('no'); return; }
  const lv = wildLevel(f) + 3 + (f === 8 ? 4 : 0);
  Battle.start({ kind: f === 8 ? 'final' : 'boss', foes: [{ id, lv }], floor: f, win: () => { G.s.f[f].boss = 1; G.s.f[f].tries = 0; if (f === 8) { saveGame(); Ending.start(Away.def); return; } openGate(G.tower, f); befriend(id, lv); shake(.6); Sound.play('gate'); UI.card({ title: DEX[id].n + ' joins you!', text: DEX[id].d + ' The way up is open.', glow: EL[DEX[id].e].c, blink: id }); saveGame(); } });
}

// ---- lead Blink's field power ----
function usePower() {
  const b = lead(); if (!b || G.power > 0 || G.w.dream) return; const p = G.p, e = DEX[b.id].e, w = G.w; G.power = e === 5 ? 1 : 6; G.powerPop = .4; Sound.play('power' + e); buzz(20); if (G.fol) say(G.fol.x, G.fol.y - 1, EL[e].power + '!', EL[e].l);
  if (e === 0) { const x = Math.floor(p.x), y0 = Math.floor(p.y + .3); for (let i = 0; i < 11; i++) { const t = w.get(x, y0 - i); if (t !== 0 && t !== T.vine && t !== T.water && t !== T.tuft && t !== T.wind && t !== T.flower) break; G.grow.push({ x, y: y0 - i, t: i * .04 }); } }
  else if (e === 1) { G.glowT = 40; burst(p.x, p.y, ['#ffd06b', '#ff7043', '#fff'], 30, 10, { g: -6 }); for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) if (i * i + j * j < 17) { const X = Math.floor(p.x) + i, Y = Math.floor(p.y) + j, t = w.get(X, Y); if (t === T.ice || t === T.icicle || t === T.thorns) breakTile(X, Y, false); } for (const m of G.mobs) if (Math.hypot(dX(m.x, p.x), m.y - p.y) < 4.5) popMob(m); }
  else if (e === 2) { p.air = p.airMax; burst(p.x, p.y, ['#a8ecff', '#fff', '#3fa7f0'], 26, 7, { g: -4 }); for (let j = -5; j <= 5; j++) for (let i = -6; i <= 6; i++) { const X = Math.floor(p.x) + i, Y = Math.floor(p.y) + j; if (w.get(X, Y) === T.lava) w.set(X, Y, T.basalt); } for (const m of G.mobs) if (Math.hypot(dX(m.x, p.x), m.y - p.y) < 4) flick(m, dX(m.x, p.x) * 9, -9); }
  else if (e === 3) { p.vy = -22; p.climbing = false; p.cut = true; p.ground = false; p.hops = p.ab.hop ? 1 : 0; p.wing = 1; burst(p.x, p.y + .4, ['#ecdcff', '#fff'], 24, 7, { g: 0, life: .5 }); }
  else if (e === 4) { const y = Math.floor(p.y), s = G.input.y < -.5 ? [0, -1] : G.input.y > .5 ? [0, 1] : [p.face, 0]; for (let i = 1; i <= 5; i++) for (const o of [0, -1]) { const X = Math.floor(p.x) + s[0] * i + (s[0] ? 0 : o), Y = y + s[1] * i + (s[0] ? o : 0), t = w.get(X, Y); if (canDig(t) && TILES[t].h <= G.s.tier + 1 && t !== T.bed) breakTile(X, Y, false); } shake(.3); Sound.play('boom2'); }
  else { shake(.4); G.glowT = 60; p.air = p.airMax; p.vy = -22; }
}

// ---- dreams ----
function enterDream(f) {
  UI.fade(null, () => { G.home = { x: G.p.x, y: G.p.y }; startDream(FLOOR[f].dream || DREAMS[f], f); });
}
function startDream(d, f) {
  const w = buildDream(d); G.w = w; G.dreamF = f; G.dreamT = 0; G.gusts = 0; G.ckpt = { x: w.start.x, y: w.start.y }; G.ink = w.ink; const p = G.p = newBody(w.start.x, w.start.y); p.hurtT = 1; G.mobs = []; G.wild = []; G.parts = []; G.loose = []; G.texts = []; G.trail = []; G.fingers.clear();
  G.cam.x = p.x; G.cam.y = p.y; G.maxH = 0; Render.reset(w); w.onset = Render.dirty; G.mode = 'play'; UI.dreamBar(d); Sound.dream(true); G.uiDirty = true;
}
function leaveDream(won) {
  const f = G.dreamF, d = G.w.dream, h = Math.floor(G.maxH); UI.dreamBar(null); Sound.dream(false);
  UI.fade(won ? 'The dream folds itself up and becomes a shard.' : null, () => {
    G.w = G.tower; const p = G.p = newBody(G.home.x, G.home.y); p.ab = G.s.ab; p.gear = G.s.gear; p.airMax = p.air = G.s.gear.helmet ? 30 : 10; G.mobs = []; G.wild = []; G.parts = []; G.trail = []; G.fingers.clear(); G.cam.x = p.x; G.cam.y = p.y; Render.reset(G.w); G.w.onset = Render.dirty; G.mode = 'play'; G.uiDirty = true;
    if (d.endless) { const best = h > G.s.best; G.s.best = Math.max(G.s.best, h); const n = Math.floor(h / 12); const pool = ['jam', 'copper', 'crystal', 'bell', 'fluff', 'cocoa']; if (G.s.top > 6) pool.push('star'); const got = {}; for (let i = 0; i < n; i++) { const k = pool[Math.floor(Math.random() * pool.length)]; got[k] = (got[k] || 0) + 1; } for (const k in got) give(k, got[k], 1); UI.card({ title: h + ' blocks up' + (best ? ' - a new best!' : ''), text: n ? 'You woke up holding ' + Object.keys(got).map(k => got[k] + ' ' + ITEMS[k]).join(', ') + '.' : 'Climb 12 blocks or more and you wake up holding a prize.', glow: '#b58cff', pip: 'sleep' }); }
    else if (won) { if (!G.s.f[f].c) { G.s.f[f].c = 1; shardGet(f); } else { give('jam', 2); UI.toast('Dreamed it again. You woke up holding 2 Berry Jam.', 'jam'); } } saveGame();
  });
}
function dreamReset(why) {
  const p = G.p; if (G.w.dream.endless) { G.mode = 'faint'; Sound.play('sleep'); leaveDream(false); return; }
  Sound.play('ouch'); buzz(30); burst(p.x, p.y, ['#b58cff', '#fff'], 16, 6); Object.assign(p, { x: G.ckpt.x, y: G.ckpt.y, vx: 0, vy: 0, g: 1, hurtT: .8, air: 10 }); G.gusts = 0; if (G.w.dream.rise) G.ink = Math.max(G.ink, G.ckpt.y + 7); G.w.live = {}; if (why) say(p.x, p.y - 1.5, why, '#ffd0e0');
}
function updateDream(dt) {
  const w = G.w, d = w.dream, p = G.p, held = G.fingers.size > 0; G.dreamT += dt; G.frozen = d.freeze && held;
  if (!G.frozen) { const b = Math.floor(w.beat); w.beat += dt / (d.fast ? 1.1 : 1.6); if (Math.floor(w.beat) !== b && w.t.includes(T.beatA)) Sound.play('tick'); if (d.rise) G.ink -= d.rise * dt * (d.endless ? 1 + Math.min(1.6, G.maxH / 160) : 1); }
  for (const k in w.live) { const t = w.t[k]; if (t === T.crumble) { if (w.live[k] > 0) { w.live[k] -= dt; if (w.live[k] <= 0) { w.live[k] = -2.6; burst(k % w.w + .5, (k / w.w | 0) + .5, ['#d8c8ff', '#8f7ce0'], 6, 3); Sound.play('crumble'); } } else { w.live[k] += dt; if (w.live[k] >= 0) delete w.live[k]; } } else { w.live[k] -= dt; if (w.live[k] <= 0) delete w.live[k]; } }
  for (const f of G.fingers.values()) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const x = Math.floor(f.x + i * .8), y = Math.floor(f.y + j * .8), k = w.ix(x, y); if (k >= 0 && w.t[k] === T.ghost) { if (!(w.live[k] > 0)) { Sound.play('tick'); burst(x + .5, y + .5, '#ffd166', 3, 2); } w.live[k] = 2.2; } }
  if (p.ground) { G.gusts = 0; const u = w.get(Math.floor(p.x), Math.floor(p.y + p.hh + .1)); if (u === T.pillow && (G.ckpt.y > p.y + .5 || d.flip && Math.abs(G.ckpt.x - p.x) > 3)) { G.ckpt = { x: Math.floor(p.x) + .5, y: p.y - .02 }; if (p.g > 0) { say(p.x, p.y - 1.2, 'Checkpoint', '#fff2d8'); Sound.play('peep'); } else G.ckpt = { x: 3.5, y: 15.5 }; } }
  if (w.start) G.maxH = Math.max(G.maxH, w.start.y - p.y);
  if (w.get(Math.floor(p.x), Math.floor(p.y)) === T.goal) { G.mode = 'faint'; Sound.play('shard'); burst(p.x, p.y, ['#ffd166', '#fff', '#8ff0ff'], 50, 10, { g: 5, life: 1 }); leaveDream(true); return; }
  if (p.y > w.h - .8 || p.y < -6) dreamReset('Whoops'); else if (p.y + p.hh > G.ink) dreamReset('The ink got you');
}

// ---- one tick of the world (1/60 s) ----
const night = () => { if (Away.tw('dark')) return 1 - .11 * Away.lit(); const d = G.s.day; return clamp((Math.cos((d - .8) * TAU) - .25) * 1.8, 0, 1); };
function tick(dt) {
  G.t += dt; const s = G.s, p = G.p, w = G.w; s.time += dt; s.day = (s.day + dt / 420) % 1;
  if (G.mode !== 'play') { updateFx(dt); return; }
  const inp = G.input; p.lead = lead() && !w.dream ? DEX[lead().id].e : -1; p.push = 0;
  if (!w.dream) { floorWeather(dt); Away.tick(dt); }
  stepBody(p, inp, w); inp.press = false; handleEvents(); if (G.mode !== 'play') return;
  if (w.dream) { updateDream(dt); updateFx(dt); return; }
  if (p.x < -W * 4 || p.x > W * 5) { const k = Math.floor(p.x / W) * W; p.x -= k; G.cam.x -= k; G.trail.length = 0; if (G.fol) G.fol.x -= k; }
  // floors
  const f = floorOf(p.y); if (f !== G.floor) { G.floor = f; G.mobs = []; Sound.floor(f); s.goal = 0; }
  if (f !== G.bannerFloor && (p.ground || p.climbing) && p.y < floorTop(f) + FH - 3) { G.bannerFloor = f; UI.banner(p.y < TOP ? Away.on ? 'Top of ' + Away.def.n : 'The Top' : FLOOR[f].n, p.y < TOP ? 'You can see everything' : FLOOR[f].sub, f); if (f > s.top) { s.top = f; } const b = w.spots[f].bed; if (!s.bed || floorOf(s.bed.y) < f) { s.bed = { x: b.x, y: b.y }; saveGame(); } }
  if (p.y > H - BASE + 2) { p.y = H - BASE - 14; }
  // shard A
  const sp = w.spots[f], fs = s.f[f]; if (sp.lost) Away.hunt(f, sp, fs); else if (!fs.a && Math.abs(dX(sp.shard.x + .5, p.x)) < .9 && Math.abs(sp.shard.y + .5 - p.y) < .9) { fs.a = 1; shardGet(f); }
  // fingers digging
  for (const fi of G.fingers.values()) { fi.t += dt; if (fi.mode === 'dig') dig(fi, dt); }
  // actors
  for (const m of G.mobs) updateMob(m, dt); G.mobs = G.mobs.filter(m => !m.dead); for (const b of G.wild) updateWild(b, dt); G.wild = G.wild.filter(b => !b.dead);
  G.spawnT -= dt; if (G.spawnT <= 0) { G.spawnT = busy(G.floor)[1]; spawnMob(); } G.wildT -= dt; if (G.wildT <= 0) { G.wildT = 1.5; if (lead()) spawnWild(); }
  for (const b of G.bombs) { b.t -= dt; if (b.t <= 0) { b.dead = 1; boom(b.x, b.y); } } if (G.bombs.length) G.bombs = G.bombs.filter(b => !b.dead);
  for (const g of G.grow) { g.t -= dt; if (g.t <= 0) { g.dead = 1; w.set(g.x, g.y, T.vine); burst(g.x + .5, g.y + .5, '#b4f08a', 3, 2); } } if (G.grow.length) G.grow = G.grow.filter(g => !g.dead);
  // follower walks in Pip's footsteps
  if (lead()) { const tr = G.trail, l = tr[tr.length - 1]; if (!l || Math.hypot(l.x - p.x, l.y - p.y) > .06) tr.push({ x: p.x, y: p.y, g: p.ground }); let need = 1.25, i = tr.length - 1, acc = 0; while (i > 0 && acc < need) { acc += Math.hypot(tr[i].x - tr[i - 1].x, tr[i].y - tr[i - 1].y); i--; } const q = tr[Math.max(0, i)]; if (i > 4) tr.splice(0, i - 4); if (q) { const o = G.fol || (G.fol = { x: q.x, y: q.y, face: 1 }); if (Math.hypot(o.x - q.x, o.y - q.y) > 6) { o.x = q.x; o.y = q.y; } const ox = o.x; o.x = lerp(o.x, q.x, .25); o.y = lerp(o.y, q.y, .3); if (Math.abs(o.x - ox) > .01) o.face = sign(o.x - ox); o.mv = Math.abs(o.x - ox) > .015; } }
  // slow healing, regrowth, timers
  G.coachT = (G.coachT || 0) - dt; if (G.coachT <= 0) { G.coachT = 1.2; coach(); }
  G.snoreT = (G.snoreT === undefined ? 50 : G.snoreT) - dt; if (G.snoreT <= 0 && !Away.awake()) { G.snoreT = 55 + Math.random() * 50; Sound.play('snore'); shake(.22); buzz([60, 80, 140]); for (let i = 0; i < 3; i++) say(p.x + 2 + i * .7, p.y - 1.5 - i * .8, 'z'.repeat(i + 1), '#cfc4f0'); } // towers do not snore, of course
  G.session = (G.session || 0) + dt; if (G.session > 3000 && !G.nagged) { G.nagged = 1; UI.toast('Pip is rubbing their eyes. Beds save the game, whenever you two need a break.', 'bed'); }
  G.regen += dt; if (G.regen > 9 && s.hp < s.hpMax) { G.regen = 0; s.hp++; G.uiDirty = true; } G.power = Math.max(0, G.power - dt); G.glowT = Math.max(0, G.glowT - dt); G.rangeT = Math.max(0, (G.rangeT || 0) - dt); G.powerPop = Math.max(0, (G.powerPop || 0) - dt);
  if (s.regrow.length && s.regrow[0][2] < s.time) { const [i, t] = s.regrow.shift(); const x = i % W, y = i / W | 0; if (w.t[i] === 0 || w.t[i] === T.water) if (SOLID[w.get(x, y + 1)]) w.set(x, y, t); }
  G.saveT = (G.saveT || 0) + dt; if (G.saveT > 20) { G.saveT = 0; saveGame(); }
  updateFx(dt);
}
function dig(fi, dt) {
  const q = pickTile(fi.x, fi.y); if (!q) { fi.cell = null; return; } if (!fi.cell || fi.cell.x !== q.x || fi.cell.y !== q.y) { fi.cell = { x: q.x, y: q.y, p: 0 }; }
  const t = G.w.get(q.x, q.y), d = TILES[t]; if (!inReach(q.x, q.y)) { if (!fi.far) { fi.far = 1; G.rangeT = .8; say(q.x + .5, q.y, 'Out of reach', '#fff2d8'); } return; }
  if (d.h > G.s.tier) { if ((fi.clink = (fi.clink || 0) - dt) <= 0) { fi.clink = .5; Sound.play('clink'); burst(fi.x, fi.y, '#fff', 3, 4, { life: .2 }); if (!fi.told) { fi.told = 1; say(q.x + .5, q.y, 'Needs a ' + ITEMS['thimble' + d.h], '#ffd166'); } } return; }
  fi.cell.p += dt * digSpeed() / d.t; fi.tk = (fi.tk || 0) - dt; if (fi.tk <= 0) { fi.tk = .16; Sound.play('tap'); burst(q.x + .5, q.y + .5, tileColor(t), 2, 3, { life: .3 }); }
  if (fi.cell.p >= 1) { breakTile(q.x, q.y); fi.cell = null; buzz(10); }
}
function floorWeather(dt) {
  const p = G.p, f = th(G.floor), here = G.w.spots[G.floor], w = G.w; G.breath = 0;
  if (f === 5) { const c = (G.t % 11); G.breath = c < 3.5 ? Math.sin(c / 3.5 * Math.PI) : c > 5.5 && c < 9 ? -Math.sin((c - 5.5) / 3.5 * Math.PI) : 0; if (!p.ground && !p.climbing) p.push = G.breath * 2.6; else p.push = G.breath * .5; }
  if (f === 6) { G.sneeze -= dt; if (G.sneeze < 3.2 && !G.ah) { G.ah = 1; UI.toast('Ah... ah... AH...', '@nose'); Sound.play('ah'); } if (G.sneeze < 0) { if (G.ah === 1) { G.ah = 2; Sound.play('sneeze'); shake(.5); buzz(200); } const s = sign(wrapD(p.x - here.nose)) || 1; let cover = false; for (let i = 1; i < 4; i++) if (SOLID[w.get(Math.floor(p.x - s * i), Math.floor(p.y))]) cover = true; G.breath = s * 2; if (!cover) p.push = s * 8.5; if (G.sneeze < -1.1) { G.sneeze = 34 + Math.random() * 14; G.ah = 0; } } }
  if (f === 4) { const b = 60 / 74 * 2, k = Math.floor(G.t / b); if (k !== G.beatN) { G.beatN = k; G.thump = 1; buzz([12, 90, 8]); } G.thump = Math.max(0, (G.thump || 0) - dt * 3); } else G.thump = 0;
  if (f === 7) { G.trainX = (G.trainX + 3 * dt) % W; const ty = here.train; for (let c = 0; c < 4; c++) { const dx = dX(p.x, G.trainX - c * 2.4); if (Math.abs(dx) < 1.2 && p.vy >= -.01 && p.y + p.hh > ty - .35 && p.y + p.hh < ty + .3) { p.y = ty - p.hh; p.vy = 0; p.ground = true; p.coyote = .1; moveX(w, p, 3 * dt); tip('train', 'The Train of Thought. It always comes round again.', 'bulb'); G.onTrain = 1; } } }
}
function handleEvents() {
  const p = G.p; for (const e of p.ev) {
    if (Array.isArray(e)) { if (e[0] === 'land') { if (Away.bounce(e[1])) continue; p.sq = clamp(e[1] / 40, .08, .3); if (e[1] > 10) { burst(p.x, p.y + p.hh, '#e8dcc8', 6, 3, { life: .3 }); Sound.play('land'); } } else if (e[0] === 'slam') { shake(.35); Sound.play('boom2'); buzz(40); burst(p.x, p.y + .4, ['#fff2d8', '#c79a5e'], 18, 8); for (let i = -1; i <= 1; i++) { const x = e[1] + i, t = G.w.get(x, e[2]); if (t === T.cracked) { for (let j = 0; j < 2; j++) if (G.w.get(x, e[2] + j) === T.cracked) { G.w.set(x, e[2] + j, 0); burst(x + .5, e[2] + .5, ['#ffb35c', '#4a4163'], 10, 7); } } else if (canDig(t) && TILES[t].h <= Math.min(1, G.s.tier) && t !== T.bed) breakTile(x, e[2], false); } for (const m of G.mobs) if (Math.hypot(dX(m.x, p.x), m.y - p.y) < 2.6) popMob(m); } continue; }
    if (e === 'jump') { Sound.play('jump'); p.sq = -.18; } else if (e === 'hop') { Sound.play('hop'); burst(p.x, p.y + .5, ['#fff', '#e6d6ff'], 8, 3, { g: 0, life: .4 }); p.sq = -.2; } else if (e === 'bounce') { Sound.play('bounce'); p.sq = -.3; buzz(12); }
    else if (e === 'splash') { Sound.play('splash'); burst(p.x, p.y, ['#a8ecff', '#fff'], 14, 6); } else if (e === 'stroke') Sound.play('stroke'); else if (e === 'flip') { Sound.play('whoosh'); buzz(15); }
    else if (e === 'drown') { if (G.w.dream) { dreamReset('Out of air'); break; } p.hurtT = 0; hurt(1); say(p.x, p.y - 1, 'Air!', '#a8ecff', 1); } else if (e === 'sting') { if (G.w.dream) { dreamReset('Ouch'); break; } hurt(1); } else if (e === 'burn') { if (G.w.dream) { dreamReset(''); break; } if (p.hurtT <= 0) { hurt(1); p.vy = -14; p.cut = true; Sound.play('sizzle'); } else if (p.vy > -3) p.vy = -9; }
  } p.ev.length = 0; if (p.sq) p.sq = approach(p.sq, 0, .02);
}
function updateFx(dt) {
  for (const q of G.parts) { q.t += dt; q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; } if (G.parts.length) G.parts = G.parts.filter(q => q.t < q.life);
  for (const q of G.texts) q.t += dt; if (G.texts.length) G.texts = G.texts.filter(q => q.t < 1.5);
  const p = G.p; for (const l of G.loose) { l.t += dt; if (l.t < .28) { l.vy += 26 * dt; l.x += l.vx * dt; l.y += l.vy * dt; } else { const dx = dX(p.x, l.x), dy = p.y - l.y, d = Math.hypot(dx, dy) || 1, sp = 6 + l.t * 14; l.x += dx / d * sp * dt; l.y += dy / d * sp * dt; if (d < .5) { l.dead = 1; give(l.k); Sound.play('pick'); G.pickN = (G.pickN || 0); } } } if (G.loose.length) G.loose = G.loose.filter(l => !l.dead);
  G.cam.shake = Math.max(0, G.cam.shake - dt * 1.4);
}

// ---- what should I do next? used by the goal pill and compass ----
function goals() {
  const s = G.s, f = G.floor, sp = G.tower.spots[f], fs = s.f[f], n = NPC[f], o = []; if (!lead()) return [{ t: 'Talk to Granny Yawn', x: sp.npc.x, y: sp.npc.y, i: '@npc' + f }];
  if (f === 8 && fs.boss && Away.awake()) { const bed = { x: G.tower.gate[8] + 5.5, y: TOP - 1 }; return [Away.on ? { t: 'Find a bed, and go home to Nod', ...bed, i: 'bed' } : { t: 'Find a bed, and walk with Nod', ...bed, i: 'bed' }, { t: `Friends found: ${Object.keys(s.got).length} of ${BOOK(1)}`, i: 'bell' }]; }
  if (!fs.met) o.push({ t: 'Say hello to ' + n.n, x: sp.npc.x, y: sp.npc.y, i: '@npc' + f }); else if (!fs.b) { const have = Math.min(s.inv[n.want[0]] || 0, n.want[1]); o.push(have >= n.want[1] ? { t: 'Take the ' + ITEMS[n.want[0]].toLowerCase() + ' to ' + n.n, x: sp.npc.x, y: sp.npc.y, i: n.want[0] } : { t: `${ITEMS[n.want[0]]} for ${n.n.split(' ').pop()}: ${have}/${n.want[1]}`, i: n.want[0], find: n.want[0] }); }
  if (!fs.st) o.push({ t: 'Find the sleeping statue', x: sp.statue.x + .5, y: sp.statue.y, i: '@statue' });
  if (!fs.a && sp.lost) { const l = Away.lost(f).sort((a, b) => Math.hypot(dX(a.x, G.p.x), a.y - G.p.y) - Math.hypot(dX(b.x, G.p.x), b.y - G.p.y)); if (l.length) o.push({ t: `${FLOOR[f].lost.goal}: ${5 - l.length}/5`, x: l[0].x + .5, y: l[0].y, i: '@lost' }); } else if (!fs.a) o.push({ t: 'A shard is glinting somewhere', x: sp.shard.x + .5, y: sp.shard.y, i: '@shard' });
  if (!fs.c) o.push({ t: 'Visit the Dream Door', x: sp.door.x + .5, y: sp.door.y, i: '@door' });
  if (shardCount(f) >= 3 && !fs.boss) o.unshift({ t: `Wake ${f === 8 ? Away.on ? 'the bad dream' : 'the Nightmare' : DEX[FLOOR[f].boss].n} at the top`, x: sp.gate.x + 1, y: sp.gate.y + 2, i: '@boss' });
  if (fs.boss && f < 8) o.unshift({ t: 'Climb to ' + (s.top > f ? FLOOR[f + 1].n : 'the next floor'), x: sp.gate.x + 1, y: sp.gate.y - 2, i: '@up' });
  if (fs.b) { const q = favOf(f); if (q) { if (!fs.fq) o.push({ t: n.n + ' needs a favour', x: sp.npc.x, y: sp.npc.y, i: '@npc' + f }); else { const h = favHave(f, q); o.push(h >= q.n ? { t: 'Tell ' + n.n + ' it is done', x: sp.npc.x, y: sp.npc.y, i: '@npc' + f } : q.k === 'bring' ? { t: `${ITEMS[q.it]} for ${n.n.split(' ').pop()}: ${h}/${q.n}`, i: q.it, find: q.it } : { t: q.k === 'pets' ? `Make friends: ${h}/${q.n}` : `Flick Smudges: ${h}/${q.n}`, i: q.k === 'pets' ? 'bell' : 'goo' }); } } }
  return o.length ? o : [{ t: 'Explore', i: 'bell' }];
}
function findNearest(k) { // nearest natural source of an item, for the compass
  const p = G.p, w = G.w, f = G.floor; let b = null, bd = 1e9; const want = TILES.map((t, i) => t.d === k ? i : -1).filter(i => i > 0); if (k === 'jam') want.push(T.berrybush); if (k === 'blanket') want.push(T.cloud);
  const y0 = floorTop(f); for (let y = y0; y < y0 + FH; y++) for (let x = 0; x < W; x++) if (want.includes(w.t[y * W + x])) { const d = Math.hypot(wrapD(x + .5 - p.x), (y - p.y) * 1.3); if (d < bd) { bd = d; b = { x: x + .5, y: y + .5 }; } } return b;
}
