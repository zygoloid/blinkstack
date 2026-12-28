'use strict';
// ---------- boot, main loop, routing touches ----------
{
  const $ = s => document.querySelector(s), app = $('#app'), world = $('#world'), fx = $('#fx');
  let booted = false, last = 0, acc = 0, resume = null, VW = 0, VH = 0; const perf = G.perf = { f: [], up: [], dr: [] };
  function resize() {
    if (!booted) return;
    VW = app.clientWidth; VH = app.clientHeight; const dh = $('#deck').offsetHeight || 210; Render.resize(VW, VH - dh + 4); Fx.resize(VW, VH, window.devicePixelRatio || 1); if (G.mode === 'battle') Battle.layout();
  }
  function route(kind, e) {
    const r = app.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, id = e.pointerId, M = G.mode;
    if (M === 'title') Tower['title' + kind](x, y); else if (M === 'battle') Battle[kind.toLowerCase()](id, x, y); else if (M === 'map') Tower[kind.toLowerCase()](id, x, y); else if (M === 'end') Ending[kind.toLowerCase()](id, x, y);
  }
  fx.addEventListener('pointerdown', e => { e.preventDefault(); Sound.init(); try { fx.setPointerCapture(e.pointerId); } catch (_) { } route('Down', e); }); fx.addEventListener('pointermove', e => route('Move', e)); for (const n of ['pointerup', 'pointercancel']) fx.addEventListener(n, e => route('Up', e));
  // touches on the world, including two-finger pinch for the map
  const live = new Map(); let pinch = 0;
  world.addEventListener('pointerdown', e => { e.preventDefault(); Sound.init(); if (G.mode !== 'play') return; try { world.setPointerCapture(e.pointerId); } catch (_) { } const r = world.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; live.set(e.pointerId, { x, y }); if (live.size === 2) { const [a, b] = [...live.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); } const [wx, wy] = Render.toWorld(x, y); fingerDown(e.pointerId, wx, wy); });
  world.addEventListener('pointermove', e => { const l = live.get(e.pointerId); if (!l) return; const r = world.getBoundingClientRect(); l.x = e.clientX - r.left; l.y = e.clientY - r.top; l.n = 1; if (live.size === 2 && G.mode === 'play' && !G.w.dream) { const [a, b] = [...live.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (d < pinch - 60) { live.clear(); G.fingers.clear(); Tower.openMap(); } } });
  for (const n of ['pointerup', 'pointercancel']) world.addEventListener(n, e => { live.delete(e.pointerId); if (G.mode === 'play') fingerUp(e.pointerId); else G.fingers.delete(e.pointerId); });
  const camera = dt => {
    const p = G.p, c = G.cam, v = Render.view(), look = clamp(p.vx * .16, -1.1, 1.1); G.lookX = lerp(G.lookX || 0, look, 1 - Math.pow(.05, dt)); let ty = p.y - v.h * .06; const k = 1 - Math.pow(p.ground || p.climbing || p.wet ? .004 : .03, dt); c.x = lerp(c.x, p.x + G.lookX, 1 - Math.pow(.0004, dt)); if (p.vy > 9) ty += 1.5; c.y = lerp(c.y, ty, k); if (!G.w.wrap) { const w = G.w.w; c.x = w <= v.w + 1 ? w / 2 + clamp((p.x - w / 2) * .5, -(w - v.w) / 2 - 1, (w - v.w) / 2 + 1) : clamp(c.x, v.w / 2 - 1, w - v.w / 2 + 1); } if (Math.abs(p.y - c.y) > v.h * .46) c.y = p.y - sign(p.y - c.y) * v.h * .46;
  };
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; perf.f.push(dt * 1000); if (perf.f.length > 600) { perf.f.shift(); perf.up.shift(); perf.dr.shift(); } step(dt);
  }
  function step(dt) {
    const a = performance.now(); if (G.mode === 'title') { G.t += dt; if (Tower.drawTitle(dt, resume)) begin(); perf.up.push(0); perf.dr.push(performance.now() - a); return; }
    if (G.mode === 'play') for (const [id, l] of live) if (G.fingers.has(id)) { const [wx, wy] = Render.toWorld(l.x, l.y); fingerMove(id, wx, wy, dt); }
    acc += dt; let n = 0; while (acc >= PH.dt && n < 4) { tick(PH.dt); acc -= PH.dt; n++; } if (n === 4) acc = 0; if (G.mode !== 'battle' && G.mode !== 'map' && G.mode !== 'end') camera(dt); const b = performance.now();
    if (G.mode === 'battle') { Battle.update(dt); if (G.mode === 'battle' && !G.nodraw) Battle.draw(); } else if (G.mode === 'map') Tower.drawMap(dt); else if (G.mode === 'end') Ending.draw(dt); else if (!G.nodraw) Render.draw(); UI.frame(); perf.up.push(b - a); perf.dr.push(performance.now() - b);
  }
  function begin() {
    Sound.init(); Sound.play('shard'); buzz(40); const fresh = !resume; UI.fade(null, () => { startWorld(resume || newState(pickSeed())); G.mode = 'play'; Fx.show(false); UI.hud(true); UI.lefty(); Sound.mute(G.s.mute); Sound.floor(G.floor); UI.force(); G.uiDirty = true; resize(); UI.refresh(); if (fresh) intro(); else if (!Away.resume()) homecoming(); });
  }
  G.toTitle = () => { // start all over: back to the first screen, with nothing to resume
    wipeSave(); resume = null; live.clear(); G.fingers.clear(); G.mode = 'title'; UI.hud(false); Fx.show(true); resize(); Tower.rearm(); Tower.initTitle(7);
  };
  function homecoming() { // Blinks left at home dig while you are away
    const s = G.s, h = Math.min(10, (Date.now() - s.last) / 36e5), idle = s.mine.length - 3; const late = new Date().getHours(); if (late >= 22 || late < 5) setTimeout(() => UI.toast('It is late in your world too. One more dream, then bed?', 'bed'), 1800); if (h < .15 || idle < 1) return; const pool = [['dirt', 'log', 'berry', 'coal'], ['mushroom', 'log', 'coal', 'goo'], ['sand', 'kelp', 'copper', 'shell'], ['copper', 'bone', 'coal', 'crystal'], ['magma', 'crystal', 'coal'], ['fluff', 'cloud', 'copper'], ['ice', 'crystal', 'berry'], ['star', 'fluff', 'cloud'], ['star', 'crystal', 'berry']], got = {}; const n = Math.floor(Math.min(40, 3 + h * 3 * Math.sqrt(idle))); for (let i = 0; i < n; i++) { const p = pool[Math.floor(Math.random() * (s.top + 1))], k = p[Math.floor(Math.random() * p.length)]; got[k] = (got[k] || 0) + 1; } for (const k in got) give(k, got[k], 1); UI.card({ title: 'While you were out', text: `Your ${idle} Blink${idle > 1 ? 's' : ''} at home dug up ` + Object.keys(got).map(k => got[k] + ' ' + ITEMS[k]).join(', ') + '.', blink: s.mine[3].id, gold: s.mine[3].gold, glow: '#7fe0b0' });
  }
  const SEEDS = [17, 20, 24, 28, 33, 35, 36, 39, 41, 44, 50, 58, 61, 66, 68, 70, 71]; window.pickSeed = () => SEEDS[Math.floor(Math.random() * SEEDS.length)]; // towers proven climbable by test/pick.js
  window.intro = () => UI.dialog('The Thumb', A.icon.thimble1, ['Something enormous comes down out of the sky. It is pink. It has a fingerprint.', 'It is you.', 'The small person in pyjamas is Pip. Slide the moon to walk Pip about.']);
  addEventListener('resize', resize); document.addEventListener('visibilitychange', () => { if (document.hidden) { saveGame(); Sound.sleep(true); } else { Sound.sleep(false); last = performance.now(); } }); addEventListener('pagehide', () => saveGame()); for (const n of ['contextmenu', 'gesturestart', 'dblclick']) document.addEventListener(n, e => e.preventDefault()); document.addEventListener('touchmove', e => { if (!e.target.closest('#pane,#slots,#card,textarea')) e.preventDefault(); }, { passive: false });
  // the account holds a save too. Same tower: the newer one wins quietly on the title. Otherwise ask, and write nothing over it until we know.
  function found(s) {
    if (s.seed === G.wiped) { Cloud.allow(); if (G.s) saveGame(); else Cloud.clear(); return; } // the tower that was just thrown away
    const mine = G.mode === 'title' ? resume : G.s, take = () => { Cloud.allow(); if (G.mode === 'title') { resume = s; Tower.initTitle(s.seed); } else { startWorld(s); G.mode = 'play'; Away.resume(); UI.force(); G.uiDirty = true; saveGame(); } };
    if (mine && mine.last >= s.last && mine.seed === s.seed) { Cloud.allow(); return; } if (G.mode === 'title' && (!mine || mine.seed === s.seed)) { take(); return; }
    const ask = () => { if (G.mode !== 'play' || UI.busy() || G.w.dream) { setTimeout(ask, 700); return; } if (G.s.seed === s.seed && G.s.last >= s.last && mine === G.s && G.s.time >= s.time) { Cloud.allow(); return; } const at = `${s.trip === null ? HOME.FLOOR[s.top].n : 'walking with Nod'}, ${Object.keys(s.got).length} friend${Object.keys(s.got).length === 1 ? '' : 's'}, ${Math.round(s.time / 60)} minutes`; UI.card({ title: 'Another tower!', text: `Your Claude account remembers a game: ${at}. Go back to that one, or stay here? The other one will be forgotten.`, icon: A.icon.bed, buttons: [['Go back to it', '', 1], ['Stay here', 'alt', 0]] }, v => { if (v) take(); else Cloud.allow(); }); }; ask();
  }
  function boot(hot) {
    if (hot && hot.save) G.hotSave = hot.save; buildArt(); Render.init(world); Fx.init(fx); UI.init(); resume = readSave(); booted = true; resize(); UI.hud(false); Fx.show(true); G.mode = 'title'; Tower.initTitle(resume ? resume.seed : 7); if (hot && hot.save && resume) begin(); Cloud.init(found); requestAnimationFrame(t => { last = t; frame(t); });
  }
  G.step = step; G.resize = resize; const c = window.claude && window.claude.hot; if (c && c.snapshot) c.snapshot(() => ({ save: G.s ? saveGame() : null }));
  const start = d => (document.fonts && document.fonts.load ? Promise.race([Promise.all([document.fonts.load('700 20px "Jersey 15"'), document.fonts.load('800 16px Nunito')]), new Promise(r => setTimeout(r, 1500))]) : Promise.resolve()).then(() => boot(d), () => boot(d)); c && c.ready ? c.ready(start) : start(c && c.data);
}
