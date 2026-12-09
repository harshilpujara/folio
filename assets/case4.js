/* =====================================================================
   Healthcare case study v4: the video hero, reveals, counting numbers,
   the annotated old screen, a sentence that lights up as you read it,
   and the affiliations prototype rebuilt in code.
   ===================================================================== */
(() => {
  const D = document, W = window;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- hero video ---------- */
  const hero = D.querySelector('.c4-hero'), v = hero && hero.querySelector('video'), vb = D.querySelector('[data-vbtn]');
  if (hero) {
    requestAnimationFrame(() => requestAnimationFrame(() => hero.classList.add('ready')));
    if (v) {
      let want = !reduce;
      const setBtn = () => { if (!vb) return; vb.classList.toggle('paused', !want); vb.setAttribute('aria-label', want ? 'Pause the background video' : 'Play the background video'); };
      v.src = innerWidth < 760 ? v.dataset.srcM : v.dataset.src;
      v.muted = true;
      const play = () => { const p = v.play(); p && p.catch(() => { want = false; setBtn(); }); };
      if (want) play();
      setBtn();
      vb && vb.addEventListener('click', () => { want = !want; want ? play() : v.pause(); setBtn(); });
      new IntersectionObserver(es => es.forEach(e => { if (!want) return; e.isIntersecting ? play() : v.pause(); }), { threshold: .05 }).observe(hero);
    }
  }

  /* ---------- Back: plain text at the top, a pill once you scroll; it follows the nav when that slides away ---------- */
  const back = D.querySelector('.c4-back'), nav = D.getElementById('nav');
  if (back) {
    let st = null, up = null;
    const tick = () => { const s = scrollY > 24, u = !!(nav && nav.classList.contains('away')); if (s !== st) back.classList.toggle('stuck', st = s); if (u !== up) back.classList.toggle('up', up = u); requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }

  /* ---------- hero style switcher, for review: fade, corners, type. Remembered per viewer; ?hero=dark,square,sans works too ---------- */
  const sw = D.querySelector('.c4-try');
  if (hero && sw) {
    const keys = { fade: ['light', 'dark'], corner: ['round', 'square'], type: ['serif', 'sans'] };
    let saved = {}; try { saved = JSON.parse(localStorage.getItem('c4hero') || '{}') || {}; } catch (e) {}
    const q = new URLSearchParams(location.search).get('hero');
    if (q) q.split(',').forEach(v => Object.keys(keys).forEach(k => { if (keys[k].includes(v)) saved[k] = v; }));
    const apply = () => {
      Object.keys(keys).forEach(k => { const v = keys[k].includes(saved[k]) ? saved[k] : hero.dataset[k]; hero.dataset[k] = v;
        sw.querySelectorAll(`[data-k="${k}"] button`).forEach(b => { b.classList.toggle('on', b.dataset.v === v); b.setAttribute('aria-pressed', b.dataset.v === v); }); });
    };
    sw.querySelectorAll('[data-k]').forEach(g => g.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
      saved[g.dataset.k] = b.dataset.v; apply(); try { localStorage.setItem('c4hero', JSON.stringify(saved)); } catch (e) {}
    })));
    apply();
    new IntersectionObserver(es => es.forEach(e => sw.classList.toggle('away', !e.isIntersecting)), { threshold: .25 }).observe(hero);
  }

  /* ---------- reveal + count up ---------- */
  const count = el => {
    const to = +el.dataset.count; if (reduce) { el.textContent = to; return; }
    const t0 = performance.now(), dur = 1300 + Math.min(700, to * 6);
    const tick = t => { const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = Math.round(to * e); if (p < 1) requestAnimationFrame(tick); };
    el.textContent = 0; requestAnimationFrame(tick);
  };
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in'); io.unobserve(e.target);
    e.target.querySelectorAll('[data-count]').forEach(count);
  }), { rootMargin: '0px 0px -12% 0px' });
  D.querySelectorAll('.c4 .rv').forEach(el => io.observe(el));
  if (!reduce) D.querySelectorAll('.c4 .rv [data-count]').forEach(el => el.textContent = 0);

  /* ---------- side index ---------- */
  const links = [...D.querySelectorAll('.c4-toc a')], secs = links.map(a => D.querySelector(a.getAttribute('href')));
  const toc = D.querySelector('.c4-toc');
  const spy = () => {
    if (toc && hero) toc.classList.toggle('show', hero.getBoundingClientRect().bottom < 80);
    let k = 0; secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top < innerHeight * .4) k = i; });
    links.forEach((a, i) => a.classList.toggle('on', i === k));
  };

  /* ---------- the sentence that lights up as you read ---------- */
  const big = D.querySelector('[data-scrub]'), words = big ? [...big.children] : [];
  const scrub = () => {
    if (!big) return;
    if (reduce) { words.forEach(w => w.classList.add('on')); return; }
    const r = big.getBoundingClientRect(), p = (innerHeight * .85 - r.top) / (innerHeight * .5 + r.height * .5);
    const n = Math.round(Math.max(0, Math.min(1, p)) * words.length);
    words.forEach((w, i) => w.classList.toggle('on', i < n));
  };
  let ticking = false;
  const onScroll = () => { if (ticking) return; ticking = true; requestAnimationFrame(() => { ticking = false; spy(); scrub(); }); };
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); onScroll();

  /* ---------- the old screen: problems light up their spot ---------- */
  D.querySelectorAll('[data-anno]').forEach(root => {
    const all = [...root.querySelectorAll('[data-p]')], n = root.querySelectorAll('.probs button').length;
    let cur = -1, auto = !reduce, timer = 0, seen = false;
    const set = k => { cur = k; all.forEach(el => el.classList.toggle('on', +el.dataset.p === k)); };
    const loop = () => { clearTimeout(timer); if (!auto || !seen) return; set((cur + 1) % n); timer = setTimeout(loop, 2600); };
    all.forEach(el => {
      const k = +el.dataset.p;
      el.addEventListener('mouseenter', () => { auto = false; clearTimeout(timer); set(k); });
      el.addEventListener('focus', () => { auto = false; clearTimeout(timer); set(k); });
      el.addEventListener('click', () => { auto = false; clearTimeout(timer); set(k); });
    });
    new IntersectionObserver(es => es.forEach(e => { seen = e.isIntersecting; if (seen) { if (cur < 0) set(0); timer = setTimeout(loop, 2600); } else clearTimeout(timer); }), { threshold: .4 }).observe(root);
  });

  /* ---------- any picture opens large ---------- */
  const lb = D.getElementById('c2lb'), li = lb && lb.querySelector('img');
  D.querySelectorAll('.c4 .c2-zoom').forEach(b => b.addEventListener('click', () => { const im = b.querySelector('img'); if (!im || !lb) return; li.src = im.currentSrc || im.src; li.alt = im.alt; lb.showModal(); W.__lenis && W.__lenis.stop(); }));
  if (lb) { lb.addEventListener('click', () => lb.close()); lb.addEventListener('close', () => { W.__lenis && W.__lenis.start(); }); }

  /* ---------- the prototype scales to its room ---------- */
  const fit = () => D.querySelectorAll('.hc3-fit').forEach(b => { const h = b.querySelector('.hcx'); if (h) h.style.setProperty('--k', (b.clientWidth / 860).toFixed(4)); });
  fit(); addEventListener('resize', fit); W.addEventListener('load', fit);

  const STOP = Symbol('stop');
  function runner(root, steps, est) {
    const btns = [...root.querySelectorAll('[data-step]')], now = root.querySelector('.px3-now');
    const pp = root.querySelector('[data-pp]'), rs = root.querySelector('[data-rs]');
    let gen = 0, cur = 0, playing = false, visible = false, paused = reduce, t0 = 0;
    const mark = i => { btns.forEach((b, k) => { b.parentElement.classList.toggle('on', k === i); b.classList.toggle('on', k === i); b.style.setProperty('--p', k < i ? 1 : 0); b.setAttribute('aria-current', k === i ? 'step' : 'false'); }); if (now) { const b = btns[i]; now.innerHTML = `<b>${b.querySelector('b').textContent}</b>${b.querySelector('.d span').textContent}`; } };
    const bar = () => { if (playing) { const b = btns[cur]; if (b) b.style.setProperty('--p', Math.min(1, (performance.now() - t0) / est[cur]).toFixed(3)); } requestAnimationFrame(bar); };
    requestAnimationFrame(bar);
    async function go(i, fresh) {
      const g = ++gen; cur = i; mark(i); t0 = performance.now();
      const w = ms => new Promise((res, rej) => setTimeout(() => (g === gen ? res() : rej(STOP)), ms));
      try {
        steps[i].setup(fresh);
        if (paused || !visible) { playing = false; return; }
        playing = true;
        await steps[i].run(w);
        if (g !== gen) return;
        btns[i] && btns[i].style.setProperty('--p', 1);
        go((i + 1) % steps.length, i + 1 >= steps.length);
      } catch (e) { if (e !== STOP) throw e; }
    }
    btns.forEach((b, i) => b.addEventListener('click', () => { paused = false; pp && (pp.textContent = 'Pause'); go(i, true); }));
    const hot = root.querySelector('[data-hot]'); if (hot) hot.addEventListener('click', () => { paused = false; pp && (pp.textContent = 'Pause'); go((cur + 1) % steps.length, true); });
    pp && pp.addEventListener('click', () => { paused = !paused; pp.textContent = paused ? 'Play' : 'Pause'; if (paused) { gen++; playing = false; } else go(cur, true); });
    rs && rs.addEventListener('click', () => { paused = false; pp && (pp.textContent = 'Pause'); go(0, true); });
    if (pp && reduce) pp.textContent = 'Play';
    new IntersectionObserver(es => es.forEach(e => {
      const was = visible; visible = e.isIntersecting;
      if (visible && !was && !paused) go(cur, true);
      if (!visible && was) { gen++; playing = false; }
    }), { threshold: .35 }).observe(root);
    steps[0].setup(true); mark(0);
  }

  /* ---------- Healthcare: the affiliations screens, rebuilt in code ---------- */
  D.querySelectorAll('[data-proto="hc"]').forEach(root => {
    const x = root.querySelector('.hcx'), q = s => x.querySelector(s), qa = s => [...x.querySelectorAll(s)];
    const cur = q('.cur'), tabs = qa('[data-tab]'), ul = q('.tabs .ul'), help = q('[data-help]'), rows = qa('[data-row]'), empty = q('[data-empty]');
    const count = q('[data-count]'), toast = q('[data-toast]'), crumb = q('[data-crumb]'), radios = qa('[data-r]');
    const start = q('[data-fld="start"]'), stxt = start.querySelector('[data-txt]');
    const off = el => { let l = 0, t = 0, e = el; while (e && e !== x) { l += e.offsetLeft; t += e.offsetTop; e = e.offsetParent; } return [l + el.offsetWidth / 2, t + el.offsetHeight / 2]; };
    let cx = 520, cy = 330;
    const put = (a, b, instant) => { cx = a; cy = b; if (instant) { cur.style.transition = 'none'; } cur.style.transform = `translate(${a}px,${b}px)`; if (instant) { void cur.offsetWidth; cur.style.transition = ''; } };
    const moveTo = async (el, w, dx = 0, dy = 0) => { const [a, b] = off(el); put(a + dx, b + dy); await w(850); };
    const click = async (el, w) => { cur.classList.remove('click'); void cur.offsetWidth; cur.classList.add('click'); if (el) { el.classList.add('press'); await w(160); el.classList.remove('press'); } else await w(160); };
    const view = n => { qa('[data-v]').forEach(v => v.classList.toggle('on', v.dataset.v === n)); crumb.innerHTML = n === 'form' ? 'Profile&nbsp;&nbsp;›&nbsp;&nbsp;Add Non-Admitting Affiliation Record' : 'Profile'; };
    const tab = i => { tabs.forEach((t, k) => t.classList.toggle('on', k === i)); const t = tabs[i]; ul.style.left = t.offsetLeft + 'px'; ul.style.width = t.offsetWidth + 'px'; help.style.opacity = i === 2 ? 1 : 0; };
    const showRows = n => { rows.forEach((r, k) => r.classList.toggle('h', k >= n)); empty.style.display = n ? 'none' : ''; count.textContent = n ? `1–${n} of ${n}` : '0–0 of 0'; };
    const radio = v => radios.forEach(r => r.classList.toggle('on', r.dataset.r === v));
    const field = (txt, focus) => { stxt.textContent = txt || 'MM/DD/YYYY'; start.classList.toggle('t', !!txt); start.classList.toggle('f', !!focus); };
    const dlg = on => x.classList.toggle('dlg-on', on);
    const base = () => { view('list'); tab(2); showRows(0); toast.classList.remove('on'); dlg(false); radio(''); field(''); rows.forEach(r => r.classList.remove('new')); };
    runner(root, [
      { setup() { base(); tab(0); put(470, 330, true); },
        async run(w) { await w(700); await moveTo(tabs[2], w); await click(tabs[2], w); tab(2); await w(1700); } },
      { setup(fresh) { if (fresh) { base(); put(520, 330, true); } },
        async run(w) { await moveTo(q('[data-hot="add"]'), w, -40); await click(q('[data-hot="add"]'), w); view('form'); await w(700);
          await moveTo(radios[0], w, -14); await click(null, w); radio('Active'); await w(450);
          await moveTo(start, w, -20); await click(null, w); field('', true);
          for (const ch of '03/14/2019') { await w(90); stxt.textContent = (start.classList.contains('t') ? stxt.textContent : '') + ch; start.classList.add('t'); }
          await w(1100); } },
      { setup(fresh) { if (fresh) { base(); view('form'); radio('Active'); field('03/14/2019'); put(520, 330, true); } },
        async run(w) { await moveTo(q('[data-hot="save"]'), w); await click(q('[data-hot="save"]'), w); field(''); view('list'); await w(250);
          showRows(1); rows[0].classList.add('new'); toast.classList.add('on'); await w(2300); toast.classList.remove('on'); rows[0].classList.remove('new'); await w(700); } },
      { setup(fresh) { if (fresh) { base(); showRows(1); put(520, 330, true); } },
        async run(w) { await moveTo(q('[data-hot="add"]'), w, -40); await click(q('[data-hot="add"]'), w); radio(''); view('form'); await w(650);
          await moveTo(radios[2], w, -14); await click(null, w); radio('Pending'); await w(500);
          await moveTo(q('[data-hot="back"]'), w); await click(q('[data-hot="back"]'), w); dlg(true); await w(1500);
          await moveTo(q('[data-hot="keep"]'), w); await click(q('[data-hot="keep"]'), w); dlg(false); view('list'); await w(250);
          showRows(2); rows[1].classList.add('new'); toast.classList.add('on'); await w(2200); toast.classList.remove('on'); rows[1].classList.remove('new'); await w(900); } },
    ], [3400, 6200, 4300, 9000]);
  });
})();
