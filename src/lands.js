'use strict';
// ---------- landscapes for the other giants. No DOM in here. Each has three quite different layouts ----------
// kinds of floor 0-8 are Nod's own (world.js). These are 9-14
const LAND0 = 9, LFLOOR = 38, LSX = 30; // everything is laid out with the way in at column 30, then turned to fit the hole below
const LAND = [
  { k: 'breakfast', climb: 'syrup', surf: 'china', amb: 1, el: [1, 1, 2, 4, 0, 3], mobs: ['blob', 'flit', 'blob', 'puff'], key: 3, bpm: 84, scale: [0, 2, 4, 7, 9], lead: 'triangle', dens: .5, want: [['pancake', 14], ['butter', 8], ['toast', 10]], fetch: [['berry', 10], ['pancake', 16], ['butter', 8]],
    sky: [['#fff0c0', '#ffc0a0'], ['#ffe0b0', '#f0a0a8'], ['#c8f0f0', '#ffe0a8']], names: [['Pancake Stacks', 'Mind the butter'], ['Syrup Falls', 'It is slow. It is very slow'], ['Toaster Top', 'Stand on the slots']],
    lost: { one: 'pancake', many: 'runaway pancakes', goal: 'Catch the runaway pancakes', got: 'Got one!', done: 'Five pancakes, caught and stacked. There was a shard in the syrup.', first: 'Those pancakes have legs. Catch all five!' } },
  { k: 'moon', climb: 'ladder', surf: 'moonrock', amb: .8, el: [4, 4, 3, 2, 3, 0], mobs: ['blob', 'puff', 'flit'], key: -4, bpm: 52, scale: [0, 2, 4, 6, 11], lead: 'sine', dens: .3, want: [['cheese', 16], ['moonrock', 14], ['star', 8]], fetch: [['crystal', 8], ['cheese', 18], ['star', 8]],
    sky: [['#1c1f4a', '#3a3a70'], ['#0e1236', '#3f4a8c'], ['#0a0c28', '#54408a']], names: [['Cheese Cellar', 'You can see right through it'], ['Little Moons', 'One each'], ['The Night Cap', 'It hooks over one ear']],
    lost: { one: 'moon crumb', many: 'moon crumbs', goal: 'Gather the moon crumbs', got: 'A crumb!', done: 'Five crumbs, squashed together. They made a shard.', first: 'Something has been nibbling the moon. Gather all five crumbs.' } },
  { k: 'mansion', climb: 'shelf', surf: 'carpet', amb: .7, el: [4, 4, 1, 3, 1, 0], mobs: ['blob', 'flit', 'spike'], key: -2, bpm: 66, scale: [0, 2, 3, 7, 9], lead: 'triangle', dens: .4, want: [['carpet', 14], ['marble', 14], ['gold', 10]], fetch: [['copper', 12], ['gold', 12], ['carpet', 16]],
    sky: [['#ffe0a0', '#e8a070'], ['#f8c078', '#a05a70'], ['#8a90d0', '#f0b0a0']], names: [['The Long Hall', 'Wipe your feet'], ['The Treasure Chest', 'It is an actual chest'], ['The Attic', 'Nobody has been up here for ages']],
    lost: { one: 'little key', many: 'little keys', goal: 'Find the little keys', got: 'Click!', done: 'Five keys, five locks. A tiny safe swings open, and there is your shard.', first: 'A key! There is a safe with five locks somewhere. Find the rest.' } },
  { k: 'toybox', climb: 'ladder', surf: 'toyblue', amb: 1, el: [3, 3, 2, 0, 1, 4], mobs: ['blob', 'flit', 'spike'], key: 5, bpm: 92, scale: [0, 2, 4, 7, 9], lead: 'square', dens: .55, want: [['jelly', 10], ['toyred', 14], ['toyyellow', 14]], fetch: [['toyblue', 16], ['jelly', 12], ['fluff', 8]],
    sky: [['#a8e8ff', '#ffd0e8'], ['#d0f0c8', '#a8d8ff'], ['#ffe0c0', '#d8b0f0']], names: [['Bouncy Castle', 'Shoes off, please'], ['Building Blocks', 'Somebody did not tidy up'], ['The Toy Shelf', 'Not for climbing. Climb it']],
    lost: { one: 'marble', many: 'marbles', goal: 'Find the lost marbles', got: 'Clink!', done: 'She has her marbles back! All five. One of them was a shard.', first: 'A marble. Somebody up here has lost theirs. Find all five.' } },
  { k: 'garden', climb: 'stalk', surf: 'moss', amb: .3, el: [2, 0, 0, 3, 1, 4], mobs: ['flit', 'puff', 'blob'], key: -5, bpm: 58, scale: [0, 3, 5, 7, 10], lead: 'sine', dens: .34, want: [['glowcap', 10], ['moss', 16], ['bulb', 6]], fetch: [['mushroom', 10], ['glowcap', 12], ['log', 14]],
    sky: [['#101a3c', '#1f4a5c'], ['#160f38', '#2c3f6c'], ['#1c1040', '#4a2f6c']], names: [['Lantern Garden', 'Somebody hung these up'], ['Glowcap Woods', 'They hum when you bounce'], ['The Night Nest', 'It is still warm']],
    lost: { one: 'lantern', many: 'lanterns', goal: 'Light the dark lanterns', got: 'Lit!', done: 'Five lanterns alight. The dark lets go of something shiny.', first: 'It lit up when you touched it! Light all five, and watch the dark go away.' } },
  { k: 'paper', climb: 'scribble', surf: 'paper', amb: 1, el: [5, 3, 1, 2, 0, 4], mobs: ['blob', 'flit', 'spike'], key: 2, bpm: 80, scale: [0, 2, 4, 7, 9], lead: 'square', dens: .5, want: [['paper', 14], ['crred', 8], ['crblue', 8]], fetch: [['crgreen', 10], ['cryellow', 10], ['paper', 16]],
    sky: [['#bfe6ff', '#fff6d8'], ['#d8d0ff', '#ffe8f0'], ['#ffe6c8', '#c8f0e8']], names: [['The First Page', 'Do not go over the lines'], ['Rainbow Scribble', 'All the colours, eventually'], ['A Thousand Questions', 'Why? Why not? Why?']],
    lost: { one: 'crayon', many: 'crayons', goal: 'Find the lost crayons', got: '', done: 'All five colours! The drawing is finished, and it gives you a shard.', first: 'The green crayon! Look, the green came back. Find the other four.' } },
];
const CRAYON = ['crgreen', 'crred', 'crblue', 'cryellow', 'crpurple'], CRAYONNAME = ['Green', 'Red', 'Blue', 'Yellow', 'Purple'];
const isLand = t => t >= LAND0;
const GLYPH = { W: '10001 10001 10001 10101 10101 11011 10001', H: '10001 10001 10001 11111 10001 10001 10001', Y: '10001 10001 01010 00100 00100 00100 00100', N: '10001 11001 11001 10101 10011 10011 10001', O: '01110 10001 10001 10001 10001 10001 01110', T: '11111 00100 00100 00100 00100 00100 00100', D: '11110 10001 10001 10001 10001 10001 11110', A: '01110 10001 10001 11111 10001 10001 10001', R: '11110 10001 10001 11110 10100 10010 10001', E: '11111 10000 10000 11110 10000 10000 11111', U: '10001 10001 10001 10001 10001 10001 01110', P: '11110 10001 10001 11110 10000 10000 10000', I: '11111 00100 00100 00100 00100 00100 11111', S: '01111 10000 10000 01110 00001 00001 11110', '?': '01110 10001 00001 00110 00100 00000 00100', '!': '00100 00100 00100 00100 00100 00000 00100' };

function genLand(kind, v, seed, needs = []) {
  const L = LAND[kind], r = RNG(seed * 613 + kind * 7001 + v * 377 + 9), t = new Uint8Array(W * FH), bg = new Uint8Array(W * FH), CL = T[L.climb], SF = T[L.surf], g = LFLOOR;
  const I = (x, l) => l * W + mod(x, W), at = (x, l) => l < 0 || l >= FH ? T.tough : t[I(x, l)], solid = (x, l) => SOLID[at(x, l)];
  const put = (x, l, q) => { if (l >= 2 && l < FH) t[I(Math.round(x), l)] = typeof q === 'string' ? T[q] : q; }, wall = (x, l, q) => { if (l >= 2 && l < FH) bg[I(Math.round(x), l)] = typeof q === 'string' ? T[q] : q; };
  const rect = (x0, l0, x1, l1, q) => { for (let l = l0; l <= l1; l++) for (let x = x0; x <= x1; x++) put(x, l, q); }, wrect = (x0, l0, x1, l1, q) => { for (let l = l0; l <= l1; l++) for (let x = x0; x <= x1; x++) wall(x, l, q); };
  const disc = (cx, cl, rx, ry, f) => { for (let l = Math.ceil(cl - ry); l <= cl + ry; l++) for (let x = Math.ceil(cx - rx); x <= cx + rx; x++) { const d = ((x - cx) / rx) ** 2 + ((l - cl) / ry) ** 2; if (d <= 1) f(x, l, d); } };
  const near = (x, a, d) => Math.abs(mod(x - a + W / 2, W) - W / 2) <= d, camp = (x, d = 0) => near(x, LSX + 3, 7 + d);
  const rope = (x, l) => { for (; l < FH - 1 && !solid(x, l); l++) put(x, l, CL); }; // something to climb, down to whatever is below
  const col = () => r.pick(['toyred', 'toyblue', 'toyyellow']), cray = () => r.pick(CRAYON);
  // ---- the ground ----
  const under = [['pancake', 'pancake'], ['moonrock', 'cheese'], ['marble', 'panel'], ['toyyellow', 'toyblue'], ['moss', 'dirt'], ['paper', 'paper']][kind], hgt = [];
  const bump = [1, 2, 0, 0, 3, 1][kind]; for (let x = 0; x < W; x++) hgt[x] = camp(x) ? g : g + Math.round((fbm(x / 8, kind * 5.1 + v, 8, seed) - .5) * 2 * bump);
  for (let x = 0; x < W; x++) for (let l = hgt[x]; l < FH; l++) { put(x, l, l === hgt[x] ? (kind === 5 ? 'crgreen' : SF) : l < hgt[x] + 3 ? under[0] : under[1]); if (l > hgt[x]) wall(x, l, under[1]); }
  if (kind === 3) for (let x = 0; x < W; x++) put(x, g, (x >> 2) % 2 ? 'toyblue' : 'toyyellow');
  for (let i = 0; i < 6; i++) { const x = r.int(0, W - 1); if (!camp(x, 4)) disc(x, 43, r.int(3, 5), 1.6, (X, l) => put(X, l, 0)); } // pockets below, each with a way down
  for (const x of [LSX + 17, LSX - 14]) { for (let l = hgt[mod(x, W)]; l < 45; l++) { put(x, l, CL); wall(x, l, under[1]); } rect(x - 3, 43, x - 1, 44, 0); rect(x + 1, 43, x + 3, 44, 0); }

  // ---- layouts ----
  if (kind === 0) { // breakfast
    const stack = (cx, top, w, b) => { for (let l = top; l < b; l++) { const k = (l - top) >> 1, o = (hash2(cx, k, seed) * 3 | 0) - 1, h = (w >> 1) - (l - top < 2 ? 1 : 0); for (let x = -h; x <= h; x++) put(cx + x + (l - top < 2 ? 0 : o), l, 'pancake'); } rect(cx - 1, top - 1, cx, top - 1, 'butter'); const s = r.pick([-1, 1]), X = cx + s * ((w >> 1) + 2); rope(X, top - 1); for (let x = cx + s * (w >> 1); x !== X; x += s) { put(x, top - 1, 0); put(x, top, CL === T.syrup && !solid(x, top) ? CL : at(x, top)); } };
    if (v === 0) {
      const tops = r.pick([[25, 9, 19, 29], [28, 17, 9, 22], [21, 29, 15, 9]]); tops.forEach((q, i) => stack(LSX + 17 + i * 11 + r.int(-1, 1), q, r.int(7, 9), g));
      for (let i = 0; i < 9; i++) { const x = r.int(0, W - 1), l = r.int(9, 31); let ok = 1; for (let k = -2; k < 7; k++) for (let j = -3; j < 3; j++) if (at(x + k, l + j)) ok = 0; if (ok) { rect(x, l, x + 4, l, 'pancake'); if (r() < .5) put(x + 2, l - 1, 'berrybush'); } }
    } else if (v === 1) {
      const pl = []; [11, 18, 25, 32].forEach((l, q) => { let x = r.int(0, 9), e = x + W - 7; while (x < e) { const w = r.int(9, 14); if (x + w > e + 3) break; if (!(l > 30 && [0, 1, 2, 3].some(k => camp(x + k * w / 3, 2)))) pl.push([x, l, w]); x += w + r.int(4, 6); } });
      for (const [x, l, w] of pl) { rect(x + 1, l, x + w - 1, l, 'china'); put(x, l - 1, 'china'); put(x + w, l - 1, 'china'); rect(x + 4, l + 1, x + w - 4, l + 1, 'china'); const c = x + (w >> 1); const f = r.int(0, 3); if (f === 0) { rect(c - 2, l - 2, c + 2, l - 1, 'pancake'); put(c, l - 3, 'butter'); } else if (f === 1) { rect(c - 2, l - 3, c, l - 1, 'toast'); } else if (f === 2) disc(c, l - 1, 2.5, 2, (X, m) => m < l && put(X, m, 'berrybush')); }
      for (const [x, l, w] of pl) rope(r() < .5 ? x - 1 : x + w + 1, l - 1);
    } else {
      const toaster = (x, l) => { rect(x, l + 1, x + 8, l + 4, 'steel'); rect(x + 1, l, x + 7, l, 'steel'); for (const q of [2, 3, 5, 6]) put(x + q, l, 'toaster'); for (const q of [2, 6]) put(x + q, l + 2, 'magma'); put(x + 9, l + 2, 'steel'); };
      const s = r.pick([-1, 1]); for (let i = 0; i < 4; i++) { const x = LSX + 3 + s * (13 + i * 11) - 4, l = 33 - i * 7; toaster(x, l); rope(x - 1, l); if (i < 3) { const y = l - 5; rect(x + 4 + s * 6 - 1, y, x + 4 + s * 6 + 1, y + 2, 'toast'); } }
      for (let i = 0; i < 12; i++) { const x = r.int(0, W - 1), l = r.int(8, 31); let ok = 1; for (let k = -2; k < 5; k++) for (let j = -3; j < 5; j++) if (at(x + k, l + j)) ok = 0; if (ok) { rect(x, l, x + 2, l + 2, 'toast'); put(x + 1, l - 1, r() < .4 ? 'butter' : 0); } }
    }
  }
  if (kind === 1) {
    if (v === 0) { // solid cheese, full of holes
      for (let x = 0; x < W; x++) for (let l = 2; l < hgt[x]; l++) { put(x, l, 'cheese'); wall(x, l, 'cheese'); }
      const N = 7, C = []; for (let j = 0; j < 4; j++) for (let i = 0; i < N; i++) C.push([i * W / N + (j % 2) * 4.5 + r.int(-1, 1) + 2, 34 - j * 8.6 + r.int(-1, 1), 3 + r() * 1.5, 2.6 + r()]);
      const tun = (a, b) => { let dx = mod(b[0] - a[0] + W / 2, W) - W / 2, dl = b[1] - a[1]; for (let i = 0; i <= 24; i++) disc(a[0] + dx * i / 24, a[1] + dl * i / 24, 1.5, 1.6, (x, l) => put(x, l, 0)); };
      C.forEach((c, k) => { const see = r() < .55; disc(c[0], c[1], c[2], c[3], (x, l, d) => { if (l < 3) return; put(x, l, 0); if (see && d < .62) wall(x, l, 0); }); const j = k / N | 0, i = k % N; if (r() < .8) tun(c, C[j * N + (i + 1) % N]); });
      C.forEach((c, k) => { const j = k / N | 0, i = k % N; if (j < 3 && (i % 2 === 0 || r() < .35)) tun(c, C[(j + 1) * N + i]); });
    } else if (v === 1) { // small round worlds
      for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) { if (r() < .1) continue; const x = i * 12.8 + (j % 2) * 6.4 + r.int(-1, 1), l = 31 - j * 7 + r.int(-1, 1), q = 2.2 + r() * 1.8; if (l > 27 && camp(x, 3)) continue; const core = r.pick(['crystal', 'star', 'cheese']); disc(x, l, q, q, (X, m, d) => put(X, m, d < .12 ? core : d < .55 ? 'cheese' : 'moonrock')); if (r() < .3) rect(Math.round(x - q - 2), Math.round(l), Math.round(x + q + 2), Math.round(l), 'gold'); }
      for (let i = 0; i < 14; i++) { const x = r.int(0, W - 1), l = r.int(7, 32); if (![-1, 0, 1].some(a => [-2, -1, 0, 1, 2].some(b => at(x + a, l + b)))) put(x, l, 'star'); }
    } else { // one huge crescent, with a trail of stepping stars
      const cx = LSX + 34, s = r.pick([-1, 1]); disc(cx, 22, 15, 14.5, (x, l) => { if (((x - cx - s * 6) / 11.5) ** 2 + ((l - 19) / 11) ** 2 > 1) put(x, l, hash2(x, l, seed) < .1 ? 'cheese' : 'moonrock'); });
      for (let i = 0; i < 7; i++) { const a = r() * TAU; disc(cx - s * 11 + r.int(-3, 3), r.int(14, 32), 1.6, 1.4, (x, l) => { if (at(x, l) === T.moonrock) { put(x, l, 0); wall(x, l, 'moonrock'); } }); }
      const step = (x, l) => { rect(x - 1, l, x + 1, l, 'gold'); put(x, l + 1, 'gold'); put(x, l - 1, 0); }; for (let i = 0; i < 6; i++) { step(cx + s * (19 + i * 2) + r.int(-1, 1), 33 - i * 4); step(cx - s * (19 + (i % 3) * 4), 32 - i * 4); } for (let i = 0; i < 4; i++) step(cx + s * (2 + i * 4), 24 - i * 4);
    }
  }
  if (kind === 2) { // rooms, not hills
    const F = [38, 29, 20, 11], WX = [LSX - 7, LSX + 11, LSX + 26, LSX + 41]; for (let x = 0; x < W; x++) for (let l = 4; l < g; l++) wall(x, l, 'panel');
    const mid = i => { const a = WX[i], b = i < 3 ? WX[i + 1] : WX[0] + W; return [a + 1, b - 1]; }; for (let k = 1; k < 4; k++) for (let x = 0; x < W; x++) { put(x, F[k], 'carpet'); put(x, F[k] + 1, 'panel'); }
    if (v < 2) for (let x = 0; x < W; x++) put(x, 3, 'panel');
    for (let k = 0; k < 4; k++) for (let i = 0; i < 4; i++) { const [a, b] = mid(i), c = (a + b) >> 1, f = F[k], hi = k < 3 ? F[k + 1] + 2 : 4, x = WX[i];
      if (v < 2 || r() < .5) { for (let l = hi; l < f; l++) put(x, l, v ? 'gold' : 'marble'); if (k === 0 || r() < .75) rect(x, f - 3, x, f - 1, 0); }
      const wn = r.int(0, 2); if (v === 2 || wn) { const ww = v === 2 ? 3 : 2, y = f - 6; for (let l = y; l < y + 4; l++) for (const o of wn === 1 ? [c] : [c - 4, c + 4]) for (let X = o - ww + 1; X <= o + ww - 1; X++) if (v < 2 || Math.abs(X - o) + Math.abs(l - y - 1.5) < 3.4) wall(X, l, 0); }
      put(c, hi, 'lamp'); if (k > 0 && r() < .5) { put(c - 1, hi, 'lamp'); put(c + 1, hi, 'lamp'); }
    }
    for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) if ((i + k) % 2 === 0 || r() < .3) { const [a, b] = mid(i), x = k === 0 && i === 0 ? b - 2 : r() < .5 ? a + 1 : b - 2; for (let l = F[k + 1]; l < F[k]; l++) { put(x, l, CL); put(x + 1, l, CL); } put(x, F[k + 1] - 1, 0); put(x + 1, F[k + 1] - 1, 0); }
    for (let k = 0; k < 4; k++) for (let i = 0; i < 4; i++) { if (k === 0 && i === 0) continue; const [a, b] = mid(i), c = (a + b) >> 1, f = F[k], free = (x, l) => !at(x, l) && solid(x, l + 1);
      if (v === 0) { if (k < 3 && k > 0 && r() < .35) { rect(c - 3, f, c + 3, f + 1, 0); } else if (r() < .6) { rect(c - 2, f - 2, c + 2, f - 2, 'planks'); put(c - 2, f - 1, 'log'); put(c + 2, f - 1, 'log'); if (r() < .5) put(c, f - 3, 'flower'); } else if (r() < .6) { rect(c - 3, f - 1, c + 2, f - 1, 'wool'); rect(c - 3, f - 2, c - 3, f - 1, 'panel'); rect(c + 3, f - 3, c + 3, f - 1, 'panel'); } }
      if (v === 1) { const h = r.int(2, 5); for (let l = 1; l <= h; l++) for (let x = c - (h - l) - 1; x <= c + (h - l) + 1; x++) if (free(x, f - l) || at(x, f - l + 1) === T.coins) if (!at(x, f - l)) put(x, f - l, r() < .06 ? 'crystal' : 'coins'); }
      if (v === 2) { for (let n = 0; n < 3; n++) { const x = r.int(a + 2, b - 3), h = r.int(1, 2); for (let q = 0; q < h; q++) if (free(x, f - 1 - q * 2) && !at(x + 1, f - 1 - q * 2)) { rect(x, f - 2 - q * 2, x + 1, f - 1 - q * 2, n % 2 ? 'planks' : 'log'); } } if (k > 0 && r() < .5) rect(c - 2, f, c + 2, f + 1, 0); }
    }
    if (v === 2) for (let x = 0; x < W; x++) { const l = 4 + Math.abs((x % 32) - 16) / 3 | 0; for (let m = 2; m < l; m++) put(x, m, 'panel'); } // sloping roof
  }
  if (kind === 3) {
    if (v === 0) { // a castle that is mostly air
      const tw = r.pick([[13, 22, 27], [26, 11, 20], [21, 27, 11]]), X = [LSX + 14, LSX + 27, LSX + 40]; for (let i = 0; i < 2; i++) { const a = X[i] + 8, l = 29 - r.int(0, 3); rect(a, l, X[i + 1] - 1, l + 1, 'toyyellow'); for (let x = a; x < X[i + 1]; x += 2) put(x, l - 1, 'toyyellow'); }
      for (let i = 0; i < 3; i++) { const x = X[i], q = tw[i], c = ['toyred', 'toyblue', 'toyred'][i]; for (let l = q; l < g; l++) { put(x, l, c); put(x + 7, l, c); wrect(x + 1, l, x + 6, l, c); } rect(x - 1, q, x + 8, q, c); for (let k = -1; k < 9; k += 2) put(x + k, q - 1, c); rect(x, g - 3, x, g - 1, 0); rect(x + 7, g - 3, x + 7, g - 1, 0); rect(x + 3, q - 1, x + 4, q, 0); for (let l = q; l < g; l++) put(x + 3, l, CL); for (let l = q + 7; l < g - 4; l += 7) { rect(x + 4, l, x + 6, l, 'jelly'); wrect(x + 5, l - 4, x + 5, l - 3, 0); put(x + 7, l - 1, 0); put(x + 7, l - 2, 0); put(x + 7, l - 3, 0); } }
      for (let x = 0; x < W; x++) if (!camp(x, 2) && !at(x, g - 1) && (x % 9) < 4) put(x, g, 'jelly'); for (let i = 0; i < 8; i++) { const x = r.int(0, W - 1), l = r.int(9, 30); let ok = 1; for (let k = -2; k < 6; k++) for (let j = -3; j < 3; j++) if (at(x + k, l + j) || bg[I(x + k, l + j)]) ok = 0; if (ok) rect(x, l, x + 3, l, 'jelly'); }
    } else if (v === 1) { // towers of big blocks
      let h = 3; const c0 = LSX + 11; for (let c = 0; c < 15; c++) { h = clamp(h + r.pick([-3, -2, -1, 1, 2, 3]), 1, 9); if (c === 7) h = 9; const x = c0 + c * 3; for (let k = 0; k < h; k++) { if (k > 0 && k < h - 1 && r() < .16) { wrect(x, g - 3 - k * 3, x + 2, g - 1 - k * 3, 'toyblue'); continue; } rect(x, g - 3 - k * 3, x + 2, g - 1 - k * 3, k === h - 1 && r() < .22 ? 'jelly' : col()); } }
      for (let i = 0; i < 10; i++) { const x = r.int(0, W - 1), l = r.int(8, 30); let ok = 1; for (let k = -2; k < 5; k++) for (let j = -3; j < 6; j++) if (at(x + k, l + j)) ok = 0; if (ok) rect(x, l, x + 2, l + 2, col()); }
    } else { // long shelves of toys
      [31, 24, 17, 10].forEach((l, q) => { const x0 = LSX + 10 + q * 17, n = 27; for (const [a, w] of [[x0, n], [x0 + n + 6, W - n - 12]]) { for (let x = a; x < a + w; x++) if (!(l > 30 && camp(x, 1))) { put(x, l, 'planks'); wall(x, l + 1, 'log'); } for (let x = a + 3; x < a + w - 4; x += r.int(7, 9)) { if (l > 30 && camp(x, 5)) continue; const k = r.int(0, 3), c = col(); if (k === 0) disc(x + 1, l - 2.5, 2.4, 2.4, (X, m) => put(X, m, (X + m) % 4 ? c : 'toyyellow')); else if (k === 1) for (let j = 0; j < 3; j++) rect(x - 1 + j, l - 1 - j, x + 3 - j, l - 1 - j, col()); else if (k === 2) rect(x, l - 1, x + 2, l - 1, 'jelly'); else { rect(x, l - 3, x + 2, l - 1, c); } } } });
      [31, 24, 17, 10].forEach((l, q) => { const x0 = LSX + 10 + q * 17; for (const x of [x0 - 1, x0 + 27, x0 + 32]) if (!(l > 30 && camp(x, 1))) rope(x, l - 1); });
    }
  }
  if (kind === 4) {
    if (v === 0) { // arches hung with lanterns
      const X = []; for (let x = LSX + 13; x < LSX + W - 5; x += r.int(7, 10)) X.push(x); X.forEach((x, i) => { const top = [27, 15, 21, 9][(i + seed) % 4]; for (let l = top; l < hgt[mod(x, W)]; l++) put(x, l, CL); const n = X[i + 1]; if (n) for (let k = 0; k < 3; k++) { const l = top + 1 + k * 8; if (l > 33) break; const m = k ? r.int(3, n - x - 1) : n - x + 2; for (let q = -2; q <= m; q++) { const L1 = l + Math.round(Math.sin(clamp(q / m, 0, 1) * Math.PI) * -1.4); if (q !== 0) put(x + q, L1, 'log'); } for (let q = 2; q < m; q += 3) if (!at(x + q, l + 1)) put(x + q, l + 1, 'lantern'); } });
      for (let i = 0; i < 5; i++) { const x = r.int(0, W - 1); if (!camp(x, 3)) disc(x, hgt[mod(x, W)], 2.4, 1.6, (X, l) => { if (!at(X, l)) put(X, l, 'leaves'); }); }
    } else if (v === 1) { // giant glowing mushrooms
      let i = 0; for (let x = LSX + 13; x < LSX + W - 6; x += r.int(8, 10)) { const top = [24, 12, 29, 18, 8, 26][(i++ + seed) % 6], w = r.int(3, 4); for (let l = top; l < hgt[mod(x, W)]; l++) { put(x, l, CL); put(x + 1, l, CL); } for (let k = -w; k <= w + 1; k++) { put(x + k, top, k >= 0 && k <= 1 ? CL : 'glowcap'); if (Math.abs(k - .5) < w - .4) put(x + k, top - 1, k >= -1 && k <= 2 ? 'moss' : 'glowcap'); } put(x, top - 1, CL); for (let l = top + 7; l < 33; l += r.int(6, 8)) { const s = r.pick([-1, 1]); for (let k = 1; k < 4; k++) put(s < 0 ? x - k : x + 1 + k, l, k < 2 ? 'moss' : 'glowcap'); } }
    } else { // a nest in the branches
      const cx = LSX + 34, cl = 15; disc(cx, cl, 14, 10, (x, l) => { if (l >= cl - 1 && ((x - cx) / 11.6) ** 2 + ((l - cl) / 7.6) ** 2 > 1) put(x, l, hash2(x, l, seed) < .3 ? 'moss' : 'log'); }); for (const o of [-5, 0, 5]) disc(cx + o, cl + 5, 2, 2.4, (x, l) => { if (!at(x, l)) put(x, l, o ? 'wool' : 'lamp'); });
      for (let k = 0; k < 5; k++) { const l0 = [32, 28, 23, 14, 9][k], a = r.int(0, W - 1), n = r.int(18, 28), ph = r() * 6; for (let i = 0; i < n; i++) { const x = a + i, l = l0 + Math.round(Math.sin(i * .35 + ph) * 1.6); if (l > 28 && camp(x, 2) || at(x, l)) continue; put(x, l, 'log'); if (i % 6 === 3) { put(x, l + 1, 'lantern'); } } disc(a + n, l0, 3, 1.8, (x, l) => { if (!at(x, l) && !(l > 28 && camp(x, 2))) put(x, l, 'moss'); }); if (!(l0 > 28 && camp(a - 1, 1))) rope(a - 1, l0 - 1); }
      rope(cx - 15, cl - 1); rope(cx + 15, cl - 1);
    }
  }
  if (kind === 5) {
    if (v === 0) { // what small giants draw: house, tree, sun
      const house = (x, b, c) => { rect(x, b - 6, x, b - 1, c); rect(x + 9, b - 6, x + 9, b - 1, c); rect(x, b - 7, x + 9, b - 7, c); wrect(x + 1, b - 6, x + 8, b - 1, 'paper'); rect(x + 9, b - 3, x + 9, b - 1, 0); rect(x, b - 3, x, b - 1, 0); for (let k = 0; k < 6; k++) { put(x - 1 + k, b - 8 - k, 'crred'); put(x + 10 - k, b - 8 - k, 'crred'); if (k < 5) rect(x + k, b - 8 - k, x + 9 - k, b - 8 - k, 'crred'); } wrect(x + 3, b - 5, x + 4, b - 4, 0); }, tree = (x, b, h) => { for (let l = b - h; l < b; l++) put(x, l, CL); disc(x, b - h - 1, 3.4, 2.7, (X, l) => put(X, l, X === x ? CL : 'crgreen')); };
      const base = LSX + 13; for (let x = 0; x < W; x++) if (!camp(x, 1)) for (let l = hgt[x] - 3; l < g; l++) put(x, l, l < g ? 0 : 'crgreen'); for (let x = 0; x < W; x++) put(x, g, 'crgreen'); house(base, g, 'cryellow'); tree(base + 16, g, r.int(8, 12)); house(base + 22, g, 'crblue'); tree(base + 38, g, r.int(9, 13));
      const sx0 = base + 30; disc(sx0, 11, 4.4, 4, (x, l) => put(x, l, 'cryellow')); for (let k = 0; k < 8; k++) { const a = k * TAU / 8; for (const q of [6.4, 7.4]) put(sx0 + Math.cos(a) * q, Math.round(11 + Math.sin(a) * q * .9), 'cryellow'); }
      for (let i = 0; i < 9; i++) { const x = LSX + i * 7 + r.int(0, 2), l = [25, 19, 13, 22, 9, 17, 24, 12, 20][(i + seed) % 9]; let ok = 1; for (let k = -1; k < 6; k++) for (let j = -2; j < 2; j++) if (at(x + k, l + j)) ok = 0; if (ok) { rect(x, l, x + 4, l, i % 3 ? 'crblue' : 'crpurple'); rect(x + 1, l - 1, x + 3, l - 1, i % 3 ? 'crblue' : 'crpurple'); if (i % 2) rope(x + 5, l); } }
    } else if (v === 1) { // rainbows
      const arc = (cx, R0, n) => { for (let k = 0; k < n; k++) { const R = R0 + k * 4; for (let x = cx - R - 1; x <= cx + R + 1; x++) for (let l = 7; l < g; l++) { const d = Math.hypot(x - cx, (l - g) * (R0 > 8 ? 1.02 : 1)); if (d <= R + .4 && d > R - 1.6) put(x, l, CRAYON[[1, 3, 0, 2, 4][k + (5 - n)] ?? 4]); } } for (let k = 0; k + 1 < n; k++) { const R = R0 + k * 4; for (const s of [-1, 1]) rope(cx + s * (2 + k), Math.max(8, g - R - 2)); } };
      arc(LSX + 34, 9, 5); for (let i = 0; i < 6; i++) { const x = r.pick([LSX - 2, LSX + 6, LSX + 14, LSX - 9]) + r.int(-2, 2), l = 11 + i * 4; if (![-1, 0, 1, 2, 3, 4].some(k => [-2, -1, 0, 1, 2].some(j => at(x + k, l + j)))) { rect(x, l, x + 3, l, cray()); } }
    } else { // everything she wants to know
      const LN = [['WHY? WHO? ', 'ARE WE UP?', 'WHY NOT?  '], ['NOD? DOT! ', 'WHO? WHY? ', 'IS IT UP? '], ['WHY? WHY? ', 'SNORE?    ', 'DO TOES   ']][seed % 3], off = r.int(0, 2); LN.forEach((q, j) => { const top = 28 - j * 9; [...q].forEach((ch, i) => { const G1 = GLYPH[ch], x = LSX + 10 + off + j * 9 + Math.floor(i * 6.4); if (!G1 || top > 24 && camp(x + 2, 3)) return; const c = CRAYON[(i * 2 + j + seed) % 5]; G1.split(' ').forEach((row, m) => [...row].forEach((b, k) => { if (b === '1') put(x + k, top + m, c); })); }); });
      for (let i = 0; i < 4; i++) { const x = LSX + 14 + i * 13 + r.int(0, 3); let l = 8; while (l < 20 && !solid(x, l)) l++; if (l < 20) rope(x, l + 1); }
      for (const x of [LSX + 12, LSX + 25, LSX + 38, LSX + 48]) { let l = 27; while (l < 36 && solid(x, l)) l++; rope(x, l); }
    }
  }

  // ---- the camp, and the way in ----
  rect(LSX - 4, g - 5, LSX + 10, g - 1, 0); rect(LSX - 4, g, LSX + 10, g, kind === 5 ? 'crgreen' : SF); rect(LSX - 4, g + 1, LSX + 10, g + 1, under[0]);
  for (let l = g; l < FH; l++) for (let i = 0; i < 2; i++) { put(LSX + i, l, 'ladder'); wall(LSX + i, l, under[1]); }
  if (kind === 1 && v === 0) for (const s of [-1, 1]) rect(LSX + 3 + s * 8, g - 4, LSX + 3 + s * 11, g - 1, 0);
  put(LSX + 4, g - 1, 'bed'); put(LSX + 8, g - 1, 'torch');
  // ---- where can one stand, without digging? ----
  const open = new Uint8Array(W * FH), q = [[LSX + 3, g - 1]]; while (q.length) { const [x, l] = q.pop(); if (l < 2 || l >= FH || solid(x, l) || open[I(x, l)]) continue; open[I(x, l)] = 1; q.push([x + 1, l], [x - 1, l], [x, l + 1], [x, l - 1]); }
  const firm = (x, l) => solid(x, l) && !TILES[at(x, l)].bounce && at(x, l) !== T.butter, stands = () => { const o = []; for (let l = 7; l < FH - 1; l++) for (let x = 0; x < W; x++) if (open[I(x, l)] && !at(x, l) && !solid(x, l - 1) && !solid(x, l - 2) && firm(x, l + 1) && !camp(x, 2)) o.push([x, l]); return o; };
  // which of those can be climbed to? A cautious guess (jumps of 3 up and 3 across). Anything out of reach gets something to climb
  const wallAt = (x, l) => solid(x - 1, l) || solid(x + 1, l), can = () => {
    const R = new Uint8Array(W * FH), z = [[LSX + 3, g - 1]], add = (x, l) => { if (l > 1 && l < FH && open[I(x, l)] && !solid(x, l) && !R[I(x, l)]) { R[I(x, l)] = 1; z.push([x, l]); } }; R[I(LSX + 3, g - 1)] = 1;
    while (z.length) { const [x, l] = z.pop(); add(x, l + 1); if (CLIMB[at(x, l)]) { add(x, l - 1); add(x + 1, l); add(x - 1, l); }
      if (solid(x, l + 1)) { for (const d of [-1, 1]) { let u = 0; for (; u <= 3 && !solid(x, l - u); u++) { add(x, l - u); for (let k = 1; k <= 3 && !solid(x + d * k, l - u); k++) add(x + d * k, l - u); } } }
      else if (wallAt(x, l)) { add(x, l - 1); for (const d of [-1, 1]) if (!solid(x + d, l - 1) && !solid(x, l - 1)) { add(x + d, l - 1); add(x + d, l); } } else { add(x - 1, l + 1); add(x + 1, l + 1); } }
    return R; };
  let ok = can(); for (let n = 0; n < 60; n++) {
    let b = null, bc = 1e9; for (const [x, l] of stands()) { if (ok[I(x, l)]) continue; for (const d of [-1, 1, 0]) { const X = x + d; if (camp(X, 1) || solid(X, l)) continue; let c = d ? 0 : 6, m = l; for (; m < FH - 2 && !ok[I(X, m)]; m++) c += at(X, m) === T.bed ? 99 : solid(X, m) ? 5 : 1; if (m < FH - 2 && c < bc) { bc = c; b = [X, l, m]; } } }
    if (!b) break; for (let m = b[1]; m <= b[2] || m < FH - 2 && !solid(b[0], m) && at(b[0], m) !== CL && !camp(b[0], 1); m++) { if (solid(b[0], m)) wall(b[0], m, bg[I(b[0], m)] || at(b[0], m)); put(b[0], m, CL); open[I(b[0], m)] = 1; } ok = can();
  }
  const good = () => stands().filter(s => ok[I(s[0], s[1])]); let st = good(); if (st.length < 30) return null;
  // the way out is above the highest place there is
  const hi = Math.min(...st.map(s => s[1])), tops = st.filter(s => s[1] <= hi + 2 && !camp(s[0], 6)); if (!tops.length) return null; const tp = r.pick(tops), gx = mod(tp[0] + 3, W);
  rect(gx - 5, 2, gx + 4, 4, 0); rect(gx - 2, 5, gx + 3, 5, kind === 5 ? 'paper' : SF); rect(gx - 3, 5, gx - 3, tp[1], 0); { let l = 4; for (; l < tp[1] + 1; l++) put(gx - 3, l, CL); } for (let i = 0; i < 2; i++) for (let l = 2; l < 5; l++) put(gx + i, l, 'ladder');
  // ---- places: each as far as possible from the others ----
  ok = can(); st = good().filter(s => s[1] > 7 && !(near(s[0], gx, 6) && s[1] < 9)); const used = [[LSX + 3, g - 1], [gx, 5]], S = { gate: { x: gx, y: 1 }, bed: { x: LSX + 4, y: g - 1 }, npc: { x: LSX + 7.5, y: g - 1 }, chests: [], route: [], lost: [], land: kind, v };
  const D = (a, b) => Math.hypot(mod(a[0] - b[0] + W / 2, W) - W / 2, (a[1] - b[1]) * 1.2), pick = (n, wide) => { let b = null, bs = -1; for (let i = 0; i < n; i++) { const c = r.pick(st); if (wide && !(firm(c[0] - 1, c[1] + 1) && firm(c[0] + 1, c[1] + 1) && !solid(c[0] - 1, c[1]) && !solid(c[0] + 1, c[1]))) continue; const s = Math.min(...used.map(u => D(u, c))); if (s > bs) { bs = s; b = c; } } b = b || r.pick(st); used.push(b); return { x: b[0], y: b[1] }; };
  for (let i = 0; i < 5; i++) S.lost.push(pick(40)); S.statue = pick(60, 1); const wk = pick(60, 1); S.route = [{ x: wk.x + .5, y: wk.y }]; S.door = pick(60, 1); put(S.door.x, S.door.y, 'door'); S.shard = S.lost[0]; S.hop = S.lost.map(q => { const far = (a, b) => r.pick(st.filter(z => { const d = D([q.x, q.y], z); return d > a && d < b && !(near(z[0], S.door.x, 1) && Math.abs(z[1] - S.door.y) < 2); })), c = far(5, 13) || far(4, 99) || st[0]; return { x: c[0], y: c[1] }; });
  const keep = (x, l) => used.some(u => near(x, u[0], 1) && Math.abs(l - u[1]) < 3) || S.hop.some(u => u.x === mod(x, W) && Math.abs(l - u.y) < 2) || camp(x, 3) && l > g - 7 && l < g + 2 || l < 7 || near(x, gx - 3, 1) && l <= tp[1] + 1;
  for (let i = 0; i < 4; i++) { const c = pick(14); put(c.x, c.y, 'chest'); S.chests.push(c); }
  // ---- things people ask for, and a bit of green ----
  const spot = (x, l) => l < 7 || used.some(u => u[0] === x && Math.abs(l - u[1]) < 3) || S.hop.some(u => u.x === x && u.y === l), strew = (n, k) => { for (let i = 0, m = 0; i < 800 && m < n; i++) { const [x, l] = r.pick(st); if (!at(x, l) && !(i < 400 ? keep(x, l) : spot(x, l))) { put(x, l, k); m++; } } }, count = k => { let n = 0; for (let i = 0; i < t.length; i++) if (t[i] === T[k]) n++; return n; };
  const vein = (k, n) => { for (let i = 0; i < 4000 && n > 0; i++) { let x = r.int(0, W - 1), l = r.int(8, FH - 2); for (let j = 0; j < 4 && n > 0; j++) { const c = at(x, l); if (SOLID[c] && c !== T.tough && c !== T[k] && !TILES[c].bounce && !keep(x, l) && !(solid(x, l - 1) ? 0 : l < g)) { put(x, l, k); n--; } r() < .5 ? x += r.pick([-1, 1]) : l += r.pick([-1, 1]); } } };
  const ask = (k, n) => { k = { berry: 'berrybush', gold: 'gold' }[k] || k; if (T[k] === undefined) return; n = Math.ceil(n * (k === 'berrybush' ? 1 : 1.4)) - count(k); if (n < 1) return; if (k === 'cloud') { for (let i = 0; i < 900 && n > 0; i++) { const x = r.int(0, W - 1), l = r.int(8, 32); if (![0, 1, 2].some(a => [-2, -1, 0, 1].some(b => at(x + a, l + b)))) { rect(x, l, x + 2, l, 'cloud'); n -= 3; } } } else if (SOLID[T[k]]) vein(k, n); else if (!WET[T[k]]) strew(n, k); };
  for (const [k, n] of needs) ask(k, n); vein('coal', 14); vein('copper', 10); vein('crystal', 8); strew(5, 'berrybush'); strew(4, 'mushroom'); if (kind === 4 || kind === 3) strew(8, 'flower'); if (kind === 4) strew(12, 'tuft');
  if (!solid(S.statue.x, S.statue.y + 1)) return null; for (let x = 0; x < W; x++) for (let l = 0; l < 2; l++) t[I(x, l)] = T.tough; return { t, bg, S };
}
// copies a landscape into place f of a tower, turned so that its way in meets the hole below
function placeLand(w, f, hole, land) {
  const { t, bg, S } = land, top = floorTop(f), off = hole < 0 ? 0 : hole - LSX, X = x => mod(x + off, W), mv = q => ({ x: X(q.x), y: q.y + top });
  for (let l = 0; l < FH; l++) for (let x = 0; x < W; x++) { const b = (top + l) * W + X(x); w.t[b] = t[l * W + x]; w.bg[b] = bg[l * W + x]; }
  const o = { ...S }; for (const k of ['gate', 'bed', 'npc', 'door', 'statue', 'shard']) o[k] = mv(S[k]); for (const k of ['chests', 'lost', 'hop', 'route']) o[k] = S[k].map(mv); return o;
}
