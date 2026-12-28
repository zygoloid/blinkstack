'use strict';
// ---------- other giants. While Nod is away from home, the top three places of the tower hold another giant's floors, people and dreams.
// The floors come from genFloor, untouched, using towers that are known to be climbable; they are only turned so that the holes line up ----------
const HOME = { FLOOR: FLOOR.slice(), NPC: NPC.slice(), FAVOUR: FAVOUR.slice(), RIVAL: { ...RIVAL } };
const GOODSEED = [17, 20, 24, 28, 33, 35, 36, 39, 41, 44, 50, 58, 61, 66, 68, 70, 71];
// kind of floor, then place (bottom, middle, top): towers that test/away.js found to work there with the powers you have at that point. Missing means all of them do
const FITS = {
  1: [[20, 24, 28, 33, 36, 39, 41, 44, 50, 61, 66, 68, 70, 71], [17, 20, 24, 28, 33, 36, 39, 41, 44, 50, 61, 66, 68, 70, 71], [20, 24, 28, 33, 36, 39, 41, 44, 50, 61, 66, 68, 70, 71]],
  2: [[17, 20, 24, 28, 33, 35, 36, 41, 44, 50, 58, 61, 66, 68, 70, 71], [33, 35, 36, 44, 50, 58, 61, 66, 68, 70, 71], [33, 35, 36, 44, 50, 58, 61, 66, 68, 70, 71]],
  3: [[17, 50, 66, 71], [17, 50, 66, 71], [17, 50, 66, 71]],
  5: [0, [28, 33, 39, 41, 44, 61, 66], [28, 33, 39, 41, 44, 61, 66]],
  6: [0, [20, 24, 28, 33, 35, 36, 39, 44, 50, 58, 61, 66, 68, 70, 71], [20, 24, 28, 33, 35, 36, 39, 44, 50, 58, 61, 66, 68, 70, 71]],
  7: [0, [17, 28, 33, 35, 36, 39, 41, 44, 50, 58, 61, 66, 68, 70], [17, 28, 33, 35, 36, 39, 41, 44, 50, 58, 61, 66, 68, 70]],
  8: [[17, 35, 41, 44, 50, 58, 61, 71], [17, 35, 71], [17, 35, 71]],
};
const LOW = 6, TRIPS = ['f', 'chests', 'regrow', 'bed', 'top', 'diff', 'ab', 'pos'];
const LANDFIT = [ // plans that can be explored on foot from end to end, for each landscape and layout (test/lands.js)
  [[4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15, 16], [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17], [4, 8, 10, 11, 12, 14, 15, 16, 17]],
  [[4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17], [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17], [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17]],
  [[4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17], [4, 5, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17], [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17]],
  [[4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17], [5, 6, 8, 9, 15, 18, 19, 20, 21, 22, 23, 25, 26, 30, 32, 35], [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17]],
  [[4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17], [4, 5, 6, 9, 10, 11, 12, 15, 16, 17], [4, 5, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17]],
  [[5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 17], [4, 5, 6, 7, 8, 9, 11, 12, 13, 14, 17], [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17]],
];
const buildSleeper = (def, seed, id) => { // no DOM in here, so that Node tests can use it
  const w = new World(W, H, true), r = RNG(seed * 977 + id * 31 + 5); w.chests = {}; w.gate = GATES.slice(); let hole = -1;
  const r2 = RNG(seed * 1553 + id * 577 + 3); for (let j = 0; j < 3; j++) {
    if (isLand(def.th[j])) { const f = LOW + j, k = def.th[j] - LAND0, v = def.va[j], fit = LANDFIT[k][v]; let g = null; for (let i = r2.int(0, fit.length - 1), n = 0; !g && n < fit.length; n++) g = genLand(k, v, fit[(i + n) % fit.length], [def.p[j].want, def.p[j].f[0]]); w.spots[f] = placeLand(w, f, hole, g); hole = w.gate[f] = w.spots[f].gate.x; continue; }
    const t = def.th[j], s = (def.seeds || [])[j] || r.pick((FITS[t] || [])[j] || GOODSEED), f = LOW + j, tmp = new World(W, H, true), S = genFloor(tmp, t, RNG(s * 131 + t * 977 + 3), s * 17 + t), off = hole < 0 ? 0 : mod(hole - (t ? GATES[t - 1] : 30), W), dy = floorTop(f) - floorTop(t), X = x => mod(x + off, W);
    for (let l = 0; l < FH; l++) for (let x = 0; x < W; x++) { const a = (floorTop(t) + l) * W + x, b = (floorTop(f) + l) * W + X(x); w.t[b] = tmp.t[a]; w.bg[b] = tmp.bg[a]; }
    for (const k of ['gate', 'npc', 'bed', 'door', 'statue', 'shard']) S[k] = { x: X(S[k].x), y: S[k].y + dy }; S.route = S.route.map(q => ({ x: X(q.x), y: q.y + dy })); S.chests = S.chests.map(q => ({ x: X(q.x), y: q.y + dy })); if (S.nose !== undefined) S.nose = X(S.nose); if (S.train) S.train += dy; if (S.winds) S.winds = S.winds.map(X);
    w.spots[f] = S; hole = w.gate[f] = S.gate.x;
  }
  for (let l = 0; l < 3; l++) for (let x = 0; x < W; x++) w.t[(floorTop(LOW - 1) + l) * W + x] = T.tough;
  const y = TOP - 1; for (let x = 0; x < W; x++) { const q = hash2(x, 5, seed + id); if (q < .75) w.t[y * W + x] = q < .12 ? T.flower : T.tuft; } w.t[y * W + mod(w.gate[8] + 5, W)] = T.bed; return w;
};
const Away = (() => {
  const X = { on: false, def: null, id: null }, SLEEPY = ['kite', 'wings', 'bigwings'], paint = {}; let faces = null;
  X.low = () => X.on ? LOW : 0;
  X.tw = k => X.on && !(G.w && G.w.dream) && FLOOR[G.floor].tw.includes(k);
  X.awake = () => X.on ? G.s.woke.includes(X.id) : !!G.s.done;
  X.homeTop = () => X.on ? 8 : G.s.top;
  X.known = i => G.s.woke.includes(i) || G.s.trip === i || !!G.s.trips[i];
  const levelOf = id => Math.min(84, 35 + id * 4);
  // ---- which floors, people and colours are in use ----
  // floors of a giant that somebody had already reached before the landscapes came keep their old shape: blocks have been dug there
  X.oldFloors = s => { const o = {}, n = q => clamp((q.top || LOW) - LOW + 1, 1, 3); for (const i in s.trips || {}) o[i] = n(s.trips[i]); if (s.trip !== null && s.trip !== undefined) o[s.trip] = n(s); return o; };
  const defFor = X.defFor = (id, seed, s = G.s) => landed(sleeperOf(id, seed), id, seed, (s && s.old || {})[id] || 0);
  X.tables = (id, seed) => {
    for (let f = 0; f < FLOORS; f++) { FLOOR[f] = HOME.FLOOR[f]; NPC[f] = HOME.NPC[f]; FAVOUR[f] = HOME.FAVOUR[f]; } for (const k of [1, 3, 5, 7]) RIVAL[k] = HOME.RIVAL[k];
    if (!faces) faces = A.npc.slice(); A.npc = faces.slice(); colours(null); X.on = id !== null && id !== undefined; X.id = X.on ? id : null; X.def = X.on ? defFor(id, seed, G.s) : null; if (!X.on) return; const d = X.def; delete RIVAL[7]; if (d.wink) RIVAL[7] = d.wink;
    for (let j = 0; j < 3; j++) {
      const f = LOW + j, t = d.th[j], q = d.p[j], tw = d.each ? [d.tw[j]] : d.tw; const base = isLand(t) ? { ...LAND[t - LAND0] } : HOME.FLOOR[t]; FLOOR[f] = { ...base, n: d.fl[j][0], sub: d.fl[j][1], sky: d.sky[j], wild: d.wild[j], boss: j < 2 ? d.guard[j] : NIGHTMARE, ab: SLEEPY[j], th: t, lv: levelOf(id) + j * 1.5, tw, key: base.key + (id * 5 + 2) % 7 - 3, dream: sleeperDream(d.d[j]) }; if (tw.includes('dark')) FLOOR[f].amb = .1;
      NPC[f] = { ...q }; FAVOUR[f] = { bring: q.f[0], t: q.f[1], gift: q.f[2] }; const same = HOME.NPC.findIndex(n => n.n === q.n); A.npc[f] = same >= 0 ? faces[same] : paintNPC(q, id * 3 + j + 5);
    }
    colours(d);
  };
  X.build = () => buildSleeper(X.def, G.s.seed, X.id);
  // things you need to recognise keep their own colours
  const KEEP = ['coal', 'copper', 'crystal', 'star', 'tough', 'cracked', 'berrybush', 'mushroom', 'chest', 'door', 'torch', 'bed', 'lava', 'water', 'magma', 'thorns', 'shell', 'bulb', 'lamp', 'pad', 'bun', 'vent', 'icicle', 'ladder', 'planks', 'pipe', 'air'];
  function turn(im, deg, sat) { // turn the hue of a picture. Done by hand, as not every phone browser has canvas filters
    const c = mkCanvas(im.width, im.height), g = c.getContext('2d'); g.drawImage(im, 0, 0); const D = g.getImageData(0, 0, c.width, c.height), d = D.data, a = deg * Math.PI / 180, C = Math.cos(a), S = Math.sin(a), lr = .299, lg = .587, lb = .114;
    const m = [lr + C * (1 - lr) - S * lr, lg - C * lg - S * lg, lb - C * lb + S * (1 - lb), lr - C * lr + S * .143, lg + C * (1 - lg) + S * .14, lb - C * lb - S * .283, lr - C * lr - S * (1 - lr), lg - C * lg + S * lg, lb + C * (1 - lb) + S * lb];
    for (let i = 0; i < d.length; i += 4) { const r = d[i], q = d[i + 1], b = d[i + 2], y = r * lr + q * lg + b * lb; for (let k = 0; k < 3; k++) d[i + k] = clamp(y + (r * m[k * 3] + q * m[k * 3 + 1] + b * m[k * 3 + 2] - y) * sat, 0, 255); } g.putImageData(D, 0, 0); return c;
  }
  let own = null; function colours(d) {
    if (!own) own = { tile: A.tile, wall: A.wall, bg: A.bg }; if (!d) { Object.assign(A, own); return; } const all = d.th.every(isLand); if (all && d.id > 0) { Object.assign(A, own); return; } const k = X.id + '/' + d.th; if (!paint[k]) { for (const o in paint) delete paint[o]; const f = (set, t) => KEEP.includes(TNAME[t]) || (d.id > 0 ? t >= T.pancake : t >= T.paper) ? set : set.map(im => turn(im, d.hue, d.sat)); paint[k] = { tile: own.tile.map(f), wall: own.wall.map(f), bg: own.bg.map((b, t) => d.th.includes(t) && !(d.id > 0 && isLand(t)) ? { far: turn(b.far, d.hue, d.sat), near: turn(b.near, d.hue, d.sat) } : b) }; } Object.assign(A, paint[k]);
  }
  // ---- travelling: everything that belongs to a place is packed away, and what belongs to Pip comes along ----
  const pack = () => { const s = G.s, o = {}; saveGame(); for (const k of TRIPS) o[k] = s[k]; if (s.trip === null) s.home = o; else if (s.trip < SLEEPER.length || !s.woke.includes(s.trip)) s.trips[s.trip] = o; else delete s.trips[s.trip]; };
  const fresh = s => { const ab = { ...s.home.ab }; for (const k of SLEEPY) delete ab[k]; return { f: newState(0).f, chests: {}, regrow: [], bed: null, top: LOW, diff: [], ab, pos: null }; };
  X.travel = id => { // null is home
    const s = G.s; pack(); const o = id === null ? s.home : s.trips[id] || fresh(s); if (id === null) s.home = null; else delete s.trips[id]; for (const k of TRIPS) s[k] = o[k]; s.trip = id; s.goal = 0; s.hp = Math.max(s.hp, s.hpMax);
    startWorld(s); if (!s.bed) { const b = G.tower.spots[X.low()].bed; s.bed = { x: b.x, y: b.y }; } Sound.floor(G.floor); UI.force(); G.uiDirty = true; saveGame();
  };
  X.go = id => { saveGame(); const s = G.s, to = id === null ? null : defFor(id, s.seed); Ending.walk(id === null ? 'Home again' : 'To ' + to.n, to, () => { X.travel(id); if (id !== null) X.greet(); else if (s.woke.length && !s.tips.homeagain) tip('homeagain', 'Your friends are standing round the horizon. Look up from the very top.', 'bell'); }); };
  X.greet = () => { const d = X.def, s = G.s; if (X.awake() || s.tips['hi' + X.id]) return; s.tips['hi' + X.id] = 1; const t = d.each ? 'Every floor here has its own trick.' : d.tw.map(k => TWIST[k].n + '. ' + TWIST[k].d).join(' '); UI.card({ title: d.n + ' is asleep', text: t + ' Your kite and wings are too heavy in this air. Touch the statues to wake them.', glow: d.skin[0], ...(d.id > 0 ? { blink: d.id, shut: 1 } : { pip: 'sleep' }) }); };
  const next = () => { const s = G.s; for (let i = 0; i < SLEEPER.length; i++) if (!s.woke.includes(i)) return i; let i = SLEEPER.length; while (s.woke.includes(i)) i++; return i; };
  X.menu = mk => { // buttons on the bed card
    const s = G.s; if (X.on) { mk('Go home to Nod', () => X.go(null), X.awake() ? '' : 'alt'); if (!X.awake()) return; } else if (!s.done) return; mk(X.on ? 'Walk on with Nod' : 'Walk with Nod', () => X.choose(), '');
  };
  X.choose = () => {
    const s = G.s, n = next(), b = document.createElement('div'); b.className = 'sleepers'; const row = (i, t, sub, cl) => { const q = document.createElement('button'), d = defFor(i, s.seed); q.className = 'rec'; q.append(UI.blinkPic({ id: d.id > 0 ? d.id : NOD }, 34, { shut: !s.woke.includes(i), sil: cl })); const v = document.createElement('div'); v.append(Object.assign(document.createElement('b'), { textContent: t }), sub); q.append(v); q.onclick = () => { UI.closeCard(); X.go(i); }; b.append(q); };
    if (n !== X.id) { const d = defFor(n, s.seed), st = s.trips[n]; row(n, d.n, st ? `Fast asleep. You got as far as ${d.fl[st.top - LOW][0]}.` : n < SLEEPER.length ? 'Something is snoring on the horizon.' : 'Somebody new. There is always somebody.', !st && d.id > 0); }
    for (let i = 0; i < SLEEPER.length; i++) if (s.woke.includes(i) && i !== X.id) row(i, SLEEPER[i].n, 'Awake. Go and say hello.');
    UI.card({ title: 'Where shall we walk?', text: s.woke.length ? `${s.woke.length} giant${s.woke.length > 1 ? 's' : ''} awake so far.` : 'Nod can see a long way, standing up. There are other hills out there, and some of them are breathing.', body: b, buttons: [['Stay here', 'alt']] }); document.querySelector('#card .in').style.cssText += 'max-height:86vh;overflow-y:auto;touch-action:pan-y';
  };
  // the phone was put away in the middle of an ending: pick it up again
  X.resume = () => { const s = G.s; if (!s.f[8].boss || X.awake()) return false; Ending.start(X.def); return true; };
  X.woken = () => { // called when the scene is over
    const s = G.s, d = X.def, id = X.id, six = SLEEPER.length; if (!s.woke.includes(id)) s.woke.push(id); let gift = null; if (d.id < 0) { const l = DEX.map((q, i) => i).filter(i => !DEX[i].hidden && !DEX[i].giant && i !== NOD), no = l.filter(i => isNew(i, 1)), g = (no.length ? no : l)[Math.floor(Math.random() * (no.length || l.length))]; gift = befriend(g, Math.round(FLOOR[8].lv), 1); }
    else if (s.hpMax < 24) s.hpMax++; s.hp = s.hpMax; const left = six - s.woke.filter(i => i < six).length;
    UI.card(gift ? { title: d.n + ' is awake', text: `"This one was asleep in my ear," says ${d.n}. "It would like to go with you." A golden ${DEX[gift.id].n}!`, glow: '#ffd166', blink: gift.id, gold: 1 } : { title: d.n + ' joins the walk', text: DEX[d.id].d + ' You gain a heart.' + (left ? ` ${left === 1 ? 'One more giant is' : left + ' more giants are'} still asleep. Any bed will take you there.` : ''), glow: d.skin[0], blink: d.id });
    if (id === six - 1) UI.card({ title: 'Everybody is up', text: 'Nod found Dot, and five friends besides. But hills go on for ever, and some of them snore. Whenever you like, there is somebody new to wake, and each has a golden Blink for you.', glow: '#ffd166', blink: 65 });
  };
  // ---- five lost things on every new landscape. fs.l: which are found, one bit each ----
  const hop = {}, found = fs => { let n = 0; for (let i = 0; i < 5; i++) n += (fs.l || 0) >> i & 1; return n; }, isL = (f, k) => X.on && FLOOR[f] && FLOOR[f].k === k;
  X.lit = (f = G.floor) => isL(f, 'garden') ? found(G.s.f[f]) : 0;
  X.amb = f => FLOOR[f].amb + X.lit(f) * .11;
  X.ink = f => isL(f, 'paper') ? .12 + found(G.s.f[f]) * .176 : 1;
  X.sky = f => { const s = FLOOR[f].sky; if (!isL(f, 'paper')) return s; const n = found(G.s.f[f]) / 5; return s.map(c => mix('#eae6da', c, n)); };
  X.pale = (t, f) => X.on && !!LANDART.pale[t] && isL(f, 'paper') && CRAYON.indexOf(TNAME[t]) >= found(G.s.f[f]); // its crayon is still missing
  X.pic = (t, v, y) => !G.w.dream && X.pale(t, floorOf(y)) ? LANDART.pale[t][v] : A.tile[t][v];
  X.mob = k => { const t = G.w.dream ? 0 : th(G.floor); return isLand(t) && LANDART.mob[t - LAND0][k] || A.mob[k]; };
  X.lostPic = (f, was) => { const L = LANDART.lost[th(f) - LAND0]; if (was) return isL(f, 'garden') ? L[1] : L[0]; return isL(f, 'paper') ? L[Math.min(4, found(G.s.f[f]))] : L[0]; };
  X.lost = (f, all) => { // where they are now; with all, lanterns that are lit as well
    const sp = G.tower.spots[f], fs = G.s.f[f], o = []; if (!sp || !sp.lost) return o; const run = isL(f, 'breakfast'), lamp = isL(f, 'garden'), im = X.lostPic(f); sp.lost.forEach((q, i) => {
      const got = (fs.l || 0) >> i & 1; if (got && !(all && lamp)) return; let x = q.x, y = q.y, up = lamp ? 0 : .1 + Math.sin(G.t * 2 + i) * .1, flip = false; const h = run && hop[f + '/' + i];
      if (run) { up = Math.abs(Math.sin(G.t * 4 + i)) * .35; if (h) { const u = clamp((G.t - h) / .8, 0, 1), to = sp.hop[i], dx = wrapD(to.x - q.x); x = q.x + dx * u; y = lerp(q.y, to.y, u); up += Math.sin(u * Math.PI) * 3; flip = dx < 0; } }
      o.push({ i, x, y, up, flip, im: got ? LANDART.lost[th(f) - LAND0][1] : im, ...(lamp ? { lit: got } : {}) }); }); return o; };
  X.hunt = (f, sp, fs) => {
    if (fs.a) return; const p = G.p, L = FLOOR[f].lost; for (const q of X.lost(f)) {
      const d = Math.hypot(dX(q.x + .5, p.x), q.y + .5 - p.y), key = f + '/' + q.i; if (isL(f, 'breakfast')) { if (!hop[key]) { if (d < 2.3) { hop[key] = G.t; Sound.play('hop'); say(q.x + .5, q.y - .6, r3(['Eek!', 'Not breakfast!', 'Run!']), '#ffd166', 1); } continue; } if (G.t - hop[key] < .8) continue; }
      if (d > 1.05) continue; fs.l = (fs.l || 0) | 1 << q.i; const n = found(fs), left = 5 - n; Sound.play(isL(f, 'garden') ? 'chest' : 'pick'); buzz(25); burst(q.x + .5, q.y + .3, isL(f, 'paper') ? [TILES[T[CRAYON[n - 1]]].col, '#fff'] : ['#ffd166', '#fff'], 24, 7, { life: .7 });
      if (isL(f, 'paper')) { Render.reset(); say(p.x, p.y - 1.2, CRAYONNAME[n - 1] + '!', TILES[T[CRAYON[n - 1]]].col, 1); } else if (left) say(p.x, p.y - 1.2, `${L.got} ${left} to go`, '#ffd166', 1); G.uiDirty = true;
      if (!left) { fs.a = 1; const im = isL(f, 'garden') ? LANDART.lost[4][1] : q.im; shardGet(f); UI.card({ title: 'All five!', text: L.done, icon: im, glow: '#ffd166' }); } else { if (n === 1) UI.toast(L.first, '@found'); saveGame(); } return;
    }
  };
  const r3 = l => l[Math.floor(Math.random() * l.length)]; X.unhop = () => { for (const k in hop) delete hop[k]; };
  // ---- twists ----
  X.tick = dt => {
    const p = G.p, w = G.w; w.grav = X.tw('moon') ? .42 : 1; w.bouncy = X.tw('bouncy'); if (!X.on) return;
    if (X.tw('hic') && !X.awake()) { const was = G.hic; G.hic -= dt; if (was > 1.3 && G.hic <= 1.3) { say(p.x, p.y - 1.6, 'hic...', '#fff2d8', 1); Sound.play('ah'); shake(.08); } if (G.hic <= 0) { G.hic = 11; Sound.play('bounce'); shake(.45); buzz(50); say(p.x, p.y - 2, 'HIC!', '#ffd166', 1); if (p.ground || p.climbing) { p.vy = w.grav < 1 ? -13 : -18; p.ground = false; p.climbing = false; p.cut = true; } else p.vy = Math.min(p.vy, -9); for (const m of G.mobs) if (!m.fl) { m.vy = -11; m.gr = false; } for (const b of G.wild) if (!b.hid) b.vy = -11; } }
  };
  X.bounce = v => { // returns true if the ground threw Pip back
    const p = G.p; if (!X.tw('bouncy') || v < 7.5 || G.input.y > .5) return false; p.vy = -Math.min(G.input.jump ? v * 1.22 : v * .62, 23); p.ground = false; p.cut = true; p.hops = p.ab.hop ? 1 : 0; p.sq = -.3; Sound.play('bounce'); buzz(10); return true;
  };
  // ---- a whole giant, standing or walking. x, y: between the feet; h: how tall ----
  const NODSKIN = ['#7d9a5a', '#5f7a45', '#a9c886'];
  X.giant = (c, x, y, h, d, o = {}) => {
    const sk = d ? d.skin : NODSKIN, r = h * .19, leg = h * .16, t = o.t || 0, wk = o.walk ? 1 : 0, bob = Math.abs(Math.sin(t * 3)) * h * .02 * wk, top = y - h - bob, B = (X0, Y0, w, hh, col) => { c.fillStyle = col; c.fillRect(Math.round(X0), Math.round(Y0), Math.ceil(w), Math.ceil(hh)); };
    for (const s of [-1, 1]) { const q = Math.sin(t * 3 + (s > 0 ? Math.PI : 0)) * wk, lift = Math.max(0, q) * h * .05, fx = x + s * r * .5 + Math.cos(t * 3 + (s > 0 ? Math.PI : 0)) * r * .3 * wk; B(fx - r * .2, y - leg - bob - 2, r * .4, leg + bob - lift, sk[1]); B(fx - r * .28 + r * .12, y - lift - h * .035, r * .66, h * .035, sk[2]); }
    for (const s of [-1, 1]) { c.save(); c.translate(x + s * r, top + h * .36); c.rotate(-s * (.25 + (o.wave && s > 0 ? 2.3 + Math.sin(t * 7) * .25 : Math.sin(t * 3 + s) * .3 * wk))); B(-r * .16, 0, r * .32, h * .26, sk[1]); B(-r * .22, h * .24, r * .44, h * .06, sk[0]); c.restore(); }
    const by = top + h * .24, bh = y - leg - bob - by, sky = d ? d.sky.map(q => q[0]) : ['#d8c06a', '#c9b0d8', '#e8f4ff', '#e8b7c8', '#c8502a', '#7d7888', '#3f98dc', '#5b8f5b', '#7cc65a'], n = sky.length; B(x - r - 2, by - 2, r * 2 + 4, bh + 4, sk[1]); for (let i = 0; i < n; i++) { const k = d ? n - 1 - i : i; B(x - r, by + bh * i / n, r * 2, bh / n + 1, d ? mix(sky[k], sk[0], .45) : sky[k]); B(x - r, by + bh * i / n, r * 2, Math.max(1, h * .008), sk[2]); }
    c.fillStyle = 'rgba(20,10,48,.22)'; c.fillRect(x - r, by, r * .3, bh); c.fillRect(x + r * .72, by, r * .28, bh);
    const hw = r * 1.16; B(x - hw, top, hw * 2, h * .25, sk[0]); B(x - hw, top, hw * 2, h * .03, sk[2]); B(x - hw, top + h * .22, hw * 2, h * .03, sk[1]);
    const ey = top + h * .1, e = r * .34, shut = o.shut || mod(t + (d ? d.hue : 0), 4) < .14; for (const s of [-1, 1]) { const X1 = x + s * hw * .48; B(X1 - e * .62, ey - (shut ? 0 : e * .6), e * 1.24, shut ? Math.max(2, e * .2) : e * 1.2, shut ? sk[1] : '#fff8e8'); if (!shut) B(X1 - e * .3 + (o.look || 0) * e * .3, ey - e * .3, e * .6, e * .7, '#1b1336'); } B(x - r * .25, top + h * .17, r * .5, Math.max(2, h * .014), shade(sk[1], -.3));
    const kind = d ? d.id > 0 ? DEX[d.id].top : 'tuft' : 'hair'; if (kind === 'bow') for (const s of [-1, 1]) B(x + s * hw * .42 - hw * .3, top - h * .07, hw * .6, h * .08, d.skin[0] === '#9fd06a' ? '#ff8fb0' : '#8ff0ff'), B(x - hw * .14, top - h * .05, hw * .28, h * .05, '#fff'); else if (kind === 'moon') { B(x - hw * .5, top - h * .1, hw * .4, h * .1, '#fff3b0'); B(x - hw * .3, top - h * .12, hw * .6, h * .03, '#fff3b0'); B(x - hw * .3, top - h * .02, hw * .6, h * .025, '#fff3b0'); } else if (kind === 'crown') { B(x - hw * .7, top - h * .035, hw * 1.4, h * .04, '#ffd257'); for (const q of [-.6, -.1, .4]) B(x + hw * q, top - h * .08, hw * .2, h * .06, '#ffd257'); } else if (kind === 'lantern') { B(x - 1, top - h * .04, 3, h * .04, sk[1]); B(x - hw * .22, top - h * .13, hw * .44, h * .1, '#ffe27a'); } else for (let i = 0; i < 6; i++) B(x - hw + i * hw * .34, top - h * (.02 + (i * 7 % 5) * .009), hw * .32, h * .06, i % 2 ? '#8fd45e' : '#69b84c');
  };
  X.horizon = (g, w, h, n) => { // seen from the top of Nod: friends standing about in the distance
    const l = G.s.woke.filter(i => i < SLEEPER.length); g.save(); g.globalAlpha = .92; l.forEach((i, k) => { const x = mod(k * 190 + 60 - G.cam.x * 5, w + 260) - 130, y = h * .69 + (k % 3) * 12 - (G.cam.y - TOP) * 5; X.giant(g, x, y, 150 + k % 3 * 22, SLEEPER[i], { t: G.t + k * 1.3, wave: mod(G.t + k * 2.7, 9) < 2, look: Math.sin(G.t * .4 + k) }); }); g.restore();
  };
  return X;
})();
