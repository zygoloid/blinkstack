'use strict';
// ---------- all art is drawn by code at start-up: 16px tiles, 40px critters ----------
const A = { tile: [], wall: [], icon: {}, blink: [], el: [], npc: [], pip: {}, mob: {} };

const painter = g => (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
function outline(cv, col, soft) {               // dark 1px outline round whatever has been drawn
  const g = cv.getContext('2d'), w = cv.width, h = cv.height, im = g.getImageData(0, 0, w, h), d = im.data, src = d.slice(), c = hex(col);
  const on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && src[(y * w + x) * 4 + 3] > 120;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) {
    const i = (y * w + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = soft || 255;
  }
  g.putImageData(im, 0, 0);
}
function ascii(rows, pal, scale = 1) {
  const c = mkCanvas(rows[0].length * scale, rows.length * scale), p = painter(c.getContext('2d'));
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (pal[ch]) p(x * scale, y * scale, scale, scale, pal[ch]); }));
  return c;
}

// ---- tiles ----
const TEX = (() => {
  const clump = (p, r, c, n, w = 3, h = 2) => { for (let i = 0; i < n; i++) p(r.int(0, 16 - w), r.int(0, 16 - h), r.int(1, w), r.int(1, h), c); };
  const base = (p, r, c, k = .13, n = 7) => { p(0, 0, 16, 16, c); clump(p, r, shade(c, -k), n, 4, 3); clump(p, r, shade(c, k), n, 3, 2); };
  const bricks = (p, c, m) => {
    p(0, 0, 16, 16, m);
    for (const [x, y, w] of [[0, 0, 7], [8, 0, 8], [0, 5, 3], [4, 5, 8], [13, 5, 3], [0, 10, 7], [8, 10, 8]]) { p(x, y, w, 4, c); p(x, y, w, 1, shade(c, .2)); p(x, y + 3, w, 1, shade(c, -.18)); }
  };
  const ore = (p, r, c, l) => { base(p, r, '#8d8796', .1); for (const [x, y] of [[2, 3], [9, 2], [5, 8], [11, 10], [2, 12]]) { p(x, y, 3, 2, shade(c, -.35)); p(x, y, 2, 2, c); p(x, y, 1, 1, l); } };
  const gems = (p, r, bg, c, l) => { base(p, r, bg, .1); for (const [x, y, h] of [[3, 3, 5], [9, 2, 6], [6, 8, 6], [12, 9, 4]]) { p(x, y, 3, h, c); p(x, y, 1, h, l); p(x + 1, y - 1, 1, 1, l); p(x + 2, y + 1, 1, h - 1, shade(c, -.3)); } };
  const leaf = (p, r, c) => { p(0, 0, 16, 16, shade(c, -.28)); for (let i = 0; i < 26; i++) { const x = r.int(0, 13), y = r.int(0, 14); p(x, y, 3, 2, r.pick([c, shade(c, .15), shade(c, -.12)])); p(x, y, 1, 1, shade(c, .35)); } };
  return {
    grass(p, r) { TEX.dirt(p, r); p(0, 0, 16, 4, '#69b84c'); p(0, 0, 16, 1, '#a5e06a'); for (let x = 0; x < 16; x++) { const h = r.int(3, 6); p(x, 3, 1, h - 2, r.pick(['#69b84c', '#57a344'])); if (r.chance(.3)) p(x, 1, 1, 1, '#c4f08a'); } },
    dirt(p, r) { base(p, r, '#a06b47', .16); clump(p, r, '#c99a6c', 3, 2, 1); },
    stone(p, r) { base(p, r, '#8d8796', .12); p(r.int(1, 6), 5, 6, 1, '#6d6779'); p(r.int(5, 9), 11, 5, 1, '#6d6779'); },
    log(p, r) { p(0, 0, 16, 16, '#7d5236'); for (const x of [1, 5, 9, 13]) { p(x, 0, 2, 16, '#93643f'); p(x + 2, r.int(0, 8), 1, 7, '#5f3b2a'); } p(4, r.int(2, 9), 3, 3, '#5f3b2a'); },
    leaves(p, r) { leaf(p, r, '#4e9d45'); }, redleaves(p, r) { leaf(p, r, '#dd7a3c'); },
    planks(p) { p(0, 0, 16, 16, '#c99558'); for (const y of [3, 7, 11, 15]) p(0, y, 16, 1, '#8f6238'); for (const y of [0, 4, 8, 12]) p(0, y, 16, 1, '#e0b277'); p(5, 0, 1, 3, '#8f6238'); p(11, 4, 1, 3, '#8f6238'); p(3, 8, 1, 3, '#8f6238'); p(9, 12, 1, 3, '#8f6238'); },
    sand(p, r) { base(p, r, '#ecd59a', .1, 9); },
    coal(p, r) { ore(p, r, '#3a3446', '#7a7290'); }, copper(p, r) { ore(p, r, '#ee8a4a', '#ffd09a'); },
    crystal(p, r) { gems(p, r, '#7b7490', '#d07bff', '#f8dcff'); }, star(p, r) { gems(p, r, '#4e4a7a', '#ffd84f', '#fffbd0'); },
    tough(p) { p(0, 0, 16, 16, '#4a4163'); for (const [x, y] of [[0, 0], [8, 0], [0, 8], [8, 8]]) { p(x, y, 7, 7, '#5b5179'); p(x, y, 7, 1, '#746995'); p(x, y, 1, 7, '#6a5f8a'); p(x + 3, y + 3, 1, 1, '#4a4163'); } },
    cracked(p, r) { TEX.tough(p, r); for (const [x, y, w, h] of [[7, 0, 2, 5], [4, 4, 4, 2], [8, 5, 5, 2], [3, 6, 2, 5], [12, 7, 2, 6], [7, 8, 2, 8], [9, 12, 4, 2]]) { p(x, y, w, h, '#241c3a'); p(x, y, 1, 1, '#ffb35c'); } },
    ladder(p) { for (const x of [2, 12]) { p(x, 0, 2, 16, '#b57f46'); p(x, 0, 1, 16, '#e0ae6e'); } for (const y of [2, 7, 12]) { p(2, y, 12, 2, '#c99558'); p(2, y + 1, 12, 1, '#8f6238'); } },
    vine(p) { p(7, 0, 2, 16, '#3f8a42'); for (let y = 1; y < 16; y += 4) { p(3, y, 4, 2, '#66b84e'); p(3, y, 2, 1, '#a5e06a'); p(9, y + 2, 4, 2, '#55a545'); p(11, y + 2, 2, 1, '#a5e06a'); } },
    thorns(p) { for (const [x, y, w, h] of [[0, 12, 16, 3], [2, 6, 3, 8], [9, 5, 3, 9], [5, 9, 6, 2]]) { p(x, y, w, h, '#5a4a6a'); p(x, y, w, 1, '#8a769c'); } for (const [x, y] of [[3, 3], [10, 2], [0, 9], [14, 8], [6, 6], [13, 4], [7, 13]]) { p(x, y, 1, 3, '#ff7a90'); p(x, y, 1, 1, '#ffd0d8'); } },
    torch(p) { p(7, 7, 2, 9, '#a5713f'); p(7, 7, 1, 9, '#d09a5e'); p(6, 5, 4, 2, '#5f3b2a'); },
    bed(p) { p(0, 5, 2, 10, '#8f6238'); p(14, 8, 2, 7, '#8f6238'); p(2, 9, 12, 4, '#ff7a66'); p(2, 9, 12, 1, '#ffb3a0'); p(2, 8, 4, 3, '#fff6e6'); p(2, 13, 12, 1, '#b04a48'); p(7, 9, 2, 4, '#ffd166'); p(11, 9, 2, 4, '#ffd166'); },
    chest(p) { p(1, 4, 14, 11, '#a5713f'); p(1, 4, 14, 1, '#e0ae6e'); p(1, 8, 14, 1, '#5f3b2a'); p(1, 4, 2, 11, '#d8b04a'); p(13, 4, 2, 11, '#d8b04a'); p(7, 7, 2, 4, '#ffe27a'); p(1, 14, 14, 1, '#6e472c'); },
    glass(p) { p(0, 0, 16, 16, 'rgba(180,235,255,.28)'); p(0, 0, 16, 1, '#e8fbff'); p(0, 0, 1, 16, '#e8fbff'); p(15, 0, 1, 16, '#8cc4d8'); p(0, 15, 16, 1, '#8cc4d8'); for (let i = 0; i < 5; i++) p(3 + i, 7 - i, 2, 1, '#ffffff'); },
    shroomstem(p, r) { p(0, 0, 16, 16, '#eadcc0'); p(0, 0, 3, 16, '#fff4dc'); p(12, 0, 4, 16, '#c9b48f'); clump(p, r, '#d8c6a2', 4, 1, 4); },
    shroomcap(p) { p(0, 0, 16, 16, '#e2504f'); p(0, 0, 16, 2, '#ff8f80'); p(0, 13, 16, 3, '#a83446'); for (const [x, y, s] of [[2, 4, 4], [10, 3, 3], [7, 9, 3]]) { p(x, y, s, s, '#fff0dc'); p(x, y + s - 1, s, 1, '#e8cdb5'); } },
    mushroom(p) { p(7, 10, 3, 6, '#f2e4c8'); p(4, 6, 9, 4, '#e2504f'); p(5, 5, 7, 1, '#ff8f80'); p(6, 7, 2, 2, '#fff0dc'); p(10, 8, 2, 1, '#fff0dc'); },
    flower(p, r) { const c = r.pick(['#ff8fb0', '#ffd166', '#c9a4ff', '#ffffff']); p(7, 8, 1, 8, '#4f9a45'); p(8, 12, 3, 1, '#66b84e'); p(6, 4, 4, 4, c); p(5, 5, 6, 2, c); p(7, 5, 2, 2, '#ffb347'); },
    berrybush(p, r) { p(1, 5, 14, 11, '#3f8a42'); p(3, 3, 10, 3, '#4f9d45'); for (let i = 0; i < 9; i++) p(r.int(2, 12), r.int(5, 14), 2, 1, '#7cc65a'); for (const [x, y] of [[3, 6], [8, 5], [12, 8], [5, 11], [10, 12]]) { p(x, y, 3, 3, '#d8324f'); p(x, y, 1, 1, '#ffb0bd'); } },
    kelp(p) { p(7, 0, 2, 16, '#3a9a6a'); p(3, 2, 4, 2, '#56c084'); p(9, 6, 4, 2, '#56c084'); p(3, 10, 4, 2, '#56c084'); p(9, 13, 4, 2, '#3a9a6a'); },
    coral(p, r) { base(p, r, '#ff8f9f', .16); clump(p, r, '#ffd0c8', 8, 2, 2); clump(p, r, '#d25a80', 6, 1, 3); },
    seastone(p, r) { base(p, r, '#4d8a96', .14); clump(p, r, '#7cc6b8', 4, 3, 1); },
    shell(p) { p(4, 9, 8, 6, '#ffd9c0'); p(3, 11, 10, 3, '#ffd9c0'); p(5, 8, 6, 1, '#fff0e4'); for (const x of [5, 7, 9, 11]) p(x, 9, 1, 5, '#e59a8a'); p(6, 14, 4, 1, '#c97a70'); },
    bone(p, r) { p(0, 0, 16, 16, '#efe6cd'); p(0, 0, 16, 1, '#fffaf0'); clump(p, r, '#d8caa6', 7, 1, 4); p(0, 15, 16, 1, '#c4b48c'); p(r.int(2, 11), r.int(3, 10), 2, 2, '#b8a77e'); },
    basalt(p, r) { p(0, 0, 16, 16, '#453a4e'); for (const x of [0, 4, 8, 12]) { p(x, 0, 3, 16, r.pick(['#564860', '#4e4259', '#5e5069'])); p(x, r.int(2, 12), 3, 1, '#352b3e'); } },
    magma(p, r) { base(p, r, '#4a2f3c', .15); for (const [x, y, w, h] of [[1, 3, 6, 2], [6, 4, 2, 5], [8, 8, 6, 2], [3, 11, 5, 2], [12, 2, 2, 6]]) { p(x, y, w, h, '#ff6a2b'); p(x, y, w > 2 ? w - 2 : 1, 1, '#ffd06b'); } },
    obsidian(p, r) { base(p, r, '#2e2348', .2); clump(p, r, '#8f6ad8', 4, 3, 1); },
    cloud(p, r) { p(0, 2, 16, 12, '#f6f2ff'); p(2, 0, 5, 3, '#ffffff'); p(9, 0, 6, 3, '#ffffff'); p(0, 11, 16, 3, '#d3c9f0'); p(1, 14, 5, 1, '#d3c9f0'); p(9, 14, 5, 1, '#d3c9f0'); for (let i = 0; i < 4; i++) p(r.int(0, 11), r.int(3, 8), r.int(2, 5), 1, '#ffffff'); },
    snow(p, r) { p(0, 0, 16, 16, '#eef6ff'); clump(p, r, '#d3e3f7', 8, 4, 2); p(0, 0, 16, 2, '#ffffff'); },
    ice(p, r) { p(0, 0, 16, 16, '#a4d8f5'); p(0, 0, 16, 1, '#e8faff'); for (let i = 0; i < 6; i++) { p(2 + i, 9 - i, 1, 2, '#e0f6ff'); p(8 + i, 14 - i, 1, 1, '#d0f0ff'); } clump(p, r, '#8cc4ea', 5, 4, 1); },
    icicle(p) { for (const [x, h] of [[1, 9], [5, 14], [9, 8], [13, 11]]) { p(x, 0, 3, h - 4, '#a4d8f5'); p(x, 0, 1, h - 3, '#ecfaff'); p(x + 1, h - 4, 1, 4, '#c8ecff'); } },
    gold(p) { bricks(p, '#f2c14e', '#a8742c'); },
    brain(p) { p(0, 0, 16, 16, '#f59abf'); for (const [x, y, w, h] of [[1, 3, 6, 1], [6, 4, 1, 4], [7, 8, 6, 1], [13, 2, 1, 6], [9, 2, 4, 1], [2, 7, 1, 6], [3, 12, 7, 1], [10, 12, 1, 3], [13, 11, 1, 4]]) { p(x, y, w, h, '#c85f92'); p(x, y + h, w, 1, '#ffc4da'); } },
    bulb(p) { p(5, 3, 6, 7, '#fff2a0'); p(6, 2, 4, 9, '#fff2a0'); p(6, 3, 2, 3, '#ffffff'); p(6, 11, 4, 1, '#8a84a0'); p(6, 13, 4, 1, '#8a84a0'); p(7, 14, 2, 1, '#5a5470'); },
    brick(p) { bricks(p, '#b06a5c', '#6a4048'); },
    lamp(p) { p(0, 0, 16, 16, '#5a4a7a'); p(2, 2, 12, 12, '#ffe9a0'); p(3, 3, 10, 10, '#fffbe0'); p(7, 2, 2, 12, '#d9a8ff'); p(2, 7, 12, 2, '#d9a8ff'); },
    pad(p) { p(1, 5, 14, 5, '#ff7a90'); p(1, 5, 14, 1, '#ffc0c8'); p(3, 5, 2, 5, '#fff0dc'); p(9, 5, 2, 5, '#fff0dc'); p(3, 10, 10, 2, '#5a4a6a'); p(2, 12, 12, 1, '#8a769c'); p(3, 13, 10, 3, '#5a4a6a'); },
    pipe(p) { p(0, 0, 16, 16, '#c98a4b'); p(0, 0, 3, 16, '#f0bd7c'); p(12, 0, 4, 16, '#8f5a34'); p(0, 1, 16, 3, '#e0a463'); p(0, 4, 16, 1, '#7a4a2c'); for (const x of [2, 7, 12]) p(x, 2, 1, 1, '#7a4a2c'); },
    wool(p, r) { base(p, r, '#f0dcea', .08, 9); clump(p, r, '#d8b8d0', 6, 2, 1); },
    bun(p) { p(3, 7, 10, 7, '#d8924a'); p(4, 6, 8, 1, '#f2bd74'); p(5, 8, 2, 1, '#fff0c8'); p(9, 9, 2, 1, '#fff0c8'); p(3, 13, 10, 1, '#96582c'); p(8, 3, 1, 3, '#5a4a6a'); },
    tuft(p, r) { for (let i = 0; i < 6; i++) { const x = 1 + i * 2.5 | 0, h = r.int(3, 7); p(x, 16 - h, 1, h, r.pick(['#69b84c', '#8fd45e', '#57a344'])); } },
    pillow(p) { p(0, 2, 16, 14, '#fff0dc'); p(0, 2, 16, 2, '#ffffff'); p(0, 13, 16, 3, '#e8c8b8'); for (const x of [2, 8, 13]) p(x, 6, 1, 6, '#ffb3c7'); },
    dreambrick(p) { p(0, 0, 16, 16, '#5b4aa0'); p(0, 0, 16, 1, '#a48cf0'); p(0, 0, 1, 16, '#8370d0'); p(15, 0, 1, 16, '#3a2d70'); p(0, 15, 16, 1, '#3a2d70'); p(4, 4, 8, 8, '#6a58b4'); p(7, 5, 2, 6, '#8f7ce0'); p(5, 7, 6, 2, '#8f7ce0'); },
    spike(p) { for (const x of [0, 4, 8, 12]) { p(x + 1, 8, 2, 8, '#ff5a7a'); p(x, 12, 4, 4, '#c43a66'); p(x + 1, 6, 1, 4, '#ffd0d8'); } },
    vent(p) { p(3, 12, 10, 4, '#7a6a90'); p(4, 11, 8, 1, '#b0a0c8'); p(6, 11, 4, 2, '#2a2040'); },
    water(p) { p(0, 0, 16, 16, '#3fa7e0'); }, lava(p) { p(0, 0, 16, 16, '#ff6a2b'); },
  };
})();
const outlineSoft = c => outline(c, '#241a3c', 150);
function buildTiles() {
  TILES.forEach((t, i) => {
    A.tile[i] = []; A.wall[i] = [];
    for (let v = 0; v < 3; v++) {
      const c = mkCanvas(16, 16), g = c.getContext('2d'), f = TEX[t.n];
      if (f) f(painter(g), RNG(i * 97 + v * 31 + 5), v);
      if (t.n === 'thorns' || t.n === 'berrybush' || t.n === 'mushroom') outlineSoft(c); // readable against foliage
      A.tile[i][v] = c;
      const w = mkCanvas(16, 16), k = w.getContext('2d');
      k.drawImage(c, 0, 0); k.globalCompositeOperation = 'source-atop'; k.fillStyle = 'rgba(34,24,66,.58)'; k.fillRect(0, 0, 16, 16);
      A.wall[i][v] = w;
    }
  });
}

// ---- Blinks ----
const BS = 40;                                      // sprite canvas; feet at y=36, centre x=20
const cloudTop = (p, m, t) => { p(m - 8, t - 5, 16, 5, '#fff'); p(m - 5, t - 8, 10, 4, '#fff'); p(m - 8, t - 1, 16, 1, '#c9bde8'); };
function paintBlink(sp, gold) {
  const cv = mkCanvas(BS, BS), g = cv.getContext('2d'), p = painter(g);
  let c = sp.c, a = sp.a;
  if (gold) { c = mix(sp.c, '#ffc93c', .72); a = mix(sp.a, '#fff3c0', .4); }
  const [w, h] = sp.s, x = 20 - (w >> 1), base = 34, y = base - h, d = shade(c, -.25), l = shade(c, .28), r = RNG(sp.n.length * 77 + w);
  const dk = shade(c, -.5), ad = shade(a, -.25), al = shade(a, .3);
  // behind
  if (sp.tail === 'puff') p(x - 4, y + 4, 5, 5, l);
  if (sp.tail === 'fin') { p(x - 4, y + 2, 4, 3, a); p(x - 5, y, 3, 3, a); p(x - 5, y + 5, 3, 3, ad); }
  if (sp.tail === 'bolt') { p(x - 3, y + 5, 3, 2, a); p(x - 5, y + 2, 3, 4, a); p(x - 7, y, 3, 3, a); }
  if (sp.tail === 'flame') { p(x - 3, y + 3, 4, 5, a); p(x - 5, y, 3, 5, a); p(x - 3, y + 4, 2, 2, '#ffd06b'); }
  if (sp.side === 'wings') { p(x - 4, y + 2, 5, 5, al); p(x - 5, y + 1, 3, 3, al); p(x + w - 1, y + 2, 5, 5, al); p(x + w + 2, y + 1, 3, 3, al); }
  if (sp.side === 'bigwings') for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const wx = s < 0 ? x - 4 - (i === 0 ? 1 : 0) : x + w - 1; p(wx, y + 3 + i * 4, 5 + (i === 0 ? 1 : 0), 4, i % 2 ? d : shade(c, .12)); }
  if (sp.side === 'roots') { p(x - 3, base - 5, 4, 5, d); p(x + w - 1, base - 5, 4, 5, d); p(x - 5, base - 2, 3, 2, d); p(x + w + 2, base - 2, 3, 2, d); }
  // feet
  if (!sp.nofeet) { const fw = Math.max(3, w * .26 | 0); p(x + 1, base, fw, 2, dk); p(x + w - 1 - fw, base, fw, 2, dk); }
  // body
  p(x, y, w, h, c); p(x, y, w, 2, l); p(x, y, 1, h, shade(c, .12)); p(x, base - 3, w, 3, d); p(x + w - 2, y + 2, 2, h - 2, d);
  const cl = (col, n, ww, hh) => { for (let i = 0; i < n; i++) p(x + r.int(1, w - ww - 1), y + r.int(2, h - hh - 1), ww, hh, col); };
  if (sp.tex === 'moss') { cl(d, 5, 2, 1); cl(l, 5, 1, 1); for (let i = 1; i < w - 1; i += 3) p(x + i, y, 1, r.int(2, 4), shade(c, .4)); }
  if (sp.tex === 'speck') { cl(d, 6, 2, 1); cl(l, 4, 1, 1); }
  if (sp.tex === 'brick') for (let j = 4; j < h - 2; j += 4) { p(x + 1, y + j, w - 2, 1, d); for (let i = (j / 4 % 2) * 3 + 2; i < w - 2; i += 6) p(x + i, y + j - 3, 1, 3, d); }
  if (sp.tex === 'stripes') for (let i = 3; i < w - 2; i += 5) p(x + i, y, 2, h, d);
  if (sp.tex === 'fluff') { for (let i = 0; i < w; i += 4) { p(x + i, y - 1, 3, 1, l); p(x + i + 1, base - 1, 3, 2, d); } p(x - 1, y + 3, 1, h - 6, l); p(x + w, y + 3, 1, h - 6, d); cl(l, 4, 2, 1); }
  if (sp.tex === 'wave') for (let i = 0; i < w - 3; i += 4) { p(x + i, base - 5, 2, 1, l); p(x + i + 2, base - 4, 2, 1, l); }
  if (sp.tex === 'crystal') { p(x + 2, y + 1, 2, h - 4, l); p(x + w - 6, y + 2, 1, h - 5, l); p(x + 5, y + h - 4, 4, 1, shade(c, .5)); }
  if (sp.tex === 'swirl') { p(x + 3, y + 2, w - 8, 1, l); p(x + 3, base - 4, w - 7, 1, l); p(x + 2, base - 6, 1, 3, l); }
  if (sp.tex === 'ribs') for (let j = 5; j < h - 1; j += 3) { p(x + 1, y + j + 2, 4, 1, d); p(x + w - 5, y + j + 2, 4, 1, d); }
  if (sp.tex === 'wood') { for (let j = 3; j < h; j += 4) p(x, y + j, w, 1, d); cl(dk, 3, 2, 1); }
  if (sp.tex === 'magma') { p(x + 2, base - 4, 5, 1, a); p(x + 6, base - 6, 1, 3, a); p(x + w - 5, y + 3, 3, 1, a); p(x + w - 4, y + 3, 1, 4, a); }
  if (sp.belly === 'fire') { const bw = w * .5 | 0; p(20 - (bw >> 1), base - 5, bw, 4, '#3a1c28'); p(20 - (bw >> 1) + 1, base - 4, bw - 2, 3, '#ff7a2b'); p(18, base - 3, 4, 2, '#ffe07a'); }
  // front sides
  if (sp.side === 'arms') { p(x - 2, y + (h * .55 | 0), 3, 5, d); p(x + w - 1, y + (h * .55 | 0), 3, 5, dk); }
  if (sp.side === 'fins') { const q = y + (h * .5 | 0); p(x - 3, q, 4, 3, a); p(x - 4, q + 2, 2, 2, a); p(x + w - 1, q, 4, 3, a); p(x + w + 2, q + 2, 2, 2, ad); }
  if (sp.side === 'tusk') { p(x + 3, base - 4, 2, 3, '#fff6e0'); p(x + w - 5, base - 4, 2, 3, '#fff6e0'); }
  // tops
  const m = 20, t = y;
  const tops = {
    sprout() { p(m, t - 4, 1, 4, '#3f7a32'); p(m - 5, t - 7, 5, 3, l); p(m + 1, t - 6, 5, 3, l); p(m - 4, t - 7, 2, 1, '#e8ffc8'); p(m + 2, t - 6, 2, 1, '#e8ffc8'); },
    bush() { for (const [i, k] of [[0, 4], [4, 6], [9, 5], [13, 3]]) { p(x + i, t - k, 5, k + 1, shade(c, .1)); p(x + i + 1, t - k, 2, 1, l); } p(x + 5, t - 4, 2, 2, a); p(x + 11, t - 3, 2, 2, a); },
    tree() { p(m - 2, t - 5, 4, 5, '#7d5236'); p(m - 9, t - 11, 18, 7, '#4fa845'); p(m - 6, t - 14, 12, 4, '#6cc04a'); p(m - 4, t - 14, 4, 1, '#c4f08a'); p(m + 3, t - 9, 2, 2, '#ff8fb0'); p(m - 6, t - 8, 2, 2, '#ff8fb0'); },
    candle() { p(m - 1, t - 3, 2, 3, '#5a3a2a'); p(m - 2, t - 7, 4, 4, '#ffb347'); p(m - 1, t - 9, 2, 5, '#ffe07a'); p(m - 1, t - 5, 2, 2, '#fffbe0'); },
    toast() { for (const [i, k] of [[-6, 6], [1, 5]]) { p(m + i, t - k, 5, k + 1, '#e0a860'); p(m + i, t - k, 5, 1, '#a86a34'); p(m + i, t - k, 1, k + 1, '#a86a34'); } },
    horns() { for (const s of [0, 1]) { const q = s ? x + w - 3 : x; p(q, t - 3, 3, 4, a); p(s ? q + 2 : q - 2, t - 6, 3, 4, a); p(s ? q + 2 : q - 2, t - 6, 1, 1, al); } },
    drip() { p(m - 2, t - 3, 5, 3, c); p(m - 1, t - 6, 3, 3, c); p(m, t - 8, 1, 2, c); p(m - 1, t - 4, 1, 2, a); },
    fin() { p(m - 4, t - 3, 9, 3, a); p(m - 2, t - 6, 6, 3, a); p(m, t - 8, 3, 2, a); p(m - 2, t - 5, 1, 5, ad); p(m + 1, t - 6, 1, 6, ad); },
    wavehat() { p(x + 1, t - 4, w - 2, 5, c); p(x + 1, t - 7, 8, 4, c); p(x + 3, t - 9, 9, 3, a); p(x + 10, t - 8, 3, 3, a); p(x + 1, t - 6, 2, 2, l); p(x + 9, t - 4, 6, 1, l); },
    longears() { p(m - 4, t - 8, 3, 9, c); p(m + 2, t - 6, 3, 7, c); p(m + 4, t - 7, 4, 2, c); p(m - 3, t - 7, 1, 6, a); p(m + 3, t - 5, 1, 4, a); },
    ears() { p(x, t - 4, 4, 5, c); p(x + w - 4, t - 4, 4, 5, d); p(x + 1, t - 3, 2, 3, a); p(x + w - 3, t - 3, 2, 3, a); },
    tuft() { p(m - 3, t - 3, 7, 3, l); p(m - 1, t - 5, 4, 3, l); p(m + 1, t - 7, 3, 2, a); p(m - 3, t - 2, 2, 1, a); },
    cloudhorn() { cloudTop(p, m, t); p(x - 2, t - 4, 3, 5, a); p(x + w - 1, t - 4, 3, 5, a); p(x - 3, t - 6, 2, 3, a); p(x + w + 1, t - 6, 2, 3, a); },
    cap() { p(m - 9, t - 3, 18, 5, a); p(m - 7, t - 6, 14, 3, a); p(m - 7, t - 6, 9, 1, al); p(m - 9, t + 1, 18, 1, ad); p(m - 5, t - 4, 3, 3, '#fff'); p(m + 3, t - 3, 2, 2, '#fff'); },
    bigcap() { p(m - 13, t - 4, 26, 7, a); p(m - 10, t - 8, 20, 4, a); p(m - 6, t - 10, 12, 2, a); p(m - 9, t - 8, 10, 1, al); p(m - 13, t + 2, 26, 1, ad); for (const [i, j, s] of [[-9, -4, 4], [0, -7, 4], [7, -3, 3]]) p(m + i, t + j, s, s, '#fff'); },
    kelp() { for (const [i, k] of [[-4, 6], [0, 8], [4, 5]]) { p(m + i, t - k, 2, k, i ? '#3a9a6a' : a); p(m + i + 1, t - k - 1, 2, 2, a); } },
    beanie() { p(x, t - 4, w, 5, a); p(x + 2, t - 6, w - 4, 2, a); p(x, t, w, 2, '#fff'); p(m - 2, t - 9, 4, 4, '#fff'); },
    icehorn() { p(m - 2, t - 5, 5, 5, '#e8fbff'); p(m - 1, t - 9, 3, 4, '#e8fbff'); p(m, t - 11, 1, 3, '#fff'); p(m + 1, t - 8, 1, 8, a); p(x + 1, t - 4, 3, 4, '#d0f2ff'); p(x + w - 4, t - 4, 3, 4, '#d0f2ff'); },
    match() { p(m - 2, t - 5, 5, 5, a); p(m - 1, t - 7, 3, 2, '#ff9d3c'); p(m, t - 9, 1, 2, '#ffe07a'); p(m - 1, t - 4, 1, 2, al); },
    comb() { p(m - 4, t - 4, 3, 5, a); p(m - 1, t - 6, 3, 7, a); p(m + 2, t - 5, 3, 6, a); p(m - 1, t - 6, 1, 2, '#ffd06b'); },
    frogeyes() { p(x, t - 4, 5, 5, c); p(x + w - 5, t - 4, 5, 5, c); p(x, t - 4, 5, 1, l); p(x + w - 5, t - 4, 5, 1, l); p(x + 1, t - 2, 3, 2, a); p(x + w - 4, t - 2, 3, 2, a); },
    crown() { p(m - 6, t - 3, 13, 4, '#ffd257'); for (const i of [-6, -1, 4]) { p(m + i, t - 7, 3, 4, '#ffd257'); p(m + i + 1, t - 6, 1, 2, '#ff5a7a'); } p(m - 6, t - 3, 13, 1, '#fff0b0'); },
    antenna() { p(x + 2, t - 4, 1, 4, dk); p(x + w - 3, t - 4, 1, 4, dk); p(x + 1, t - 7, 3, 3, a); p(x + w - 4, t - 7, 3, 3, a); },
    bolt() { p(m, t - 10, 4, 4, a); p(m - 2, t - 7, 5, 3, a); p(m - 1, t - 4, 3, 2, a); p(m - 2, t - 2, 2, 2, a); },
    crystal() { for (const [i, k, z] of [[-6, 5, 3], [-2, 9, 4], [4, 6, 3]]) { p(m + i, t - k, z, k + 1, a); p(m + i, t - k, 1, k, '#fff'); p(m + i + z - 1, t - k + 1, 1, k, shade(c, -.1)); } },
    lid() { p(x - 1, t - 3, w + 2, 5, c); p(x - 1, t - 3, w + 2, 1, l); p(x - 1, t + 1, w + 2, 1, dk); p(x + 1, t - 3, 2, 5, a); p(x + w - 3, t - 3, 2, 5, a); p(m - 1, t, 3, 3, a); },
    nightcap() { p(x + 1, t - 3, w - 2, 4, a); p(x + 3, t - 6, w - 7, 3, a); p(x + w - 6, t - 8, 5, 3, a); p(x + w - 2, t - 7, 4, 4, '#fff'); p(x, t, w, 2, '#fff'); },
    stump() { p(x + 2, t - 3, w - 4, 4, '#e8c490'); p(x + 2, t, w - 4, 1, dk); p(x + 6, t - 2, w - 12, 1, '#b98a54'); p(m + 5, t - 8, 2, 6, '#4f8f3a'); p(m + 7, t - 9, 5, 3, '#7cc65a'); p(m + 2, t - 7, 3, 2, '#7cc65a'); },
    owl() { p(x, t - 5, 5, 6, c); p(x + w - 5, t - 5, 5, 6, d); p(x - 1, t - 7, 3, 4, d); p(x + w - 2, t - 7, 3, 4, d); p(m - 7, t - 2, 14, 2, a); p(m - 1, t - 4, 2, 3, '#ff6b9a'); },
    bonehorn() { for (const s of [0, 1]) { const q = s ? x + w - 4 : x; p(q, t - 5, 4, 6, a); p(s ? q + 2 : q - 2, t - 9, 4, 5, a); p(s ? q + 4 : q - 3, t - 10, 2, 3, a); } p(m - 3, t - 2, 6, 2, a); },
    chimneys() { p(x + 2, t - 8, 6, 9, d); p(x + 1, t - 9, 8, 3, a); p(x + w - 8, t - 5, 6, 6, d); p(x + w - 9, t - 6, 8, 3, a); p(x + 3, t - 11, 4, 2, '#ff7a2b'); p(x + w - 7, t - 8, 4, 2, '#ff7a2b'); },
    moustache() { p(m - 6, t - 5, 12, 5, '#3a3450'); p(m - 9, t - 1, 18, 2, '#3a3450'); p(m - 6, t - 2, 12, 1, a); },
    brain() { for (const [i, k, z] of [[-11, 5, 7], [-5, 8, 6], [1, 8, 6], [6, 5, 6]]) { p(m + i, t - k, z, k + 2, '#ffb8d4'); p(m + i, t - k, z, 1, '#ffe0ec'); p(m + i + z - 1, t - k + 1, 1, k, '#d06a98'); } p(m - 7, t - 2, 14, 1, '#d06a98'); },
    cherry() { p(x + 1, t - 3, w - 2, 4, '#fff6ea'); p(x + 3, t - 5, w - 6, 3, '#fff6ea'); p(m - 2, t - 9, 4, 4, '#e0344f'); p(m - 1, t - 9, 1, 1, '#ff9fb0'); p(m + 1, t - 12, 1, 3, '#5a7a3a'); },
    bubbles() { for (const [i, k, z] of [[-7, 5, 4], [-1, 9, 5], [5, 5, 3], [2, 12, 2]]) { p(m + i, t - k, z, z, '#e8fbff'); p(m + i, t - k, 1, 1, '#fff'); p(m + i + z - 1, t - k + z - 1, 1, 1, '#8fd8e8'); } },
    moon() { p(m - 4, t - 10, 6, 2, '#fff3b0'); p(m - 6, t - 9, 4, 8, '#fff3b0'); p(m - 4, t - 2, 7, 2, '#fff3b0'); p(m + 2, t - 3, 2, 2, '#fff3b0'); p(m + 1, t - 9, 2, 1, '#fff3b0'); p(m - 6, t - 8, 1, 6, '#fffbe0'); p(m + 5, t - 9, 1, 1, '#fff'); p(m + 7, t - 5, 1, 1, '#fff'); },
    coin() { p(m - 4, t - 9, 8, 9, '#ffd257'); p(m - 5, t - 7, 10, 5, '#ffd257'); p(m - 3, t - 7, 6, 5, '#e0a030'); p(m - 1, t - 8, 2, 7, '#fff0b0'); },
    spring() { for (let i = 0; i < 4; i++) p(m - 4 + (i % 2), t - 2 - i * 2, 7, 1, '#b8c0d8'), p(m - 4 + (i % 2) * 6, t - 3 - i * 2, 1, 2, '#8890b0'); p(m - 4, t - 12, 8, 3, a); p(m - 4, t - 12, 8, 1, al); },
    bow() { p(m - 9, t - 7, 7, 7, a); p(m + 2, t - 7, 7, 7, a); p(m - 7, t - 5, 3, 3, ad); p(m + 4, t - 5, 3, 3, ad); p(m - 2, t - 6, 4, 5, al); p(m - 9, t - 7, 7, 1, al); p(m + 2, t - 7, 7, 1, al); },
    lantern() { p(m, t - 5, 1, 5, dk); p(m - 3, t - 12, 7, 8, '#4a3b2a'); p(m - 2, t - 11, 5, 6, a); p(m - 1, t - 10, 3, 3, '#fff'); p(m - 1, t - 14, 3, 2, '#4a3b2a'); },
    inkhorn() { for (const s of [0, 1]) { const q = s ? x + w - 6 : x; p(q, t - 5, 6, 6, c); p(s ? q + 4 : q - 2, t - 10, 4, 7, c); p(s ? q + 6 : q - 3, t - 12, 2, 4, a); } for (let i = 5; i < w - 5; i += 4) p(x + i, t - r.int(2, 6), 2, 6, c); },
  };
  if (tops[sp.top]) tops[sp.top]();
  // cheeks, beak, nose
  const ey = y + Math.round(h * .38), ex = Math.round(w * .24);
  if (!sp.beak && sp.n !== 'Nightmare') { const ck = mix(c, '#ff6f8f', .45); p(m - ex - 4, ey + 4, 2, 2, ck); p(m + ex + 2, ey + 4, 2, 2, ck); }
  if (sp.beak) { p(m - 2, ey + 3, 4, 3, '#ff9d3c'); p(m - 1, ey + 5, 2, 2, '#d86a24'); }
  else if (sp.rednose) { p(m - 3, ey + 2, 6, 5, sp.a); p(m - 2, ey + 3, 2, 1, '#fff'); }
  else if (sp.n === 'Nightmare') { p(m - 7, ey + 6, 14, 3, '#0e0820'); for (let i = -6; i < 7; i += 3) p(m + i, ey + 6, 2, 2, '#ff4f8b'); }
  else if (sp.top === 'moustache') { p(m - 7, ey + 5, 6, 2, '#3a3450'); p(m + 1, ey + 5, 6, 2, '#3a3450'); p(m - 8, ey + 4, 2, 2, '#3a3450'); p(m + 6, ey + 4, 2, 2, '#3a3450'); }
  else p(m - 1, ey + 5, 2, 1, dk);
  outline(cv, sp.n === 'Nightmare' ? '#ff4f8b' : '#241a3c');
  return cv;
}
function buildBlinks() {
  DEX.forEach((sp, i) => {
    const n = paintBlink(sp, false), s = mkCanvas(BS, BS), g = s.getContext('2d');
    g.drawImage(n, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#1b1336'; g.fillRect(0, 0, BS, BS);
    A.blink[i] = { n, g: i !== NIGHTMARE ? paintBlink(sp, true) : n, s, ey: 34 - sp.s[1] + Math.round(sp.s[1] * .38), ex: Math.round(sp.s[0] * .24), es: sp.s[0] > 23 ? 5 : sp.s[0] > 15 ? 4 : 3 };
  });
}
// draws a critter with live eyes. x,y = feet; k = pixels per art pixel; o = {flip,sx,sy,look:[dx,dy],shut,mood,gold,sil,rot}
const edges = {};
function edgeOf(id, col) { // the Blink's shape, two pixels fatter all round, in one colour
  const key = id + col; if (edges[key]) return edges[key]; const s = A.blink[id].s, c = mkCanvas(s.width + 6, s.height + 6), g = c.getContext('2d'); for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (Math.abs(x) + Math.abs(y) < 4) g.drawImage(s, 3 + x, 3 + y); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); return edges[key] = c;
}
function drawBlink(g, id, x, y, k, o = {}) {
  const b = A.blink[id], sp = DEX[id], sx = (o.sx || 1) * k, sy = (o.sy || 1) * k;
  g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); g.scale(o.flip ? -sx : sx, sy);
  g.imageSmoothingEnabled = false;
  if (o.edge) g.drawImage(edgeOf(id, o.gold ? '#ffc928' : '#eef3fb'), -23, -39);
  g.drawImage(o.sil ? b.s : o.gold ? b.g : b.n, -20, -36);
  if (!o.sil) {
    const f = o.flip ? -1 : 1, lx = clamp(o.look ? o.look[0] : 0, -1, 1) * f, ly = clamp(o.look ? o.look[1] : 0, -1, 1), s = b.es, y0 = b.ey - 37;
    const shut = o.shut || sp.sleepy;
    for (const q of [-1, 1]) {
      const cx = q * b.ex - (s >> 1);
      if (shut) { g.fillStyle = '#241a3c'; if (o.mood === 'joy') { g.fillRect(cx, y0 + s - 2, 1, 1); g.fillRect(cx + 1, y0 + s - 3, s - 2, 1); g.fillRect(cx + s - 1, y0 + s - 2, 1, 1); } else g.fillRect(cx, y0 + s - 2, s, 1); continue; }
      g.fillStyle = '#fff'; g.fillRect(cx, y0, s, s);
      const ps = s > 4 ? 3 : 2, ox = Math.round((lx + 1) / 2 * (s - ps)), oy = Math.round((ly + 1) / 2 * (s - ps));
      g.fillStyle = id === NIGHTMARE ? '#ff2f6f' : '#1b1336'; g.fillRect(cx + ox, y0 + oy, ps, ps);
      if (s > 4) { g.fillStyle = '#fff'; g.fillRect(cx + ox, y0 + oy, 1, 1); }
      if (o.mood === 'grump') { g.fillStyle = '#241a3c'; g.fillRect(cx, y0 - 1, s, 1); g.fillRect(q < 0 ? cx + s - 1 : cx, y0, 1, 1); }
    }
  }
  g.restore();
}

// ---- people ----
function paintPip(pose, f, wear = {}) {
  const cv = mkCanvas(24, 26), p = painter(cv.getContext('2d'));
  const skin = '#f2b48a', pj = '#5cc8b0', pd = '#3a9a8c', cream = '#fff2d8';
  const run = pose === 'run', bob = run ? [0, -1, 0, 0, -1, 0][f] : pose === 'idle' && f === 1 ? 1 : 0, y = 24 + bob, ly = 24;
  const legs = { run: [[-4, 0, 3, -1], [-2, 0, 1, -2], [0, 0, 0, 0], [3, -1, -4, 0], [1, -2, -2, 0], [0, 0, 0, 0]][f], jump: [-3, -2, 2, 0], fall: [-4, -1, 3, -1], climb: f ? [-2, -2, 1, 0] : [-2, 0, 1, -2], swim: f ? [-3, 0, 2, -1] : [-2, -1, 3, 0] }[pose] || [-2, 0, 1, 0];
  p(11 + legs[0], ly - 3 + legs[1], 3, 3, pd); p(11 + legs[2], ly - 3 + legs[3], 3, 3, pj); p(11 + legs[0], ly - 1 + legs[1], 4, 1, '#ff7a66'); p(11 + legs[2], ly - 1 + legs[3], 4, 1, '#ff7a66');
  if (wear.socks) for (const [i, c] of [[0, '#7fe0b0'], [2, '#ffd166']]) { p(11 + legs[i], ly - 3 + legs[i + 1], 3, 1, '#fff'); p(11 + legs[i], ly - 2 + legs[i + 1], 4, 2, c); }
  const pack = x => { p(x, y - 9, 6, 7, '#fff'); p(x - 1, y - 8, 1, 5, '#fff'); p(x, y - 3, 6, 1, '#cdb8e8'); p(x + 1, y - 6, 3, 1, '#ffb3c7'); }; if (wear.pillowpack && pose !== 'climb') pack(3);
  p(8, y - 8, 8, 6, pj); p(8, y - 8, 2, 6, pd); p(11, y - 7, 1, 5, cream); p(14, y - 7, 1, 5, cream);
  if (wear.pillowpack && pose === 'climb') pack(9); if (wear.magnet && pose !== 'climb') { p(10, y - 7, 2, 4, '#ff5a6a'); p(14, y - 7, 2, 4, '#5a8aff'); p(10, y - 4, 6, 2, '#8a5ad0'); p(10, y - 7, 2, 1, '#fff'); p(14, y - 7, 2, 1, '#fff'); }
  const arm = { jump: [5, -11, 16, -11], fall: [5, -10, 17, -10], climb: f ? [15, -12, 15, -8] : [15, -9, 15, -12], swim: f ? [4, -7, 16, -9] : [5, -9, 17, -7], glide: [6, -17, 15, -17] }[pose] || (run ? (f % 3 ? [6, -7, 16, -8] : [7, -6, 15, -6]) : [6, -7, 16, -7]);
  for (const i of [0, 2]) { p(arm[i], y + arm[i + 1], 3, 4, pj); p(arm[i], y + arm[i + 1] + (arm[i + 1] < -9 ? -1 : 3), 3, 2, skin); if (wear.mitten) { const my = y + arm[i + 1] + (arm[i + 1] < -9 ? -3 : 2); p(arm[i] - (i ? 0 : 1), my, 4, 4, '#ff7a90'); p(arm[i] - (i ? 0 : 1), my, 2, 1, '#ffc0c8'); } }
  p(6, y - 17, 12, 9, skin); p(6, y - 10, 12, 2, '#dc9a72'); p(16, y - 15, 2, 7, '#dc9a72');
  p(5, y - 18, 14, 3, cream); p(5, y - 16, 14, 1, '#e0c8a8'); p(6, y - 21, 12, 3, '#ff7a66'); p(8, y - 23, 8, 2, '#ff7a66'); p(8, y - 23, 4, 1, '#ffb3a0');
  p(5, y - 15, 1, 4, '#6a3f2a'); p(6, y - 15, 2, 2, '#6a3f2a');
  if (pose === 'climb') p(6, y - 15, 9, 6, '#6a3f2a');
  else {
    const shut = (pose === 'idle' && f === 2) || pose === 'sleep', h = shut ? 1 : 4, k = shut ? '#241a3c' : '#fff', o = shut ? 2 : 0;
    p(10, y - 14 + o, 3, h, k); p(15, y - 14 + o, 3, h, k);
    if (!shut) { p(11, y - 13, 2, 3, '#241a3c'); p(16, y - 13, 2, 3, '#241a3c'); }
    p(9, y - 10, 2, 1, '#ff8f8f'); p(17, y - 10, 1, 1, '#ff8f8f'); p(13, y - 9, 2, 1, pose === 'fall' ? '#8a3a3a' : '#b06a4a');
  }
  if (wear.hat) { p(14, y - 22, 5, 5, '#c98a2c'); p(15, y - 21, 3, 3, '#fffbd0'); p(16, y - 23, 1, 1, '#c98a2c'); }
  outline(cv, '#241a3c');
  if (wear.helmet) { const g = cv.getContext('2d'), cy = y - 14.5; for (let j = 0; j < 26; j++) for (let i = 0; i < 24; i++) { const d = Math.hypot(i + .5 - 12, j + .5 - cy); if (d < 10.6) { g.fillStyle = d > 9.5 ? 'rgba(225,250,255,.95)' : 'rgba(170,235,255,.2)'; g.fillRect(i, j, 1, 1); } } p(6, y - 20, 2, 3, '#fff'); p(8, y - 22, 2, 1, '#fff'); p(8, y - 5, 8, 1, '#5fb0c8'); }
  return cv;
}
function paintNPC(n, i) {
  const cv = mkCanvas(24, 28), p = painter(cv.getContext('2d')), sk = ['#f2c7a5', '#c98a62', '#e8b088', '#8f5a3c', '#e0a07a', '#f5d0b0', '#f0c0a0', '#d8a078'][i % 8];
  p(6, 14, 12, 12, n.c); p(5, 20, 14, 6, n.c); p(6, 14, 3, 12, shade(n.c, -.2)); p(11, 15, 2, 11, shade(n.c, .35)); p(4, 16, 3, 6, shade(n.c, -.1)); p(17, 16, 3, 6, shade(n.c, -.1)); p(4, 21, 3, 2, sk); p(17, 21, 3, 2, sk);
  p(6, 6, 12, 9, sk); p(5, 5, 2, 9, n.hair); p(17, 5, 2, 9, n.hair); p(6, 4, 12, 3, n.hair);
  if (i === 1 || i === 4 || i === 2) p(7, 12, 10, 5, n.hair);
  if (i === 3 || i === 0 || i === 8) { p(8, 8, 4, 4, '#e8f6ff'); p(13, 8, 4, 4, '#e8f6ff'); p(12, 9, 1, 1, '#5a4a6a'); }
  p(9, 10, 2, 1, '#241a3c'); p(14, 10, 2, 1, '#241a3c'); p(11, 13, 3, 1, '#a0504a');
  p(5, 2, 14, 3, '#fff2d8'); p(7, 0, 10, 2, shade(n.c, .2)); p(17, 1, 4, 3, shade(n.c, .2)); p(20, 3, 3, 3, '#fff');
  if (i === 6) { p(5, 1, 14, 5, '#b8c4dc'); p(11, 0, 2, 8, '#8fa0c0'); }
  outline(cv, '#241a3c'); return cv;
}
function paintWink() {
  const cv = paintPip('idle', 0), g = cv.getContext('2d'), im = g.getImageData(0, 0, 24, 26), d = im.data;
  for (let i = 0; i < d.length; i += 4) { const r = d[i], G = d[i + 1]; if (G > r && G > 130) { d[i] = 255; d[i + 1] = 190; d[i + 2] = 70; } else if (r > 240 && G < 130) { d[i] = 110; d[i + 1] = 90; d[i + 2] = 230; } }
  g.putImageData(im, 0, 0); const p = painter(g); p(10, 10, 3, 4, '#f2b48a'); p(10, 12, 3, 1, '#241a3c');
  return cv;
}
function buildPeople() {
  A.dress({}); A.npc = NPC.map(paintNPC); A.wink = paintWink();
}
let dressed = '';
A.dress = wear => { // paint Pip again in whatever Pip has on
  const key = Object.keys(wear).sort().join() + '.'; if (key === dressed) return; dressed = key; const P = A.pip, mk = (n, ...f) => P[n] = f.map(k => paintPip(n, k, wear));
  mk('idle', 0, 1, 2); mk('run', 0, 1, 2, 3, 4, 5); mk('jump', 0); mk('fall', 0); mk('climb', 0, 1); mk('swim', 0, 1); mk('glide', 0); mk('sleep', 0);
};
// ---- Smudges ----
function buildMobs() {
  const mk = (w, h, f) => { const c = mkCanvas(w, h); f(painter(c.getContext('2d'))); outline(c, '#c26bff', 170); return c; };
  const I = '#23153f', L = '#4a2f78';
  A.mob.blob = mk(20, 16, p => { p(3, 6, 14, 9, I); p(5, 3, 10, 4, I); p(2, 10, 16, 5, I); p(6, 4, 4, 2, L); p(4, 7, 2, 3, L); p(3, 14, 3, 1, L); });
  A.mob.flit = mk(20, 14, p => { p(6, 4, 8, 8, I); p(7, 3, 6, 1, I); p(7, 5, 3, 1, L); p(8, 12, 1, 1, I); p(12, 12, 1, 1, I); });
  A.mob.wing = mk(10, 8, p => { p(1, 2, 8, 3, L); p(1, 5, 3, 2, L); p(5, 5, 3, 1, L); });
  A.mob.spike = mk(20, 18, p => { p(4, 6, 12, 10, I); for (const [x, y] of [[5, 2], [9, 1], [13, 2], [1, 8], [17, 8], [2, 13], [16, 12]]) { p(x, y, 2, 5, '#ff6f9f'); p(x, y, 1, 2, '#ffd0e0'); } p(6, 7, 4, 2, L); });
  A.mob.puff = mk(18, 20, p => { p(2, 4, 14, 8, I); p(4, 2, 10, 3, I); p(5, 3, 4, 2, L); for (const x of [3, 7, 11, 14]) p(x, 12, 2, 5, L); });
  A.mob.shark = [0, 1].map(f => { // faces right; the tail swishes
    const c = mkCanvas(34, 20), p = painter(c.getContext('2d')), B = '#a3adbd', D = '#6b7690', H = '#d3dbe6', W = '#ffffff';
    p(8, 7, 20, 7, B); p(6, 8, 3, 5, B); p(12, 6, 13, 1, B); p(28, 8, 3, 4, B); p(31, 9, 1, 2, B); p(12, 7, 14, 1, H); p(28, 8, 2, 1, H);
    p(9, 13, 19, 2, W); p(13, 15, 11, 1, W); p(27, 12, 3, 2, W);
    p(16, 1, 2, 5, D); p(15, 2, 4, 4, D); p(14, 4, 6, 2, D); p(16, 14, 5, 2, D); p(15, 16, 4, 2, D); p(14, 18, 2, 1, D);
    p(4, 9, 3, 3, D); if (f) { p(1, 4, 3, 4, D); p(3, 7, 3, 3, D); p(3, 11, 2, 4, D); } else { p(2, 3, 2, 5, D); p(3, 7, 3, 3, D); p(2, 11, 3, 5, D); }
    p(20, 9, 1, 3, D); p(18, 9, 1, 3, D); p(23, 12, 7, 1, '#7a2f4a'); for (const x of [23, 25, 27, 29]) p(x, 13, 1, 1, '#fff'); outline(c, '#16263f'); return c; });
}

// ---- icons ----
const ICON = {
  berry(p) { p(3, 7, 5, 5, '#d8324f'); p(8, 9, 5, 5, '#d8324f'); p(4, 8, 2, 1, '#ffb0bd'); p(9, 10, 2, 1, '#ffb0bd'); p(6, 3, 1, 5, '#4f9a45'); p(7, 3, 5, 2, '#7cc65a'); p(9, 5, 1, 5, '#4f9a45'); },
  goo(p) { p(3, 6, 10, 7, '#3a2468'); p(5, 3, 6, 4, '#3a2468'); p(5, 5, 3, 2, '#8f5fd8'); p(4, 13, 2, 2, '#3a2468'); p(10, 13, 2, 1, '#3a2468'); },
  fluff(p) { p(2, 5, 12, 7, '#f6eaff'); p(4, 3, 8, 11, '#f6eaff'); p(4, 4, 3, 2, '#fff'); p(4, 11, 8, 2, '#cdb8e8'); p(9, 6, 2, 1, '#cdb8e8'); },
  coal(p) { p(3, 5, 10, 8, '#3a3446'); p(5, 3, 6, 3, '#3a3446'); p(5, 5, 3, 2, '#7a7290'); p(9, 9, 3, 2, '#221c30'); },
  copper(p) { p(2, 7, 12, 6, '#ee8a4a'); p(4, 5, 8, 2, '#ffc08a'); p(2, 11, 12, 2, '#b55f2c'); },
  crystal(p) { p(6, 2, 4, 11, '#d07bff'); p(6, 2, 1, 11, '#fbe6ff'); p(3, 7, 3, 7, '#b45fe8'); p(10, 6, 3, 8, '#b45fe8'); p(3, 7, 1, 6, '#f0c8ff'); },
  star(p) { p(7, 1, 2, 14, '#ffd84f'); p(1, 6, 14, 3, '#ffd84f'); p(4, 4, 8, 8, '#ffd84f'); p(3, 11, 3, 3, '#ffd84f'); p(10, 11, 3, 3, '#ffd84f'); p(6, 5, 3, 3, '#fffbd0'); },
  feather(p) { for (let i = 0; i < 9; i++) p(3 + i, 11 - i, 4, 3, i % 2 ? '#bfe8ea' : '#e8fbff'); p(2, 13, 2, 2, '#7a8aa0'); },
  jam(p) { p(4, 5, 8, 9, '#d8324f'); p(4, 5, 2, 9, '#ff8fa0'); p(3, 2, 10, 3, '#ffd166'); p(6, 8, 5, 4, '#fff2d8'); p(7, 9, 2, 2, '#d8324f'); },
  cocoa(p) { p(3, 6, 8, 8, '#fff2d8'); p(4, 5, 6, 2, '#6a3f2a'); p(11, 7, 3, 1, '#fff2d8'); p(13, 8, 1, 3, '#fff2d8'); p(11, 11, 3, 1, '#fff2d8'); p(5, 1, 1, 3, '#d8c8e8'); p(8, 2, 1, 2, '#d8c8e8'); p(5, 9, 4, 2, '#ff8fb0'); },
  bell(p) { p(5, 3, 6, 4, '#ffd257'); p(4, 7, 8, 4, '#ffd257'); p(2, 11, 12, 2, '#d89a34'); p(7, 1, 2, 2, '#d89a34'); p(7, 13, 2, 2, '#8f5a34'); p(5, 4, 1, 6, '#fff3b0'); },
  blanket(p) { p(2, 3, 12, 11, '#ff7a66'); p(2, 3, 6, 5, '#ffd166'); p(8, 8, 6, 6, '#7fe0b0'); p(2, 8, 6, 6, '#b58cff'); p(3, 4, 1, 1, '#fff'); p(12, 12, 1, 1, '#fff'); },
  helmet(p) { p(3, 3, 10, 10, '#bff0ff'); p(4, 2, 8, 12, '#bff0ff'); p(5, 4, 3, 2, '#fff'); p(3, 12, 10, 2, '#5fb0c8'); },
  hat(p) { p(3, 7, 10, 5, '#ff7a66'); p(2, 11, 12, 2, '#fff2d8'); p(6, 4, 4, 4, '#fffbd0'); p(5, 5, 6, 2, '#ffe07a'); p(7, 2, 2, 1, '#ffe07a'); },
  magnet(p) { p(3, 3, 4, 8, '#ff5a6a'); p(9, 3, 4, 8, '#5a8aff'); p(3, 9, 10, 4, '#8a5ad0'); p(3, 3, 4, 2, '#fff'); p(9, 3, 4, 2, '#fff'); },
  socks(p) { p(3, 2, 4, 8, '#7fe0b0'); p(3, 9, 6, 4, '#7fe0b0'); p(9, 3, 4, 7, '#ffd166'); p(9, 9, 5, 4, '#ffd166'); p(3, 2, 4, 2, '#fff'); p(9, 3, 4, 2, '#fff'); p(4, 12, 5, 1, '#3a8a68'); p(10, 12, 4, 1, '#b8862c'); },
  pillowpack(p) { p(3, 4, 10, 9, '#fff'); p(2, 6, 12, 5, '#fff'); p(3, 11, 10, 2, '#cdb8e8'); p(6, 7, 4, 2, '#ffb3c7'); p(1, 2, 3, 3, '#fff'); p(12, 2, 3, 3, '#fff'); },
  mitten(p) { p(4, 2, 7, 10, '#ff7a90'); p(11, 6, 3, 4, '#ff7a90'); p(4, 12, 7, 2, '#fff2d8'); p(5, 3, 2, 5, '#ffc0c8'); },
};
['#a5713f', '#a09aaa', '#ee8a4a', '#d07bff', '#ffd84f'].forEach((c, i) => ICON['thimble' + (i + 1)] = p => {
  p(5, 2, 6, 2, shade(c, .25)); p(4, 4, 8, 6, c); p(3, 10, 10, 4, c); p(3, 12, 10, 2, shade(c, -.3)); p(4, 4, 2, 8, shade(c, .35));
  for (const [x, y] of [[7, 5], [10, 5], [8, 7], [7, 9], [10, 9]]) p(x, y, 1, 1, shade(c, -.4));
});
const ELART = [
  ['.........##.', '......####l.', '....####l##.', '...###l####.', '..###l####..', '..##l#####..', '.##l#####...', '.#l####.....', '.l###.......', 'd...........', 'd...........', '............'],
  ['.....#......', '.....##.....', '..#..###....', '..#.####.#..', '..######.#..', '.########.#.', '.###l######.', '.##ll##l###.', '.##lll#ll##.', '.##llllll##.', '..##llll##..', '...######...'],
  ['.....#......', '.....##.....', '....####....', '....####....', '...######...', '..##l#####..', '..#l######..', '.##l#######.', '.##l#######.', '.##########.', '..########..', '...######...'],
  ['............', '...#####....', '..##...##...', '.......##.#.', '.########.##', 'l.........#.', '.##########.', '............', '..#####.....', '.......##...', '....##.##...', '.....###....'],
  ['............', '....####....', '..##ll###...', '.##l######..', '.#l########.', '.##########.', '###d########', '##ddd###d###', '#########dd#', '############', '.##########.', '............'],
  ['............', '..###..###..', '.##l#######.', '.#l########.', '.#l########.', '.##########.', '..########..', '...######...', '....####....', '.....##.....', '............', '............'],
];
function buildIcons() {
  for (const k in ITEMS) {
    const c = mkCanvas(16, 16), g = c.getContext('2d');
    if (ICON[k]) { ICON[k](painter(g)); outline(c, '#241a3c'); }
    else if (T[k] !== undefined) {
      const t = T[k];
      if (FANCY[t]) { g.drawImage(A.tile[t][0], 0, 0); if (k === 'torch') { const p = painter(g); p(6, 1, 4, 4, '#ffb347'); p(7, 0, 2, 4, '#ffe07a'); } outline(c, '#241a3c'); }
      else { g.imageSmoothingEnabled = false; g.drawImage(A.tile[t][0], 0, 0, 12, 12, 2, 2, 12, 12); const p = painter(g); p(2, 12, 12, 2, 'rgba(20,10,40,.3)'); p(2, 2, 12, 1, 'rgba(255,255,255,.35)'); outline(c, '#241a3c'); }
    }
    A.icon[k] = c;
  }
  EL.forEach((e, i) => A.el[i] = ascii(ELART[i], { '#': e.c, l: e.l, d: e.d }));
  A.elw = ELART.map(r => ascii(r, { '#': '#fffaf0', l: '#ffffff', d: '#fffaf0' }));
  const mk = (w, h, f, o) => { const c = mkCanvas(w, h); f(painter(c.getContext('2d'))); outline(c, o); return c; };
  A.shard = mk(16, 18, p => { p(6, 1, 4, 16, '#8ff0ff'); p(4, 4, 8, 9, '#8ff0ff'); p(4, 4, 3, 9, '#e0fdff'); p(6, 1, 2, 15, '#e0fdff'); p(10, 5, 2, 8, '#58b8e8'); p(8, 8, 1, 1, '#fff'); }, '#2a3f7a');
  A.statue = mk(24, 28, p => { p(3, 24, 18, 3, '#6a5f8a'); p(5, 21, 14, 3, '#8a80aa'); p(7, 10, 10, 11, '#a8a0c4'); p(6, 4, 12, 9, '#bdb6d6'); p(6, 4, 12, 1, '#e4dff4'); p(9, 8, 2, 1, '#4a4163'); p(14, 8, 2, 1, '#4a4163'); p(7, 2, 10, 2, '#a8a0c4'); p(15, 1, 5, 2, '#a8a0c4'); p(9, 13, 6, 4, '#8a80aa'); }, '#241a3c');
  A.glow = {};
  for (const [k, c] of Object.entries({ warm: '255,170,80', cool: '140,220,255', pink: '255,140,210', white: '255,255,255', gold: '255,220,110', green: '150,255,150', red: '255,90,50' })) {
    const s = mkCanvas(64, 64), g = s.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, `rgba(${c},.5)`); r.addColorStop(.4, `rgba(${c},.18)`); r.addColorStop(1, `rgba(${c},0)`); g.fillStyle = r; g.fillRect(0, 0, 64, 64); A.glow[k] = s;
  }
}
// ---- parallax backdrops: two layers per floor, 256px period ----
function buildBackdrops() {
  A.bg = FLOOR.map((f, i) => {
    const r = RNG(100 + i), far = mkCanvas(256, 160), near = mkCanvas(256, 160), F = painter(far.getContext('2d')), N = painter(near.getContext('2d'));
    const blob = (p, x, y, w, h, c) => { for (let j = 0; j < h; j++) { const t = 1 - j / h, hw = Math.round(w / 2 * Math.sqrt(1 - t * t)); for (const o of [-256, 0, 256]) p(x - hw + o, y + j, hw * 2, 1, c); } };
    const box = (p, x, y, w, h, c) => { for (const o of [-256, 0, 256]) p(x + o, y, w, h, c); };
    const s = f.sky[1], s0 = f.sky[0];
    if (i === 0) { // five suspiciously toe-like hills
      const c = mix(s, '#e9a98f', .45);
      [[24, 62], [78, 50], [126, 44], [172, 38], [214, 32]].forEach(([x, w], k) => { blob(F, x, 70 + k * 7, w, 100, c); blob(F, x - 2, 76 + k * 7, w * .5, 14, mix(c, '#fff2e0', .55)); });
      for (let k = 0; k < 6; k++) blob(N, k * 46 + 10, 108 + r.int(-6, 8), 80, 60, mix(s, '#4f9a55', .5));
    } else if (i === 1) {
      for (let k = 0; k < 6; k++) { const x = k * 43 + r.int(0, 10); box(F, x, 0, 12, 160, mix(s, '#3a5a4a', .3)); box(F, x + 2, 0, 2, 160, mix(s, '#8fb08a', .3)); }
      for (let k = 0; k < 4; k++) { const x = k * 64 + 12; box(N, x, 0, 20, 160, mix(s, '#2a3f3a', .6)); blob(N, x + 10, 60 + k * 14, 34, 24, mix(s, '#2a3f3a', .6)); }
    } else if (i === 2) {
      for (let k = 0; k < 7; k++) blob(F, k * 37 + 8, 90 + r.int(-20, 20), 40, 80, mix(s0, '#0f4a70', .35));
      for (let k = 0; k < 9; k++) box(N, k * 28 + 5, 70 + r.int(0, 40), 3, 90, mix(s0, '#0b3a55', .55));
    } else if (i === 3) {
      for (let k = 0; k < 4; k++) for (let j = 0; j < 160; j++) { const x = k * 64 + Math.round(18 * Math.sin(j / 160 * Math.PI)); box(F, x, j, 9, 1, '#5a4f86'); box(F, x, j, 2, 1, '#7a6fa8'); }
      for (let k = 0; k < 8; k++) blob(N, k * 32, 120 + r.int(-8, 10), 44, 50, '#1e183c');
    } else if (i === 4) {
      for (let k = 0; k < 5; k++) { box(F, k * 51 + 6, 0, 14, 160, '#7a2c3c'); box(F, k * 51 + 8, 0, 3, 160, '#a8404a'); box(F, k * 51 + 2, 40 + k * 17, 22, 8, '#8f3644'); }
      for (let k = 0; k < 7; k++) blob(N, k * 37, 116 + r.int(-10, 10), 46, 50, '#3a1428');
    } else if (i === 5) {
      for (let k = 0; k < 5; k++) { box(F, 0, k * 36, 256, 12, mix(s, '#ffffff', .35)); box(F, 0, k * 36 + 9, 256, 3, mix(s, '#a878a0', .35)); }
      for (let k = 0; k < 6; k++) { const x = r.int(0, 256), y = r.int(10, 140); blob(N, x, y, 40, 10, 'rgba(255,255,255,.55)'); }
    } else if (i === 6) {
      for (let k = 0; k < 5; k++) { const x = k * 51 + 20, h = r.int(50, 90); for (let j = 0; j < h; j++) box(F, x - (j * .5 | 0), 160 - h + j, j | 1, 1, j < 16 ? '#ffffff' : mix(s, '#6a90cc', .4)); }
      blob(N, 70, 100, 70, 60, '#5a7ab0'); blob(N, 160, 100, 70, 60, '#5a7ab0');
    } else if (i === 7) {
      for (let k = 0; k < 9; k++) { blob(F, k * 30, 30 + (k % 3) * 38, 60, 30, mix(s, '#ffb8d8', .3)); blob(F, k * 30, 34 + (k % 3) * 38, 44, 18, mix(s, '#c85f92', .3)); }
      for (let k = 0; k < 6; k++) blob(N, k * 45, 100 + r.int(-10, 20), 70, 60, mix(s0, '#2a1a5a', .4));
    } else {
      for (let k = 0; k < 90; k++) F(r.int(0, 255), r.int(0, 159), r.chance(.2) ? 2 : 1, 1, r.pick(['#fff', '#ffe9a8', '#c9b8ff']));
      for (let k = 0; k < 8; k++) { const x = k * 32, h = r.int(40, 90); for (let j = 0; j < h; j++) box(N, x - (j * .12 | 0), 160 - h + j, (j * .24 | 0) + 1, 1, '#2c1f58'); }
    }
    return { far, near };
  });
}
function buildArt() { buildTiles(); buildBlinks(); buildPeople(); buildMobs(); buildIcons(); buildBackdrops(); buildLands(); A.bg.push(...LANDART.bg); }
