/* =====================================================================
   Notes: a wall of notes left by strangers.
   Storage, in order of preference:
     1. the artifact's shared db (the claude.ai preview)
     2. /api/notes on the live site (Vercel + Upstash, see api/notes.js)
     3. this browser only, so the wall still works anywhere
   Everything a visitor writes is set with textContent, never as markup.
   ===================================================================== */
(() => {
  const D = document;
  const wall = D.getElementById('noteWall'), addBtn = D.getElementById('noteAdd'), status = D.getElementById('noteStatus');
  if (!wall || !addBtn) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MAXN = 280, MAXW = 40;
  const fmt = t => { try { return new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return ''; } };
  const clean = (v, n) => String(v || '').replace(/\s+/g, ' ').trim().slice(0, n);
  const TINTS = ['', '', '', 'or', '', 'sky', '', ''];
  const tintFor = id => TINTS[[...String(id)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % TINTS.length];

  /* ---------- storage adapters ---------- */
  const local = {
    name: 'local',
    async list() { try { return JSON.parse(localStorage.getItem('hp-notes') || '[]'); } catch (e) { return []; } },
    async add(n) { const all = await local.list(); all.unshift(n); try { localStorage.setItem('hp-notes', JSON.stringify(all.slice(0, 200))); } catch (e) {} return n; },
  };
  const api = {
    name: 'api',
    async probe() { const r = await fetch('/api/notes', { headers: { accept: 'application/json' } }); if (!r.ok) throw 0; const j = await r.json(); if (!Array.isArray(j.notes)) throw 0; return j.notes; },
    async list() { return api.probe(); },
    async add(n) { const r = await fetch('/api/notes', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: n.name, text: n.text }) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Could not post that note.'); return j.note || n; },
  };
  let store = local, db = null, unsub = null, justAdded = null;
  const burst = el => { if (reduce || !el) return; const r = el.getBoundingClientRect();
    for (let i = 0; i < 16; i++) { const p = D.createElement('i'); p.className = 'nt-px'; p.setAttribute('aria-hidden', 'true'); D.body.append(p);
      const a = (i / 16) * Math.PI * 2 + Math.random() * .3, d = 60 + Math.random() * 70, sz = 5 + ((Math.random() * 3) | 0) * 2;
      p.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;width:${sz}px;height:${sz}px;background:${i % 3 ? '#FF6A13' : '#FFC59C'}`;
      p.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d}px)) scale(.6)`, opacity: 0 }], { duration: 700 + Math.random() * 300, easing: 'cubic-bezier(.2,.8,.2,1)' }).onfinish = () => p.remove(); } };

  /* ---------- rendering ---------- */
  const card = (n, fresh) => {
    const isNew = justAdded && n.id === justAdded;
    const li = D.createElement('li'); li.className = 'nt' + (tintFor(n.id || n.t) ? ' t-' + tintFor(n.id || n.t) : '') + (isNew ? ' landed' : fresh ? ' fresh' : '');
    li.style.setProperty('--tilt', ((((n.t || 0) % 7) - 3) * .45).toFixed(2) + 'deg');
    const p = D.createElement('p'); p.className = 'nt-x'; p.textContent = n.text;
    const f = D.createElement('p'); f.className = 'nt-by';
    const b = D.createElement('b'); b.textContent = n.name || 'A stranger';
    const s = D.createElement('span'); s.textContent = fmt(n.t);
    f.append(b, s); li.append(p, f); return li;
  };
  let shown = new Set();
  const render = notes => {
    notes = notes.filter(n => n && n.text).sort((a, b) => (b.t || 0) - (a.t || 0));
    const keep = [...wall.querySelectorAll('.nt.pin, .nt-new, .nt-form')];
    wall.querySelectorAll('.nt:not(.pin):not(.nt-form)').forEach(e => e.remove());
    const frag = D.createDocumentFragment();
    notes.forEach(n => { const k = n.id || n.t + n.name; frag.append(card(n, shown.size && !shown.has(k))); shown.add(k); });
    const pin = wall.querySelector('.nt.pin');
    const fm = wall.querySelector('.nt-form'); if (pin) pin.after(frag); else if (fm) fm.after(frag); else wall.append(frag);
    const c = notes.length; D.getElementById('noteCount').textContent = c ? `${c} note${c === 1 ? '' : 's'} so far` : 'No notes yet. Be the first.';
    keep.length;
    const landed = wall.querySelector('.nt.landed'); if (landed) { justAdded = null; setTimeout(() => burst(landed), 380); }
  };

  /* ---------- the form: the + card turns into a note you write on ---------- */
  let form = null;
  const close = () => { if (!form) return; form.remove(); form = null; addBtn.hidden = false; addBtn.focus(); };
  addBtn.addEventListener('click', () => {
    if (form) return;
    addBtn.hidden = true;
    form = D.createElement('li'); form.className = 'nt nt-form';
    form.innerHTML = `<form novalidate>
      <label class="sr" for="ntText">Your note</label>
      <textarea id="ntText" name="text" maxlength="${MAXN}" rows="4" placeholder="Say hi, leave a thought, recommend a song…" required></textarea>
      <div class="nt-f-row"><label class="sr" for="ntName">Your name</label><input id="ntName" name="name" maxlength="${MAXW}" placeholder="Your name" autocomplete="nickname" required><span class="nt-c" aria-live="polite">0/${MAXN}</span></div>
      <p class="nt-err" role="alert"></p>
      <div class="nt-f-acts"><button type="button" class="nt-cancel">Cancel</button><button type="submit" class="nt-post">Pin it</button></div>
    </form>`;
    addBtn.after(form);
    const f = form.querySelector('form'), ta = f.text, nm = f.name, cnt = f.querySelector('.nt-c'), err = f.querySelector('.nt-err');
    try { nm.value = localStorage.getItem('hp-note-name') || ''; } catch (e) {}
    ta.addEventListener('input', () => { cnt.textContent = `${ta.value.length}/${MAXN}`; err.textContent = ''; });
    f.querySelector('.nt-cancel').addEventListener('click', close);
    f.addEventListener('keydown', e => { if (e.key === 'Escape') close(); if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) f.requestSubmit(); });
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const text = clean(ta.value, MAXN), name = clean(nm.value, MAXW);
      if (!text) { err.textContent = 'Write something first.'; ta.focus(); return; }
      if (!name) { err.textContent = 'And your name, so I know who said it.'; nm.focus(); return; }
      const btn = f.querySelector('.nt-post'); btn.disabled = true; btn.textContent = 'Pinning…';
      const n = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), name, text, t: Date.now() }; justAdded = n.id;
      try {
        try { localStorage.setItem('hp-note-name', name); } catch (e2) {}
        if (db) await db.collection('notes').doc(n.id).set(n);
        else { await store.add(n); render(await store.list()); }
        close(); say('Pinned to the wall. Thank you!');
      } catch (er) {
        btn.disabled = false; btn.textContent = 'Pin it';
        err.textContent = (er && er.message && er.message.length < 120 ? er.message : 'That didn’t go through. Try again in a moment.');
      }
    });
    ta.focus();
  });
  const say = t => { if (!status) return; status.textContent = t; status.classList.add('on'); clearTimeout(say.k); say.k = setTimeout(() => status.classList.remove('on'), 2600); };

  /* ---------- pick a store ---------- */
  (async () => {
    render(await local.list());
    /* 1. the claude.ai preview: shared, live */
    if (window.claude && typeof window.claude.use === 'function') {
      try {
        db = await window.claude.use('db');
        if (db) {
          const t = setTimeout(() => D.getElementById('noteCount').textContent = 'Still fetching notes…', 10000);
          unsub = db.collection('notes').orderBy('t', 'desc').limit(300).onSnapshot(snap => {
            clearTimeout(t);
            const rows = (snap.docs || snap).map(d => (typeof d.data === 'function' ? d.data() : d.data || d));
            render(rows);
          }, () => { clearTimeout(t); db = null; });
          return;
        }
      } catch (e) { db = null; }
    }
    /* 2. the live site */
    try { const rows = await api.probe(); store = api; render(rows); setInterval(async () => { try { render(await api.list()); } catch (e) {} }, 30000); return; } catch (e) {}
    /* 3. this browser */
    D.documentElement.classList.add('notes-local');
  })();
})();
