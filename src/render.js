'use strict';
// ---------- world renderer. Static blocks are baked into 16x16-block chunks; everything alive is drawn on top ----------
const TS = 48, CH = 16;                              // internal pixels per block, blocks per chunk
const Render = (() => {
  let cv, g, vw = 520, vh = 860, tilesX = 10.8, cssTile = 36, chunks = new Map(), tick = 0, lc, lg, limg, L, lw = 0, lh = 0, lightT = 0, cap = [], ringA = 0;
  const X = {};
  X.init = c => { cv = c; g = cv.getContext('2d', { alpha: false }); lc = mkCanvas(4, 4); lg = lc.getContext('2d'); };
  X.resize = (cssW, cssH) => {
    tilesX = clamp(cssW / 36, 10, 16); cssTile = cssW / tilesX; vw = Math.round(tilesX * TS); vh = Math.round(cssH / cssTile * TS); cv.width = vw; cv.height = vh; cv.style.width = cssW + 'px'; cv.style.height = cssH + 'px';
    lw = Math.ceil(vw / TS) + 14; lh = Math.ceil(vh / TS) + 14; lc.width = lw; lc.height = lh; limg = lg.createImageData(lw, lh); L = new Float32Array(lw * lh); lightT = 0;
  };
  X.reset = () => { chunks.clear(); cap = []; lightT = 0; };
  X.toWorld = (cx, cy) => [G.cam.x + (cx / cssTile) - tilesX / 2, G.cam.y + (cy / cssTile) - vh / TS / 2];
  X.toScreen = (x, y) => [(x - G.cam.x) * cssTile + cv.clientWidth / 2, (y - G.cam.y) * cssTile + cv.clientHeight / 2];
  X.dirty = (x, y) => { const w = G.w; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { let a = x + i; if (w.wrap) a = mod(a, w.w); const k = (a >> 4) + ',' + ((y + j) >> 4), c = chunks.get(k); if (c && c.bad !== true) (c.bad || (c.bad = [])).push((mod(y + j, 16) << 4) | (a & 15)); } lightT = 0; };
  X.view = () => ({ w: vw / TS, h: vh / TS });

  // ---- chunks ----
  function bake(c, cx, cy) {
    const w = G.w, q = c.g, part = c.bad !== true ? new Set(c.bad) : null; if (!part) q.clearRect(0, 0, 256, 256); c.bad = false; // after a dig only the 3x3 patch is repainted
    const open = (x, y) => { const t = w.get(x, y); return !SOLID[t] || (FANCY[t] && t !== T.pad); };
    for (let j = 0; j < CH; j++) for (let i = 0; i < CH; i++) {
      if (part) { if (!part.has(j << 4 | i)) continue; q.clearRect(i * 16, j * 16, 16, 16); }
      const x = cx * CH + i, y = cy * CH + j, k = w.ix(x, y); if (k < 0) continue; const t = w.t[k], b = w.bg[k], px = i * 16, py = j * 16, v = hash2(k, 3) * 3 | 0;
      if (b && (!SOLID[t] || FANCY[t])) {
        q.drawImage(A.wall[b][v], px, py); q.fillStyle = 'rgba(12,6,34,.34)';                         // soft contact shadow under and beside blocks
        if (!open(x, y - 1)) q.fillRect(px, py, 16, 4); if (!open(x - 1, y)) q.fillRect(px, py, 3, 16); if (!open(x + 1, y)) q.fillRect(px + 13, py, 3, 16);
      }
      if (!t || ANIM[t] && t !== T.torch && t !== T.bun && t !== T.vent) continue;
      q.drawImage(Away.pic(t, v, y), px, py);
      if (t === T.tough) continue;
      if (SOLID[t] && !FANCY[t]) {
        const u = open(x, y - 1), d = open(x, y + 1), l = open(x - 1, y), r = open(x + 1, y), n = TNAME[t];
        if (t === T.dirt && u && b === 0) { /* fresh dirt */ }
        q.fillStyle = 'rgba(28,14,48,.55)'; if (d) q.fillRect(px, py + 15, 16, 1); if (l) q.fillRect(px, py, 1, 16); if (r) q.fillRect(px + 15, py, 1, 16); if (u && n !== 'grass' && n !== 'snow') q.fillRect(px, py, 16, 1);
        q.fillStyle = 'rgba(255,250,225,.24)'; if (u) q.fillRect(px + 1, py + 1, 14, 1); if (l) q.fillRect(px + 1, py + 1, 1, 13);
        q.fillStyle = 'rgba(28,14,48,.2)'; if (d) q.fillRect(px, py + 12, 16, 3);
        const nip = (a, e) => { q.clearRect(px + a, py + e, 1, 1); if (b) { q.fillStyle = 'rgba(28,14,48,.8)'; q.fillRect(px + a, py + e, 1, 1); } }; if (u && l) nip(0, 0); if (u && r) nip(15, 0); if (d && l) nip(0, 15); if (d && r) nip(15, 15);
      }
    }
  }
  function chunk(cx, cy) {
    const w = G.w, kx = w.wrap ? mod(cx, w.w / CH) : cx; if (cy < 0 || cy * CH >= w.h || !w.wrap && (cx < 0 || cx * CH >= w.w)) return null; const k = kx + ',' + cy; let c = chunks.get(k);
    if (!c) { if (chunks.size > 26) { let o = null; for (const [a, b] of chunks) if (!o || b.t < o[1].t) o = [a, b]; chunks.delete(o[0]); c = o[1]; } else { const e = mkCanvas(256, 256); c = { c: e, g: e.getContext('2d') }; } c.bad = true; chunks.set(k, c); }
    if (c.bad) bake(c, kx, cy); c.t = tick; return c.c;
  }

  // ---- light: flood fill on a grid a bit bigger than the screen ----
  function light(x0, y0) {
    const w = G.w, d = w.dream, f = G.floor, amb = d ? (d.dark ? 0 : 1) : Away.amb(f) * (1 - .5 * night()), pg = d ? .4 : G.glowT > 0 ? 1.05 : G.s.gear.hat ? .85 : .5;
    for (let j = 0; j < lh; j++) for (let i = 0; i < lw; i++) { const k = w.ix(x0 + i, y0 + j), t = k < 0 ? T.tough : w.t[k]; let v = LIGHT[t]; if (k >= 0 && !w.bg[k] && !SOLID[t] || k < 0 && y0 + j < 0) v = Math.max(v, amb); L[j * lw + i] = v; }
    const src = (x, y, v) => { const i = Math.floor(x) - x0 - (w.wrap ? 0 : 0), j = Math.floor(y) - y0; if (i > 0 && j > 0 && i < lw && j < lh) L[j * lw + i] = Math.max(L[j * lw + i], v); };
    src(G.p.x, G.p.y, pg); if (d && d.dark) for (const q of G.fingers.values()) { src(q.x, q.y, 1.25); src(q.x + 1, q.y, 1); src(q.x - 1, q.y, 1); src(q.x, q.y - 1, 1); src(q.x, q.y + 1, 1); }
    if (G.fol && lead() && DEX[lead().id].e === 1) src(G.fol.x, G.fol.y, .8); for (const b of G.bombs || []) src(b.x, b.y, .8);
    const sp = !d && w.spots[f]; if (sp && sp.lost) { for (const q of Away.lost(f, 1)) if (q.lit !== 0) src(G.p.x + dX(q.x + .5, G.p.x), q.y, q.lit ? 1.2 : .7); } else if (sp && !G.s.f[f].a) src(G.p.x + dX(sp.shard.x + .5, G.p.x), sp.shard.y, .8);
    const fall = (k, t) => SOLID[t] ? .24 : t === T.water ? .1 : .075;
    for (let pass = 0; pass < 2; pass++) {
      for (let j = 1; j < lh; j++) for (let i = 1; i < lw; i++) { const k = j * lw + i, m = Math.max(L[k - 1], L[k - lw]) - F(x0 + i, y0 + j); if (m > L[k]) L[k] = m; }
      for (let j = lh - 2; j >= 0; j--) for (let i = lw - 2; i >= 0; i--) { const k = j * lw + i, m = Math.max(L[k + 1], L[k + lw]) - F(x0 + i, y0 + j); if (m > L[k]) L[k] = m; }
    }
    function F(x, y) { return fall(0, w.get(x, y)); }
    const D = limg.data, floor = d && d.dark ? .0 : .14; for (let k = 0; k < L.length; k++) { const v = Math.max(floor, Math.min(1, L[k])), q = k * 4; D[q] = 16; D[q + 1] = 9; D[q + 2] = 44; D[q + 3] = 255 * Math.pow(1 - v, 1.25) * .97; }
    lg.putImageData(limg, 0, 0);
  }

  // ---- backdrop ----
  function backdrop() {
    const w = G.w, cy = G.cam.y, cx = G.cam.x;
    if (w.dream) {
      const q = g.createLinearGradient(0, 0, 0, vh); q.addColorStop(0, '#3a2470'); q.addColorStop(1, '#8a4a9c'); g.fillStyle = q; g.fillRect(0, 0, vw, vh);
      g.globalAlpha = .8; const o = mod(-cx * 6 - G.t * 5, 768); for (let i = -1; i < 2; i++) g.drawImage(A.bg[8].far, o + i * 768, mod(-cy * 4, 480) - 480, 768, 480), g.drawImage(A.bg[8].far, o + i * 768, mod(-cy * 4, 480), 768, 480), g.drawImage(A.bg[8].far, o + i * 768, mod(-cy * 4, 480) + 480, 768, 480); g.globalAlpha = 1;
      for (let i = 0; i < 6; i++) { const r = 60 + i * 23, x = mod(i * 211 - cx * (8 + i * 2), vw + 300) - 150, y = mod(i * 317 - cy * (8 + i * 2) + Math.sin(G.t * .4 + i) * 20, vh + 300) - 150; g.fillStyle = `rgba(255,200,240,${.05 + i * .008})`; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } return;
    }
    const fy = (cy - TOP) / FH, f = clamp(FLOORS - 1 - Math.floor(fy), 0, 8), n = night(), sky = Away.sky(f), q = g.createLinearGradient(0, 0, 0, vh);
    const fr = clamp((cy - floorTop(f)) / FH, 0, 1), a = mix(sky[0], sky[1], clamp(fr - .35, 0, 1)), b = mix(sky[0], sky[1], clamp(fr + .5, 0, 1)); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 0, vw, vh);
    if (n > 0 && th(f) !== 3 && th(f) !== 8) { g.fillStyle = `rgba(20,14,60,${n * .66})`; g.fillRect(0, 0, vw, vh); g.globalAlpha = n * .9; for (let i = -1; i < 2; i++) g.drawImage(A.bg[8].far, mod(-cx * 3, 768) + i * 768, 0, 768, 480); g.globalAlpha = 1; }
    if (f === 8 && Away.awake()) { if (!Away.on) Away.horizon(g, vw, vh, n); bigEyes(); }
    const B = A.bg[th(f)]; [[B.far, .22], [B.near, .42]].forEach(([im, k], i) => { const y = Math.round(vh - 480 + (floorTop(f) + FH - 12 - cy) * TS * k * .5 - (i ? 40 : 90) + (i ? 90 : 0)), x = Math.round(mod(-cx * TS * k, 768)); g.globalAlpha = (1 - n * .45) * Away.ink(f); for (let j = -1; j < 2; j++) if (x + j * 768 < vw) { g.drawImage(im, x + j * 768, y, 768, 480); if (y + 480 < vh) g.drawImage(im, 0, 159, 256, 1, x + j * 768, y + 479, 768, vh - y - 478); if (y > 0 && [1, 3, 4, 5, 11].includes(th(f))) g.drawImage(im, 0, 0, 256, 1, x + j * 768, 0, 768, y + 1); } g.globalAlpha = 1; });
    if (G.thump > 0) { g.fillStyle = `rgba(255,90,50,${G.thump * .16})`; g.fillRect(0, 0, vw, vh); }
  }
  function bigEyes() { const lk = G.look && G.t - (G.lookT || 0) < 4 ? G.look : G.p, bl = mod(G.t, 6.5) < .18; for (const s of [-1, 1]) { const x = vw / 2 + s * 130, y = 170; g.fillStyle = '#fff2d8'; if (bl) { g.fillRect(x - 70, y - 4, 140, 10); continue; } g.fillRect(x - 70, y - 60, 140, 120); g.fillRect(x - 54, y - 74, 108, 148); g.fillStyle = '#241a3c'; const dx = clamp((lk.x - G.cam.x) * 10, -30, 30), dy = clamp((lk.y - G.cam.y) * 8, -24, 24); g.fillRect(x - 32 + dx, y - 32 + dy, 64, 64); g.fillStyle = '#fff'; g.fillRect(x - 24 + dx, y - 24 + dy, 18, 18); } }

  // ---- things ----
  const sx = x => Math.round((G.w.wrap ? wrapD(x - G.cam.x) : x - G.cam.x) * TS + vw / 2 + X.ox), sy = y => Math.round((y - G.cam.y) * TS + vh / 2 + X.oy);
  function sprite(im, x, y, k, o = {}) { const w = im.width * k, h = im.height * k; g.save(); g.translate(sx(x), sy(y)); if (o.rot) g.rotate(o.rot); g.scale((o.flip ? -1 : 1) * (o.sx || 1), o.sy || 1); if (o.al !== undefined) g.globalAlpha = o.al; g.drawImage(im, -w / 2, o.mid ? -h / 2 : -h, w, h); g.restore(); }
  function glow(c, x, y, r, a = 1) { g.globalAlpha = a; g.drawImage(A.glow[c], sx(x) - r, sy(y) - r, r * 2, r * 2); g.globalAlpha = 1; }
  function anim(t, x, y, X0, Y0, w, k) {
    const s = G.t;
    if (t === T.lava) { const top = w.get(x, y - 1) !== T.lava, o = top ? 8 + Math.sin(s * 2 + x) * 3 : 0; g.fillStyle = '#e8482a'; g.fillRect(X0, Y0 + o, TS, TS - o); g.fillStyle = '#ff8a3c'; g.fillRect(X0, Y0 + o, TS, top ? 9 : 0); g.fillStyle = '#ffd06b'; if (top) g.fillRect(X0, Y0 + o, TS, 3); const h = hash2(x, y); g.fillStyle = 'rgba(255,190,90,.5)'; g.fillRect(X0 + h * 30, Y0 + 12 + mod(h * 40 - s * 8, 30), 12, 4); }
    else if (t === T.torch) { const h = 12 + Math.sin(s * 11 + x * 3) * 4; g.fillStyle = '#ff9d3c'; g.fillRect(X0 + 17, Y0 + 16 - h * .7, 14, h * .7 + 3); g.fillStyle = '#ffe07a'; g.fillRect(X0 + 21, Y0 + 14 - h * .5, 6, h * .5 + 3); }
    else if (t === T.kelp) { const o = Math.round(Math.sin(s * 1.4 + y * .6 + x) * 4); g.drawImage(A.tile[t][0], X0 + o, Y0, TS, TS); }
    else if (t === T.vent) { g.fillStyle = 'rgba(220,250,255,.8)'; for (let i = 0; i < 4; i++) { const u = mod(s * .7 + i * .27, 1); g.fillRect(X0 + 20 + Math.sin(u * 9 + i) * 9, Y0 + 30 - u * 110, 5 + i % 2 * 3, 5 + i % 2 * 3); } }
    else if (t === T.wind) { g.fillStyle = 'rgba(210,190,255,.16)'; g.fillRect(X0, Y0, TS, TS); g.fillStyle = 'rgba(255,255,255,.55)'; const h = hash2(x, y, 4); g.fillRect(X0 + h * 40, Y0 + mod(h * 90 - s * 130, TS), 3, 16); }
    else if (t === T.door) {
      const X1 = X0 - 12, Y1 = Y0 - TS - 4, done = !w.dream && G.s.f[G.floor].c; g.fillStyle = '#2a1c50'; g.fillRect(X1 - 4, Y1 - 4, TS + 32, TS * 2 + 8); g.fillStyle = '#ffd166'; g.fillRect(X1, Y1, TS + 24, TS * 2 + 4); g.fillStyle = '#c98a3c'; g.fillRect(X1, Y1 + TS * 2 - 2, TS + 24, 6);
      const q = g.createLinearGradient(0, Y1, 0, Y1 + 100); q.addColorStop(0, done ? '#7fd8c0' : '#b58cff'); q.addColorStop(1, done ? '#e8fff4' : '#ff9fd0'); g.fillStyle = q; g.fillRect(X1 + 8, Y1 + 8, TS + 8, TS * 2 - 10); g.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 5; i++) { const u = mod(s * .3 + i * .21, 1); g.fillRect(X1 + 14 + hash2(i, 2) * 40, Y1 + 86 - u * 74, 4, 4); } g.fillStyle = '#fff2d8'; g.fillRect(X1 + 26, Y1 - 12, 20, 14); g.fillRect(X1 + 20, Y1 - 8, 32, 8);
    }
    else if (t === T.ghost) { const on = w.live[k] > 0, a = on ? clamp(w.live[k] / 1.2, .35, 1) : .16 + Math.sin(s * 3 + x) * .05; g.fillStyle = `rgba(255,209,102,${a})`; g.fillRect(X0 + 2, Y0 + 2, TS - 4, TS - 4); g.strokeStyle = on ? '#fff2d8' : 'rgba(255,242,216,.5)'; g.lineWidth = 3; g.setLineDash(on ? [] : [7, 7]); g.strokeRect(X0 + 3.5, Y0 + 3.5, TS - 7, TS - 7); g.setLineDash([]); g.strokeStyle = on ? '#c98a3c' : 'rgba(255,242,216,.35)'; for (const r of [6, 12]) { g.beginPath(); g.arc(X0 + 24, Y0 + 26, r, Math.PI, TAU + .6); g.stroke(); } }
    else if (t === T.beatA || t === T.beatB) { const on = w.solid(x, y), c = t === T.beatA ? ['#ff7a90', '#ffd0d8'] : ['#5fb8ff', '#d0ecff'], left = 1 - mod(w.beat, 1), blink = on && left < .25 && Math.floor(G.t * 14) % 2; if (on) { g.fillStyle = blink ? c[1] : c[0]; g.fillRect(X0, Y0, TS, TS); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(X0, Y0, TS, 5); g.fillStyle = 'rgba(20,10,50,.3)'; g.fillRect(X0, Y0 + 42, TS, 6); g.fillStyle = c[1]; g.fillRect(X0 + 10, Y0 + 20, (TS - 20) * left, 8); } else { g.strokeStyle = c[0]; g.globalAlpha = .55; g.lineWidth = 3; g.setLineDash([6, 6]); g.strokeRect(X0 + 3, Y0 + 3, TS - 6, TS - 6); g.setLineDash([]); g.globalAlpha = 1; } }
    else if (t === T.crumble) { const v = w.live[k] || 0; if (v >= 0) { const o = v > 0 ? Math.round(Math.sin(s * 60) * 3) : 0; g.fillStyle = '#b9a6e8'; g.fillRect(X0 + o, Y0, TS, TS * .6); g.fillStyle = '#e0d6ff'; g.fillRect(X0 + o, Y0, TS, 5); g.fillStyle = '#6a58b4'; g.fillRect(X0 + o + 12, Y0 + 6, 4, 16); g.fillRect(X0 + o + 30, Y0 + 10, 4, 16); } }
    else if (t === T.goal) { const y1 = Y0 + 24 + Math.sin(s * 2.4) * 6; g.drawImage(A.shard, X0 + 6, y1 - 24, 38, 44); }
    else if (t === T.bun) g.drawImage(A.tile[t][0], X0, Y0, TS, TS);
  }
  function pip() {
    const p = G.p, P = A.pip; let fr = P[p.pose] || P.idle, i = 0; if (p.pose === 'run') { G.runT = (G.runT || 0) + Math.abs(p.vx) * .028; i = Math.floor(G.runT * 6) % 6; } else if (p.pose === 'idle') i = mod(G.t, 4.2) < .14 ? 2 : Math.floor(G.t * 1.6) % 2; else if (fr.length > 1) i = Math.floor(G.t * (Math.abs(p.vy) + Math.abs(p.vx) > .5 ? 7 : 1.2)) % fr.length;
    if (p.hurtT > 0 && G.mode === 'play' && Math.floor(G.t * 16) % 2) return; const q = p.sq || 0, k = 2.05, f = p.face < 0, X0 = sx(p.x), up = p.g < 0, Y0 = sy(p.y + (up ? -p.hh : p.hh)) + (up ? 0 : 1);
    // nightcap tail: a little rope that lags behind
    const hx = X0 - p.face * 9, hy = Y0 + (up ? 1 : -1) * 44; if (cap.length !== 5 || Math.hypot(cap[0].x - hx - 0, cap[0].y - hy) > 300) cap = Array.from({ length: 5 }, (_, j) => ({ x: hx - p.face * j * 6, y: hy, px: hx, py: hy }));
    const cdx = (G.cam.x - (X.lx ?? G.cam.x)) * TS, cdy = (G.cam.y - (X.ly ?? G.cam.y)) * TS; cap[0].x = hx; cap[0].y = hy; for (let j = 1; j < 5; j++) { const c = cap[j]; c.x -= cdx; c.y -= cdy; c.px -= cdx; c.py -= cdy; const vx = (c.x - c.px) * .86, vy = (c.y - c.py) * .86; c.px = c.x; c.py = c.y; c.x += vx - p.face * .15; c.y += vy + (p.wet ? -.1 : .7 * p.g) + (p.gliding || p.flying ? -1 : 0); } for (let it = 0; it < 3; it++) for (let j = 1; j < 5; j++) { const a = cap[j - 1], b = cap[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, m = (d - 6) / d; b.x -= dx * m; b.y -= dy * m; }
    if (p.gliding || p.flying) { const w = G.p.ab.wings || G.p.ab.bigwings, fl = p.flying ? Math.sin(G.t * 22) * 12 : Math.sin(G.t * 5) * 2; if (w) for (const s of [-1, 1]) { g.fillStyle = '#fff'; g.save(); g.translate(X0 + s * 8, Y0 - 24); g.rotate(s * (-.3 + fl * .04)); g.fillRect(s > 0 ? 0 : -34, -10, 34, 13); g.fillRect(s > 0 ? 6 : -30, 2, 24, 8); g.fillStyle = '#d3c9f0'; g.fillRect(s > 0 ? 0 : -34, 0, 34, 3); g.restore(); } else { g.fillStyle = '#ff7a66'; g.fillRect(X0 - 34, Y0 - 66 + fl, 68, 9); g.fillRect(X0 - 26, Y0 - 73 + fl, 52, 8); g.fillStyle = '#ffb3a0'; g.fillRect(X0 - 26, Y0 - 73 + fl, 52, 3); g.fillStyle = '#fff2d8'; g.fillRect(X0 - 34, Y0 - 58 + fl, 68, 4); g.fillRect(X0 - 18, Y0 - 56, 2, 16); g.fillRect(X0 + 16, Y0 - 56, 2, 16); } }
    g.save(); g.translate(X0, Y0); if (p.stomp) g.rotate(G.t * 20); g.scale((f ? -1 : 1) * (1 + q * .8), (up ? -1 : 1) * (1 - q)); const im = fr[i % fr.length]; g.drawImage(im, -12 * k, -25 * k, 24 * k, 26 * k); if (p.gear.helmet && p.head && G.s.hide.helmet) { g.fillStyle = 'rgba(200,245,255,.35)'; g.beginPath(); g.arc(0, -32, 24, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2; g.stroke(); } g.restore();
    if (!(p.gliding && !G.p.ab.wings)) { for (let j = 1; j < 5; j++) { const c = cap[j], r = 10 - j * 1.6; g.fillStyle = '#241a3c'; g.fillRect(c.x - r / 2 - 1.5, c.y - r / 2 - 1.5, r + 3, r + 3); } for (let j = 1; j < 5; j++) { const c = cap[j], r = 10 - j * 1.6; g.fillStyle = '#ff7a66'; g.fillRect(c.x - r / 2, c.y - r / 2, r, r); } const e = cap[4]; g.fillStyle = '#241a3c'; g.fillRect(e.x - 6, e.y - 6, 12, 12); g.fillStyle = '#fff'; g.fillRect(e.x - 4.5, e.y - 4.5, 9, 9); }
  }
  const lookAt = (x, y) => { const q = G.look && (G.fingers.size || G.t - (G.lookT || -9) < 1.5) ? G.look : G.p; return [clamp(dX(q.x, x) / 2.5, -1, 1), clamp((q.y - y) / 2.5, -1, 1)]; };

  X.draw = alpha => {
    tick++; const w = G.w, p = G.p; if (G.fingers.size) G.lookT = G.t; g.imageSmoothingEnabled = false;
    const sh = G.cam.shake; X.ox = sh ? (Math.random() - .5) * sh * 26 : 0; X.oy = sh ? (Math.random() - .5) * sh * 26 : 0;
    backdrop();
    const x0 = Math.floor(G.cam.x - vw / TS / 2) - 1, x1 = Math.ceil(G.cam.x + vw / TS / 2) + 1, y0 = Math.floor(G.cam.y - vh / TS / 2) - 1, y1 = Math.ceil(G.cam.y + vh / TS / 2) + 1, scX = x => Math.round((x - G.cam.x) * TS + vw / 2 + X.ox);
    for (let cy = Math.floor(y0 / CH); cy <= Math.floor(y1 / CH); cy++) for (let cx = Math.floor(x0 / CH); cx <= Math.floor(x1 / CH); cx++) { const c = chunk(cx, cy); if (c) g.drawImage(c, scX(cx * CH), sy(cy * CH), CH * TS, CH * TS); }
    const water = [], glows = [], buds = [];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const k = w.ix(x, y); if (k < 0) continue; const t = w.t[k]; if (ANIM[t] && t !== T.water) anim(t, x, y, scX(x), sy(y), w, k); if (WET[t]) water.push(x, y, !WET[w.get(x, y - 1)] && !SOLID[w.get(x, y - 1)] ? 1 : 0); if (LIGHT[t] && t !== T.goal && t !== T.door) glows.push(x + .5, y + .5, t); }
    const d = w.dream, f = G.floor;
    if (!d) {
      const s = G.s, sp = w.spots[f], fs = s.f[f];
      if (sp) {
        const n = sp.npc; sprite(A.npc[f], n.x, n.y + 1.02, 2.1, { sy: 1 + Math.sin(G.t * 1.7) * .02, flip: dX(p.x, n.x) < 0 }); if (!fs.b) bubble(n.x, n.y - .55, fs.met && has(NPC[f].want[0], NPC[f].want[1]) ? '!' : fs.met ? '...' : '?'); else { const q = favOf(f); if (q) bubble(n.x, n.y - .55, !fs.fq ? '?' : favHave(f, q) >= q.n ? '!' : '...'); }
        if (!fs.st) { sprite(A.statue, sp.statue.x + .5, sp.statue.y + 1.02, 2.6); glows.push(sp.statue.x + .5, sp.statue.y - .2, 'gold'); }
        if (sp.lost) { for (const q of Away.lost(f, 1)) { sprite(q.im, q.x + .5, q.y + 1 - q.up, 2.3, { flip: q.flip }); if (q.lit !== 0) glows.push(q.x + .5, q.y + .4, q.lit ? 'warm' : 'gold'); } } else if (!fs.a) { sprite(A.shard, sp.shard.x + .5, sp.shard.y + .95 + Math.sin(G.t * 2) * .12, 2.6); glows.push(sp.shard.x + .5, sp.shard.y + .4, 'cool'); }
        if (!fs.boss) { const id = FLOOR[f].boss, awake = shardCount(f) >= 3, gx = sp.gate.x + 1, gy = sp.gate.y + 1.05; drawBlink(g, id, sx(gx), sy(gy), 3.5, { shut: !awake, look: lookAt(gx, gy), sy: 1 + Math.sin(G.t * 1.3) * .02, mood: 'grump' }); if (!awake) { g.fillStyle = '#fff2d8'; g.font = '20px Jersey 15'; for (let i = 0; i < 3; i++) { const u = mod(G.t * .4 + i / 3, 1); g.globalAlpha = 1 - u; g.fillText('z', sx(gx + 1 + u * .8), sy(gy - 1 + u * 1.6 + .6)); } g.globalAlpha = 1; } }
        if (RIVAL[f] && !fs.wink) { const r = interactables().find(o => o.k === 'wink'); if (r) { sprite(A.wink, r.x, r.y + .52, 2.05, { flip: dX(p.x, r.x) < 0 }); bubble(r.x, r.y - 1, '!'); } }
        if (th(f) === 7) { for (let c = 0; c < 4; c++) { const x = G.trainX - c * 2.4, y = sp.train, X1 = sx(x), Y1 = sy(y); g.fillStyle = '#241a3c'; g.fillRect(X1 - 56, Y1 - 2, 112, 42); g.fillStyle = c ? ['#5fb8ff', '#ffd166', '#7fe0b0'][c - 1] : '#ff7a66'; g.fillRect(X1 - 53, Y1 + 1, 106, 32); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(X1 - 53, Y1 + 1, 106, 5); g.fillStyle = '#fff2d8'; for (let i = -1; i < 2; i++) g.fillRect(X1 + i * 32 - 9, Y1 + 12, 18, 12); g.fillStyle = '#241a3c'; for (const o of [-34, 22]) g.fillRect(X1 + o, Y1 + 33, 14, 12); if (!c) { g.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { const u = mod(G.t * .8 + i / 4, 1); g.globalAlpha = .7 * (1 - u); const r = 8 + u * 20; g.fillRect(X1 + 30 - u * 70 - r / 2, Y1 - 12 - u * 50, r, r); } g.globalAlpha = 1; } } }
      }
      for (const b of G.bombs) { const u = Math.sin(G.t * 30) * .08; sprite(A.icon.bun, b.x, b.y + .5, 3, { sx: 1 + u, sy: 1 - u }); if (Math.random() < .4) burst(b.x, b.y - .5, '#ffd06b', 1, 3, { life: .3 }); }
      for (const b of G.wild) { const lk = lookAt(b.x, b.y), bl = mod(b.t, 3.1) < .13; if (b.hid) { const op = mod(b.t, 7); if (op < 2.6) { const X0 = sx(b.x), Y0 = sy(b.y), h = op < .15 || op > 2.45 || Math.abs(op - 1.2) < .07 ? 3 : 12; for (const s of [-1, 1]) { g.fillStyle = '#241a3c'; g.fillRect(X0 + s * 10 - 7, Y0 - h / 2 - 2, 14, h + 4); g.fillStyle = '#fff'; g.fillRect(X0 + s * 10 - 5, Y0 - h / 2, 10, h); if (h > 5) { g.fillStyle = '#1b1336'; g.fillRect(X0 + s * 10 - 3 + lk[0] * 2, Y0 - 3 + lk[1] * 2, 6, 6); } } } continue; } const sq = b.vy < -1 ? .1 : 0; drawBlink(g, b.id, sx(b.x), sy(b.y + b.hh), 2.1, { flip: b.face < 0, look: lk, shut: bl, gold: b.gold, edge: isNew(b.id, b.gold), sx: 1 - sq, sy: 1 + sq + Math.sin(b.t * 3) * .02 }); if (b.gold) glows.push(b.x, b.y, 'gold'); }
      if (lead() && G.fol) { const o = G.fol, b = lead(), h = o.mv ? Math.abs(Math.sin(G.t * 11)) * .22 : 0, pop = G.powerPop > 0 ? 1.25 : 1; drawBlink(g, b.id, sx(o.x), sy(o.y + p.hh - h), DEX[b.id].s[0] > 22 ? 1.7 : 2, { flip: o.face < 0, gold: b.gold, look: lookAt(o.x, o.y), shut: mod(G.t, 3.7) < .12, sx: pop * (1 + (h ? 0 : Math.sin(G.t * 3) * .015)), sy: pop * (1 + h * .3) }); }
    }
    for (const m of G.mobs) {
      if (m.k === 'shark') {
        const im = A.mob.shark[Math.floor(m.t * 5) % 2], lk = lookAt(m.x, m.y); g.save(); g.translate(sx(m.x), sy(m.y)); g.rotate(m.rot || 0); if (m.held) { g.translate((Math.random() - .5) * 5, 0); g.scale(1.15, 1.15); } g.scale(m.face, 1); g.scale(1.22, 1.22); g.drawImage(im, -36, -21, 71, 42);
        g.fillStyle = '#fff'; g.fillRect(12, -6, 8, m.fl ? 10 : 8); g.fillStyle = '#16263f'; g.fillRect(14 + lk[0] * 2 * m.face, -4 + lk[1] * 2, 4, 4); g.restore(); continue;
      }
      const X0 = sx(m.x), Y0 = sy(m.y), im = Away.mob(m.k), q = (m.sq = approach(m.sq || 0, 0, .012)); g.save(); g.translate(X0, Y0); g.rotate(m.rot || 0); if (m.held) g.translate((Math.random() - .5) * 5, 0); g.scale(1 + q + (m.held ? .15 : 0), 1 - q + (m.k === 'blob' ? Math.sin(m.t * 5) * .05 : 0)); if (m.k === 'flit') { const a = Math.sin(m.t * 24) * .7; for (const s of [-1, 1]) { g.save(); g.scale(s, 1); g.translate(8, -4); g.rotate(-a); g.drawImage(A.mob.wing, 0, -8, 24, 19); g.restore(); } } g.drawImage(im, -im.width * 1.1, -im.height * 1.1 - 2, im.width * 2.2, im.height * 2.2); const lk = lookAt(m.x, m.y); for (const s of [-1, 1]) { g.fillStyle = '#fff'; g.fillRect(s * 8 - 4 + lk[0] * 2, -6, 8, m.fl ? 10 : 8); g.fillStyle = '#ff4f8b'; g.fillRect(s * 8 - 2 + lk[0] * 4, -4 + lk[1] * 2, 4, 4); } g.restore(); }
    pip();
    for (const l of G.loose) { const im = A.icon[l.k]; if (im) g.drawImage(im, sx(l.x) - 14, sy(l.y) - 14, 28, 28); }
    for (const q of G.parts) { const s = q.s * 2 * (1 - q.t / q.life * .6); g.fillStyle = q.c; g.fillRect(sx(q.x) - s / 2, sy(q.y) - s / 2, s, s); }
    // water over everything in it
    if (water.length) { const wv = G.t * 2.2; g.fillStyle = 'rgba(46,130,214,.42)'; for (let i = 0; i < water.length; i += 3) if (!water[i + 2]) g.fillRect(scX(water[i]), sy(water[i + 1]), TS, TS); for (let i = 0; i < water.length; i += 3) if (water[i + 2]) { const X0 = scX(water[i]), Y0 = sy(water[i + 1]); for (let k = 0; k < 4; k++) { const o = Math.round(5 + Math.sin(wv + water[i] * 1.6 + k * .5) * 3); g.fillStyle = 'rgba(46,130,214,.42)'; g.fillRect(X0 + k * 12, Y0 + o, 12, TS - o); g.fillStyle = 'rgba(230,250,255,.75)'; g.fillRect(X0 + k * 12, Y0 + o, 12, 3); } } }
    if (d && d.rise && G.ink < 1e8) { const Y0 = sy(G.ink); if (Y0 < vh + 40) { g.fillStyle = '#1d1038'; for (let x = 0; x < vw; x += 16) { const o = Math.sin(G.t * 2.5 + x * .03) * 8 + Math.sin(G.t * 1.3 + x * .011) * 8; g.fillRect(x, Y0 + o, 16, vh - Y0 + 30); } g.fillStyle = '#c26bff'; for (let x = 0; x < vw; x += 16) { const o = Math.sin(G.t * 2.5 + x * .03) * 8 + Math.sin(G.t * 1.3 + x * .011) * 8; g.fillRect(x, Y0 + o, 16, 5); } for (let i = 0; i < 3; i++) { const x = mod(i * 190 + G.t * 14, vw), y = Y0 + 46 + i * 20; if (mod(G.t + i, 3) > .15) { g.fillStyle = '#fff'; g.fillRect(x, y, 12, 14); g.fillRect(x + 20, y, 12, 14); g.fillStyle = '#ff4f8b'; g.fillRect(x + 4, y + 2, 6, 6); g.fillRect(x + 24, y + 2, 6, 6); } } } }
    // light
    if (d && d.dark || !d) { const lx = Math.floor(G.cam.x) - (lw >> 1), ly = Math.floor(G.cam.y) - (lh >> 1); if (--lightT < 0 || lx !== X.lgx || ly !== X.lgy) { light(lx, ly); X.lgx = lx; X.lgy = ly; lightT = 4; } g.imageSmoothingEnabled = true; g.drawImage(lc, scX(lx), sy(ly), lw * TS, lh * TS); g.imageSmoothingEnabled = false; }
    g.globalCompositeOperation = 'lighter'; const fl = 1 + Math.sin(G.t * 9) * .05; for (let i = 0; i < glows.length && i < 150; i += 3) { const t = glows[i + 2]; if (typeof t === 'string') glow(t, glows[i], glows[i + 1], 70, .9); else if (t === T.lava) { if (w.get(Math.floor(glows[i]), Math.floor(glows[i + 1]) - 1) !== T.lava && Math.floor(glows[i]) % 2 === 0) glow('red', glows[i], glows[i + 1], 86, .5); } else glow(t === T.torch ? 'warm' : t === T.crystal ? 'pink' : t === T.magma ? 'red' : 'gold', glows[i], glows[i + 1], (t === T.torch ? 110 : 56) * fl, t === T.torch ? .85 : .5); }
    if (d) for (const q of G.fingers.values()) glow('gold', q.x, q.y, 90, .5); g.globalCompositeOperation = 'source-over';
    if (G.breath) { g.fillStyle = 'rgba(255,255,255,.55)'; const s = sign(G.breath); for (let i = 0; i < 22; i++) { const h = hash2(i, 9), y = h * vh, x = mod(hash2(i, 5) * vw + s * G.t * (500 + h * 500), vw + 120) - 60, a = Math.abs(G.breath); g.globalAlpha = Math.min(.6, a * .5); g.fillRect(x, y, 50 + h * 50, 3); } g.globalAlpha = 1; }
    if (p.head && !p.ab.gills) { const a = 1 - p.air / p.airMax; if (a > .5) { g.fillStyle = `rgba(20,20,70,${(a - .5) * .9})`; g.fillRect(0, 0, vw, vh); } }
    if (G.frozen) { g.fillStyle = 'rgba(160,220,255,.16)'; g.fillRect(0, 0, vw, vh); }
    overlay(); X.lx = G.cam.x; X.ly = G.cam.y;
  };
  function bubble(x, y, t) { const X0 = sx(x), Y0 = sy(y) + Math.sin(G.t * 3) * 3; g.fillStyle = '#241a3c'; g.fillRect(X0 - 18, Y0 - 32, 36, 30); g.fillRect(X0 - 5, Y0 - 2, 10, 7); g.fillStyle = '#fff2d8'; g.fillRect(X0 - 15, Y0 - 29, 30, 24); g.fillRect(X0 - 3, Y0 - 5, 6, 7); g.fillStyle = '#c0385a'; g.font = '700 22px Jersey 15'; g.textAlign = 'center'; g.fillText(t, X0, Y0 - 10); }
  function text(t, x, y, c, s = 20) { g.font = `700 ${s}px "Jersey 15", sans-serif`; g.textAlign = 'center'; g.lineWidth = 6; g.lineJoin = 'round'; g.strokeStyle = '#241a3c'; g.strokeText(t, x, y); g.fillStyle = c; g.fillText(t, x, y); }
  function overlay() {
    const p = G.p;
    if (!G.w.dream) for (const q of G.fingers.values()) {
      if (q.mode === 'dig' && q.cell && inReach(q.cell.x, q.cell.y)) { const X0 = sx(q.cell.x + .5) - 24, Y0 = sy(q.cell.y), k = q.cell.p; g.strokeStyle = '#fff2d8'; g.lineWidth = 4; const o = 3 + Math.sin(G.t * 12) * 2; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const x = X0 + a * TS + (a ? o : -o), y = Y0 + b * TS + (b ? o : -o); g.beginPath(); g.moveTo(x + (a ? -12 : 12), y); g.lineTo(x, y); g.lineTo(x, y + (b ? -12 : 12)); g.stroke(); } g.fillStyle = 'rgba(20,10,40,.6)'; const n = Math.floor(k * 9); for (let i = 0; i < n; i++) { const a = hash2(i, 1) * 40, b = hash2(i, 2) * 40; g.fillRect(X0 + 4 + a, Y0 + 4 + b, 5 + hash2(i, 3) * 12, 3); g.fillRect(X0 + 4 + a, Y0 + 4 + b, 3, 5 + hash2(i, 4) * 12); } }
    }
    ringA = approach(ringA, G.rangeT > 0 ? 1 : 0, .1); if (ringA > 0) { g.strokeStyle = `rgba(255,242,216,${ringA * .5})`; g.lineWidth = 3; g.setLineDash([10, 10]); g.beginPath(); g.arc(sx(p.x), sy(p.y), reach() * TS, 0, TAU); g.stroke(); g.setLineDash([]); }
    // the thumbprint
    for (const q of G.fingers.values()) { g.strokeStyle = 'rgba(255,242,216,.35)'; g.lineWidth = 3; const X0 = sx(q.x), Y0 = sy(q.y); for (const r of [14, 24, 34]) { g.beginPath(); g.ellipse(X0, Y0, r * .8, r, 0, Math.PI * .9, Math.PI * 2.1); g.stroke(); } }
    for (const q of G.texts) { const u = q.t / 1.5; g.globalAlpha = u > .7 ? (1 - u) / .3 : 1; const x = clamp(sx(q.x), 90, vw - 90); text(q.txt, x, sy(q.y) - 18 - backOut(Math.min(1, u * 3)) * 22, q.c, q.big ? 27 : 20); } g.globalAlpha = 1;
    // meters round Pip
    if (p.air < p.airMax - .3) { const n = 5, k = p.air / p.airMax * n; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i - 2) * .42, x = sx(p.x) + Math.cos(a) * 54, y = sy(p.y) + Math.sin(a) * 58, r = i < k ? 8 : 4; g.fillStyle = i < k ? (p.air < 3 && Math.floor(G.t * 8) % 2 ? '#ff9fb0' : '#d8f6ff') : 'rgba(255,255,255,.4)'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } }
    if (p.ab.wings && !p.ab.bigwings && p.wing < .98) { g.fillStyle = '#241a3c'; g.fillRect(sx(p.x) - 26, sy(p.y) - 62, 52, 9); g.fillStyle = '#fff'; g.fillRect(sx(p.x) - 23, sy(p.y) - 59, 46 * Math.max(0, p.wing), 3); }
    if (G.goalAt && !G.w.dream) { const dx = dX(G.goalAt.x, p.x), dy = G.goalAt.y - p.y, X0 = sx(G.goalAt.x), Y0 = sy(G.goalAt.y), m = 34, t = 60, b = vh - 26; if (X0 < 10 || X0 > vw - 10 || Y0 < t || Y0 > b) { const a = Math.atan2(dy, dx), cxx = vw / 2, cyy = vh / 2, k = Math.min((vw / 2 - m) / Math.max(1e-3, Math.abs(Math.cos(a))), (dy < 0 ? cyy - t - 20 : b - cyy) / Math.max(1e-3, Math.abs(Math.sin(a)))), x = cxx + Math.cos(a) * k, y = cyy + Math.sin(a) * k; g.save(); g.translate(x, y); g.fillStyle = 'rgba(36,26,60,.85)'; g.beginPath(); g.arc(0, 0, 25, 0, TAU); g.fill(); if (G.goalAt.im) { const im = G.goalAt.im, q = 30 / Math.max(im.width, im.height); g.drawImage(im, -im.width * q / 2, -im.height * q / 2, im.width * q, im.height * q); } g.rotate(a); g.fillStyle = '#ffd166'; g.beginPath(); g.moveTo(37 + Math.sin(G.t * 5) * 3, 0); g.lineTo(26, -9); g.lineTo(26, 9); g.fill(); g.restore(); } else { const o = Math.sin(G.t * 5) * 5; g.fillStyle = '#241a3c'; g.beginPath(); g.moveTo(X0, Y0 - 42 + o); g.lineTo(X0 - 14, Y0 - 62 + o); g.lineTo(X0 + 14, Y0 - 62 + o); g.fill(); g.fillStyle = '#ffd166'; g.beginPath(); g.moveTo(X0, Y0 - 47 + o); g.lineTo(X0 - 9, Y0 - 59 + o); g.lineTo(X0 + 9, Y0 - 59 + o); g.fill(); } }
  }
  X.drawBigEyes = bigEyes;
  return X;
})();
