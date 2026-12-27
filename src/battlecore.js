'use strict';
// ---------- tussle rules only (no drawing), so balance can be simulated in Node ----------
const BW = 6, BH = 5;
const SKILL = [
  { n: 'Nap Time', d: 'heals a third of your team\'s cheer' }, { n: 'Bonfire', d: 'one enormous warm hit' }, { n: 'Soak', d: 'washes mud away and makes hearts' },
  { n: 'Second Wind', d: 'the other side misses two turns' }, { n: 'Wall', d: 'blocks the next hit completely' }, { n: 'Good Morning', d: 'heals and hits, very hard' }];
const CHARGE = 9;
class Tussle {
  constructor(team, cfg, rnd = Math.random) {
    this.rnd = rnd; this.team = team.map(b => ({ b, e: DEX[b.id].e, atk: statATK(b.lv) * (DEX[b.id].evo ? 1 : 1.12), ch: 3 })); this.maxhp = this.team.reduce((a, m) => a + statHP(m.b.lv), 0); if (this.team.length < 3) this.maxhp *= [0, 1.9, 1.3][this.team.length]; this.maxhp = Math.round(this.maxhp); this.hp = this.maxhp;
    this.cfg = cfg; this.boss = cfg.kind === 'boss' || cfg.kind === 'final'; this.foes = cfg.foes.map(f => this.mkFoe(f)); this.i = 0; this.wall = false; this.turn = 0; this.weights = FLOOR[cfg.floor].el; this.board = []; for (let k = 0; k < BW * BH; k++) this.board[k] = this.tile(); this.ensure();
  }
  mkFoe(f) {
    const L = f.lv, k = this.cfg.kind, z = 1 - .09 * Math.min(5, this.cfg.sleepy || 0), hp = Math.round(z * (26 + L * 14) * ({ wild: 1.25, rival: 1.3, boss: 3.7, final: 3.9 }[k])), size = this.team.length;
    return { id: f.id, lv: L, gold: f.gold, e: f.id === NIGHTMARE ? 1 : DEX[f.id].e, hp: Math.round(hp * [0, .62, .85, 1][size]), max: Math.round(hp * [0, .62, .85, 1][size]), atk: z * (7 + L * 4.4) * ({ wild: 1.1, rival: 1.35, boss: 1.6, final: 1.35 }[k]) * [0, .62, .85, 1][size], cdMax: k === 'wild' ? 3 : 2, cd: k === 'wild' ? 3 : 2, step: 0 };
  }
  get foe() { return this.foes[this.i]; }
  tile() {
    const r = this.rnd(); if (r < .13) return { e: 5 };
    const mine = this.team.map(m => m.e).filter(e => e < 5); if (r < .55 && mine.length) return { e: mine[Math.floor(this.rnd() * mine.length)] }; return { e: this.weights[Math.floor(this.rnd() * this.weights.length)] };
  }
  nb(k) { const x = k % BW, y = k / BW | 0, o = []; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if ((i || j) && x + i >= 0 && x + i < BW && y + j >= 0 && y + j < BH) o.push(k + i + j * BW); return o; }
  can(path, k) { // may k be appended to path?
    const t = this.board[k]; if (!t || t.mud || path.includes(k)) return false; if (!path.length) return true; if (!this.nb(path[path.length - 1]).includes(k)) return false; const e = this.elOf(path); return e < 0 || t.star || t.e === e;
  }
  elOf(path) { for (const k of path) if (!this.board[k].star) return this.board[k].e; return -1; }
  best(minScore = 0) { // longest-ish chain, weighted by usefulness; used for hints and the test bot
    let b = null, bs = minScore; const dfs = (p, d) => { if (p.length >= 3) { const e = this.elOf(p), r = this.preview(p), s = (e === 5 ? r.heal * (this.hp < this.maxhp * .5 ? 1.6 : .15) : r.dmg) || 0; if (s > bs) { bs = s; b = p.slice(); } } if (p.length >= d) return; for (const n of this.nb(p[p.length - 1])) if (this.can(p, n)) { p.push(n); dfs(p, d); p.pop(); } };
    for (let k = 0; k < BW * BH; k++) if (!this.board[k].mud) dfs([k], 6); return b;
  }
  ensure() { for (let t = 0; t < 40 && !this.best(); t++) for (let k = 0; k < BW * BH; k++) if (!this.board[k].mud) this.board[k] = this.tile(); if (!this.best()) for (let k = 0; k < BW * BH; k++) this.board[k] = this.tile(); }
  preview(path) {
    const n = path.length, e0 = this.elOf(path), e = e0 < 0 ? this.team[0].e : e0, f = this.foe; if (e === 5) return { e, heal: Math.round(this.maxhp * (.034 * n)), dmg: 0, hits: [] };
    const pw = .4 + .3 * n + Math.max(0, n - 4) * .12, hits = []; this.team.forEach((m, i) => { if (m.e === e || m.e === 5) hits.push({ i, dmg: m.atk * pw * typeMult(e, f.e) }); }); if (!hits.length) hits.push({ i: 0, dmg: this.team[0].atk * pw * .5 * typeMult(e, f.e), weak: 1 });
    hits.forEach(h => h.dmg = Math.max(1, Math.round(h.dmg))); return { e, heal: 0, dmg: hits.reduce((a, h) => a + h.dmg, 0), hits, mult: typeMult(e, f.e) };
  }
  play(path) { // commit a chain
    const r = this.preview(path), last = path[path.length - 1]; const near = new Set(); path.forEach(k => this.nb(k).forEach(n => near.add(n))); for (const n of near) if (this.board[n].mud) this.board[n].mud = 0;
    this.team.forEach(m => { m.ch = Math.min(CHARGE, m.ch + (m.e === r.e ? path.length : r.e === 5 ? 1 : 1)); }); if (r.heal) this.hp = Math.min(this.maxhp, this.hp + r.heal); if (r.dmg) this.foe.hp = Math.max(0, this.foe.hp - r.dmg);
    r.star = path.length >= 5 ? last : -1; path.forEach(k => this.board[k] = null); if (r.star >= 0) this.board[r.star] = { e: 0, star: 1, fresh: 1 }; this.fall(); return r;
  }
  fall() { for (let x = 0; x < BW; x++) { let y = BH - 1; for (let j = BH - 1; j >= 0; j--) { const t = this.board[j * BW + x]; if (t) { if (j !== y) { t.from = (t.from || 0) + j - y; this.board[y * BW + x] = t; this.board[j * BW + x] = null; } y--; } } for (let n = 1; y >= 0; y--, n++) { const t = this.tile(); t.from = -(y + n + .5); this.board[y * BW + x] = t; } } this.ensure(); }
  skill(i) { const m = this.team[i]; if (m.ch < CHARGE) return null; m.ch = 0; const e = m.e, o = { e, i }; if (e === 0) { o.heal = Math.round(this.maxhp * .34); this.hp = Math.min(this.maxhp, this.hp + o.heal); } else if (e === 1) o.dmg = Math.round(m.atk * 3.1 * typeMult(1, this.foe.e)); else if (e === 2) { const c = [...this.board.keys()].filter(k => !this.board[k].star && this.board[k].e !== 5); for (let j = 0; j < 7 && c.length; j++) { const k = c.splice(Math.floor(this.rnd() * c.length), 1)[0]; this.board[k] = { e: 5, fresh: 1 }; } this.board.forEach(t => t.mud = 0); } else if (e === 3) this.foe.cd += 2; else if (e === 4) this.wall = true; else { o.heal = Math.round(this.maxhp * .4); this.hp = Math.min(this.maxhp, this.hp + o.heal); o.dmg = Math.round(m.atk * 4); } if (o.dmg) this.foe.hp = Math.max(0, this.foe.hp - o.dmg); return o; }
  jam() { const h = Math.round(this.maxhp * .5); this.hp = Math.min(this.maxhp, this.hp + h); return h; }
  plan() { const f = this.foe, s = this.cfg.kind === 'wild' ? ['hit'] : this.boss ? ['hit', 'mud', 'big', 'hit', 'mud', 'big'] : ['hit', 'mud', 'hit']; return s[f.step % s.length]; }
  foeTurn() { // called after every chain; returns null or what happened
    const f = this.foe; this.turn++; f.cd--; if (f.cd > 0) return null; const p = this.plan(); f.step++; f.cd = f.cdMax; const o = { p };
    if (p === 'mud') { const n = this.boss ? 5 : 3, c = [...this.board.keys()].filter(k => !this.board[k].mud); for (let j = 0; j < n; j++) { const k = c.splice(Math.floor(this.rnd() * c.length), 1)[0]; this.board[k].mud = 1; } this.ensure(); o.dmg = Math.round(f.atk * .5); } else o.dmg = Math.round(f.atk * (p === 'big' ? 1.9 : 1) * (.9 + this.rnd() * .2));
    if (this.wall) { o.dmg = 0; o.wall = 1; this.wall = false; } this.hp = Math.max(0, this.hp - o.dmg); if (DEX[f.id].fickle || f.id === NIGHTMARE) { f.e = (f.e + 1 + Math.floor(this.rnd() * 3)) % 5; o.fickle = 1; } return o;
  }
  next() { if (this.i < this.foes.length - 1) { this.i++; return true; } return false; }
  xp() { return this.cfg.foes.reduce((a, f) => a + 14 + f.lv * 8, 0) * ({ wild: 1, rival: 1.2, boss: 3, final: 3 }[this.cfg.kind]); }
}
