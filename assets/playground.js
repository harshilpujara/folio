/* Play: an infinite canvas. Drag (or scroll, or use the arrow keys) in any direction, forever.
   Mix: the world is made of blocks; every block lays the pieces out in its own random grid, so it never repeats visibly.
   Sort: the same canvas, organised. Each row is one medium: a title cell, then its pieces, repeating both ways.
   Switching modes moves every visible tile to its nearest place in the other layout, so nothing jumps.
   Only the tiles on screen exist; the rest are pooled and hidden (live code toys keep running when reused). */
(() => {
  const D = document, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ART = window.PG_ART || [];
  const sec = D.querySelector('.inf'), vp = sec && sec.querySelector('.inf-vp'), world = sec && sec.querySelector('.inf-world');

  /* ---------- the viewer (also used by the canvas) ---------- */
  const dlg = D.getElementById('viewer');
  let openArt = () => {};
  if (dlg && ART.length) {
    const im = dlg.querySelector('img'), b = dlg.querySelector('figcaption b'), sp = dlg.querySelector('figcaption span'), em = dlg.querySelector('figcaption em');
    let k = 0;
    const show = i => {
      k = (i + ART.length) % ART.length; const a = ART[k];
      im.src = a.src; im.alt = a.alt; b.textContent = a.t; sp.textContent = a.m; em.textContent = String(k + 1).padStart(2, '0') + ' / ' + String(ART.length).padStart(2, '0');
      im.style.animation = 'none'; void im.offsetWidth; im.style.animation = '';
      history.replaceState(null, '', '#' + a.id);
    };
    openArt = id => { const i = ART.findIndex(a => a.id === id); if (i < 0) return; show(i); if (!dlg.open) dlg.showModal(); };
    dlg.addEventListener('close', () => { history.replaceState(null, '', location.pathname + location.search); vp && vp.focus({ preventScroll: true }); });
    dlg.querySelectorAll('[data-go]').forEach(btn => btn.addEventListener('click', () => show(k + +btn.dataset.go)));
    dlg.querySelector('.lb-x').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', e => { if (e.target === dlg || e.target.classList.contains('lb-in')) dlg.close(); });
    dlg.addEventListener('keydown', e => { if (e.key === 'ArrowRight') show(k + 1); if (e.key === 'ArrowLeft') show(k - 1); });
    let tx = null; dlg.addEventListener('touchstart', e => { tx = e.touches[0].clientX; }, { passive: true });
    dlg.addEventListener('touchend', e => { if (tx === null) return; const dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 50) show(k + (dx < 0 ? 1 : -1)); tx = null; });
    D.querySelectorAll('.inf-list [data-open]').forEach(btn => btn.addEventListener('click', () => openArt(btn.dataset.open)));
    const id0 = decodeURIComponent(location.hash.slice(1)); if (id0 && ART.some(a => a.id === id0)) setTimeout(() => openArt(id0), 400);
  }
  if (!sec || !vp || !world) return;

  /* ---------- the pieces ---------- */
  const TPL = [...sec.querySelectorAll('template.inf-tpl')].map(t => t.content.firstElementChild);
  const N = TPL.length, CATS = ['3d', 'print', 'digital', 'code'];
  const GROUPS = CATS.map(c => TPL.map((t, k) => ({ k, t })).filter(o => o.t.dataset.cat === c).sort((a, b) => (+b.t.dataset.year || 0) - (+a.t.dataset.year || 0)).map(o => o.k));
  const TITLES = [...sec.querySelectorAll('template.inf-title')].map(t => t.content.firstElementChild);
  const pool = Array.from({ length: N }, () => []), tpool = Array.from({ length: CATS.length }, () => []);
  const take = k => { const el = pool[k].pop() || (() => { const e = TPL[k].cloneNode(true); world.append(e); const cv = e.querySelector('canvas[data-live]'); if (cv && window.__liveToy) window.__liveToy(cv); return e; })(); el.hidden = false; return el; };
  const give = (k, el) => { el.hidden = true; el.style.opacity = ''; pool[k].push(el); };
  const takeT = g => { const el = tpool[g].pop() || (() => { const e = TITLES[g].cloneNode(true); world.append(e); return e; })(); el.hidden = false; return el; };
  const giveT = (g, el) => { el.hidden = true; el.style.opacity = ''; tpool[g].push(el); };

  /* ---------- geometry ---------- */
  let W = 0, H = 0, S = 260, G = 44, CELL = 304, TH = 0;
  const C = 5, R = 4, BW = () => C * CELL, BH = () => R * CELL, P = 5;   /* Sort: a title cell, then up to four pieces */
  const RH = () => CELL + TH;
  const measure = () => {
    W = vp.clientWidth; H = vp.clientHeight;
    S = W < 700 ? Math.round(W * .42) : Math.round(Math.min(320, Math.max(200, W * .17)));
    G = Math.round(S * .17); CELL = S + G; TH = W < 700 ? 0 : 0;
    world.style.setProperty('--S', S + 'px');
  };
  const hash = (a, b, c) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2246822519); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const mixBlock = (bx, by) => {
    const slots = Array.from({ length: C * R }, (_, i) => i), items = Array.from({ length: N }, (_, i) => i);
    for (let i = slots.length - 1; i > 0; i--) { const j = Math.floor(hash(bx, by, i) * (i + 1)); [slots[i], slots[j]] = [slots[j], slots[i]]; }
    for (let i = items.length - 1; i > 0; i--) { const j = Math.floor(hash(by, bx, 50 + i) * (i + 1)); [items[i], items[j]] = [items[j], items[i]]; }
    return items.map((k, n) => { const s = slots[n], jx = (hash(bx, by, 200 + n) - .5) * G * .9, jy = (hash(bx, by, 300 + n) - .5) * G * .9;
      return { k, x: bx * BW() + (s % C) * CELL + jx, y: by * BH() + Math.floor(s / C) * CELL + jy }; });
  };
  /* what should be on screen for a camera position, in a mode */
  const layout = (mode, cx, cy, pad = CELL) => {
    const x0 = cx - pad, x1 = cx + W + pad, y0 = cy - pad, y1 = cy + H + pad, out = [];
    if (mode === 'mix') {
      for (let by = Math.floor(y0 / BH()); by <= Math.floor(y1 / BH()); by++) for (let bx = Math.floor(x0 / BW()); bx <= Math.floor(x1 / BW()); bx++)
        mixBlock(bx, by).forEach((o, n) => { if (o.x + S > x0 && o.x < x1 && o.y + S > y0 && o.y < y1) out.push({ key: `m${bx},${by},${n}`, k: o.k, x: o.x, y: o.y }); });
    } else {
      const PW = P * CELL;
      for (let r = Math.floor(y0 / RH()); r <= Math.floor(y1 / RH()); r++) {
        const g = ((r % 4) + 4) % 4, ids = GROUPS[g], y = r * RH();
        for (let p = Math.floor(x0 / PW); p <= Math.floor(x1 / PW); p++) {
          const tx = p * PW; if (tx + S > x0 && tx < x1) out.push({ key: `t${r},${p}`, title: g, x: tx, y });
          ids.forEach((k, i) => { const x = tx + (1 + i) * CELL; if (x + S > x0 && x < x1) out.push({ key: `s${r},${p},${i}`, k, x, y }); });
        }
      }
    }
    return out;
  };

  /* ---------- the camera ---------- */
  let mode = 'mix', cx = 0, cy = 0, vx = 0, vy = 0, live = new Map(), morphing = false;
  const put = (el, x, y) => { el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`; };
  const render = () => {
    world.style.transform = `translate3d(${(-cx).toFixed(1)}px, ${(-cy).toFixed(1)}px, 0)`;
    if (morphing) return;
    const want = layout(mode, cx, cy), seen = new Set();
    want.forEach(o => { seen.add(o.key); let cur = live.get(o.key);
      if (!cur) { cur = { ...o, el: o.title !== undefined ? takeT(o.title) : take(o.k) }; live.set(o.key, cur); }
      if (cur.x !== o.x || cur.y !== o.y || !cur.placed) { put(cur.el, o.x, o.y); cur.x = o.x; cur.y = o.y; cur.placed = true; } });
    live.forEach((o, key) => { if (!seen.has(key)) { if (o.title !== undefined) giveT(o.title, o.el); else give(o.k, o.el); live.delete(key); } });
  };
  const center = m => {   /* frame the start of the canvas nicely */
    if (m === 'mix') { cx = BW() * .5 - W / 2 + CELL * .5; cy = BH() * .5 - H / 2 + CELL * .3; }
    else { cx = -Math.max(24, (W - Math.min(W, P * CELL)) / 2); cy = -Math.max(96, H * .14); }
  };

  /* ---------- switching modes: every visible tile travels to its nearest place in the new layout ---------- */
  const setMode = m => {
    if (m === mode && m === 'sort') return;
    const again = m === mode;   /* Mix pressed again: a fresh scatter from a different stretch of the canvas */
    const old = [...live.values()];
    if (again) {
      const dcx = BW() * (1 + Math.floor(Math.random() * 3)), dcy = BH() * (Math.random() < .5 ? 1 : -1);
      cx += dcx; cy += dcy; world.style.transform = `translate3d(${(-cx).toFixed(1)}px, ${(-cy).toFixed(1)}px, 0)`;
      old.forEach(c => { c.x += dcx; c.y += dcy; c.el.style.transition = 'none'; put(c.el, c.x, c.y); });   /* stay put on screen */
      void world.offsetWidth; old.forEach(c => { c.el.style.transition = ''; });
    }
    mode = m; sec.dataset.mode = m;
    morphing = !reduce; world.classList.toggle('morphing', morphing);
    const want = layout(m, cx, cy, CELL * .5), next = new Map(), used = new Set();
    want.forEach(o => {
      if (o.title !== undefined) { const el = takeT(o.title); el.style.transition = 'none'; put(el, o.x, o.y); el.style.opacity = 0; void el.offsetWidth; el.style.transition = ''; requestAnimationFrame(() => { el.style.opacity = 1; }); next.set(o.key, { ...o, el, placed: true }); return; }
      let best = null, bd = 1e18;
      old.forEach(c => { if (c.title !== undefined || c.k !== o.k || used.has(c)) return; const d = (c.x - o.x) ** 2 + (c.y - o.y) ** 2; if (d < bd) { bd = d; best = c; } });
      if (best) { used.add(best); put(best.el, o.x, o.y); next.set(o.key, { ...o, el: best.el, placed: true }); }
      else { const el = take(o.k); el.style.transition = 'none'; put(el, o.x, o.y + 40); el.style.opacity = 0; void el.offsetWidth; el.style.transition = ''; requestAnimationFrame(() => { put(el, o.x, o.y); el.style.opacity = 1; }); next.set(o.key, { ...o, el, placed: true }); }
    });
    old.forEach(c => { if (used.has(c)) return; c.el.style.opacity = 0; setTimeout(() => { if (c.title !== undefined) giveT(c.title, c.el); else give(c.k, c.el); }, reduce ? 0 : 520); });
    live = next;
    setTimeout(() => { morphing = false; world.classList.remove('morphing'); live.forEach(o => { o.el.style.opacity = ''; }); render(); }, reduce ? 0 : 980);
    btns.forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === m ? 'true' : 'false'));
    icon.to(m, again);
    const note = D.getElementById('infState'); if (note) note.textContent = m === 'mix' ? 'Mixed up, at random.' : 'Sorted by medium, newest first.';
  };

  /* ---------- the switch's pixel icon ---------- */
  const btns = [...sec.querySelectorAll('.pt-switch [data-mode]')];
  const icon = (() => {
    const cv = sec.querySelector('.pt-ico'), g = cv.getContext('2d'), NN = 7, SS = cv.width / NN;
    const COL = ['rgba(0,0,0,0)', '#FFFFFF', '#FFC9A3', '#FF6A13'];
    const cells = Array.from({ length: NN * NN }, () => ({ v: 0, to: 0, at: 0 }));
    const target = m => cells.map((_, i) => { const x = i % NN, y = (i / NN) | 0;
      if (m === 'sort') { const inB = (x < 3 || x > 3) && (y < 3 || y > 3); return inB ? ((x + y) % 2 ? 3 : 2) : 0; }
      const r = Math.random(); return r < .2 ? 0 : r < .38 ? 1 : r < .62 ? 2 : 3; });
    const draw = () => { g.clearRect(0, 0, cv.width, cv.height); cells.forEach((c, i) => { if (!c.v) return; g.fillStyle = COL[c.v]; g.fillRect((i % NN) * SS, ((i / NN) | 0) * SS, SS, SS); }); };
    let raf = 0;
    const tick = now => { let busy = false; cells.forEach(c => { if (c.v !== c.to) { if (now >= c.at) c.v = c.to; else busy = true; } }); draw(); raf = busy ? requestAnimationFrame(tick) : 0; };
    const to = (m, scatter) => { const t = target(m), now = performance.now(); cells.forEach((c, i) => { c.to = t[i]; c.at = now + (reduce ? 0 : Math.random() * (scatter ? 260 : 380)); }); if (!raf) raf = requestAnimationFrame(tick); };
    if (!reduce) setInterval(() => { if (mode !== 'mix' || D.hidden) return; for (let k = 0; k < 3; k++) { const c = cells[(Math.random() * cells.length) | 0]; c.to = [0, 1, 2, 3][(Math.random() * 4) | 0]; c.at = performance.now(); } if (!raf) raf = requestAnimationFrame(tick); }, 520);
    return { to };
  })();
  btns.forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));

  /* ---------- dragging, flicking, wheel and keys ---------- */
  const hint = sec.querySelector('.inf-hint'); let usedOnce = false;
  const used = () => { if (!usedOnce && hint) { usedOnce = true; hint.classList.add('gone'); } };
  let drag = null;
  vp.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), moved: false }; vx = vy = 0;
  });
  addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y, now = performance.now(), dt = Math.max(1, now - drag.t);
    if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6) { drag.moved = true; vp.classList.add('grabbing'); try { vp.setPointerCapture(e.pointerId); } catch (er) {} used(); }
    if (!drag.moved) return;
    cx -= dx; cy -= dy; vx = vx * .5 + (-dx / dt * 16) * .5; vy = vy * .5 + (-dy / dt * 16) * .5;
    drag.x = e.clientX; drag.y = e.clientY; drag.t = now;
  });
  const end = e => {
    if (!drag || (e.pointerId !== undefined && e.pointerId !== drag.id)) return;
    const was = drag; drag = null; vp.classList.remove('grabbing');
    if (!was.moved && e.type === 'pointerup') {   /* a tap, not a drag: open the piece */
      const t = D.elementFromPoint(e.clientX, e.clientY), tile = t && t.closest('.ptile');
      if (tile && tile.dataset.id) openArt(tile.dataset.id);
      vx = vy = 0;
    }
    if (performance.now() - was.t > 90) vx = vy = 0;
  };
  addEventListener('pointerup', end); addEventListener('pointercancel', end);
  vp.addEventListener('wheel', e => { e.preventDefault(); e.stopPropagation(); cx += e.deltaX * (e.deltaMode ? 30 : 1); cy += e.deltaY * (e.deltaMode ? 30 : 1); vx = vy = 0; used(); }, { passive: false });
  vp.addEventListener('keydown', e => {
    const m = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key];
    if (m) { e.preventDefault(); vx = m[0] * CELL * .12; vy = m[1] * CELL * .12; used(); }
    if (e.key === 'Enter') { const r = vp.getBoundingClientRect(), t = D.elementFromPoint(r.left + W / 2, r.top + H / 2), tile = t && t.closest('.ptile'); if (tile && tile.dataset.id) openArt(tile.dataset.id); }
  });

  const loop = () => {
    if (!drag) { if (Math.abs(vx) > .05 || Math.abs(vy) > .05) { cx += vx; cy += vy; vx *= reduce ? 0 : .94; vy *= reduce ? 0 : .94; } else vx = vy = 0; }
    render(); requestAnimationFrame(loop);
  };
  measure(); center('mix'); render();
  sec.dataset.mode = 'mix'; icon.to('mix');
  addEventListener('resize', () => { measure(); render(); });
  requestAnimationFrame(loop);
})();
