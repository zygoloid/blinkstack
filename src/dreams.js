'use strict';
// ---------- dream rooms: 16x10 segments stacked into short towers, each bending one rule of the phone ----------
// # brick  = pillow (checkpoint)  g ghost  o bouncy  c crumble  A/B beat blocks  ^ spikes  ~ (wet rooms fill .)  v vent  * goal
const SEG = {
  plain: [
    ['................', '...###..........', '................', '........##......', '................', '...........###..', '................', '.............##.', '................', '......====......'],
    ['................', '...........###..', '................', '.......#........', '................', '..##............', '................', '...##...........', '................', '......====......'],
    ['................', '..##............', '................', '......#..#......', '................', '............##..', '........^.......', '..##...###......', '................', '......====......'],
  ],
  ghost: [
    ['................', '..ggg...........', '................', '......ggg.......', '................', '...........ggg..', '................', '..........ggg...', '................', '......====......'],
    ['................', '...........gggg.', '................', '......ggggg.....', '................', '.gggg...........', '................', '...ggg..........', '................', '......====......'],
    ['................', '.ggg............', '................', '....gg..........', '................', '.......gg...^...', '..........ggggg.', '................', '...........gggg.', '......====......'],
  ],
  bounce: [
    ['................', '..####..........', '................', '................', '................', '......^^........', '......##..oo....', '................', '............##..', '......====......'],
    ['................', '...###..........', '................', '................', '................', '................', '......^^.oo.....', '......##........', '............##..', '......====......'],
    ['................', '...###......^...', '............#...', '................', '................', '.........oo.....', '......^.........', '......#.........', '...........oo...', '......====......'],
  ],
  wet: [
    ['#..#############', '#..............#', '#.............^#', '############...#', '#..............#', '#v.............#', '####...#########', '#..............#', '#^............^#', '#.....====.....#'],
    ['#############..#', '#..............#', '#..^....^......#', '#...############', '#..............#', '#......^......v#', '#########...####', '#..............#', '#^.............#', '#.....====.....#'],
    ['#..##########..#', '#......##......#', '#..#........#..#', '#..#...^^...#..#', '#..##########..#', '#..............#', '#v....^..^....v#', '#...########...#', '#..............#', '#.....====.....#'],
  ],
  crumb: [
    ['................', '..cc............', '................', '......cc........', '................', '..........cc....', '................', '............cc..', '................', '......====......'],
    ['................', '............cc..', '................', '........c.......', '................', '....cc..........', '................', '..cc............', '................', '......====......'],
    ['................', '..##............', '................', '......cc.cc.....', '................', '............cc..', '................', '...cc..cc..cc...', '................', '......====......'],
  ],
  beat: [
    ['................', '..AAA...........', '................', '......BBB.......', '................', '..........AAA...', '................', '...........BBB..', '................', '......====......'],
    ['................', '...........BBB..', '................', '.......AA.......', '................', '..BBB...........', '................', '...AAA..........', '................', '......====......'],
    ['................', '..##............', '................', '......AA........', '................', '........BB......', '................', '...........AAB..', '................', '......====......'],
  ],
  gust: [ // ledges 3 and then 7 or 8 blocks up: a jump and two swipes lift Pip under 7, so neither can be skipped. The first two are written mirrored (see below)
    ['................', '................', '...........###..', '................', '................', '................', '..###...........', '................', '................', '......====......'],
    ['................', '................', '..........###...', '................', '................', '................', '..###...........', '................', '................', '......====......'],
    ['................', '..###...........', '................', '........^.......', '........#.......', '................', '...........###..', '................', '................', '......====......'],
  ],
};
// convention: every segment is entered on the right and left on the left, so any two can be stacked
for (const k in SEG) if (k !== 'wet') SEG[k] = SEG[k].map(s => /^\.{8}/.test(s[1]) ? s.map(r => [...r].reverse().join('')) : s);
const CAP = ['................', '................', '................', '................', '................', '.......*........', '................', '......####......', '...##......##...', '......====......'];
const FLIPROOM = (() => { // two corridors joined by a shaft; Jump turns gravity over
  const w = 46, rows = [];
  for (let y = 0; y < 17; y++) rows.push([...(y === 0 || y === 8 || y === 16 ? '#'.repeat(w) : '#' + '.'.repeat(w - 2) + '#')]);
  const sp = (y, a, b) => { for (let x = a; x <= b; x++) rows[y][x] = '^'; };
  sp(15, 9, 14); sp(9, 17, 22); sp(15, 25, 31); sp(9, 34, 37);
  for (let x = 41; x < 45; x++) rows[8][x] = '.';
  sp(7, 31, 37); sp(1, 24, 28); sp(7, 13, 20); sp(1, 7, 10);
  for (const x of [23, 24]) rows[16][x] = '='; for (const x of [40, 41, 42]) rows[16][x] = '='; for (const x of [21, 22, 23]) rows[8][x] = '=';
  for (const x of [2, 3, 4]) rows[16][x] = '='; rows[4][3] = '*';
  return rows.map(r => r.join(''));
})();
const DREAMS = [
  { n: 'The Bridge of Thumbs', hint: 'Ghost blocks turn solid where The Thumb touches them. Walk with one thumb, build with the other.', segs: ['ghost', 0, 'ghost', 1, 'ghost', 2] },
  { n: 'The Mattress', hint: 'Bouncy pads throw you high. Steer in the air. Mind the pins.', segs: ['bounce', 0, 'bounce', 1, 'plain', 2, 'bounce', 2] },
  { n: 'Ten Second Bath', hint: 'Even gills are asleep in here. You have ten seconds of air. Bubble vents top you up.', segs: ['wet', 0, 'wet', 1, 'wet', 2], wet: 1 },
  { n: 'Lights Out', hint: 'It is pitch dark. The Thumb is your torch: touch the dark to see it.', segs: ['plain', 0, 'crumb', 1, 'plain', 1, 'crumb', 0], dark: 1 },
  { n: 'Heartbeat', hint: 'Blocks swap on every beat, and the ink is rising. Keep to the rhythm.', segs: ['beat', 0, 'plain', 2, 'beat', 1, 'beat', 2], rise: .55 },
  { n: 'Finger Breeze', hint: 'You are the wind. Jump, then swipe up on the dream to throw Pip higher. Two swipes per jump.', segs: ['gust', 0, 'gust', 1, 'gust', 2], gust: 1 },
  { n: 'Hold That Thought', hint: 'Hold The Thumb anywhere on the dream and the beat stops. Let go and it runs again.', segs: ['beat', 2, 'crumb', 2, 'beat', 1, 'beat', 0], freeze: 1, fast: 1 },
  { n: 'Topsy', hint: 'Jump does not jump here. It turns the whole world over.', flip: 1 },
  { n: 'All At Once', hint: 'Ghosts, beats, breezes, and ink on your heels. You know all of this. Go!', segs: ['ghost', 0, 'beat', 1, 'gust', 0, 'bounce', 0, 'crumb', 0], gust: 1, freeze: 1, rise: .5 },
];
const CHMAP = { '#': 'dreambrick', '=': 'pillow', g: 'ghost', o: 'pad', c: 'crumble', A: 'beatA', B: 'beatB', '^': 'spike', v: 'vent', '*': 'goal' };
function buildDream(d) {
  let rows;
  if (d.flip) rows = FLIPROOM;
  else {
    rows = [];
    for (let i = 0; i < d.segs.length; i += 2) rows = SEG[d.segs[i]][d.segs[i + 1]].concat(rows);
    rows = CAP.concat(rows); if (!d.wet) for (let i = 0; i < 3; i++) rows.push('................');
    if (d.wet) rows.push('################', '################');
  }
  const w = new World(rows[0].length, rows.length, false); w.dream = d; w.soft = !d.flip && !d.wet;
  let start = null;
  rows.forEach((r, y) => [...r].forEach((ch, x) => {
    let t = CHMAP[ch] ? T[CHMAP[ch]] : 0;
    if (d.wet && ch === '.' && y > 8) t = T.water;
    w.t[y * w.w + x] = t; if (t === T.pillow) start = d.flip && start ? start : { x: x - 1, y: y - .5 };
  }));
  if (d.flip) start = { x: 3.5, y: 15.5 };
  w.start = start; w.ink = d.rise ? start.y + 9 : 1e9;
  return w;
}
// endless mode: segments shuffled for ever, tallest climb wins
function endlessDream(seed) {
  const r = RNG(seed), kinds = ['plain', 'ghost', 'bounce', 'crumb', 'beat', 'gust'], segs = [];
  for (let i = 0; i < 40; i++) { const k = i < 1 ? 'plain' : r.pick(kinds); segs.push(k, r.int(0, SEG[k].length - 1)); }
  return { n: 'The Long Dream', hint: 'It never ends. How high can you get before the ink catches you?', segs, gust: 1, freeze: 1, rise: .6, endless: 1 };
}
