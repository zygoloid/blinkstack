'use strict';
// ---------- block storage + the nine-floor tower generator (no DOM in here, so it runs in Node tests) ----------
class World {
  constructor(w, h, wrap) {
    this.w = w; this.h = h; this.wrap = wrap; this.t = new Uint8Array(w * h); this.bg = new Uint8Array(w * h);
    this.diff = null; this.onset = null; this.spots = []; this.live = {};   // live: ghost/crumble timers by cell
    this.beat = 0; this.dream = null; this.train = null;
  }
  ix(x, y) { if (this.wrap) x = mod(x, this.w); else if (x < 0 || x >= this.w) return -1; return y < 0 || y >= this.h ? -1 : y * this.w + x; }
  get(x, y) { const i = this.ix(x, y); return i < 0 ? (y < 0 ? 0 : T.tough) : this.t[i]; }
  set(x, y, v) {
    const i = this.ix(x, y); if (i < 0 || this.t[i] === v) return;
    this.t[i] = v; if (this.diff) this.diff.set(i, v); if (this.onset) this.onset(x, y);
  }
  solid(x, y) {
    const t = this.get(x, y); if (SOLID[t]) return true;
    if (!this.dream) return false;
    if (t === T.ghost) return this.live[this.ix(x, y)] > 0;
    if (t === T.beatA) return this.beat % 2 < 1;
    if (t === T.beatB) return this.beat % 2 >= 1;
    if (t === T.crumble) return !(this.live[this.ix(x, y)] < 0);
    return false;
  }
}
const GATES = [58, 22, 50, 14, 42, 6, 34, 60, 30];      // column of the hole in each ceiling

function genTower(seed) {
  const w = new World(W, H, true);
  w.gate = GATES; w.chests = {};
  for (let y = H - BASE; y < H; y++) for (let x = 0; x < W; x++) w.t[y * W + x] = T.tough;
  for (let f = 0; f < FLOORS; f++) w.spots[f] = genFloor(w, f, RNG(seed * 131 + f * 977 + 3), seed * 17 + f);
  // the very top: hair, a bed, a view
  const y = TOP - 1; for (let x = 0; x < W; x++) { if (hash2(x, 5, seed) < .7) w.t[y * W + x] = T.tuft; if (hash2(x, 6, seed) < .12) w.t[y * W + x] = T.flower; }
  for (let x = 0; x < W; x++) w.t[TOP * W + x] = T.tough;
  w.t[y * W + mod(GATES[8] + 5, W)] = T.bed;
  return w;
}

function genFloor(w, f, r, seed) {
  const top = floorTop(f), gx = GATES[f], sx = f ? GATES[f - 1] : 30, S = { gate: { x: gx, y: top + 1 }, chests: [] };
  const I = (x, l) => (top + l) * W + mod(x, W);
  const put = (x, l, t) => { if (l >= 0 && l < FH) w.t[I(x, l)] = t; };
  const wall = (x, l, t) => { if (l >= 0 && l < FH) w.bg[I(x, l)] = t; };
  const at = (x, l) => l < 0 ? T.tough : l >= FH ? T.tough : w.t[I(x, l)];
  const rect = (x0, l0, x1, l1, t) => { for (let l = l0; l <= l1; l++) for (let x = x0; x <= x1; x++) put(x, l, t); };
  const wrect = (x0, l0, x1, l1, t) => { for (let l = l0; l <= l1; l++) for (let x = x0; x <= x1; x++) wall(x, l, t); };
  const disc = (cx, cl, rx, ry, t, only) => { for (let l = Math.floor(cl - ry); l <= cl + ry; l++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x - cx) / rx) ** 2 + ((l - cl) / ry) ** 2 <= 1 && (only === undefined || at(x, l) === only)) put(x, l, t); };
  const near = (x, a, d) => { const q = mod(x - a + W / 2, W) - W / 2; return Math.abs(q) <= d; };
  const P = [ // ground palette: surface, under, deep, base height, bumpiness
    ['grass', 'dirt', 'stone', 33, 3], ['grass', 'dirt', 'stone', 35, 2], ['sand', 'sand', 'seastone', 37, 3], ['stone', 'stone', 'stone', 36, 2], ['basalt', 'basalt', 'basalt', 36, 2],
    ['cloud', 'pipe', 'stone', 40, 1], ['snow', 'snow', 'ice', 35, 2], ['brain', 'brain', 'brain', 36, 3], ['gold', 'brick', 'stone', 36, 2]][f].map(k => T[k] === undefined ? k : T[k]);
  if (f === 5) P[0] = T.snow, P[1] = T.wool, P[2] = T.stone;
  const hgt = []; for (let x = 0; x < W; x++) hgt[x] = Math.round(P[3] + (fbm(x / 8, f * 3.3, 8, seed) - .5) * 2 * P[4]);
  // camp area is flat
  const camp = hgt[mod(sx + 3, W)]; for (let x = sx - 3; x <= sx + 9; x++) hgt[mod(x, W)] = camp;
  // ---- ground, caves and ore ----
  for (let x = 0; x < W; x++) for (let l = 2; l < FH; l++) {
    const d = l - hgt[x]; if (d < 0) continue;
    put(x, l, d === 0 ? P[0] : d < 3 + (hash2(x, l, seed) < .5 ? 1 : 0) ? P[1] : P[2]); if (d > 0) wall(x, l, P[2]);
  }
  const caveAt = f === 7 || f === 2 ? .66 : .6;
  for (let x = 0; x < W; x++) for (let l = 2; l < FH - 1; l++) if (l - hgt[x] > 3 && fbm(x / 5.333, l / 4, 12, seed + 50) > caveAt) put(x, l, 0);
  const vein = (t, n, sz, dmin = 4, inT) => {
    for (let i = 0; i < n; i++) {
      let x = r.int(0, W - 1), l = f === 3 ? r.int(8, FH - 3) : Math.min(FH - 2, hgt[x] + r.int(dmin, FH - hgt[x] - 1));
      for (let k = 0; k < sz; k++) { const q = at(x, l); if (q === P[2] || q === P[1] || (inT !== undefined && q === inT)) put(x, l, T[t]); if (r() < .5) x += r.pick([-1, 1]); else l = clamp(l + r.pick([-1, 1]), 3, FH - 2); }
    }
  };
  if (f === 3) for (let x = 0; x < W; x++) for (let l = 2; l < hgt[x]; l++) { put(x, l, T.stone); wall(x, l, T.stone); }
  const V = [[['coal', 10, 5], ['copper', 4, 4, 7]], [['coal', 8, 5], ['copper', 8, 4]], [['copper', 7, 4], ['crystal', 2, 3, 6], ['coal', 6, 5]], [['coal', 14, 5], ['copper', 14, 4], ['crystal', 16, 3]], [['magma', 12, 5], ['crystal', 7, 4], ['coal', 6, 4], ['obsidian', 4, 3]],
    [['copper', 6, 4, 3], ['crystal', 5, 3, 3]], [['crystal', 7, 4], ['star', 3, 3, 6]], [['star', 9, 3], ['crystal', 6, 4]], [['star', 10, 4], ['crystal', 8, 4]]][f];
  for (const v of V) vein(...v);

  // ---- the way up: ledges winding round the tower, down from the gate ----
  const route = [], dir = f % 2 ? -1 : 1;
  const ledge = (x, l, n, k) => {
    for (let i = 0; i < n; i++) {
      const X = x + i, e = i === 0 || i === n - 1;
      if (f === 0) { put(X, l, T.grass); if (!e || r() < .4) put(X, l + 1, T.dirt); if (e && r() < .35) for (let j = 1; j < r.int(2, 5); j++) if (!at(X, l + j)) put(X, l + j, T.vine); if (!e && r() < .3 && !at(X, l - 1)) put(X, l - 1, r.pick([T.tuft, T.flower])); }
      else if (f === 1) { put(X, l, T.log); if (e) { for (const [a, b] of [[0, 1], [0, -0]]) if (b && !at(X + a, l + b)) put(X + a, l + b, k % 3 ? T.leaves : T.redleaves); } else if (r() < .2) put(X, l - 1, T.mushroom); }
      else if (f === 2) { put(X, l, l < 9 ? T.planks : r() < .3 ? T.coral : T.seastone); }
      else if (f === 3) { put(X, l, r() < .3 ? T.bone : T.stone); }
      else if (f === 4) { put(X, l, r() < .15 ? T.magma : T.basalt); if (!e) put(X, l + 1, T.basalt); }
      else if (f === 5) { put(X, l, e ? T.cloud : k % 2 ? T.cloud : T.wool); }
      else if (f === 6) { put(X, l, k % 3 === 0 ? T.ice : T.snow); if (!e) put(X, l + 1, T.ice); if (i === n >> 1 && n > 4 && r() < .6) put(X, l + 2, T.icicle); }
      else if (f === 7) { put(X, l, k % 3 === 0 ? T.brain : T.cloud); }
      else { put(X, l, T.gold); if (!e) put(X, l + 1, T.brick); }
    }
  };
  const clearAbove = (x, l, n, hgtN) => { for (let i = -1; i <= n; i++) for (let j = 1; j <= hgtN; j++) { const q = at(x + i, l - j); if (q === T.stone || q === T.coal || q === T.copper || q === T.crystal || q === T.bone) put(x + i, l - j, 0); } };
  {
    let x = gx - 2, l = 5, n = 6, k = 0; const stopAt = f === 2 ? 9 : 99;
    while (l < hgt[mod(x + (n >> 1), W)] - 1 && l < stopAt) {
      if (f === 3) clearAbove(x, l, n, k ? 4 : 3);
      route.push({ x, l, n }); k++;
      const nn = r.int(3, 5), gap = r.int(1, 2); x = dir > 0 ? x + n + gap : x - gap - nn; n = nn; l += 2;
    }
    route.forEach((q, i) => ledge(q.x, q.l, q.n, i));
    if (f === 3) { // open the last ledge out into the camp cavern
      const q = route[route.length - 1]; for (let i = 0; i < 9; i++) clearAbove(q.x + dir * i, q.l + 2 + (i >> 2), 4, 5);
    }
  }
  S.route = route.map(q => ({ x: q.x + q.n / 2, y: top + q.l - 1 }));

  const clear = (x, l, rw, rh) => { for (let j = 0; j < rh; j++) for (let i = -rw; i <= rw; i++) if (at(x + i, l - j) !== T.tough) put(x + i, l - j, f === 2 && l - j > 8 ? T.water : 0); };
  const surf = x => { let l = hgt[mod(x, W)] - (f === 3 ? 1 : f === 6 ? 20 : 7); while (l < FH - 1 && (!SOLID[at(x, l)] || at(x, l) === T.leaves || at(x, l) === T.log && f === 1 && l < hgt[mod(x, W)])) l++; return l; }; // first ground row
  const used = [[sx + 3, 7]]; const free = (x, d) => used.every(([a, b]) => !near(x, a, b + d));
  const foot = () => { // a ladder from the lowest ledge to the ground, so the climb can always begin without building
    if (f === 2) return; const q = route[route.length - 1], x = mod(dir > 0 ? q.x + q.n : q.x - 1, W); let l = q.l; for (; l < FH - 1; l++) { const t = at(x, l); if (l > q.l && SOLID[t] && t !== T.leaves && l >= Math.min(hgt[x], hgt[mod(x + dir, W)])) break; put(x, l, T.ladder); } for (let j = 1; j < 4; j++) { if (SOLID[at(x, q.l - j)] && at(x, q.l - j) !== T.tough) put(x, q.l - j, 0); for (const i of [0, 1, 2]) if (SOLID[at(x + dir * i, l - j)] && at(x + dir * i, l - j) !== T.tough) put(x + dir * i, l - j, i ? 0 : T.ladder); }
  };
  if (f !== 2) for (const q of route) if (q.l > hgt[mod(q.x + (q.n >> 1), W)] - 14) used.push([q.x + (q.n >> 1), (q.n >> 1) + (q.l > hgt[mod(q.x + (q.n >> 1), W)] - 5 ? 4 : 1)]);
  const spotX = (d, tries = 200) => { for (let i = 0; i < tries; i++) { const x = r.int(0, W - 1); if (free(x, d) && !near(x, gx, f === 0 ? 2 : 4)) { used.push([x, d]); return x; } } let bx = 0, bs = -99; for (let x = 0; x < W; x++) { let q = near(x, sx + 3, 10) ? -9 : 0; for (const [a, b] of used) q = Math.min(q, Math.abs(mod(x - a + W / 2, W) - W / 2) - b - d); if (q > bs) { bs = q; bx = x; } } used.push([bx, d]); return bx; }; // crowded floor: least bad spot, never the camp
  const chest = (x, l) => { if (l > 2 && l < FH - 1) { put(x, l, T.chest); S.chests.push({ x: mod(x, W), y: top + l }); } };
  const plinth = (x, l, n, t) => { for (let i = -n; i <= n; i++) if (!SOLID[at(x + i, l)] || at(x + i, l) === T.leaves) put(x + i, l, t); };

  // ---- biome furniture ----
  const tree = (x, l, h, lt = T.leaves) => { for (let j = 1; j <= h; j++) if (!at(x, l - j)) put(x, l - j, T.log); disc(x, l - h - 1, 2.6, 2.1, lt, 0); };
  const shroom = (x, l, h, rw) => { for (let j = 1; j <= h; j++) put(x, l - j, T.shroomstem); for (let i = -rw; i <= rw; i++) { put(x + i, l - h - 1, T.shroomcap); if (Math.abs(i) < rw && rw > 2) put(x + i, l - h - 2, T.shroomcap); } };
  if (f === 0) {
    const pond = 6; for (let x = pond; x < pond + 9; x++) { const d = 4 - Math.abs(x - pond - 4), h0 = Math.max(hgt[pond], hgt[pond + 8]); hgt[x] = h0; for (let l = 20; l < h0; l++) if (l >= h0 - 3) put(x, l, 0); for (let j = 0; j <= d; j++) put(x, h0 + j, T.water); for (let j = 1; j < 3; j++) put(x, h0 + d + j, T.sand); } used.push([pond + 4, 7], [46, 7]);
    for (const x of [18, 24, 36, 54, 60, 1]) if (free(x, 1)) tree(x, surf(x), r.int(3, 5));
  }
  if (f === 1) {
    for (const x of [4, 28, 44, 56]) { // giant trunks
      for (let l = 3; l < hgt[mod(x, W)] + 2; l++) for (let i = 0; i < 3; i++) if (!SOLID[at(x + i, l)] && !near(x + i, gx, 4)) put(x + i, l, T.log);
      for (let l = 8 + r.int(0, 3); l < hgt[mod(x, W)] - 3; l += 6) { const s = r.pick([-1, 1]), n = r.int(3, 5); for (let i = 1; i <= n; i++) if (!at(x + 1 + s * (i + 1), l)) put(x + 1 + s * (i + 1), l, T.log); disc(x + 1 + s * (n + 2), l - 1, 2.4, 1.6, r.pick([T.leaves, T.redleaves]), 0); }
      const g0 = hgt[mod(x + 1, W)]; for (let i = -1; i < 4; i++) for (let l = g0 - 5; l < FH; l++) { const X = mod(x + i, W); if (l < g0) { if (l < g0 - (i < 0 || i > 2 ? 0 : 0)) put(x + i, l, 0); if (i >= 0 && i < 3) wall(x + i, l, T.log); } else if (!at(x + i, l) && l < g0 + 3) put(x + i, l, P[1]); hgt[X] = g0; }
      used.push([x + 1, 2]);
    }
    for (const q of route) { for (let i = -3; i < q.n + 3; i++) for (let j = 1; j < 5; j++) { const t = at(q.x + i, q.l - j); if (t === T.log || t === T.leaves || t === T.redleaves) { put(q.x + i, q.l - j, 0); if (t === T.log) wall(q.x + i, q.l - j, T.log); } } } route.forEach((q, i) => ledge(q.x, q.l, q.n, i)); for (const q of route) for (let i = 0; i < q.n; i++) if (at(q.x + i, q.l - 1) === T.mushroom) put(q.x + i, q.l - 1, 0);
    for (const x of [11, 37, 50]) if (free(x, 1)) { shroom(x, hgt[x], r.int(2, 4), 2); used.push([x, 2]); }
  }
  if (f === 2) {
    for (let x = 0; x < W; x++) for (let l = 8; l < FH; l++) if (!at(x, l)) { put(x, l, T.water); if (l < hgt[x]) wall(x, l, 0); }
    // air bells: upside-down cups
    for (const [x, l] of [[sx + 14, 28], [sx - 12, 27], [sx + 4, 19], [sx + 26, 21], [sx - 22, 17], [sx + 34, 30]]) { rect(x - 3, l - 1, x + 3, l - 1, T.seastone); rect(x - 2, l - 2, x + 2, l - 2, T.coral); for (const s of [-3, 3]) rect(x + s, l, x + s, l + 2, T.seastone); rect(x - 2, l, x + 2, l + 1, 0); wrect(x - 2, l, x + 2, l + 1, T.seastone); }
    for (let i = 0; i < 9; i++) { const x = i * 7 + 2, l = surf(x); if (free(x, 0)) put(x, l - 1, i % 3 === 0 ? T.vent : T.water); }
    for (let x = 0; x < W; x++) { const l = surf(x); if (near(x, sx + 3, 8)) continue; if (r() < .22) for (let j = 1; j < r.int(3, 9); j++) if (at(x, l - j) === T.water) put(x, l - j, T.kelp); else break; else if (r() < .13) disc(x, l - 1, 1.6, 1.6, T.coral, T.water); }
    // rafts
    for (let x = 0; x < W; x += 13) if (!near(x, gx, 5)) rect(x, 7, x + 3, 7, T.planks);
    const q = route[route.length - 1]; if (q) rect(q.x - 1, 7, q.x + q.n, 7, T.planks);
  }
  if (f === 3) {
    for (let c = 0; c < 4; c++) for (let l = 4; l < 40; l++) { const x = c * 16 + 4 + Math.round(5 * Math.sin((l - 4) / 36 * Math.PI)); for (let i = 0; i < 2; i++) { if (at(x + i, l) !== 0) put(x + i, l, T.bone); wall(x + i, l, T.bone); } }
    for (let i = 0; i < 9; i++) { const x = r.int(0, W - 1), l = r.int(8, 30), rx = r.int(3, 6), ry = r.int(2, 3); disc(x, l, rx, ry, 0); }
    route.forEach((q, i) => ledge(q.x, q.l, q.n, i));
    for (let x = 0; x < W; x++) for (let l = 6; l < FH - 2; l++) if (!at(x, l) && at(x, l + 1) === T.stone && r() < .05) put(x, l, T.mushroom);
    for (let i = 0; i < W; i++) { const x = r.int(0, W - 1), l = r.int(6, 40); if (!at(x, l) && SOLID[at(x, l + 1)] && r() < .5) put(x, l + 1, T.crystal); }
  }
  if (f === 4) {
    const lk = sx + 30; for (let x = lk - 13; x <= lk + 13; x++) { const X = mod(x, W), d = Math.min(5, 14 - Math.abs(x - lk)); for (let l = 24; l < 38; l++) if (l > 33 || SOLID[at(x, l)] && l > 32) if (l < 35) put(x, l, 0); for (let j = 0; j < d; j++) put(x, 35 + j, T.lava); put(x, 35 + d, T.obsidian); hgt[X] = 35; } used.push([lk, 13]); S.lake = lk;
    for (let i = 0; i < 7; i++) { const x = r.int(0, W - 1), l = surf(x); if (free(x, 2)) { put(x, l, T.lava); put(x + 1, l, T.lava); put(x, l + 1, T.basalt); put(x + 1, l + 1, T.basalt); } }
    for (const x of [9, 26, 48, 60]) if (!near(x, gx, 5) && !near(x, sx + 3, 8)) for (let l = 2; l < r.int(14, 24); l++) if (!at(x, l)) { put(x, l, T.pipe); }
  }
  if (f === 5) {
    S.winds = []; for (const x of [sx + 13, sx + 30, sx - 14]) { for (let l = 7; l < hgt[mod(x, W)]; l++) for (let i = -1; i <= 1; i++) if (!at(x + i, l)) put(x + i, l, T.wind); S.winds.push(mod(x, W)); used.push([x, 2]); }
    for (let l = 12; l < 38; l += 9) for (let x = 0; x < W; x++) if ((x + l * 3) % 21 < 6 && !at(x, l) && !near(x, sx, 5)) put(x, l, T.pipe);
  }
  if (f === 6) {
    const m = sx + 31; disc(m, 34, 17, 15, T.snow, 0); for (let x = m - 17; x <= m + 17; x++) for (let l = 19; l < 36; l++) if (at(x, l) === T.snow) { wall(x, l, T.ice); if (r() < .15) put(x, l, T.ice); }
    for (const s of [-8, 8]) { disc(m + s, 32, 5, 7, 0); rect(m + s - 5, 34, m + s + 5, 37, T.ice); wrect(m + s - 5, 25, m + s + 5, 33, T.ice); for (let i = -4; i <= 4; i += 2) { let l = 22; while (l < 30 && at(m + s + i, l)) l++; if (l < 30) put(m + s + i, l, T.icicle); } }
    for (const s of [-1, 1]) for (let l = 30; l < 34; l++) for (let i = 12; i < 19; i++) { put(m + s * i, l, 0); } // ways in
    for (let l = 30; l < 34; l++) for (let i = -3; i <= 3; i++) put(m + i, l, 0);
    rect(m - 18, 34, m + 18, 34, T.snow); route.forEach((q, i) => { for (let i2 = -3; i2 < q.n + 3; i2++) for (let j = 1; j < 5; j++) if ([T.snow, T.ice, T.icicle].includes(at(q.x + i2, q.l - j)) && q.l - j < 33) put(q.x + i2, q.l - j, 0); }); route.forEach((q, i) => ledge(q.x, q.l, q.n, i));
    S.nose = mod(m, W); used.push([m - 8, 3], [m + 8, 3]);
  }
  if (f === 7) {
    for (let i = 0; i < 6; i++) { const x = r.int(0, W - 1), l = r.int(12, 28); if (!near(x, gx, 6) && free(x, 3)) { disc(x, l, r.int(3, 5), 2.4, T.brain, 0); for (let k = 0; k < 2; k++) put(x + r.int(-2, 2), l, T.star); } }
    for (let i = 0; i < 40; i++) { const x = r.int(0, W - 1), l = r.int(6, 34); if (!at(x, l) && !at(x, l - 1)) put(x, l, T.cloud); }
    let n = 0; for (let i = 0; i < 900 && n < 12; i++) { const x = r.int(0, W - 1), l = r.int(6, 35); if (!at(x, l) && SOLID[at(x, l + 1)]) { put(x, l, T.bulb); n++; } }
    S.train = top + 20;
    for (let x = 0; x < W; x++) for (let l = 17; l < 21; l++) if (!route.some(q => q.l === l && x >= mod(q.x, W) && x < mod(q.x, W) + q.n)) put(x, l, 0);
  }
  if (f === 8) {
    for (const x of [3, 14, 24, 43, 52]) if (!near(x, gx, 4) && free(x, 1)) { const h = r.int(8, 18); for (let j = 0; j < h; j++) { const l = surf(x); if (!at(x, l - 1)) put(x, l - 1, j === h - 1 ? T.lamp : T.brick); } }
    for (let i = 0; i < 16; i++) { const x = r.int(0, W - 1), l = r.int(7, 30); if (!at(x, l)) { put(x, l, T.cloud); if (!at(x + 1, l)) put(x + 1, l, T.cloud); } }
    for (let i = 0; i < 9; i++) { const x = r.int(0, W - 1), l = surf(x); if (free(x, 1) && !at(x, l - 1)) put(x, l - 1, T.thorns); }
  }

  // ---- special places ----
  // arrival shaft and camp
  const c0 = camp;
  if (f) { for (let l = c0 - 5; l < FH; l++) for (let i = 0; i < 2; i++) { put(sx + i, l, l >= c0 ? T.ladder : 0); if (l >= c0) wall(sx + i, l, P[2]); } }
  clear(sx + 3, c0 - 1, 6, 5); rect(sx + 2, c0, sx + 9, c0, P[0]); rect(sx - 3, c0, sx - 1, c0, P[0]); rect(sx + 2, c0 + 1, sx + 9, c0 + 1, P[1]);
  if (f === 2) { // glass air dome
    for (let l = c0 - 7; l < c0; l++) for (let x = sx - 5; x <= sx + 11; x++) { const q = ((x - sx - 3) / 8) ** 2 + ((l - c0) / 7) ** 2; if (q <= 1.02) { put(x, l, q > .76 ? T.glass : 0); wall(x, l, q > .76 ? 0 : T.seastone); } }
    for (const x of [sx - 5, sx - 4, sx + 10, sx + 11]) for (const l of [c0 - 1, c0 - 2]) put(x, l, T.water); rect(sx - 5, c0, sx - 1, c0, T.sand); rect(sx + 2, c0, sx + 12, c0, T.sand); for (const x of [sx - 3, sx + 9]) { put(x, c0 - 3, T.glass); }
  }
  put(sx + 4, c0 - 1, T.bed); S.bed = { x: mod(sx + 4, W), y: top + c0 - 1 }; S.npc = { x: mod(sx + 7, W) + .5, y: top + c0 - 1 }; put(sx + 8, c0 - 1, T.torch); put(sx + 9, c0 - 1, 0);
  if (f === 6) for (const [i, j] of [[6, 3], [7, 3], [8, 3], [8, 2], [8, 1]]) put(sx + i, c0 - j, T.ice);
  if (f === 6) put(sx + 5, c0 - 1, T.torch);

  // dream door
  let dx, dl;
  if (f === 6) { dx = S.nose + 8; dl = 33; } else if (f === 5) { dx = spotX(3); dl = surf(dx) - 1; } else { dx = spotX(3); dl = surf(dx) - 1; }
  if (f !== 6) { clear(dx, dl, 2, 4); plinth(dx, dl + 1, 2, P[0]); }
  put(dx, dl, T.door); S.door = { x: mod(dx, W), y: top + dl };
  // power statue
  let qx, ql;
  if (f === 0) { // little open cave under the hill
    qx = 42; ql = Math.min(FH - 3, hgt[qx] + 6); rect(qx - 3, ql - 2, qx + 3, ql, 0); rect(qx - 4, ql + 1, qx + 4, ql + 1, T.stone);
    for (let i = 0; i < 8; i++) { const l = ql - i; rect(qx + 3 + i, l - 3, qx + 5 + i, l, 0); if (l <= hgt[mod(qx + 4 + i, W)] - 1) break; } put(qx - 2, ql, T.torch);
  } else if (f === 1) { qx = 45; let l = 21; for (let i = -1; i < 6; i++) put(48 + i, l, T.log); rect(47, l - 4, 54, l - 1, 0); qx = 50; ql = l - 1; }
  else if (f === 2) { qx = spotX(5); ql = Math.min(FH - 3, hgt[qx] + 5); rect(qx - 4, ql - 2, qx + 4, ql, T.water); rect(qx - 5, ql + 1, qx + 5, ql + 1, T.seastone); for (let l = hgt[qx] - 3; l < ql; l++) rect(qx + 3, l, qx + 4, l, T.water); put(qx - 3, ql, T.vent); }
  else if (f === 3) { qx = spotX(5); ql = 24; rect(qx - 4, ql - 4, qx + 4, ql, 0); rect(qx - 5, ql + 1, qx + 5, ql + 1, T.stone); put(qx - 3, ql, T.torch); let x = qx; for (let k = 0; k < 40 && at(x + 5, ql) !== 0; k++) { rect(x + 5, ql - 2, x + 5, ql, 0); x++; } for (let l = ql + 1; l < hgt[mod(qx - 4, W)] + 1; l++) { put(qx - 4, l, T.ladder); wall(qx - 4, l, T.stone); } clear(qx - 4, hgt[mod(qx - 4, W)], 2, 3); }
  else if (f === 6) { qx = S.nose - 8; ql = 33; }
  else if (f === 7) { qx = spotX(3); ql = 27; plinth(qx, ql + 1, 3, T.brain); }
  else if (f === 8) { qx = spotX(3); ql = surf(qx) - 1; }
  else { qx = spotX(3); ql = surf(qx) - 1; }
  if (f && f !== 6 && f !== 2 && f !== 3) clear(qx, ql, 2, 4); if (f !== 6) plinth(qx, ql + 1, 2, P[0] === T.cloud ? T.wool : P[0]);
  S.statue = { x: mod(qx, W), y: top + ql };
  // shard A: the hard-to-reach one
  let ax, al;
  if (f === 0) { ax = spotX(3); const g = hgt[ax]; al = g - 10; rect(ax - 1, al + 1, ax + 1, g + 1, T.tough); clear(ax, al, 2, 3); }
  else if (f === 1) { ax = 34; al = 14; for (let i = 0; i < 40 && (at(ax, al + 1) || at(ax, al) || near(ax, 29, 5)); i++) ax++; rect(ax - 1, al - 1, ax + 1, al, 0); disc(ax, al + 2, 2.4, 1.4, T.leaves, 0); put(ax, al + 1, T.tough); }
  else if (f === 2) { ax = mod(S.statue.x + 32, W); used.push([ax, 6]); al = FH - 4; rect(ax - 2, al - 2, ax + 2, al, T.water); rect(ax - 3, al - 3, ax + 3, al - 3, T.tough); rect(ax - 3, al + 1, ax + 3, al + 1, T.tough); rect(ax - 3, al - 2, ax - 3, al, T.tough); for (let i = 3; i < 13; i++) { rect(ax + i, al - 1, ax + i, al, T.water); put(ax + i, al - 2, T.tough); put(ax + i, al + 1, T.tough); } for (let l = hgt[mod(ax + 12, W)] - 3; l <= al; l++) rect(ax + 12, l, ax + 13, l, T.water); }
  else if (f === 3) { ax = mod(S.statue.x + 24, W); for (let k = 0; k < 64 && (!free(ax, 4) || near(ax, sx + 3, 14)); k++) ax = mod(ax + 1, W); al = 40; rect(ax - 3, al - 4, ax + 3, al + 1, T.tough); rect(ax - 2, al - 3, ax + 2, al, 0); rect(ax - 1, al - 4, ax + 1, al - 4, T.cracked); rect(ax - 3, al - 8, ax + 3, al - 5, 0); put(ax - 3, al - 5, T.torch); used.push([ax, 5]); }
  else if (f === 4) { ax = S.lake; al = 33; rect(ax - 1, 34, ax + 1, 38, T.obsidian); rect(ax - 2, 29, ax + 2, 33, 0); }
  else if (f === 5) { ax = S.winds[1] + 3; al = 7; rect(ax - 1, 5, ax + 2, 7, 0); rect(ax - 1, 8, ax + 2, 8, T.wool); for (let l = 5; l < 7; l++) for (let i = -1; i <= 1; i++) if (!at(S.winds[1] + i, l)) put(S.winds[1] + i, l, T.wind); }
  else if (f === 6) { ax = mod(gx + 31, W); al = 8; for (let k = 0; k < 20 && !free(ax, 0); k++) ax++; rect(ax - 2, 5, ax + 2, 10, 0); rect(ax - 1, 9, ax + 1, 9, T.ice); }
  else if (f === 7) { ax = mod(gx + 30, W); al = 6; rect(ax - 2, 3, ax + 2, 8, 0); rect(ax - 1, 7, ax + 1, 7, T.cloud); }
  else { ax = mod(gx + 32, W); al = 5; rect(ax - 2, 3, ax + 2, 8, 0); rect(ax - 1, 6, ax + 1, 6, T.gold); }
  S.shard = { x: mod(ax, W), y: top + al };

  { // last word on the climb: every ledge exists, has headroom, and joins the next one
    const keep = t => t === T.tough || t === T.cracked || t === T.door || t === T.ladder || t === T.glass || t === T.bed || t === T.torch || t === T.pipe && 0, sp = [S.door, S.statue, S.shard], isSp = (x, y) => sp.some(q => near(x, q.x, 1) && (y === q.y || y === q.y + 1));
    if (f !== 2) route.forEach((q, i) => { for (let i2 = -2; i2 < q.n + 2; i2++) for (let j = 1; j < 5; j++) { const t = at(q.x + i2, q.l - j); if (q.l - j > 1 && t && t !== T.wind && !keep(t) && !isSp(q.x + i2, top + q.l - j) && !(q.l - j > hgt[mod(q.x + i2, W)] - 1)) put(q.x + i2, q.l - j, 0); } });
    if (f !== 2) route.forEach((q, i) => { let bad = 0; for (let i2 = 0; i2 < q.n; i2++) if (isSp(q.x + i2, top + q.l) && q.l - S.gate.y !== 0) bad = 1; if (!bad) ledge(q.x, q.l, q.n, i); });
  }
  foot();
  // stamp the important things once more, so nothing built later can have eaten them
  for (let i = 3; i < 9; i++) { if (f !== 2 && f !== 6) for (let j = 1; j < 4; j++) if (at(sx + i, c0 - j) !== T.tough && at(sx + i, c0 - j) !== T.ladder) put(sx + i, c0 - j, 0); if (!SOLID[at(sx + i, c0)]) put(sx + i, c0, P[0]); }
  put(sx + 4, c0 - 1, T.bed); put(sx + 8, c0 - 1, T.torch); put(sx + 7, c0 - 1, 0); put(sx + 7, c0 - 2, 0); put(dx, dl, T.door); put(dx, dl - 1, f === 2 ? T.water : 0);
  for (const q of [S.statue, S.shard]) if (SOLID[at(q.x, q.y - top)]) put(q.x, q.y - top, f === 2 ? T.water : 0);
  // resources so that nobody gets stuck
  const strew = (t, n, cond) => { let k = 0; for (let i = 0; i < 900 && k < n; i++) { const x = r.int(0, W - 1), l = surf(x) - 1; if (cond && !cond(x, l)) continue; const q = at(x, l); if ((q === 0 || q === T.tuft || q === T.flower || (f === 2 && q === T.water)) && SOLID[at(x, l + 1)] && !near(x, sx + 6, 3) && !(near(x, S.door.x, 1) || near(x, S.statue.x, 1) || near(x, S.shard.x, 1))) { put(x, l, T[t]); k++; } } return k; };
  if (f === 0) { strew('berrybush', 8); strew('mushroom', 3); strew('flower', 10); strew('tuft', 30); }
  if (f === 1) { strew('berrybush', 5); strew('mushroom', 7); strew('thorns', 5); strew('tuft', 24); strew('flower', 5); }
  if (f === 2) { strew('shell', 9); }
  if (f === 3) { strew('mushroom', 5); }
  if (f === 6) { strew('berrybush', 6); strew('mushroom', 3); }
  if (f === 7) { strew('berrybush', 4); }
  if (f === 8) { strew('berrybush', 5); strew('flower', 8); }
  // chests: on the route, underground, and somewhere silly
  { const q = route[Math.floor(route.length * .55)]; if (q && f !== 2) chest(q.x + (q.n >> 1), q.l - 1); }
  for (let i = 0, n = 0; i < 400 && n < 2; i++) { const x = r.int(0, W - 1), l = r.int(f === 3 ? 10 : 38, FH - 3); if (at(x, l) === (f === 2 ? T.water : 0) && SOLID[at(x, l + 1)] && at(x, l + 1) !== T.lava && l > (f === 3 ? 0 : hgt[x] + 2)) { chest(x, l); n++; } }
  { const x = spotX(2); const l = surf(x) - 1; if (at(x, l) !== T.lava) chest(x, l); }

  // log piles: the first tool needs wood. Low enough to hop over. Placed last, so they move nothing else
  if (f === 0) for (let i = 0, n = 0; i < 1500 && n < 6; i++) {
    const x = r.int(0, W - 1), l = surf(x) - 1, soft = (X, L) => { const q = at(X, L); return q === 0 || q === T.tuft || q === T.flower; }; let ok = !near(x, sx + 6, 9) && !near(x, gx, 3); for (const q of [S.door, S.statue, S.shard, S.npc]) if (near(x, Math.floor(q.x), 3)) ok = false;
    for (let k = -1; k < 2; k++) if (!soft(x + k, l) || !SOLID[at(x + k, l + 1)] || at(x + k, l + 1) === T.log || at(x + k, l + 1) === T.leaves) ok = false; for (let j = 1; j < 6; j++) if (at(x, l - j)) ok = false; if (!ok) continue; for (let k = -1; k < 2; k++) put(x + k, l, T.log); put(x, l - 1, T.log); n++;
  }
  if (f === 0) { let n = 0; for (let l = 0; l < FH; l++) for (let x = 0; x < W; x++) if (at(x, l) === T.log) n++; if (n < 14) strew('log', 14 - n, (x, l) => !near(x, gx, 3) && !near(x, sx + 6, 9) && !route.some(q => near(x, q.x + (q.n >> 1), (q.n >> 1) + 2) && l - q.l < 6) && !at(x, l - 1) && !at(x, l - 2) && !at(x, l - 3) && at(x, l + 1) !== T.log && !near(x, S.npc.x | 0, 1)); }

  // ---- ceiling slab, hole, gate platform ----
  rect(0, 0, W - 1, 1, T.tough); ledge(gx - 2, 5, 6, 0); rect(gx - 2, 2, gx + 3, 4, 0);
  if (f === 3) clearAbove(gx - 2, 5, 6, 3);
  for (let i = 0; i < 2; i++) for (let l = 2; l < 5; l++) put(gx + i, l, T.ladder);
  return S;
}

// opens the hole once a guardian has moved
function openGate(w, f) {
  const top = floorTop(f), gx = (w.gate || GATES)[f];
  for (let i = 0; i < 2; i++) for (let l = 0; l < 2; l++) w.set(gx + i, top + l, T.ladder);
  if (f === 8) for (let i = 0; i < 2; i++) for (let l = -1; l < 0; l++) w.set(gx + i, top + l, T.ladder);
}
