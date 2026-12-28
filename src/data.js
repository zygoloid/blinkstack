'use strict';
// ---------- everything that is content rather than code ----------
const W = 64, FH = 48, FLOORS = 9, TOP = 32, BASE = 16, H = TOP + FH * FLOORS + BASE;
const floorTop = f => TOP + (FLOORS - 1 - f) * FH;           // first (highest) row of a floor
const floorOf = y => clamp(FLOORS - 1 - Math.floor((y - TOP) / FH), 0, FLOORS - 1);
const altitude = y => Math.max(0, Math.round((Away.on ? floorTop(LOW - 1) : H - BASE) - y));

// ---- tiles ----
// s solid, h thimble tier needed (9 = never), t seconds to dig, d drop, pl can be placed, o one-way, c climbable,
// L light, liq liquid, hurt, slip, bounce, fancy = drawn without block edges, anim = drawn live
const TILES = [], T = {}, TNAME = [];
function def(n, p) { T[n] = TILES.length; TNAME.push(n); TILES.push(Object.assign({ n, s: 1, h: 0, t: .5, d: n, pl: 1 }, p)); }
def('air', { s: 0, h: 9, d: null, pl: 0 });
def('grass', { d: 'dirt', pl: 0, t: .4 });
def('dirt', { t: .4 });
def('stone', { h: 1, t: .7 });
def('log', { t: .55 });
def('leaves', { t: .2, d: 'leaves' });
def('planks', { t: .4 });
def('sand', { t: .35 });
def('coal', { h: 1, t: .8, pl: 0 });
def('copper', { h: 2, t: 1, pl: 0 });
def('crystal', { h: 3, t: 1.1, pl: 0, L: .6 });
def('star', { h: 4, t: 1.3, pl: 0, L: .75 });
def('tough', { h: 9, d: null, pl: 0 });
def('cracked', { h: 9, d: null, pl: 0 });
def('ladder', { s: 0, t: .2, c: 1, fancy: 1 });
def('vine', { s: 0, t: .1, c: 1, fancy: 1, d: 'leaves', pl: 0 });
def('thorns', { s: 0, t: .4, hurt: 1, fancy: 1, d: null, pl: 0 });
def('torch', { s: 0, t: .1, L: 1, fancy: 1, anim: 1 });
def('bed', { s: 0, t: .4, fancy: 1 });
def('chest', { s: 0, h: 9, d: null, pl: 0, fancy: 1 });
def('door', { s: 0, h: 9, d: null, pl: 0, fancy: 1, L: .8, anim: 1 });
def('glass', { t: .2, fancy: 1 });
def('shroomstem', { t: .4, d: 'mushroom', pl: 0 });
def('shroomcap', { t: .4, d: 'mushroom', pl: 0, bounce: 15.5 });
def('mushroom', { s: 0, t: .1, fancy: 1 });
def('flower', { s: 0, t: .1, fancy: 1 });
def('berrybush', { s: 0, t: .3, fancy: 1, d: 'berry', pl: 0 });
def('kelp', { s: 0, t: .1, c: 1, fancy: 1, water: 1, pl: 0, anim: 1 });
def('coral', { t: .4 });
def('seastone', { h: 1, t: .7 });
def('shell', { s: 0, t: .1, fancy: 1, water: 1, pl: 0 });
def('bone', { h: 1, t: .7 });
def('basalt', { h: 2, t: .8 });
def('magma', { h: 2, t: .7, L: .55 });
def('obsidian', { h: 4, t: 1.8 });
def('lava', { s: 0, h: 9, d: null, pl: 0, liq: 2, L: .85, fancy: 1, anim: 1 });
def('water', { s: 0, h: 9, d: null, pl: 0, liq: 1, fancy: 1, anim: 1 });
def('cloud', { t: .2, o: 1, s: 0, fancy: 1 });
def('snow', { t: .25 });
def('ice', { h: 0, t: .6, slip: 1 });
def('icicle', { s: 0, t: .1, hurt: 1, fancy: 1, d: 'ice', pl: 0 });
def('gold', { h: 3, t: 1 });
def('brain', { h: 1, t: .6 });
def('bulb', { s: 0, t: .1, L: .9, fancy: 1 });
def('brick', { h: 1, t: .6 });
def('lamp', { t: .3, L: 1 });
def('pad', { t: .3, bounce: 22, fancy: 1 });
def('pipe', { h: 2, t: .8, d: 'copper', pl: 0 });
def('wind', { s: 0, h: 9, d: null, pl: 0, fancy: 1, anim: 1 });
def('vent', { s: 0, h: 9, d: null, pl: 0, fancy: 1, water: 1, anim: 1 });
def('bun', { s: 0, h: 9, d: null, pl: 1, fancy: 1, anim: 1 });
def('tuft', { s: 0, t: .05, fancy: 1, d: null, pl: 0 });
def('redleaves', { t: .2, d: 'leaves' });
def('wool', { t: .2 });
// dream-only tiles
def('ghost', { h: 9, s: 0, d: null, pl: 0, fancy: 1, anim: 1 });
def('beatA', { h: 9, s: 0, d: null, pl: 0, fancy: 1, anim: 1 });
def('beatB', { h: 9, s: 0, d: null, pl: 0, fancy: 1, anim: 1 });
def('crumble', { h: 9, s: 0, d: null, pl: 0, fancy: 1, anim: 1 });
def('goal', { s: 0, h: 9, d: null, pl: 0, fancy: 1, anim: 1, L: 1 });
def('pillow', { h: 9, d: null, pl: 0 });
def('dreambrick', { h: 9, d: null, pl: 0 });
def('spike', { s: 0, h: 9, hurt: 1, fancy: 1, d: null, pl: 0 });
def('ink', { s: 0, h: 9, d: null, pl: 0, liq: 2, fancy: 1, anim: 1 });
// the other giants' own blocks. Only ever add at the end: saves hold these numbers
def('pancake', { t: .25, col: '#e8b05c' });
def('syrup', { s: 0, h: 9, d: null, c: 1, fancy: 1, pl: 0, col: '#c8742a' });
def('butter', { t: .2, slip: 1, col: '#ffe680' });
def('china', { h: 1, t: .6, col: '#f2f6ff' });
def('toast', { t: .3, col: '#d89a50' });
def('steel', { h: 3, t: 1, d: 'copper', pl: 0, col: '#aab4c8' });
def('toaster', { h: 3, t: 1, d: 'copper', pl: 0, bounce: 25, L: .6, col: '#ff8a4a' });
def('cheese', { t: .35, col: '#ffd45a' });
def('moonrock', { h: 1, t: .6, col: '#c4c8de' });
def('panel', { t: .5, d: 'planks', pl: 0, col: '#8a5a48' });
def('carpet', { t: .25, col: '#c03a55' });
def('marble', { h: 1, t: .7, col: '#e8e0ee' });
def('coins', { t: .2, d: 'gold', pl: 0, col: '#ffd257' });
def('shelf', { s: 0, h: 9, d: null, c: 1, fancy: 1, pl: 0, col: '#9a6a48' });
def('jelly', { t: .3, bounce: 20, col: '#ff8fc0' });
def('toyred', { t: .4, col: '#f0605a' });
def('toyblue', { t: .4, col: '#5aa0f0' });
def('toyyellow', { t: .4, col: '#ffd050' });
def('moss', { t: .3, col: '#3f7a68' });
def('glowcap', { t: .3, bounce: 18, L: .75, col: '#7af0d8' });
def('stalk', { s: 0, h: 9, d: null, c: 1, fancy: 1, pl: 0, col: '#8ac8b0' });
def('lantern', { s: 0, t: .1, L: 1, fancy: 1, col: '#ffd080' });
def('paper', { t: .25, col: '#f6f2e6' });
def('crgreen', { t: .3, col: '#6cc05a' });
def('crred', { t: .3, col: '#f06a60' });
def('crblue', { t: .3, col: '#5a9cf0' });
def('cryellow', { t: .3, col: '#ffd040' });
def('crpurple', { t: .3, col: '#b07ae8' });
def('scribble', { s: 0, h: 9, d: null, c: 1, fancy: 1, pl: 0, col: '#8a84a0' });
const SOLID = new Uint8Array(256), CLIMB = new Uint8Array(256), LIQ = new Uint8Array(256), LIGHT = new Float32Array(256),
  ONEWAY = new Uint8Array(256), HURT = new Uint8Array(256), WET = new Uint8Array(256), ANIM = new Uint8Array(256), FANCY = new Uint8Array(256);
TILES.forEach((t, i) => {
  SOLID[i] = t.s; CLIMB[i] = t.c || 0; LIQ[i] = t.liq || 0; LIGHT[i] = t.L || 0; ONEWAY[i] = t.o || 0;
  HURT[i] = t.hurt || 0; WET[i] = (t.liq === 1 || t.water) ? 1 : 0; ANIM[i] = t.anim || 0; FANCY[i] = t.fancy || 0;
});

// ---- items ----
const ITEMS = {
  dirt: 'Dirt', stone: 'Stone', log: 'Log', leaves: 'Leaves', planks: 'Planks', sand: 'Sand', coal: 'Coal', copper: 'Copper',
  crystal: 'Crystal', star: 'Starstone', ladder: 'Ladder', torch: 'Torch', bed: 'Travel Bed', glass: 'Glass', mushroom: 'Mushroom',
  flower: 'Flower', berry: 'Berry', kelp: 'Kelp', coral: 'Coral', seastone: 'Seastone', shell: 'Shell', bone: 'Bone Block',
  basalt: 'Basalt', magma: 'Magma', obsidian: 'Obsidian', cloud: 'Cloud', snow: 'Snow', ice: 'Ice', gold: 'Gold Brick', brain: 'Think Block',
  bulb: 'Bright Idea', brick: 'Brick', lamp: 'Crystal Lamp', pad: 'Bouncy Pad', bun: 'Boom Bun', wool: 'Wool', goo: 'Ink Goo', fluff: 'Fluff', feather: 'Feather',
  pancake: 'Pancake', butter: 'Butter Block', china: 'China', toast: 'Toast', cheese: 'Moon Cheese', moonrock: 'Moon Rock', carpet: 'Carpet', marble: 'Marble',
  jelly: 'Jelly Block', toyred: 'Red Toy Block', toyblue: 'Blue Toy Block', toyyellow: 'Yellow Toy Block', moss: 'Night Moss', glowcap: 'Glowcap', lantern: 'Lantern',
  paper: 'Paper', crgreen: 'Green Crayon Block', crred: 'Red Crayon Block', crblue: 'Blue Crayon Block', cryellow: 'Yellow Crayon Block', crpurple: 'Purple Crayon Block',
  jam: 'Berry Jam', cocoa: 'Hot Cocoa', bell: 'Friend Bell', blanket: 'Giant Blanket',
  thimble1: 'Bark Thimble', thimble2: 'Stone Thimble', thimble3: 'Copper Thimble', thimble4: 'Crystal Thimble', thimble5: 'Star Thimble',
  helmet: 'Bubble Helmet', hat: 'Lantern Cap', magnet: 'Lucky Magnet', socks: 'Grippy Socks', pillowpack: 'Cloud Pack', mitten: 'Long Mitten',
};
const ITEM_INFO = {
  jelly: 'Wobbles. Build with it and bounce at home.', glowcap: 'Glows and bounces. Does not taste of feet.', cheese: 'Mostly holes.', butter: 'Slippery. You were warned.', lantern: 'Smudges will not appear near light.',
  jam: 'Tussle: heals your team. Petting: makes a Blink trust you faster.', cocoa: 'Tap to refill your hearts.', bell: 'Tap to call a wild Blink to you.',
  bun: 'Place it, then run. Digs a crater.', bed: 'Place it and touch it to move your wake-up spot.', pad: 'Bounces you very high.',
  goo: 'What bad dreams are made of. Sticky.', fluff: 'Flits are stuffed with it. Clouds too.', feather: 'Dropped by Flits up in the Windpipe.',
  shell: 'You can hear a tummy rumble in it.', bulb: 'Somebody up here had a thought.', magma: 'Warm. Like a heartbeat.', blanket: 'Big enough for... whom, exactly?',
  bone: 'Funny place for a bone.', torch: 'Smudges will not appear near light.', mushroom: 'Smells of feet. This is normal here.',
};
// passive gadgets are used the moment they are made
const GADGETS = ['thimble1', 'thimble2', 'thimble3', 'thimble4', 'thimble5', 'helmet', 'hat', 'magnet', 'socks', 'pillowpack', 'mitten'];
const WEAR = ['hat', 'helmet', 'magnet', 'mitten', 'pillowpack', 'socks']; // the ones Pip puts on; thimbles go on The Thumb
const RECIPES = [ // a, count, b, count, out, count, note
  ['log', 1, 'log', 1, 'planks', 6, 'Good for building up.'],
  ['planks', 4, 'log', 2, 'thimble1', 1, 'Fits The Thumb. Digs stone and coal.'],
  ['planks', 1, 'log', 1, 'ladder', 5, 'Goes up. Also down.'],
  ['log', 1, 'coal', 1, 'torch', 4, 'Keeps Smudges away.'],
  ['berry', 3, 'mushroom', 1, 'jam', 2, 'Blinks go wobbly for it.'],
  ['stone', 8, 'goo', 2, 'thimble2', 1, 'Digs copper. Digs everything faster.'],
  ['copper', 6, 'coal', 4, 'thimble3', 1, 'Digs crystal, basalt and gold.'],
  ['crystal', 6, 'copper', 5, 'thimble4', 1, 'Digs starstone and obsidian.'],
  ['star', 5, 'crystal', 6, 'thimble5', 1, 'The Thumb is now ridiculous.'],
  ['mushroom', 2, 'goo', 2, 'pad', 1, 'Boing.'],
  ['coal', 2, 'goo', 1, 'bun', 2, 'Fresh from the oven. Stand back.'],
  ['sand', 2, 'coal', 1, 'glass', 4, 'See-through.'],
  ['glass', 4, 'kelp', 3, 'helmet', 1, 'Hold your breath for 30 seconds.'],
  ['copper', 3, 'torch', 2, 'hat', 1, 'You glow in the dark. Forever.'],
  ['planks', 6, 'fluff', 3, 'bed', 1, 'A bed you can carry.'],
  ['copper', 3, 'shell', 2, 'bell', 2, 'Ding. A wild Blink comes to say hello.'],
  ['copper', 4, 'crystal', 2, 'magnet', 1, 'Blocks sometimes give you two.'],
  ['goo', 4, 'fluff', 4, 'socks', 1, 'No more sliding on ice.'],
  ['berry', 2, 'shell', 1, 'cocoa', 2, 'Refills your hearts.'],
  ['mushroom', 3, 'coal', 1, 'cocoa', 1, 'Refills your hearts. Tastes of feet.'],
  ['stone', 2, 'stone', 2, 'brick', 4, 'Smart.'],
  ['crystal', 1, 'torch', 1, 'lamp', 2, 'Never goes out.'],
  ['fluff', 2, 'fluff', 2, 'wool', 4, 'Soft underfoot.'],
  ['cloud', 6, 'feather', 4, 'pillowpack', 1, 'Wings and kite last twice as long.'],
  ['copper', 4, 'feather', 3, 'mitten', 1, 'The Thumb reaches further.'],
  ['cloud', 10, 'fluff', 8, 'blanket', 1, 'It just keeps going.'],
];

// ---- elements ----
const EL = [
  { n: 'Leaf', c: '#5cc75a', d: '#2f7d3f', l: '#b4f08a', power: 'Vine Rope', pd: 'grows a climbing vine straight up' },
  { n: 'Ember', c: '#ff7043', d: '#b8322c', l: '#ffd06b', power: 'Warm Burp', pd: 'melts ice, burns thorns, lights the dark' },
  { n: 'Tide', c: '#3fa7f0', d: '#2158b0', l: '#a8ecff', power: 'Big Bubble', pd: 'refills your air and cools lava to stone' },
  { n: 'Gust', c: '#b58cff', d: '#6a45c0', l: '#ecdcff', power: 'Whoosh', pd: 'blows you high into the air' },
  { n: 'Stone', c: '#c79a5e', d: '#7a5433', l: '#f0d6a0', power: 'Headbutt', pd: 'smashes a tunnel through blocks' },
  { n: 'Heart', c: '#ff6f9f', d: '#b03468', l: '#ffd0e0' },
];
const BEATS = [4, 0, 1, 2, 3]; // BEATS[a] = the element a is strong against
const typeMult = (a, d) => a > 4 || d > 4 ? 1 : BEATS[a] === d ? 1.7 : BEATS[d] === a ? .6 : 1;

// ---- Blinks ----
// c: body, top/side/tail/tex: art features (art.js), s: body size
const BL = (n, e, evo, s, c, a, o, d) => Object.assign({ n, e, evo, s, c, a, d }, o);
const DEX = [
  BL('Mossby', 0, [1, 14], [13, 11], '#6cc04a', '#ffb3c7', { top: 'sprout', tex: 'moss', tail: 'none' }, 'Naps in lawns. You have almost certainly sat on one.'),
  BL('Mosshog', 0, [2, 28], [17, 13], '#4fa845', '#d98c4a', { top: 'bush', tex: 'moss', side: 'tusk' }, 'Grows a hedge on its back and is very proud of the trimming.'),
  BL('Grovetusk', 0, 0, [21, 17], '#3d8a42', '#e8d9a8', { top: 'tree', tex: 'moss', side: 'tusk' }, 'A small forest that has learned to walk. Birds pay it rent.'),
  BL('Cindle', 1, [4, 14], [12, 11], '#ff8a4c', '#ffe07a', { top: 'candle', tex: 'plain' }, 'Blows itself out when startled, then acts as if nothing happened.'),
  BL('Toastie', 1, [5, 28], [17, 13], '#e8643c', '#ffd36b', { top: 'toast', tex: 'stripes', side: 'arms' }, 'Always pops up. Nobody has ever been ready for it.'),
  BL('Kilnox', 1, 0, [21, 17], '#c2452f', '#ffb347', { top: 'horns', tex: 'brick', side: 'arms', belly: 'fire' }, 'An oven with feelings. Bakes when happy. Bakes more when sad.'),
  BL('Dribble', 2, [7, 14], [12, 11], '#57b6f5', '#d5f6ff', { top: 'drip', tex: 'plain' }, 'It is not crying. It is just like this.'),
  BL('Splosh', 2, [8, 28], [17, 13], '#3b93e0', '#bff0ff', { top: 'fin', tex: 'wave', side: 'fins' }, 'Every step is a puddle. Every puddle is a joy.'),
  BL('Tidalump', 2, 0, [21, 17], '#2a6cc4', '#9fe8ff', { top: 'wavehat', tex: 'wave', side: 'fins' }, 'Comes in twice a day. Goes out twice a day. Never says where.'),
  BL('Pebbit', 4, [10, 14], [12, 10], '#a9a3a0', '#ffc4d0', { top: 'longears', tex: 'speck' }, 'Half pebble, half rabbit, whole menace to garden paths.'),
  BL('Cobblin', 4, [11, 28], [16, 14], '#8e8a92', '#e9b44c', { top: 'ears', tex: 'brick', side: 'arms' }, 'Collects interesting rocks. All rocks are interesting.'),
  BL('Bouldozer', 4, 0, [22, 17], '#77707e', '#f2c14e', { top: 'horns', tex: 'brick', side: 'arms' }, 'Pushes things. Asks later. Actually it never asks.'),
  BL('Fluffin', 3, [13, 14], [13, 11], '#f3e6ff', '#c9a4ff', { top: 'tuft', tex: 'fluff' }, 'A muffin made of wind. Please do not eat it.'),
  BL('Puffalo', 3, [14, 28], [17, 13], '#dcc6ff', '#9f7be0', { top: 'horns', tex: 'fluff', tail: 'puff' }, 'Herds of them roam the ceiling. They think it is the floor.'),
  BL('Nimbuffalo', 3, 0, [22, 17], '#b79df0', '#fff3b0', { top: 'cloudhorn', tex: 'fluff', tail: 'puff' }, 'Rains a little when it laughs.'),
  BL('Shroomf', 0, [16, 18], [12, 10], '#f2dfc0', '#e25555', { top: 'cap', tex: 'plain' }, 'Goes "shroomf" when you press it. That is where the name is from.'),
  BL('Shroomboom', 0, 0, [18, 14], '#e9d0a6', '#a93fc2', { top: 'bigcap', tex: 'speck' }, 'One spore can fill a room with giggling.'),
  BL('Kelpup', 2, [18, 18], [13, 10], '#4db899', '#c9f27a', { top: 'kelp', tex: 'plain', tail: 'fin' }, 'Fetches sticks. The sticks are also kelp. So is the pup.'),
  BL('Kelpointer', 2, 0, [18, 13], '#2f9480', '#d8ff8a', { top: 'kelp', tex: 'stripes', tail: 'fin', side: 'fins' }, 'Points at treasure. Points at lunch. Mostly lunch.'),
  BL('Frostbit', 2, [20, 28], [12, 11], '#cdefff', '#ff9ec2', { top: 'beanie', tex: 'speck' }, 'Bites, but only a bit. It is in the name.'),
  BL('Blizzbit', 2, 0, [18, 15], '#a9def5', '#6f9cff', { top: 'icehorn', tex: 'crystal' }, 'Leaves the door open wherever it goes.'),
  BL('Matchick', 1, [22, 18], [11, 11], '#ffd45c', '#ff5a3c', { top: 'match', tex: 'plain', side: 'wings', beak: 1 }, 'Hatched too close to the Hearth. Regrets nothing.'),
  BL('Flarooster', 1, 0, [17, 15], '#ff9d3c', '#e0342f', { top: 'comb', tex: 'fluff', side: 'wings', beak: 1, tail: 'flame' }, 'It is always morning somewhere. It will tell you so.'),
  BL('Ribbo', 4, [24, 22], [14, 10], '#efe8d2', '#8fd06a', { top: 'frogeyes', tex: 'ribs' }, 'A frog made of ribs. The ribs are not its own.'),
  BL('Ribbaron', 4, 0, [19, 14], '#e0d5b4', '#9a5fd0', { top: 'crown', tex: 'ribs', side: 'arms' }, 'Claims to own the whole Ribstone. Has no paperwork.'),
  BL('Zappet', 3, [26, 28], [12, 11], '#ffe65c', '#5a4a9c', { top: 'antenna', tex: 'plain', tail: 'bolt' }, 'A small idea with a lot of energy.'),
  BL('Voltergeist', 3, 0, [18, 15], '#8f7bff', '#fff06b', { top: 'bolt', tex: 'swirl', side: 'arms', nofeet: 1 }, 'Haunts plugs. Moves your keys. Hums.'),
  BL('Crystabel', 4, 0, [15, 14], '#c78bff', '#ffd9ff', { top: 'crystal', tex: 'crystal' }, 'Rings when she blinks. Knows it. Blinks a lot.'),
  BL('Magmutt', 1, 0, [16, 12], '#5a3a44', '#ff6a2b', { top: 'ears', tex: 'magma', tail: 'flame' }, 'Good dog. Hot dog. (It has heard that one.)'),
  BL('Chestnut', 4, 0, [16, 13], '#b9783f', '#ffd257', { top: 'lid', tex: 'wood' }, 'Was hiding in a chest. Was the chest.'),
  BL('Snoozle', 3, 0, [16, 12], '#8fa4e8', '#ffe9a8', { top: 'nightcap', tex: 'plain', sleepy: 1 }, 'Has never once been awake. Wins tussles anyway.'),
  BL('Thornet', 0, 0, [13, 11], '#b7d14a', '#4a3b2a', { top: 'antenna', tex: 'stripes', side: 'wings' }, 'A bush that buzzes. Best not to prune it.'),
  BL('Stumpkin', 0, 0, [25, 20], '#c98a4b', '#ff9f43', { top: 'stump', tex: 'wood', side: 'roots', boss: 1 }, 'Plugged the hole at the top of the meadow. Thought it was a chair.'),
  BL('Hootenanny', 3, 0, [25, 21], '#a5825e', '#ffe08a', { top: 'owl', tex: 'fluff', side: 'bigwings', beak: 1, boss: 1 }, 'Throws the loudest party in the forest. Nobody else is invited.'),
  BL('Glubbus', 2, 0, [27, 20], '#4fc0b8', '#ff8fb0', { top: 'fin', tex: 'wave', side: 'fins', boss: 1 }, 'The rumbling you heard was Glubbus. Mostly.'),
  BL('Ossidian', 4, 0, [26, 21], '#4a4468', '#f1ead0', { top: 'bonehorn', tex: 'ribs', side: 'arms', boss: 1 }, 'Keeps time in the dark by tapping on the ribs.'),
  BL('Furnest', 1, 0, [26, 21], '#7a3b3f', '#ffb03b', { top: 'chimneys', tex: 'brick', side: 'arms', belly: 'fire', boss: 1 }, 'Beats sixty times a minute. Is not a drum.'),
  BL('Gustavo', 3, 0, [26, 20], '#9ee0e8', '#ff8c69', { top: 'moustache', tex: 'swirl', side: 'bigwings', nofeet: 1, boss: 1 }, 'In, out, in, out. Sings opera on the outs.'),
  BL('Sneezard', 2, 0, [27, 21], '#bfe4ff', '#ff6b6b', { top: 'icehorn', tex: 'crystal', side: 'arms', rednose: 1, boss: 1 }, 'Ah... ah... (Stand to one side of this one.)'),
  BL('Overthinker', 3, 0, [27, 21], '#ff9fc4', '#fff27a', { top: 'brain', tex: 'swirl', side: 'arms', boss: 1, fickle: 1 }, 'Has considered every way this could go. Did not consider you.'),
  BL('Nod', 5, 0, [28, 24], '#7d8f5a', '#ffd166', { top: 'crown', tex: 'moss', boss: 1 }, 'You climbed all the way up without once asking what you were climbing.'),
  BL('Nightmare', 5, 0, [28, 24], '#2a1a4a', '#ff4f8b', { top: 'inkhorn', tex: 'swirl', side: 'arms', boss: 1, nofeet: 1, hidden: 1 }, 'Only a bad dream.'),
];
const NIGHTMARE = 41, NOD = 40, CHESTNUT = 29;
const statHP = L => Math.round(26 + L * 5.2), statATK = L => 6 + L * 1.35;
const xpNeed = L => 14 + L * 7;
const xpShare = (xp, mine, foe) => xp * clamp(1 + (foe - mine) * .14, .15, 1.8);   // catching up is quick, getting ahead is slow

// ---- floors ----
const FLOOR = [
  { n: 'Footing Meadow', sub: 'It has to start somewhere', sky: ['#ffd9a0', '#7cc8f0'], amb: 1, el: [0, 0, 4, 3, 2, 1], wild: [9, 12, 9, 12, 15, 0], boss: 32, mobs: ['blob'],
    ab: 'climb', key: 0, bpm: 66, scale: [0, 2, 4, 7, 9] },
  { n: 'Kneedle Forest', sub: 'Mind the bendy bit', sky: ['#f7b267', '#5b8f7b'], amb: .82, el: [0, 0, 0, 1, 3, 4], wild: [15, 31, 21, 12, 31, 0], boss: 33, mobs: ['blob', 'flit'],
    ab: 'hop', key: 2, bpm: 68, scale: [0, 2, 3, 7, 9] },
  { n: 'Belly Lagoon', sub: 'Something down here is gurgling', sky: ['#1f6f9c', '#7ad7e0'], amb: .8, el: [2, 2, 2, 0, 3, 4], wild: [17, 6, 17, 17, 6, 0], boss: 34, mobs: ['puff', 'blob'],
    ab: 'gills', key: -3, bpm: 60, scale: [0, 2, 4, 7, 11] },
  { n: 'Ribstone Caves', sub: 'Tall white arches. Very evenly spaced', sky: ['#2a2350', '#3b2f63'], amb: .1, el: [4, 4, 4, 1, 0, 3], wild: [23, 9, 23, 27, 10, 9], boss: 35, mobs: ['flit', 'spike', 'blob'],
    ab: 'stomp', key: -5, bpm: 62, scale: [0, 3, 5, 7, 10] },
  { n: 'Hearthfire', sub: 'Thump-thump. Thump-thump', sky: ['#ff6b3d', '#5a1f3c'], amb: .5, el: [1, 1, 1, 4, 2, 0], wild: [28, 21, 28, 3, 22, 3], boss: 36, mobs: ['spike', 'blob', 'flit'],
    ab: 'ember', key: -2, bpm: 74, scale: [0, 2, 3, 7, 8] },
  { n: 'The Windpipe', sub: 'In... and out... and in...', sky: ['#bfe8ea', '#e8b7c8'], amb: 1, el: [3, 3, 3, 2, 0, 1], wild: [13, 25, 12, 31, 25, 13], boss: 37, mobs: ['flit', 'flit', 'puff'],
    ab: 'kite', key: 4, bpm: 64, scale: [0, 2, 4, 6, 9] },
  { n: 'Coldnose Glacier', sub: 'Two caves, side by side', sky: ['#e8f4ff', '#8fb6e8'], amb: .95, el: [2, 2, 3, 3, 4, 1], wild: [19, 19, 7, 20, 19, 13], boss: 38, mobs: ['spike', 'flit', 'blob'],
    ab: 'wings', key: 5, bpm: 58, scale: [0, 2, 4, 7, 9] },
  { n: 'The Brainstorm', sub: 'Where all the ideas are', sky: ['#5c3f99', '#f08bb8'], amb: .75, el: [3, 3, 1, 2, 0, 4], wild: [25, 30, 26, 30, 25, 27], boss: 39, mobs: ['flit', 'spike', 'puff'],
    ab: 'bigwings', key: -1, bpm: 72, scale: [0, 2, 4, 6, 10] },
  { n: 'The Crown', sub: 'Shh', sky: ['#1a1440', '#4a2f7a'], amb: .55, el: [0, 1, 2, 3, 4, 3], wild: [14, 30, 26, 24, 5, 8], boss: 41, mobs: ['spike', 'flit', 'blob', 'puff'],
    ab: null, key: 0, bpm: 56, scale: [0, 2, 4, 7, 9] },
];
FLOOR.forEach((f, i) => { f.th = i; });                        // th: what kind of floor it is. On another giant the same place can hold a different kind
const th = f => FLOOR[f].th;
const wildLevel = (f, r = .5) => Math.round((FLOOR[f].lv || 2 + f * 4) + r * 2);

const ABILITY = {
  climb: { n: 'Gecko Gloves', d: 'Push into any wall to climb it. Jump to leap off.', c: '#7be08a' },
  hop: { n: 'Cloud Hop', d: 'Tap Jump again in mid-air for a second jump.', c: '#e6d6ff' },
  gills: { n: 'Borrowed Gills', d: 'Breathe underwater for as long as you like.', c: '#7fe3ff' },
  stomp: { n: 'Bottom Drop', d: 'In mid-air, pull the moon down and tap Jump. Breaks cracked blocks.', c: '#e6b36a' },
  ember: { n: 'Ember Socks', d: 'Walk on lava as if it were warm custard.', c: '#ff9a4d' },
  kite: { n: 'Nightcap Kite', d: 'Hold Jump while falling to glide. Ride the winds up.', c: '#ff9fb8' },
  wings: { n: 'Pillow Wings', d: 'Hold Jump in the air to fly, until your wings get tired.', c: '#ffffff' },
  bigwings: { n: 'Lucid Wings', d: 'Your wings never get tired. You are flying. Actually flying.', c: '#ffe27a' },
};

// ---- people ----
const NPC = [
  { n: 'Granny Yawn', c: '#c06fb0', hair: '#eceaf5', want: ['berry', 5],
    hi: ['Oh! It is you! And... oh my goodness. THE THUMB.', 'We tell stories about you, Thumb. The great finger from the sky. You are bigger than I thought.',
      'Pip here wants to climb the tower. Nobody has ever reached the top. Everybody who tries gets sleepy.', 'You two should go together. Pip does the walking. Thumb does the poking.'],
    ask: 'I would trade my Dream Shard for 5 berries. The red bushes have them. Touch a bush and hold.', done: 'Lovely. Here is the shard. It hums when the tower snores. Towers do not snore, of course. Silly me.',
    after: ['The hole in the ceiling is plugged by a big wooden fellow. He needs three shards before he will even open one eye.', 'The ground here is lumpy. Five big lumps in a row. I have always wondered about that.'] },
  { n: 'Barnaby Doze', c: '#4f8f6a', hair: '#7a4a2a', want: ['mushroom', 6],
    hi: ['Careful, the floor bends here. Once a year the whole forest goes KNEEE-ow. Then it stops.', 'I am a mushroom man. I mean I like mushrooms. I am a man.'],
    ask: 'Bring me 6 mushrooms and you can have this shard. The big bouncy ones count.', done: 'Beauties! Take the shard. It keeps humming at me when I am trying to nap.',
    after: ['Tap the caps of the big mushrooms? No, no. JUMP on them.', 'Hootenanny sits in the ceiling. Wind-type. Stone settles wind nicely.'] },
  { n: 'Captain Drowse', c: '#3f6fb0', hair: '#e8a24a', want: ['shell', 4],
    hi: ['Ahoy! Mind the water. You can hold your breath for ten seconds, and it is a long way up.', 'Bubble vents give you air. Sand and coal make glass. Glass and kelp make a fine helmet.'],
    ask: 'I collect shells. Four would do. They lie on the seabed.', done: 'You can hear the sea in these! Well. You can hear... digestion. Here, one shard.',
    after: ['The water tastes a bit like soup. I have stopped asking why.', 'Glubbus is made of water. Water hates a good strong wind.'] },
  { n: 'Professor Nodwell', c: '#7a6ad0', hair: '#d0d0e0', want: ['bone', 8],
    hi: ['Remarkable! These arches are all exactly the same distance apart. And they curve. As if around something.', 'And that thumping from upstairs... No. No, that would be absurd.'],
    ask: 'Fetch me 8 bone blocks for a sample and I will part with my shard.', done: 'Calcium! Pure calcium! Like a... like a rib. Ha! Ha ha. Take the shard. I need to sit down.',
    after: ['Do not look at the map with the lights off.', 'Cracked blocks laugh at thumbs. You need a bottom.'] },
  { n: 'Smith Snorey', c: '#b5533c', hair: '#3a2a2a', want: ['magma', 6],
    hi: ['LOUD, ISN\'T IT? THUMP-THUMP, ALL DAY. YOU GET USED TO IT.', 'I came here to turn it off. Found I did not want to.'],
    ask: 'SIX MAGMA BLOCKS. FOR MY FEET. THEY GET COLD. THEN YOU GET THE SHARD.', done: 'TOASTY. HERE IS YOUR SHARD. LISTEN - IT BEATS IN TIME.',
    after: ['WATER BEATS FIRE. EVERYBODY KNOWS THAT. FURNEST KNOWS THAT.', 'WHEN YOU CAME IN, IT SPED UP A BIT. I THINK IT LIKES YOU.'] },
  { n: 'Lulla Bye', c: '#e08aa0', hair: '#f5d76a', want: ['feather', 5],
    hi: ['Hold on to something! It breathes out in a moment.', 'It. The wind. I mean the wind breathes. Winds do that.'],
    ask: 'I am making a kite. Flits drop feathers up here. Bring me 5?', done: 'Perfect! It will fly all the way to the nose! ...I said "nose". Why did I say nose?',
    after: ['Purple air goes up. Open your kite in it.', 'Gustavo sings very well. A stone in his way stops him, though.'] },
  { n: 'Sir Napalot', c: '#8fa0c0', hair: '#5a4a3a', want: ['jam', 3],
    hi: ['B-b-brave travellers! I came up here on a dare. That was... what year is it?', 'Beware the two great caves. Every few minutes they... sniff.'],
    ask: 'J-jam. Three pots of berry jam. I am begging you.', done: 'Oh that is good. That is very good. The shard is yours. I was using it as a hot water bottle.',
    after: ['If you hear "ah... ah..." then hide behind something.', 'Sneezard is ice, and ice is only water. Give it wind.'] },
  { n: 'Ms. Insomnia', c: '#c04f8f', hair: '#2a2a4a', want: ['bulb', 5],
    hi: ['Shh. If you stand very still you can hear it thinking.', 'I have not slept for years. So I worked it out. The meadow. The knees. The belly. You see it too, Thumb, don\'t you?', 'It has been having bad dreams. The Smudges drip down from up there.'],
    ask: 'Bring me 5 bright ideas. The glowing bulbs. I want to read by them.', done: 'So bright. Take the shard. Be gentle with it, up there. It does not know we are here.',
    after: ['The Overthinker changes its mind every turn. Watch the badge.', 'You have been poking it this whole time, Thumb. Poke, poke, poke. And it never once woke up.'] },
  { n: 'Granny Yawn', c: '#c06fb0', hair: '#eceaf5', want: ['blanket', 1],
    hi: ['I followed you up. Took the stairs. There are no stairs. Do not ask.', 'It is cold up here, and it is having such a horrid dream, poor thing.'],
    ask: 'Would you make something for it? A Giant Blanket. Cloud and fluff. Lots of both.', done: 'There now. Tucked in, right up to the chin. Here is the last shard.',
    after: ['Go on. The Nightmare is sitting right on top of its head.', 'And when it is gone... be kind, Thumb. You know how.'] },
];
// small favours after the shard: fetch, flick, befriend, in a different order on each floor
const FAVOUR = [
  { bring: ['log', 8], t: 'My chair has walked off again. Bring me # logs and I shall build one that stays.', gift: [['jam', 2], ['torch', 4]] },
  { bring: ['coal', 6], t: 'I am toasting mushrooms tonight. Could you dig up # coal?', gift: [['jam', 2], ['pad', 2]] },
  { bring: ['kelp', 8], t: 'My hat needs mending. # strands of kelp should do it.', gift: [['cocoa', 2], ['copper', 3]] },
  { bring: ['copper', 6], t: 'For science! # copper, please. Science is a very large trumpet.', gift: [['bun', 3], ['jam', 2]] },
  { bring: ['crystal', 4], t: 'Find me # crystal. I am making it a present. The loud thing. Upstairs.', gift: [['cocoa', 2], ['bun', 3]] },
  { bring: ['cloud', 10], t: 'My kite wants a friend. # blocks of cloud and I can make it one.', gift: [['bell', 1], ['fluff', 4]] },
  { bring: ['ice', 10], t: 'I h-have an idea for a slide. # ice blocks. It is a t-terrible idea.', gift: [['cocoa', 3], ['jam', 2]] },
  { bring: ['brain', 12], t: 'I might try a pillow tonight. Only try. # think blocks should be soft enough.', gift: [['star', 1], ['bell', 1]] },
  { bring: ['star', 4], t: 'It ought to have a night light. # stars, dear. Mind your fingers. Finger.', gift: [['jam', 4], ['cocoa', 3]] },
];
const FAVOUR_FLICK = ['Smudges keep me up at night. Flick # of them for me? They come out after dark, and in caves.', 'I dreamed that a great finger flicked # Smudges. Make it come true. Look in the dark.', 'I cannot flick. Little arms. Would you flick # Smudges? Night time is best.'];
const FAVOUR_PET = ['Some blocks around here look lonely. Make friends with # Blinks, would you?', 'I saw blocks blinking at me. Go and be nice to # of them.', 'Everyone needs a cuddle before bed. Find # Blinks and rub them until they purr.'];
const RIVAL = { // Wink, the other kid with the other Thumb
  1: { team: [[21, 7], [12, 8]], say: ['Halt! I am WINK, and I also have a thumb! Mine is called Kevin.', 'Kevin says yours is slow. TUSSLE!'], lose: 'Kevin was not ready! Kevin wants a rematch! Take this stuff.', gift: [['jam', 3], ['coal', 6]] },
  3: { team: [[10, 15], [23, 16], [17, 16]], say: ['You again! Kevin has been training. Mostly on phone games.', 'It is dark and I am not scared. You are scared. TUSSLE!'], lose: 'Fine! You can walk me to the light. But I am leading.', gift: [['copper', 6], ['jam', 3]] },
  5: { team: [[13, 23], [22, 24], [18, 24]], say: ['Pip! Thumb! Did you hear it breathe? You heard it breathe, right?', 'Kevin has gone very quiet. Let\'s tussle so I feel better.'], lose: 'Thanks. That helped. Kevin says you are... quite good.', gift: [['crystal', 5], ['jam', 4]] },
  7: { team: [[26, 31], [24, 32], [20, 32]], say: ['We are standing on somebody, aren\'t we.', 'One more tussle. For luck. Then you go up there and you sort it out.'], lose: 'Go on. Kevin and I will keep the light on.', gift: [['star', 5], ['bell', 3]] },
};
const HINTS = [
  'Touch a red bush and hold to pick berries.', 'Some blocks blink. Tap them.', 'Swipe a Smudge to fling it off the tower.', 'Wild Blinks come to you if you ring a Friend Bell.',
  'Out of climbing? Pillar up: tap the air under Pip while jumping.', 'Pinch the world, or tap the tower button, to see the whole tower.', 'Two hats can be better than one. The bowl knows.',
  'Blinks you leave at home keep digging while your phone is in your pocket.', 'Place torches. Smudges hate them.',
];
const MEH = ['The bowl says "blorp". Nothing.', 'They refuse to mingle.', 'That is just two things in a bowl.', 'It smelled interesting for a second.', 'Granny would be cross.', 'So close to being a sandwich.'];
