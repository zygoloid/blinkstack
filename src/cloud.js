'use strict';
// ---------- a second copy of the save, kept with the player's claude.ai account, private to them. The phone's own copy always comes first ----------
const Cloud = (() => {
  const X = { on: false }; let doc = null, answered = false, busy = false, sent = 0, at = 0, dirty = null;
  const late = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('slow')), ms))]);
  // found(save) is called at most once, with whatever the account holds
  X.init = async found => {
    try {
      const C = window.claude; if (!C || !C.use) return; const [db, user] = await Promise.all([C.use('db'), C.use('user')]); if (!db || !user) return; const id = await user.id(); if (!id) return;
      doc = db.doc('data/users/' + id + '/save'); const snap = await late(doc.get(), 15000); if (snap.metadata && snap.metadata.fromCache && !snap.exists) return; // no real answer: never write over what might be there
      const d = snap.exists ? snap.data() : null, s = d && typeof d.save === 'string' ? loadSave(d.save) : null; X.on = true; if (s) found(s); else answered = true;
    } catch (e) { doc = null; }
  };
  X.allow = () => { answered = true; };
  X.push = async (txt, now) => {
    dirty = txt; if (!doc || !answered || busy || txt.length > 6e5 || !now && Date.now() - at < 45000) return; busy = true; at = Date.now(); dirty = null;
    try { await late(doc.set({ save: txt, at }), 15000); sent++; X.last = at; } catch (e) { X.failed = (X.failed || 0) + 1; } busy = false; if (now && dirty || dirty === '') X.push(dirty, true);
  };
  X.clear = () => X.push('', true); // does nothing while we do not know what the account holds
  X.count = () => sent; return X;
})();
