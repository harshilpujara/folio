/* Case study view counter.
   Counts one view per visitor per browser session, per case study, and fills
   any [data-views] pill on the page with the total.
   1. The claude.ai preview: the artifact's shared db. Each signed-in viewer has
      one document, views/<their id>, holding { <case>: { <session id>: time } };
      the total is the number of session ids across every viewer. The owner's own
      visits are not counted.
   2. The live site: GET/POST /api/views (Vercel + Upstash, see api/views.js).
   3. Neither available: the pill stays hidden. */
(() => {
  const D = document, CASES = ['healthcare', 'staffcare', 'adani'];
  const pill = D.querySelector('[data-views]');
  const m = location.pathname.match(/work\/([a-z]+)\//);
  const slug = (pill && pill.dataset.views) || (m && m[1]);
  if (!slug || !CASES.includes(slug)) return;
  const nEl = pill && pill.querySelector('[data-views-n]'), lEl = pill && pill.querySelector('[data-views-l]');
  const fmt = new Intl.NumberFormat('en-IN');
  let shown = -1;
  const show = n => {
    if (!pill || !Number.isFinite(n) || n < 0 || n === shown) return;
    const from = shown < 0 ? 0 : shown; shown = n;
    lEl.textContent = n === 1 ? 'view' : 'views';
    pill.hidden = false; requestAnimationFrame(() => pill.classList.add('on'));
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || n - from < 2) { nEl.textContent = fmt.format(n); return; }
    const t0 = performance.now(), dur = 900;
    const tick = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); nEl.textContent = fmt.format(Math.round(from + (n - from) * e)); if (k < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  };
  /* one session id per browser tab session; a view counts once per case per session */
  const sget = k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
  const sset = (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} };
  let sid = sget('cv:sid'); if (!sid) { sid = Date.now().toString(36) + Math.random().toString(36).slice(2, 8); sset('cv:sid', sid); }
  const fresh = !sget('cv:' + slug);

  const viaDb = async () => {
    if (!(window.claude && typeof window.claude.use === 'function')) return false;
    const db = await window.claude.use('db');
    if (!db) return false;
    const user = await window.claude.use('user');
    db.collection('views').onSnapshot(snap => {
      let n = 0;
      (snap.docs || []).forEach(d => { const v = (typeof d.data === 'function' ? d.data() : d.data) || {}; const c = v[slug]; if (c && typeof c === 'object') n += Object.keys(c).length; });
      show(n);
    }, () => {});
    if (fresh && user) {
      try {
        const [uid, owner] = await Promise.all([user.id(), user.isOwner()]);
        if (uid && !owner) {
          const ref = db.doc('views/' + uid), doc = await ref.get(), row = { [slug]: { [sid]: Date.now() } };
          await (doc.exists ? ref.update(row) : ref.set(row));
        }
        sset('cv:' + slug, '1');
      } catch (e) { /* read-only viewers cannot write; the total still shows */ }
    }
    return true;
  };

  const viaApi = async () => {
    const r = await fetch('/api/views?case=' + slug, { method: fresh ? 'POST' : 'GET', headers: { accept: 'application/json' } });
    if (!r.ok) throw 0;
    const j = await r.json();
    if (typeof j.count !== 'number') throw 0;
    if (fresh) sset('cv:' + slug, '1');
    show(j.count);
  };

  (async () => {
    try { if (await viaDb()) return; } catch (e) {}
    try { await viaApi(); } catch (e) {}
  })();
})();
