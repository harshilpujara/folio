/* Healthcare clickthrough: the whole redesigned flow, driven by a cursor. */
(() => {
  const D = document, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, STOP = Symbol('stop');
  D.querySelectorAll('[data-proto="hp"]').forEach(root => {
    const x = root.querySelector('.hp'), fitBox = root.querySelector('.hp-fit');
    let K = 1;
    const fit = () => { K = fitBox.clientWidth / 1000; x.style.setProperty('--k', K.toFixed(4)); };
    fit(); addEventListener('resize', fit); addEventListener('load', fit);
    const q = s => x.querySelector(s), qa = s => [...x.querySelectorAll(s)];
    const cur = q('.hp-cur'), rip = q('[data-rip]');
    const V = n => q(`[data-v="${n}"]`), F = k => q(`[data-f="${k}"]`), R = k => q(`[data-r="${k}"]`);
    const tabs = qa('[data-tab]'), ul = q('.hp-tabs .ul'), help = q('[data-help]'), rows = qa('[data-row]'), empty = q('[data-empty]'), cnt = q('[data-cnt]');
    const HELP = ['Add if you can admit patients on an unrestricted, limited, or temporary basis. This also includes hospitals where you have pending admitting privileges.',
      'Add if you have an arrangement with another practitioner to admit your patients, or if an arrangement is pending.',
      'If you are affiliated with a hospital but cannot admit. This may be called “courtesy” or “consulting” privileges at some hospitals. Please also enter pending non-admitting affiliations.',
      'Add the ambulatory surgery centers where you have current or pending privileges.'];
    const NAVY = { home: 58, profile: 202 };

    /* ---------- primitives ---------- */
    const pos = (el, dx = 0, dy = 0) => { const a = el.getBoundingClientRect(), b = x.getBoundingClientRect(); return [(a.left - b.left + a.width / 2) / K + dx, (a.top - b.top + a.height / 2) / K + dy]; };
    let cx = 560, cy = 400;
    const put = (a, b, instant) => { cx = a; cy = b; if (instant) cur.style.transition = 'none'; cur.style.transform = `translate(${a}px,${b}px)`; if (instant) { void cur.offsetWidth; cur.style.transition = ''; } };
    const view = n => { qa('[data-v]').forEach(v => { const on = v.dataset.v === n; v.classList.toggle('on', on); if (!on) v.classList.remove('go'); });
      x.classList.toggle('home', n === 'home'); x.classList.toggle('c2', n === 'form');
      qa('[data-nav]').forEach(e => e.classList.toggle('on', e.dataset.nav === (n === 'home' ? 'home' : 'profile')));
      q('.hp-navbar').style.top = (n === 'home' ? NAVY.home : NAVY.profile) + 'px'; };
    const arrive = n => { const v = V(n); v.classList.remove('go'); void v.offsetWidth; v.classList.add('go'); };
    const settle = n => V(n).classList.add('go');
    const tab = i => { tabs.forEach((t, k) => t.classList.toggle('on', k === i)); const t = tabs[i]; ul.style.left = t.offsetLeft + 'px'; ul.style.width = t.offsetWidth + 'px'; help.textContent = HELP[i]; };
    const set = (k, v, focus) => { const f = F(k); f.querySelector('.v').innerHTML = v || ''; f.classList.toggle('t', !!v); f.classList.toggle('f', !!focus); };
    const radio = (grp, key) => qa(`[data-r^="${grp}"]`).forEach(r => r.classList.toggle('on', r.dataset.r === key));
    const stepper = n => { qa('[data-st]').forEach((s, k) => { s.classList.toggle('done', k < n); s.classList.toggle('cur', k === n); }); qa('[data-l]').forEach((l, k) => l.classList.toggle('on', k < n)); };
    const pane = (n, instant) => { const s = q('[data-slide]'); if (instant) s.style.transition = 'none'; s.style.transform = `translateX(${-854 * n}px)`; if (instant) { void s.offsetWidth; s.style.transition = ''; }
      x.classList.toggle('first', n === 0); x.classList.toggle('save', n === 2); };
    const scroll = (n, y, instant) => { const s = q(`[data-pane="${n}"] .sc`); if (instant) s.style.transition = 'none'; s.style.transform = `translateY(${-y}px)`; if (instant) { void s.offsetWidth; s.style.transition = ''; } };
    const showRows = (n, instant) => { rows.forEach((r, k) => { if (instant) r.style.transition = 'none'; r.classList.toggle('in', k < n); if (instant) { void r.offsetWidth; r.style.transition = ''; } });
      empty.style.opacity = n ? 0 : 1; cnt.textContent = n ? `1-${n} of ${n}` : '0-0 of 0'; };
    const dlg = (name, on) => { qa('[data-dlg]').forEach(d => d.classList.toggle('on', on && d.dataset.dlg === name)); x.classList.toggle('dim', !!on); };
    const counts = (n, instant) => qa(`[data-v="${n}"] [data-count], [data-v="${n}"] .lg b`).forEach(e => { const to = +(e.dataset.count || e.dataset.n); if (instant) { e.textContent = to; return; }
      const t0 = performance.now(), d = 900; const f = t => { const p = Math.min(1, (t - t0) / d); e.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(f); }; e.textContent = 0; requestAnimationFrame(f); });

    /* ---------- one state per step, so any step can start cold ---------- */
    const FILL1 = { name: 'Abbeville General Hospital', st1: '1118 North Hospital Drive', city: 'Abbeville', state: 'LA', zip: '70510', phone: '(337) 893-5466' };
    const FILL2 = { start: '03/14/2019', pct: '40', time: '25', adm: '12', fac: 'Hospital', lim: 'None' };
    const clearForm = () => { qa('[data-f]').forEach(f => { f.querySelector('.v').innerHTML = ''; f.classList.remove('t', 'f', 'open', 'flash'); }); qa('[data-r]').forEach(r => r.classList.remove('on'));
      q('[data-man]').classList.remove('on'); q('[data-list]').classList.remove('on'); [0, 1, 2].forEach(n => scroll(n, 0, true)); };
    const base = () => { dlg('', false); q('[data-menu]').classList.remove('on'); q('[data-toast]').classList.remove('on'); qa('.hov').forEach(e => e.classList.remove('hov')); qa('.tr.new').forEach(e => e.classList.remove('new'));
      q('[data-hot="ok"]').classList.remove('busy'); qa('.pi').forEach((p, k) => p.classList.toggle('on', k === 0)); };
    const state = n => { x.classList.add('inst'); state_(n); void x.offsetWidth; x.classList.remove('inst'); };
    const state_ = n => {
      base();
      if (n === 0) { view('home'); V('home').classList.remove('go'); counts('home', true); put(560, 420, true); return; }
      if (n === 1) { view('prof'); settle('prof'); put(...pos(q('[data-nav="profile"]')), true); return; }
      if (n === 2 || n === 7) { view('list'); settle('list'); tab(0); showRows(n === 7 ? 0 : 0, true); put(560, 470, true); return; }
      view('form'); settle('form'); clearForm();
      if (n === 3) { stepper(0); pane(0, true); put(520, 330, true); return; }
      if (n === 4) { stepper(0); pane(0, true); set('hosp', 'Other (Not Found)'); q('[data-man]').classList.add('on'); Object.entries(FILL1).forEach(([k, v]) => set(k, v)); scroll(0, 80, true); put(...pos(q('[data-f="fax"]')), true); return; }
      Object.entries(FILL1).forEach(([k, v]) => set(k, v)); set('zip', '70510-4077'); set('hosp', 'Other (Not Found)'); q('[data-man]').classList.add('on');
      if (n === 5) { stepper(1); pane(1, true); put(520, 330, true); return; }
      Object.entries(FILL2).forEach(([k, v]) => set(k, v)); radio('p', 'pY'); radio('m', 'mN'); radio('s', 'sA'); radio('t', 'tF');
      if (n === 6) { stepper(2); pane(2, true); put(520, 330, true); }
    };

    /* ---------- the cursor ---------- */
    const STEPS = (w) => {
      const go = async (el, dx = 0, dy = 0, ms = 820) => { const [a, b] = pos(el, dx, dy); put(a, b); await w(ms); };
      const click = async (el, after = 120) => { rip.style.left = cx + 'px'; rip.style.top = cy + 'px'; rip.classList.remove('go'); void rip.offsetWidth; rip.classList.add('go');
        if (el) { el.classList.add('press'); await w(140); el.classList.remove('press'); } await w(after); };
      const type = async (k, text, speed = 55) => { const f = F(k); f.classList.add('f', 't'); const v = f.querySelector('.v'); v.textContent = ''; for (const ch of text) { v.textContent += ch; await w(speed); } await w(160); f.classList.remove('f'); };
      const field = async (k, text, speed) => { await go(F(k), -F(k).offsetWidth / 2 + 60, 0, 620); await click(null, 60); await type(k, text, speed); };
      const tick = async (k) => { const r = R(k); await go(r.querySelector('i'), 0, 0, 560); await click(null, 0); radio(k[0], k); r.classList.remove('pulse'); void r.offsetWidth; r.classList.add('pulse'); await w(240); };
      return { go, click, type, field, tick };
    };
    const steps = [
      { run: async w => { const { go, click } = STEPS(w); await w(200); arrive('home'); counts('home'); await w(2200);
          await go(q('[data-nav="profile"]'), 0, -6, 900); q('[data-nav="profile"]').classList.add('hov'); await w(250); await click(q('[data-nav="profile"] .ic'), 120);
          q('[data-nav="profile"]').classList.remove('hov'); view('prof'); arrive('prof'); await w(900); } },
      { run: async w => { const { go, click } = STEPS(w); if (!V('prof').classList.contains('go')) arrive('prof'); await w(500);
          const items = qa('.pi'); for (const k of [2, 4, 6]) { await go(items[k], -60, 0, 420); items.forEach(e => e.classList.remove('hov')); items[k].classList.add('hov'); }
          await go(items[7], -60, 0, 520); items.forEach(e => e.classList.remove('hov')); items[7].classList.add('hov'); await w(250); await click(items[7], 80);
          items.forEach((e, k) => { e.classList.remove('hov'); e.classList.toggle('on', k === 7); }); await w(350); view('list'); arrive('list'); tab(0); showRows(0, true); await w(800); } },
      { run: async w => { const { go, click } = STEPS(w); tab(0); await w(400);
          for (const k of [1, 2, 3]) { await go(tabs[k], 0, 2, 620); tabs.forEach(t => t.classList.remove('hov')); tabs[k].classList.add('hov'); await click(null, 40); tab(k); tabs[k].classList.remove('hov'); empty.classList.remove('flip'); void empty.offsetWidth; empty.classList.add('flip'); await w(700); }
          await go(tabs[0], 0, 2, 620); await click(null, 40); tab(0); empty.classList.remove('flip'); void empty.offsetWidth; empty.classList.add('flip'); await w(600);
          const caret = q('[data-hot="caret"]'); await go(caret, 0, 0, 800); await click(caret, 60); q('[data-menu]').classList.add('on'); await w(500);
          const opts = qa('[data-opt]'); for (const o of [2, 0]) { await go(opts[o], -40, 0, 420); opts.forEach(e => e.classList.remove('hov')); opts[o].classList.add('hov'); await w(150); }
          await click(opts[0], 80); q('[data-menu]').classList.remove('on'); await w(250); state(3); arrive('form'); await w(600); } },
      { run: async w => { const { go, click, type, field } = STEPS(w); await w(300); const h = F('hosp');
          await go(h, 120, 0, 750); await click(null, 40); h.classList.add('f', 'open'); q('[data-list]').classList.add('on'); await w(500);
          const os = qa('[data-o]'); for (const o of [0, 1, 3]) { await go(os[o], -200, 0, 380); os.forEach(e => e.classList.remove('hov')); os[o].classList.add('hov'); }
          await go(os[4], -260, 0, 520); os.forEach(e => e.classList.remove('hov')); os[4].classList.add('hov'); await w(250); await click(null, 60);
          q('[data-list]').classList.remove('on'); h.classList.remove('f', 'open'); set('hosp', 'Other (Not Found)'); await w(150); q('[data-man]').classList.add('on'); await w(650);
          await field('name', 'Abbeville General Hospital', 38); await field('st1', '1118 North Hospital Drive', 38);
          await field('city', 'Abbeville', 45);
          await go(F('state'), 40, 0, 520); await click(null, 40); set('state', 'LA'); await w(250);
          await field('zip', '70510', 70);
          scroll(0, 80); await w(450); await field('phone', '(337) 893-5466', 45); await w(500); } },
      { run: async w => { const { go, click } = STEPS(w); const nx = q('[data-hot="next"]');
          await go(nx, 0, 0, 800); await click(nx, 100); dlg('addr', true); await w(1700);
          await go(q('[data-dlg="addr"] .op.on .rd'), 0, 0, 650); await w(500);
          const c = q('[data-hot="cont"]'); await go(c, 0, 0, 650); await click(c, 100); dlg('addr', false); await w(250);
          const z = F('zip'); z.querySelector('.v').textContent = '70510-4077'; z.classList.remove('flash'); void z.offsetWidth; z.classList.add('flash'); await w(1300);
          await go(nx, 0, 0, 700); await click(nx, 100); stepper(1); await w(350); pane(1); await w(900); } },
      { run: async w => { const { go, click, field, tick } = STEPS(w); await w(200);
          await tick('pY'); await tick('mN'); await tick('sA');
          await field('start', '03/14/2019', 60);
          await tick('tF'); await w(200);
          scroll(1, 118); await w(700);
          await field('pct', '40', 90); await field('time', '25', 90); await field('adm', '12', 90); await field('fac', 'Hospital', 55); await field('lim', 'None', 70); await w(300);
          const nx = q('[data-hot="next"]'); await go(nx, 0, 0, 750); await click(nx, 100); stepper(2); await w(350); pane(2); await w(800); } },
      { run: async w => { const { go, click, field } = STEPS(w); await w(200);
          await field('fn', 'Jordan', 60); await field('ln', 'Lee', 70); await field('em', 'j.lee@example.org', 40); await field('cp', '(337) 893-5466', 42); await field('dep', 'Medical Staff Office', 40); await w(300);
          const sv = q('[data-hot="save"]'); await go(sv, 0, 0, 800); await click(sv, 100); dlg('save', true); await w(1300);
          const ok = q('[data-hot="ok"]'); await go(ok, 0, 0, 700); await click(ok, 60); ok.classList.add('busy'); await w(900); stepper(3); await w(300); } },
      { run: async w => { const { go } = STEPS(w); dlg('', false); view('list'); arrive('list'); tab(0); showRows(0, true); await w(500);
          for (let k = 0; k < 3; k++) { rows[k].classList.add('in'); if (k === 0) rows[0].classList.add('new'); empty.style.opacity = 0; cnt.textContent = `1-${k + 1} of ${k + 1}`; await w(260); }
          q('[data-toast]').classList.add('on'); await w(900); rows[0].classList.remove('new');
          await go(rows[2].querySelector('em'), 20, 10, 900); await w(900); await go(rows[1].querySelector('.chip'), 10, 8, 700); await w(1500); q('[data-toast]').classList.remove('on'); await w(1200); } },
    ];
    const est = [4600, 4300, 8400, 13200, 7600, 13800, 9800, 7500];

    /* ---------- the runner ---------- */
    const btns = [...root.querySelectorAll('[data-step]')], now = root.querySelector('.px3-now'), pp = root.querySelector('[data-pp]'), rs = root.querySelector('[data-rs]');
    const setPP = t => { if (pp) { pp.dataset.s = t; pp.setAttribute('aria-label', t); } };
    let gen = 0, cur_ = 0, playing = false, visible = false, paused = reduce, t0 = 0;
    const mark = i => { btns.forEach((b, k) => { b.parentElement.classList.toggle('on', k === i); b.classList.toggle('on', k === i); b.style.setProperty('--p', k < i ? 1 : 0); b.setAttribute('aria-current', k === i ? 'step' : 'false'); });
      if (now) { const b = btns[i]; now.innerHTML = `<span class="k">${String(i + 1).padStart(2, '0')}<em> / ${String(btns.length).padStart(2, '0')}</em></span><b>${b.querySelector('b').textContent}</b><span class="s">${b.querySelector('.d span').textContent}</span>`; now.classList.remove('sw'); void now.offsetWidth; now.classList.add('sw'); } };
    const bar = () => { if (playing) { const b = btns[cur_]; if (b) b.style.setProperty('--p', Math.min(1, (performance.now() - t0) / est[cur_]).toFixed(3)); } requestAnimationFrame(bar); };
    requestAnimationFrame(bar);
    async function go(i, fresh) {
      const g = ++gen; cur_ = i; mark(i); t0 = performance.now();
      const w = ms => new Promise((res, rej) => setTimeout(() => (g === gen ? res() : rej(STOP)), ms));
      try {
        if (fresh) state(i);
        if (paused || !visible) { playing = false; if (i === 0) { arrive('home'); counts('home', true); } return; }
        playing = true; await steps[i].run(w);
        if (g !== gen) return;
        btns[i] && btns[i].style.setProperty('--p', 1);
        if (i + 1 >= steps.length) { await w(400); go(0, true); } else go(i + 1, false);
      } catch (e) { if (e !== STOP) throw e; }
    }
    btns.forEach((b, i) => b.addEventListener('click', () => { paused = false; setPP('Pause'); go(i, true); }));
    const hot = root.querySelector('.px3-hot'); hot && hot.addEventListener('click', () => { paused = false; setPP('Pause'); go((cur_ + 1) % steps.length, true); });
    pp && pp.addEventListener('click', () => { paused = !paused; setPP(paused ? 'Play' : 'Pause'); if (paused) { gen++; playing = false; } else go(cur_, true); });
    rs && rs.addEventListener('click', () => { paused = false; setPP('Pause'); go(0, true); });
    if (reduce) setPP('Play');
    new IntersectionObserver(es => es.forEach(e => { const was = visible; visible = e.isIntersecting;
      if (visible && !was && !paused) go(cur_, true); if (!visible && was) { gen++; playing = false; } }), { threshold: .35 }).observe(root);
    state(0); mark(0); if (reduce) { arrive('home'); }
  });
})();

/* building blocks: the tab underline follows the pointer, like the real tabs */
document.querySelectorAll('.k-tabs').forEach(t => {
  const ul = t.querySelector('i'), sp = [...t.querySelectorAll('span')];
  const set = s => { sp.forEach(e => e.classList.toggle('on', e === s)); ul.style.left = s.offsetLeft + 'px'; ul.style.width = s.offsetWidth + 'px'; };
  sp.forEach(s => s.addEventListener('mouseenter', () => set(s))); t.addEventListener('mouseleave', () => set(sp[0]));
  requestAnimationFrame(() => set(sp[0])); addEventListener('load', () => set(t.querySelector('span.on') || sp[0]));
});
