/* =====================================================================
   Harshil Pujara · shared behaviour
   One rAF loop drives every scroll-linked piece. Modules only run while
   their section is on screen. Everything respects reduced motion.
   ===================================================================== */
(() => {
  const D = document, H = D.documentElement;
  const PAGE = H.dataset.page || 'home';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const sm = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const eo = x => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
  const OR = '#FF6A13', PE = '#FFC59C', INK = '#26262B', WH = '#FFFFFF';
  const store = { get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }, del(k) { try { sessionStorage.removeItem(k); } catch (e) {} } };
  const ticks = [];
  const onFrame = f => ticks.push(f);

  /* ---------- smooth scroll: slow and weighty, the same on every page ---------- */
  let lenis = window.__lenis;
  if (!lenis && !reduce && window.Lenis) {
    try { lenis = new Lenis({ lerp: .075, wheelMultiplier: .95, touchMultiplier: 1.1 }); window.__lenis = lenis; } catch (e) { lenis = null; }
    if (lenis) { const raf = t => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf); }
  }
  const toEl = (el, off = 0) => { if (!el) return; if (lenis) lenis.scrollTo(el, { offset: off, duration: 1.8 }); else el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); };
  D.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a || e.defaultPrevented) return;
    const id = a.getAttribute('href').slice(1); if (!id) return;
    const t = D.getElementById(id); if (!t) return;
    e.preventDefault(); toEl(t); history.replaceState(null, '', '#' + id);
  });
  /* arriving on a deep link: land on the section once layout has settled */
  if (location.hash.length > 1) {
    const t = D.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (t && !t.matches('[data-hash-ui]')) addEventListener('load', () => setTimeout(() => { if (lenis) lenis.scrollTo(t, { immediate: true }); else t.scrollIntoView(); }, 60));
  }

  /* ---------- nav ---------- */
  const nav = D.getElementById('nav');
  if (nav && PAGE !== 'home') {
    requestAnimationFrame(() => nav.classList.add('in'));
    let lastY = scrollY;
    onFrame(() => { const y = scrollY; if (Math.abs(y - lastY) > 6) { nav.classList.toggle('away', y > lastY && y > 240); lastY = y; } });
  }
  const ask = D.getElementById('ask');
  if (ask && PAGE !== 'home') {
    ask.addEventListener('click', e => { e.stopPropagation(); ask.setAttribute('aria-expanded', ask.getAttribute('aria-expanded') !== 'true'); });
    addEventListener('click', () => ask.setAttribute('aria-expanded', 'false'));
    addEventListener('keydown', e => { if (e.key === 'Escape') ask.setAttribute('aria-expanded', 'false'); });
  }

  /* ---------- pixel glyphs: tiny live drawings, 8x8 ---------- */
  const MARK = [[0,0,0,3,0,0,0],[3,0,0,4,0,0,3],[0,4,0,4,0,4,0],[0,0,4,4,4,0,0],[0,4,0,4,0,4,0],[3,0,0,4,0,0,3],[0,0,0,3,0,0,0]];
  const logo = D.getElementById('logoCv');
  if (logo && PAGE !== 'home') { const g = logo.getContext('2d'); MARK.forEach((r, y) => r.forEach((v, x) => { if (v) { g.fillStyle = v >= 4 ? OR : PE; g.fillRect(x, y, 1, 1); } })); }
  const ICO = {
    ast: (g, t) => MARK.forEach((r, y) => r.forEach((v, x) => { if (v) { g.fillStyle = (x + y + t) % 5 === 0 ? PE : (v >= 4 ? OR : PE); g.fillRect(x, y, 1, 1); } })),
    wave: (g, t) => { for (let x = 0; x < 8; x++) { const h = 3 + Math.round(2.2 * Math.sin((x + t) * .8)); for (let y = 8 - h; y < 8; y++) { g.fillStyle = y === 8 - h ? OR : ((x + y) % 2 ? PE : OR); g.fillRect(x, y, 1, 1); } } },
    build: (g, t) => { const n = t % 10, B = [[0,6,4,2],[4,6,4,2],[1,4,3,2],[4,4,3,2],[2,2,4,2],[3,0,2,2]]; B.forEach((b, i) => { if (i <= n) { g.fillStyle = i % 2 ? PE : OR; g.fillRect(b[0], b[1], b[2], b[3]); g.fillStyle = INK; g.fillRect(b[0], b[1], 1, 1); } }); },
    spark: (g, t) => { const r = 1 + t % 3; g.fillStyle = OR; g.fillRect(3, 3 - r, 2, 2 + 2 * r); g.fillRect(3 - r, 3, 2 + 2 * r, 2); if (t % 3 === 2) { g.fillStyle = PE; g.fillRect(1, 1, 1, 1); g.fillRect(6, 1, 1, 1); g.fillRect(1, 6, 1, 1); g.fillRect(6, 6, 1, 1); } },
    quote: (g, t) => { const Q = ['##..##..', '##..##..', '.#...#..', '#...#...', '........']; Q.forEach((r, y) => [...r].forEach((c, x) => { if (c === '#') { g.fillStyle = (x + y + t) % 4 === 0 ? PE : OR; g.fillRect(x, y + 1, 1, 1); } })); },
    eye: (g, t) => { const o = t % 12 === 0 ? 1 : 0; const E = ['........', '..####..', '.#....#.', '#..##..#', '#..##..#', '.#....#.', '..####..', '........']; E.forEach((r, y) => [...r].forEach((c, x) => { if (c === '#' && !(o && y > 1 && y < 6)) { g.fillStyle = (y === 3 || y === 4) && (x === 3 || x === 4) ? OR : INK; g.fillRect(x, y, 1, 1); } })); if (o) { g.fillStyle = INK; g.fillRect(1, 4, 6, 1); } },
  };
  const glyphs = [...D.querySelectorAll('canvas.px[data-ico]')].filter(c => !c.closest('.about') && ICO[c.dataset.ico]).map(c => { c.width = 8; c.height = 8; const g = c.getContext('2d'); return { c, g, k: c.dataset.ico }; });
  if (glyphs.length) {
    let t = 0; const paint = () => glyphs.forEach(o => { o.g.clearRect(0, 0, 8, 8); ICO[o.k](o.g, t); });
    paint(); if (!reduce) setInterval(() => { t++; paint(); }, 240);
  }

  /* ---------- glossy tiles: a chunky pixel glyph in glassy orange, like an app icon ---------- */
  const GLYPHS = {
    ast: ['...#...', '#..#..#', '.#.#.#.', '..###..', '.#.#.#.', '#..#..#', '...#...'],
    build: ['.......', '...##..', '...##..', '.##.##.', '.##.##.', '##.##.#', '##.##.#'],
    quote: ['.......', '##..##.', '##..##.', '.#...#.', '#...#..', '.......', '.......'],
    spark: ['...#...', '...#...', '..###..', '#######', '..###..', '...#...', '...#...'],
  };
  const glass = (cv, rows) => {
    const n = rows.length, m = rows[0].length, dpr = Math.min(devicePixelRatio || 1, 2), px = Math.max(40, Math.round(cv.clientWidth * dpr)) || 160;
    cv.width = cv.height = px; const g = cv.getContext('2d'), c = px / Math.max(n, m), ox = (px - m * c) / 2, oy = (px - n * c) / 2;
    const on = (x, y) => y >= 0 && y < n && x >= 0 && x < m && rows[y][x] === '#';
    const gr = g.createLinearGradient(0, oy, 0, oy + n * c); gr.addColorStop(0, '#E85A0A'); gr.addColorStop(1, '#FFA35C');
    g.fillStyle = gr; for (let y = 0; y < n; y++) for (let x = 0; x < m; x++) if (on(x, y)) g.fillRect(Math.round(ox + x * c), Math.round(oy + y * c), Math.ceil(c), Math.ceil(c));
    const e = Math.max(1, c * .07); g.fillStyle = 'rgba(255,226,204,.95)';
    for (let y = 0; y < n; y++) for (let x = 0; x < m; x++) if (on(x, y)) { const X = ox + x * c, Y = oy + y * c;
      if (!on(x, y - 1)) g.fillRect(X, Y, c, e); if (!on(x, y + 1)) g.fillRect(X, Y + c - e, c, e); if (!on(x - 1, y)) g.fillRect(X, Y, e, c); if (!on(x + 1, y)) g.fillRect(X + c - e, Y, e, c); }
    const hb = oy + n * c * .42; g.fillStyle = 'rgba(255,255,255,.26)';   /* a soft glassy sheen across the top of the glyph */
    for (let y = 0; y < n; y++) for (let x = 0; x < m; x++) if (on(x, y)) { const Y = oy + y * c; if (Y < hb) g.fillRect(Math.round(ox + x * c), Math.round(Y), Math.ceil(c), Math.ceil(Math.min(c, hb - Y))); }
  };
  const paintTiles = () => D.querySelectorAll('canvas[data-gt]').forEach(cv => glass(cv, GLYPHS[cv.dataset.gt] || GLYPHS.ast));
  paintTiles(); addEventListener('resize', paintTiles);

  /* ---------- group reveals ---------- */
  const rio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); rio.unobserve(e.target); } }), { threshold: 0, rootMargin: '0px 0px -12% 0px' });
  D.querySelectorAll('.row:not(.in), [data-reveal]').forEach(r => rio.observe(r));
  const phd = D.querySelector('.phd');
  if (phd) { const go = () => requestAnimationFrame(() => phd.classList.add('on')); if (H.classList.contains('pt-in')) addEventListener('pt:clear', go, { once: true }); else go(); }

  /* visibility, so off-screen modules sleep */
  const vis = new WeakMap();
  const vio = new IntersectionObserver(es => es.forEach(e => vis.set(e.target, e.isIntersecting)), { rootMargin: '20% 0px' });
  const watch = el => { vis.set(el, false); vio.observe(el); return () => vis.get(el); };

  /* ---------- a tiny pixel type: 5x7 cells ---------- */
  const FONT = {
    '1': ['..#..', '.##..', '#.#..', '..#..', '..#..', '..#..', '#####'],
    '2': ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
    '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
    '.': ['..', '..', '..', '..', '..', '##', '##'],
    'M': ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
    '+': ['.#.', '###', '.#.', '...', '...', '...', '...'],
    'H': ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
    'A': ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
    'R': ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
    'S': ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
    'I': ['###', '.#.', '.#.', '.#.', '.#.', '.#.', '###'],
    'L': ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  };
  const typeset = str => { const cells = []; let x = 0; [...str].forEach((ch, i) => { const g = FONT[ch]; if (!g) return; g.forEach((row, y) => [...row].forEach((c, cx) => { if (c === '#') cells.push({ x: x + cx, y, ch, li: i }); })); x += g[0].length + (i < str.length - 1 ? 1 : 0); }); return { cells, w: x }; };
  const rnd = s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };

  /* ---------- Scrapbit fills: a pixel letter is a cut-out, and every cut-out has its own paper ----------
     each painter fills one cell (x, y, size S) with a texture, the way Craft fills its letterforms */
  const TEX = {
    grid: (g, x, y, S) => { g.fillStyle = '#2F7D55'; g.fillRect(x, y, S, S); g.fillStyle = 'rgba(214,240,200,.75)'; const q = Math.max(3, Math.round(S / 3)); for (let k = q - 1; k < S; k += q) { g.fillRect(x + k, y, 1, S); g.fillRect(x, y + k, S, 1); } },
    dots: (g, x, y, S) => { g.fillStyle = '#2B7C93'; g.fillRect(x, y, S, S); g.fillStyle = 'rgba(12,40,52,.75)'; const d = Math.max(2, Math.round(S / 4)); g.fillRect(x + (S - d) / 2 | 0, y + (S - d) / 2 | 0, d, d); },
    hatch: (g, x, y, S, i, j) => { g.fillStyle = '#E6B33C'; g.fillRect(x, y, S, S); g.fillStyle = '#1E1A10'; const w = Math.max(1, Math.round(S / 9)); for (let k = 0; k < S; k += w) g.fillRect(x + k, y + ((k + (i * 7 + j * 3) % S) % S), w, w); },
    sky: (g, x, y, S, i, j) => { g.fillStyle = '#7CB4E6'; g.fillRect(x, y, S, S); g.fillStyle = '#FFFFFF'; const h = (i * 13 + j * 7) % 5; if (h < 2) g.fillRect(x, y, S, S * .55 | 0); else if (h === 2) { const q = S / 4 | 0; for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) if ((a + b) % 2) g.fillRect(x + a * q, y + b * q, q, q); } },
    flat: (g, x, y, S) => { g.fillStyle = OR; g.fillRect(x, y, S, S); },
    check: (g, x, y, S) => { g.fillStyle = PE; g.fillRect(x, y, S, S); g.fillStyle = OR; const q = Math.max(2, S / 4 | 0); for (let a = 0; a * q < S; a++) for (let b = 0; b * q < S; b++) if ((a + b) % 2) g.fillRect(x + a * q, y + b * q, Math.min(q, S - a * q), Math.min(q, S - b * q)); },
    glass: (g, x, y, S, i, j) => { const gr = g.createLinearGradient(0, y, 0, y + S); gr.addColorStop(0, '#EC5D0C'); gr.addColorStop(1, '#FF9F5A'); g.fillStyle = gr; g.fillRect(x, y, S, S); g.fillStyle = 'rgba(255,255,255,.38)'; g.fillRect(x, y, S, Math.max(1, S / 8)); g.fillStyle = 'rgba(140,50,0,.18)'; g.fillRect(x, y + S - Math.max(1, S / 10), S, Math.max(1, S / 10)); },
    lav: (g, x, y, S) => { g.fillStyle = '#8D80EA'; g.fillRect(x, y, S, S); g.fillStyle = 'rgba(255,255,255,.55)'; const q = Math.max(2, S / 4 | 0); for (let k = 0; k < S; k += q * 2) g.fillRect(x, y + k, S, q); },
  };
  window.__TEX = TEX;

  /* ---------- metrics: each numeral assembles on the grid as its row arrives ---------- */
  const mxList = D.querySelector('.mx');
  if (mxList) {
    const items = [...mxList.querySelectorAll('canvas.mx-n')].map((c, k) => {
      const t = typeset(c.dataset.n); const R = rnd(31 + k * 977);
      t.cells.forEach(o => { o.ox = (R() - .5) * 12; o.oy = (R() - .5) * 7 - 2.5; o.d = .34 * (o.x / Math.max(1, t.w)) + .14 * R(); o.px = 0; o.py = 0; });
      return { c, g: c.getContext('2d'), t, k, tex: 'glass', hx: -1e3, hy: -1e3, row: c.closest('.mx-i'), lastP: -1, need: true };
    });
    let S = 12, dpr = 1;
    const size = () => {
      dpr = Math.min(devicePixelRatio || 1, 2);
      const cw = items[0].c.clientWidth; S = clamp(Math.floor(cw / 24.5), 7, 28);
      mxList.style.setProperty('--mh', (S * 9) + 'px');
      items.forEach(o => { o.c.width = Math.round(o.c.clientWidth * dpr); o.c.height = Math.round(S * 9 * dpr); o.need = true; });
    };
    size(); addEventListener('resize', size);
    const seen = watch(mxList);
    if (fine) items.forEach(o => {
      o.c.addEventListener('pointermove', e => { const r = o.c.getBoundingClientRect(); o.hx = e.clientX - r.left; o.hy = e.clientY - r.top; o.need = true; });
      o.c.addEventListener('pointerleave', () => { o.hx = o.hy = -1e3; o.need = true; });
    });
    onFrame(() => {
      if (!seen()) return;
      items.forEach(o => {
        const r = o.row.getBoundingClientRect();
        const p = reduce ? 1 : clamp((innerHeight * .96 - r.top) / (innerHeight * .5), 0, 1);
        if (Math.abs(p - o.lastP) < .0005 && !o.need) return; o.lastP = p; o.need = false;
        const g = o.g; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, o.c.width, o.c.height);
        const y0 = S;
        const cols = Math.floor(o.c.clientWidth / S);
        for (let y = 0; y < 7; y++) for (let x = 0; x < cols; x++) { g.fillStyle = x < o.t.w ? '#EEF2F7' : '#F5F7FA'; g.fillRect(x * S + 1, y0 + y * S + 1, S - 2, S - 2); }
        let moving = false;
        o.t.cells.forEach(cl => {
          const e = eo((p - cl.d) / .44); if (e <= 0) return;
          let tx = 0, ty = 0;
          if (o.hx > -1e2) { const cx = cl.x * S + S / 2, cy = y0 + cl.y * S + S / 2, dx = cx - o.hx, dy = cy - o.hy, dd = Math.hypot(dx, dy), RR = S * 3.4; if (dd < RR) { const f = (1 - dd / RR) * S * .75; tx = dx / (dd || 1) * f; ty = dy / (dd || 1) * f; } }
          cl.px += (tx - cl.px) * .2; cl.py += (ty - cl.py) * .2; if (Math.abs(tx - cl.px) + Math.abs(ty - cl.py) > .2) moving = true;
          const k = 1 - e, x = cl.x * S + cl.ox * S * k + cl.px, y = y0 + cl.y * S + cl.oy * S * k + cl.py;
          g.globalAlpha = clamp(e * 1.8, 0, 1);
          if (cl.ch === '+') { g.fillStyle = '#FFC59C'; g.fillRect(Math.round(x) + 1, Math.round(y) + 1, S - 2, S - 2); }
          else TEX[o.tex](g, Math.round(x) + 1, Math.round(y) + 1, S - 2, cl.x, cl.y);
        });
        g.globalAlpha = 1; if (moving) o.need = true;
      });
    });
  }

  /* ---------- testimonials: comments you can push around the canvas ---------- */
  const board = D.querySelector('.tm-board');
  if (board) {
    let z = 2;
    const drag = el => {
      let sx, sy, bx = 0, by = 0, id = null;
      el.addEventListener('pointerdown', e => {
        if (innerWidth <= 900 || e.button !== 0 || e.target.closest('a,button')) return;
        id = e.pointerId; el.setPointerCapture(id); sx = e.clientX; sy = e.clientY; el.style.zIndex = ++z; el.classList.add('drag'); board.classList.add('touched');
      });
      el.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const nx = bx + e.clientX - sx, ny = by + e.clientY - sy; el.style.translate = `${nx}px ${ny}px`; });
      const end = e => { if (e.pointerId !== id) return; bx += e.clientX - sx; by += e.clientY - sy; id = null; el.classList.remove('drag'); };
      el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    };
    board.querySelectorAll('.tm, .tm-note').forEach(drag);
  }

  /* ---------- line-by-line reading: text arrives as you read it ---------- */
  D.querySelectorAll('[data-lines]').forEach(el => {
    const wrapWords = node => [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) { const f = D.createDocumentFragment(); n.textContent.split(/(\s+)/).forEach(w => { if (!w) return; if (/^\s+$/.test(w)) f.append(w); else { const s = D.createElement('span'); s.className = 'w'; s.textContent = w; f.append(s); } }); n.replaceWith(f); }
      else if (n.nodeType === 1 && !n.matches('canvas,img,.keep')) wrapWords(n);
    });
    wrapWords(el);
    const parts = [...el.querySelectorAll('.w, canvas, img, .keep')]; let lines = [];
    const group = () => { lines = []; let last = null; const fs = parseFloat(getComputedStyle(el).fontSize); parts.forEach(p => { const r = p.getBoundingClientRect(), cy = r.top + r.height / 2; if (last === null || Math.abs(cy - last) > fs * .55) { lines.push([]); last = cy; } lines[lines.length - 1].push(p); }); };
    (D.fonts && D.fonts.ready ? D.fonts.ready : Promise.resolve()).then(group); addEventListener('resize', group); group();
    const seen = watch(el); const lo = parseFloat(el.dataset.lines) || .16;
    onFrame(() => {
      if (!seen()) return; const r = el.getBoundingClientRect();
      const p = reduce ? 1 : clamp((innerHeight * .88 - r.top) / (r.height + innerHeight * .3), 0, 1), n = lines.length || 1;
      lines.forEach((ln, k) => { const e = sm((p - k / n * .78) / .22); ln.forEach(w => { w.style.opacity = (lo + (1 - lo) * e).toFixed(3); w.style.translate = `0 ${((1 - e) * 10).toFixed(1)}px`; }); });
    });
  });

  /* ---------- sticky stacks: each card settles back as the next one slides over it ---------- */
  D.querySelectorAll('[data-stack]').forEach(stack => {
    const cards = [...stack.children]; const seen = watch(stack);
    onFrame(() => {
      if (!seen() || reduce) return;
      cards.forEach((c, i) => { const nx = cards[i + 1]; if (!nx) return; const a = c.getBoundingClientRect(), b = nx.getBoundingClientRect(); const q = clamp(1 - (b.top - a.top) / Math.max(1, a.height), 0, 1); c.firstElementChild.style.transform = `scale(${(1 - q * .06).toFixed(4)})`; c.firstElementChild.style.filter = q > .001 ? `brightness(${(1 - q * .22).toFixed(3)})` : ''; });
    });
  });

  /* ---------- about (home): the grid comes back as the file opens ---------- */
  const about = D.querySelector('.about .abgrid');
  if (about) {
    const sec = about.closest('.about'), cell = about.querySelector('.ag-cell'), paper = about.querySelector('.ag-paper');
    const seen = watch(sec);
    onFrame(() => { if (!seen()) return; const r = sec.getBoundingClientRect(); const p = reduce ? 1 : clamp((innerHeight - r.top) / (innerHeight * 1.1), 0, 1); about.style.setProperty('--ag', eo(p).toFixed(4)); });
    if (fine && cell && paper) {
      sec.addEventListener('pointermove', e => { const r = paper.getBoundingClientRect(), G = parseFloat(getComputedStyle(about).getPropertyValue('--gc')) || 44; const x = e.clientX - r.left, y = e.clientY - r.top; if (x < 0 || y < 0 || x > r.width || y > r.height) { cell.classList.remove('on'); return; } cell.style.translate = `${Math.floor(x / G) * G}px ${Math.floor(y / G) * G}px`; cell.classList.add('on'); });
      sec.addEventListener('pointerleave', () => cell.classList.remove('on'));
    }
  }

  /* ---------- footer: copy, clock, and a signature you paint with the cursor ---------- */
  D.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', async () => {
    const v = b.dataset.copy, l = b.querySelector('span'), o = l.textContent;
    try { await navigator.clipboard.writeText(v); } catch (e) { const t = D.createElement('textarea'); t.value = v; D.body.append(t); t.select(); try { D.execCommand('copy'); } catch (er) {} t.remove(); }
    b.classList.add('ok'); l.textContent = 'Copied'; setTimeout(() => { b.classList.remove('ok'); l.textContent = o; }, 1600);
  }));
  const clock = D.querySelector('[data-clock]');
  if (clock) { const f = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', hour12: true }); const up = () => { clock.textContent = f.format(new Date()).replace(/\s?([ap])\.?m\.?/i, (m, a) => ' ' + a.toLowerCase() + 'm') + ' IST'; }; up(); setInterval(up, 15000); }
  /* the name, set in the display serif and drawn in fine pixels that dissolve into the card.
     One colour. Under the cursor a soft orange light passes through it. */
  const mark = D.querySelector('.sf-mark canvas');
  if (mark) {
    const g = mark.getContext('2d'), off = D.createElement('canvas'), og = off.getContext('2d', { willReadFrequently: true });
    const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    let S = 3, cols = 0, rows = 0, cov = null, dpr = 1, hx = -1e4, hy = -1e4, lx = -1e4, ly = -1e4, glow = 0, need = true;
    const TEXT = 'Harshil Pujara';
    const build = () => {
      const w = mark.clientWidth; if (!w) return; dpr = Math.min(devicePixelRatio || 1, 2); S = w < 700 ? 2 : 3;
      og.font = '400 100px "Averia Serif Libre", Georgia, serif'; const tw = og.measureText(TEXT).width;
      const fs = w * .985 / tw * 100, h = Math.round(fs * .96);
      mark.parentElement.style.setProperty('--mh', h + 'px');
      mark.width = Math.round(w * dpr); mark.height = Math.round(h * dpr);
      cols = Math.ceil(w / S); rows = Math.ceil(h / S); off.width = cols; off.height = rows;
      og.clearRect(0, 0, cols, rows); og.fillStyle = '#fff'; og.font = `400 ${fs / S}px "Averia Serif Libre", Georgia, serif`; og.textBaseline = 'alphabetic';
      og.fillText(TEXT, (w - tw * fs / 100) / 2 / S, rows * .80);
      const d = og.getImageData(0, 0, cols, rows).data; cov = new Float32Array(cols * rows); for (let i = 0; i < cov.length; i++) cov[i] = d[i * 4 + 3] / 255;
      need = true;
    };
    (D.fonts && D.fonts.load ? D.fonts.load('400 100px "Averia Serif Libre"') : Promise.resolve()).then(build, build); addEventListener('resize', build);
    const seen = watch(mark);
    if (fine) { mark.addEventListener('pointermove', e => { const r = mark.getBoundingClientRect(); hx = e.clientX - r.left; hy = e.clientY - r.top; }); mark.addEventListener('pointerleave', () => { hx = hy = -1e4; }); }
    onFrame(() => {
      if (!seen() || !cov) return;
      const tg = hx > -1e3 ? 1 : 0; glow += (tg - glow) * .08;
      if (hx > -1e3) { lx += (hx - lx) * (lx < -1e3 ? 1 : .18); ly += (hy - ly) * (ly < -1e3 ? 1 : .18); }
      if (!need && glow < .002 && tg === 0) return; need = glow > .002;
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, mark.width, mark.height);
      const R2 = (S * 46) ** 2;
      for (let y = 0; y < rows; y++) {
        const fade = 1 - sm((y / rows - .5) / .5) * .92;                 /* the lower half dissolves into the card */
        for (let x = 0; x < cols; x++) {
          const c = cov[y * cols + x]; if (c < .02) continue;
          const v = c * fade, th = (BAY[(y & 3) * 4 + (x & 3)] + .5) / 16; if (v < th) continue;
          let col = '#EFE8DC';
          if (glow > .002) { const dx = x * S - lx, dy = y * S - ly, d2 = dx * dx + dy * dy; if (d2 < R2) { const k = (1 - d2 / R2) * glow; col = k > .55 ? OR : k > .25 ? PE : col; } }
          g.fillStyle = col; g.fillRect(x * S, y * S, S, S);
        }
      }
    });
  }

  /* ---------- pixel edges: the exit from a dark section, the exact mirror of the way in.
     Same cells, same noise, same scroll timing as the bridge into side quests; here the paper takes over. */
  D.querySelectorAll('.pxedge canvas').forEach(cv => {
    const box = cv.parentElement, g = cv.getContext('2d'), S = 22, W8 = .32;
    const SOLID = '#F9FBFD', MIDC = '#E3E9F1', ORA = '#FF6A13';
    const h3 = (x, y, k) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(k | 0, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
    const vn = (x, y, k) => { const xi = Math.floor(x), yi = Math.floor(y), u = sm(x - xi), v = sm(y - yi); const a = h3(xi, yi, k), b = h3(xi + 1, yi, k), c = h3(xi, yi + 1, k), d = h3(xi + 1, yi + 1, k); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
    let W = 0, Hh = 0, dpr = 1, chk = null, z = 0, last = performance.now(), prevKey = '';
    const size = () => { dpr = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; Hh = cv.clientHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(Hh * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.imageSmoothingEnabled = false;
      const pc = D.createElement('canvas'); pc.width = pc.height = 4; const pg = pc.getContext('2d'); pg.fillStyle = SOLID; pg.fillRect(0, 0, 2, 2); pg.fillRect(2, 2, 2, 2); chk = g.createPattern(pc, 'repeat'); prevKey = ''; };
    size(); addEventListener('resize', size);
    onFrame(now => {
      const dt = Math.min(50, now - last); last = now;
      const r = box.getBoundingClientRect(), vh = innerHeight; if (!(r.top < vh && r.bottom > 0)) return;
      if (!reduce) z += dt * .00012;
      const p = Math.max(0, Math.min(1.2, (vh - r.top) / (vh * .8)));
      const key = p.toFixed(3) + '|' + Math.round(r.top) + '|' + (reduce ? 0 : Math.floor(z * 60)); if (key === prevKey) return; prevKey = key;
      g.clearRect(0, 0, W, Hh);
      const front = p * (1 + 2 * W8) - W8, solid = new Path2D(), mid = new Path2D(), dots = new Path2D(), ora = new Path2D();
      const rows = Math.ceil(Hh / S) + 1, cols = Math.ceil(W / S);
      for (let j = 0; j < rows; j++) {
        const ys = r.top + Hh - (j + 1) * S, yb = (r.bottom - (ys + S / 2)) / r.height, gy = Math.round((ys - r.top) / S), fromTop = (ys - r.top) / S;
        if (fromTop < -0.5) continue;
        const edge = Math.min(1, Math.max(0, fromTop / 6));
        for (let i = 0; i < cols; i++) {
          const n = .62 * vn(i / 5.5 + z * 3, gy / 4.2, 7) + .38 * vn(i / 2.2 - z * 2, gy / 1.9 + 3.1, 11);
          const m = front - yb + (n - .5) * 2 * W8 - (1 - edge) * (.25 + .5 * h3(i, gy, 5));
          if (m <= 0) continue;
          const x = i * S, y = Math.round(ys - r.top);
          if (m > .16) solid.rect(x, y, S, S); else if (m > .08) mid.rect(x, y, S, S); else dots.rect(x, y, S, S);
          if (m > .02 && m < .06 && h3(i, gy, 3) > .94) ora.rect(x, y, S, S);
        }
      }
      g.fillStyle = SOLID; g.fill(solid); g.fillStyle = MIDC; g.fill(mid); g.fillStyle = chk; g.fill(dots); g.fillStyle = ORA; g.fill(ora);
    });
  });

  /* ---------- footer: the hero's sky again, painted as it is over Bengaluru right now ---------- */
  const foot = D.querySelector('.sf2');
  if (foot) {
    const skyBox = foot.querySelector('.sf-sky'), cv = skyBox.querySelector('canvas'), g = cv.getContext('2d');
    const label = foot.querySelector('[data-skylabel]');
    const setTop = () => foot.style.setProperty('--sky-top', skyBox.offsetTop + 'px'); setTop(); addEventListener('resize', setTop); addEventListener('load', setTop);
    const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    const PAL = {
      day:   { top: '#7DB5E8', bot: '#D1E6F8', sl: '#D1E6F8', cl: '#FFFFFF', cs: '#DDE3EC', a1: '#FBE59A', a2: '#FFD8BC', name: 'afternoon' },
      dawn:  { top: '#E9A7B5', bot: '#FFE3C2', sl: '#FFEEDB', cl: '#FFF8EE', cs: '#F6D2C4', a1: '#FBE59A', a2: '#C8CFF7', name: 'early morning' },
      dusk:  { top: '#F08A4B', bot: '#FFD3B0', sl: '#FFE2C8', cl: '#FFF1E2', cs: '#F6BE9C', a1: '#C8CFF7', a2: '#FBE59A', name: 'evening' },
      night: { top: '#141B33', bot: '#33406B', sl: '#3D4A78', cl: '#7381AE', cs: '#4B5888', a1: '#C8CFF7', a2: '#FBE59A', name: 'night' },
    };
    const hourIST = () => { const d = new Date(), m = (d.getUTCHours() * 60 + d.getUTCMinutes() + 330) % 1440; return m / 60; };
    const pick = h => h >= 5.5 && h < 7.5 ? 'dawn' : h >= 7.5 && h < 17 ? 'day' : h >= 17 && h < 19.5 ? 'dusk' : 'night';
    let pal = null, palKey = '';
    const usePal = () => { const k = pick(hourIST()); if (k === palKey) return; palKey = k; const p = PAL[k]; pal = {}; for (const c of ['top', 'bot', 'sl', 'cl', 'cs', 'a1', 'a2']) pal[c] = hex(p[c]); if (label) label.textContent = `The sky over Bengaluru, right now: ${p.name}`; };
    usePal(); setInterval(usePal, 60000);
    /* cheap clouds: value-noise fbm, drifting left to right like the hero's river */
    const h2 = (x, y) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
    const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v); const a = h2(xi, yi), b = h2(xi + 1, yi), c = h2(xi, yi + 1), d = h2(xi + 1, yi + 1); return a + (b - a) * su + (c - a) * sv + (a - b - c + d) * su * sv; };
    const fbm = (x, y) => .55 * vn(x, y) + .3 * vn(x * 2.1 + 7, y * 2.1) + .15 * vn(x * 4.3 + 3, y * 4.3 + 9);
    let W = 0, Hh = 0, BW = 0, BH = 0, img = null, NW = 0, NH = 0, noise = null, last = 0;
    const size = () => { W = skyBox.clientWidth; Hh = skyBox.clientHeight; BW = Math.ceil(W / 2); BH = Math.ceil(Hh / 2); cv.width = BW; cv.height = BH; img = g.createImageData(BW, BH); NW = Math.ceil(W / 4) + 2; NH = Math.ceil(Hh / 4) + 2; noise = new Float32Array(NW * NH); last = 0; };
    size(); addEventListener('resize', size);
    const seen = watch(skyBox);
    const TYPES = innerWidth < 760 ? [2, 3, 0] : [2, 1, 3, 0], SL = .3;
    const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    onFrame(now => {
      if (!seen() || !img || now - last < (reduce ? 1e9 : 50)) return; last = now;
      const t = reduce ? 0 : now / 1000;
      for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) { const x = i * 4, y = j * 4; let n = fbm(x / 210 - t * .035, y / 120 + Math.sin(x / 400 + t * .05) * .2); n = (n - .42) / .3; noise[j * NW + i] = n < 0 ? 0 : n > 1 ? 1 : n * n * (3 - 2 * n) * (.55 + .45 * (1 - y / Hh)); }
      const N = TYPES.length, d = img.data, star = palKey === 'night';
      for (let py = 0; py < BH; py++) for (let px = 0; px < BW; px++) {
        const x = px * 2 + 1, y = py * 2 + 1;
        let k = 0; for (let s2 = 1; s2 < N; s2++) if (x >= W * s2 / N + SL * (y - Hh / 2)) k = s2;
        const ty = TYPES[k], ps = ty === 0 ? 4 : ty === 1 ? 9 : ty === 2 ? 7 : 12;
        const cx = Math.floor(x / ps) * ps, cy = Math.floor(y / ps) * ps, mx = cx + ps / 2, my = cy + ps / 2;
        const I = noise[Math.min(NH - 1, my / 4 | 0) * NW + Math.min(NW - 1, mx / 4 | 0)];
        const base = mix(pal.top, pal.bot, Math.min(1, my / Hh) * .95); let c;
        if (ty === 0) { const l = I * 1.8 + (BAY[((cy / ps) & 3) * 4 + ((cx / ps) & 3)] + .5) / 16 - .5; c = l < .5 ? base : l < 1.3 ? pal.cs : pal.cl; }
        else if (ty === 1) { const r = Math.sqrt(Math.min(I * 1.6, 1)) * ps * .46; c = Math.max(Math.abs(x - mx), Math.abs(y - my)) < r ? pal.cl : mix(pal.top, base, .45); }
        else if (ty === 2) { const lv = I * 4; c = lv < .6 ? base : lv < 1.4 ? pal.sl : lv < 2.4 ? pal.cs : (h2(cx, cy) > .93 ? (h2(cy, cx) > .5 ? pal.a1 : pal.a2) : pal.cl); }
        else { const lv = Math.floor(Math.min(I * 5.6, 4.99)), ck = ((x >> 1) + (y >> 1)) & 1; c = lv < 1 ? base : lv < 2 ? (ck ? pal.sl : base) : lv < 3 ? pal.sl : lv < 4 ? (ck ? pal.cl : pal.sl) : pal.cl; }
        if (star && I < .05 && h2(px >> 1, py >> 1) > .995 && Math.sin(t * 2 + px) > -.3) c = [255, 248, 230];
        const o = (py * BW + px) * 4; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    });
    /* the asterisk assembles itself as the footer arrives, the way the hero's headline packed into it */
    const tile = foot.querySelector('.sf-tile canvas');
    if (tile) {
      const tg = tile.getContext('2d'), R = rnd(19), cells = [];
      MARK.forEach((r, y) => r.forEach((v, x) => { if (v) cells.push({ x, y, v, ox: (R() - .5) * 14, oy: (R() - .5) * 10 - 4, d: R() * .35 }); }));
      const tsz = () => { const w = tile.clientWidth * Math.min(devicePixelRatio || 1, 2); tile.width = tile.height = Math.max(7, Math.round(w)); };
      tsz(); addEventListener('resize', tsz);
      let lastP = -1;
      onFrame(() => {
        const r = foot.getBoundingClientRect(); const p = reduce ? 1 : clamp((innerHeight - r.top) / (innerHeight * .55), 0, 1);
        if (Math.abs(p - lastP) < .002) return; lastP = p;
        const S = tile.width / 7; tg.clearRect(0, 0, tile.width, tile.height);
        cells.forEach(c => { const e = eo((p - c.d) / .6); if (e <= 0) return; tg.globalAlpha = Math.min(1, e * 1.6); tg.fillStyle = c.v >= 4 ? OR : PE; tg.fillRect(Math.round((c.x + c.ox * (1 - e)) * S), Math.round((c.y + c.oy * (1 - e)) * S), Math.ceil(S), Math.ceil(S)); });
        tg.globalAlpha = 1;
      });
    }
  }

  /* ---------- montage cuts for the product films: a zoom-through. The outgoing shot pushes toward the
     camera and softens away; the next settles in from slightly further back. One continuous camera, no masks. ---------- */
  if (!reduce) {
    window.__warp = (pv, out, inn) => {
      [out, inn].forEach(el => el.getAnimations().forEach(a => a.cancel()));
      out.classList.add('leaving');
      const a = out.animate([{ transform: 'scale(1)', opacity: 1, filter: 'blur(0px)' }, { transform: 'scale(1.22)', opacity: 0, filter: 'blur(8px)' }], { duration: 560, easing: 'cubic-bezier(.55, 0, .8, .2)', fill: 'forwards' });
      inn.animate([{ transform: 'scale(.9)', opacity: 0, filter: 'blur(8px)' }, { transform: 'scale(1)', opacity: 1, filter: 'blur(0px)' }], { duration: 760, delay: 140, easing: 'cubic-bezier(.16, 1, .3, 1)', fill: 'backwards' });
      a.onfinish = () => { out.classList.remove('leaving'); a.cancel(); };
    };
  }

  /* ---------- product films: brand pixels. A small pixel asterisk sits in the film's corner and re-forms on every cut,
     and a few stepped orange pixels spark at the edges as the shot changes. Hints, never noise. ---------- */
  const pxFilms = [...D.querySelectorAll('.work .pv')].map((pv, n) => {
    const c = D.createElement('canvas'); c.className = 'pvpx'; c.setAttribute('aria-hidden', 'true'); pv.appendChild(c);
    const f = { pv, c, g: c.getContext('2d'), W: 0, H: 0, t0: -1e9, vis: false, dirty: true, R: rnd(31 + n * 977), mk: [], sp: [] };
    const size = () => { const dpr = Math.min(devicePixelRatio || 1, 2); f.W = pv.clientWidth; f.H = pv.clientHeight; c.width = Math.round(f.W * dpr); c.height = Math.round(f.H * dpr); f.g.setTransform(dpr, 0, 0, dpr, 0, 0); f.dirty = true; };
    size(); if ('ResizeObserver' in window) new ResizeObserver(size).observe(pv);
    new IntersectionObserver(es => es.forEach(e => { f.vis = e.isIntersecting; f.dirty = true; })).observe(pv);
    return f;
  });
  /* stepped clusters, like the pixel corners on the site's cut-outs */
  const STEPS = [[0, 0], [1, 0], [0, 1], [2, 0], [0, 2], [1, 1], [3, 0], [0, 3], [2, 1], [1, 2]];
  const pxCut = f => {
    const R = f.R; f.t0 = performance.now();
    f.mk = []; MARK.forEach((r, y) => r.forEach((v, x) => { if (v >= 3) f.mk.push({ x, y, v, ox: (R() - .5) * 10, oy: (R() - .5) * 10, d: R() * .35 }); }));
    /* two of the three free corners get a short burst; the top-left belongs to the mark */
    const corners = [[1, 0], [0, 1], [1, 1]].sort(() => R() - .5).slice(0, 2);
    f.sp = [];
    corners.forEach(([cx, cy], ci) => { const k = 5 + Math.floor(R() * 4); STEPS.slice(0, k).forEach(([sx, sy], i) => f.sp.push({ cx, cy, sx, sy, d: ci * .12 + i * .035 + R() * .05, pe: R() < .3 })); });
    f.dirty = true;
  };
  const pxDraw = (f, now) => {
    const { g, W, H } = f, small = W < 560, u = small ? 4 : 5, U = small ? 9 : 12, pad = small ? 16 : 22, t = (now - f.t0) / 1000;
    g.clearRect(0, 0, W, H);
    /* the mark */
    if (!f.mk.length) MARK.forEach((r, y) => r.forEach((v, x) => { if (v >= 3) f.mk.push({ x, y, v, ox: 0, oy: 0, d: 0 }); }));
    f.mk.forEach(m => { const e = reduce ? 1 : eo((t - m.d) / .7); g.globalAlpha = Math.min(1, .25 + e); g.fillStyle = m.v >= 4 ? OR : PE; g.fillRect(Math.round(pad + (m.x + m.ox * (1 - e)) * u), Math.round(pad + (m.y + m.oy * (1 - e)) * u), u, u); });
    /* the sparks: in, a beat, out */
    f.sp.forEach(p => {
      const lt = t - p.d; if (lt <= 0) return;
      const a = lt < .12 ? lt / .12 : lt < .55 ? 1 : 1 - (lt - .55) / .45; if (a <= 0) return;
      const x = p.cx ? W - pad - (p.sx + 1) * U : pad + p.sx * U, y = p.cy ? H - pad - (p.sy + 1) * U : pad + p.sy * U;
      g.globalAlpha = a; g.fillStyle = p.pe ? PE : OR; g.fillRect(x, y, U - 2, U - 2);
    });
    g.globalAlpha = 1;
  };
  if (pxFilms.length) {
    pxFilms.forEach(f => pxCut(f));
    onFrame(() => { const now = performance.now(); pxFilms.forEach(f => { if (!f.vis || !f.W) return; if (f.dirty || now - f.t0 < 1600) { pxDraw(f, now); f.dirty = false; } }); });
    if (window.__warp) { const w0 = window.__warp; window.__warp = (pv, out, inn) => { w0(pv, out, inn); const f = pxFilms.find(x => x.pv === pv); if (f) pxCut(f); }; }
  }

  /* ---------- page transition: a pixel wipe between pages ---------- */
  const pt = D.createElement('canvas'); pt.className = 'pt'; pt.setAttribute('aria-hidden', 'true'); D.body.append(pt);
  const pg = pt.getContext('2d');
  const wipe = (dir, dur, done) => {
    const dpr = Math.min(devicePixelRatio || 1, 2), W = innerWidth, Hh = innerHeight, S = W < 760 ? 34 : 44;
    pt.width = Math.round(W * dpr); pt.height = Math.round(Hh * dpr); pg.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cols = Math.ceil(W / S), rows = Math.ceil(Hh / S), R = rnd(7 + (Date.now() % 1000)), cells = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) cells.push({ x, y, t: (x / cols) * .5 + (y / rows) * .12 + R() * .38, k: R() });
    const ax = Math.floor(cols / 2) - 3, ay = Math.floor(rows / 2) - 3;
    const t0 = performance.now(); pt.classList.add('on');
    const draw = now => {
      const p = clamp((now - t0) / dur, 0, 1); pg.clearRect(0, 0, W, Hh);
      cells.forEach(c => {
        const shown = dir > 0 ? p >= c.t : p < c.t; if (!shown) return;
        const edge = dir > 0 ? (p - c.t) < .1 : (c.t - p) < .1;
        pg.fillStyle = edge ? PE : OR; pg.fillRect(c.x * S, c.y * S, S, S);
        if (edge || c.k < .1) { pg.fillStyle = edge ? OR : PE; for (let j = 0; j < S; j += 8) for (let i = (j / 8) % 2 * 4; i < S; i += 8) pg.fillRect(c.x * S + i, c.y * S + j, 4, 4); }
        const mx = c.x - ax, my = c.y - ay; if ((dir > 0 ? p > .7 : p < .3) && mx >= 0 && my >= 0 && mx < 7 && my < 7 && MARK[my][mx] >= 4) { pg.fillStyle = WH; pg.fillRect(c.x * S + 4, c.y * S + 4, S - 8, S - 8); }
      });
      if (p < 1) requestAnimationFrame(draw); else { if (dir < 0) { pg.clearRect(0, 0, W, Hh); pt.classList.remove('on'); } done && done(); }
    };
    requestAnimationFrame(draw);
  };
  const clearIn = () => { H.classList.remove('pt-in'); dispatchEvent(new Event('pt:clear')); };
  if (H.classList.contains('pt-in')) {
    store.del('pt');
    if (reduce) clearIn(); else { wipe(1, 1, () => { H.classList.remove('pt-in'); setTimeout(() => wipe(-1, 720, () => dispatchEvent(new Event('pt:clear'))), 60); }); }
  }
  addEventListener('pageshow', e => { if (e.persisted) { pg.clearRect(0, 0, pt.width, pt.height); pt.classList.remove('on'); H.classList.remove('pt-in'); } });
  D.addEventListener('click', e => {
    const a = e.target.closest('a[href]'); if (!a || e.defaultPrevented || a.target === '_blank' || a.hasAttribute('download') || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    let u; try { u = new URL(a.href, location.href); } catch (er) { return; }
    if (u.origin !== location.origin || !/^https?:$/.test(u.protocol)) return;
    if (u.pathname === location.pathname && u.search === location.search) return;
    e.preventDefault(); if (reduce) { location.href = u.href; return; }
    if (lenis) lenis.stop();
    wipe(1, 560, () => { store.set('pt', '1'); location.href = u.href; });
  });

  /* ---------- clouds drift a little slower than the page ---------- */
  const clouds = [...D.querySelectorAll('.cloud[data-speed]')];
  if (clouds.length && !reduce) onFrame(() => clouds.forEach(c => { const r = c.getBoundingClientRect(); if (r.bottom < -200 || r.top > innerHeight + 200) return; const k = +c.dataset.speed; c.style.setProperty('--py', ((r.top + r.height / 2 - innerHeight / 2) * -k).toFixed(1) + 'px'); }));

  /* ---------- footer: case study links preview their work; the current page is marked ---------- */
  const peek = D.querySelector('.sf-peek');
  if (peek) {
    const pim = peek.querySelector('img'), pcap = peek.querySelector('figcaption'); let cur = '';
    const show = a => {
      if (cur === a.dataset.peek) { peek.classList.add('on'); return; }
      cur = a.dataset.peek; peek.classList.add('swap');
      setTimeout(() => { pim.src = cur; pcap.textContent = a.querySelector('.t').textContent + ' · ' + a.querySelector('.m').textContent; peek.classList.remove('swap'); peek.classList.add('on'); }, 160);
    };
    D.querySelectorAll('[data-peek]').forEach(a => { a.addEventListener('pointerenter', () => show(a)); a.addEventListener('focus', () => show(a)); });
    const col = D.querySelector('.sf-cases');
    col && col.addEventListener('pointerleave', () => peek.classList.remove('on'));
    col && col.addEventListener('focusout', e => { if (!col.contains(e.relatedTarget)) peek.classList.remove('on'); });
  }
  D.querySelectorAll('.sf-col a').forEach(a => { try { const u = new URL(a.href, location.href); if (u.origin === location.origin && u.pathname === location.pathname && !u.hash) a.setAttribute('aria-current', 'page'); } catch (e) {} });

  /* ---------- footer: the asterisk mark, a 3D object, spun on a loop and drawn in ASCII ---------- */
  const asc = D.querySelector('.sf-ascii pre');
  if (asc) {
    const RAMP = ' .`:-=+*#%';
    /* three crossed bars in the x/y plane (the asterisk's spokes), each a thin box; sample their surfaces with normals */
    const P = [];
    for (let k = 0; k < 3; k++) {
      const a = k * Math.PI / 3, ca = Math.cos(a), sa = Math.sin(a), L = 1, Wd = .17, Dp = .17;
      for (let u = -L; u <= L; u += .028) for (let v = -Wd; v <= Wd; v += .028) {
        for (const sd of [-1, 1]) {
          P.push([u * ca - v * sa, u * sa + v * ca, sd * Dp, 0, 0, sd]);                                   /* front and back faces */
          P.push([u * ca - sd * Wd * sa, u * sa + sd * Wd * ca, v * Dp / Wd, -sd * sa, sd * ca, 0]);     /* long sides */
        }
      }
    }
    let cols = 0, rows = 0, ang = 0, last = 0, vis = false, cw = 8, chh = 14;
    const size = () => {
      const box = asc.parentElement, r = { width: box.offsetWidth, height: box.offsetHeight }, fs = parseFloat(getComputedStyle(asc).fontSize) || 11;
      cw = fs * .6; chh = fs * 1.05; cols = Math.max(20, Math.floor(r.width / cw)); rows = Math.max(8, Math.floor(r.height / chh));
    };
    const frame = t => {
      const zb = new Float32Array(cols * rows).fill(-1e9), out = new Array(cols * rows).fill(' ');
      const ay = ang, ax = .42 + Math.sin(ang * .5) * .18, cy = Math.cos(ay), sy = Math.sin(ay), cx = Math.cos(ax), sx = Math.sin(ax);
      const sc = Math.min(cols * cw, rows * chh) * .62, lx = -.32, ly = -.42, lz = .85;
      for (const [x, y, z, nx, ny, nz] of P) {
        let X = x * cy + z * sy, Z = -x * sy + z * cy, Y = y * cx - Z * sx; Z = y * sx + Z * cx;
        let NX = nx * cy + nz * sy, NZ = -nx * sy + nz * cy, NY = ny * cx - NZ * sx; NZ = ny * sx + NZ * cx;
        const pz = 1 / (3.2 - Z), c = Math.round(cols / 2 + X * sc * pz * 2.6 / cw), r = Math.round(rows / 2 - Y * sc * pz * 2.6 / chh);
        if (c < 0 || c >= cols || r < 0 || r >= rows) continue;
        const i = r * cols + c; if (Z <= zb[i]) continue; zb[i] = Z;
        const lum = Math.min(1, Math.abs(NX * lx + NY * ly + NZ * lz) * .9 + .1);
        out[i] = RAMP[Math.min(RAMP.length - 1, 1 + Math.floor(lum * (RAMP.length - 1)))];
      }
      let txt = ''; for (let r = 0; r < rows; r++) txt += out.slice(r * cols, r * cols + cols).join('') + (r < rows - 1 ? '\n' : '');
      asc.textContent = txt;
    };
    size(); frame(); addEventListener('resize', () => { size(); frame(); });
    new IntersectionObserver(es => es.forEach(e => { vis = e.isIntersecting; })).observe(asc);
    if (!reduce) { const loop = now => { requestAnimationFrame(loop); if (!vis || now - last < 50) return; ang += (now - last) * .00072; if (now - last > 200) ang -= (now - last) * .00072 - .036; last = now; frame(); }; requestAnimationFrame(loop); }
  }

  /* ---------- footer: the email, as a thing you can pick up. Hover unscrambles it; a click copies it with a small burst ---------- */
  D.querySelectorAll('.mailx').forEach(btn => {
    const addr = btn.querySelector('.mx-addr'), live = btn.querySelector('.mx-live'), mail = btn.dataset.mail, GL = '·:+*#%@░▒';
    let raf = 0, t0 = 0;
    const scramble = () => {
      if (reduce) return; cancelAnimationFrame(raf); t0 = performance.now();
      const run = now => { const k = (now - t0) / 520, n = Math.floor(k * mail.length * 1.15);
        addr.textContent = [...mail].map((c, i) => i < n || c === '@' || c === '.' ? c : GL[(Math.random() * GL.length) | 0]).join('');
        if (k < 1) raf = requestAnimationFrame(run); else addr.textContent = mail; };
      raf = requestAnimationFrame(run);
    };
    btn.addEventListener('click', async () => {
      let ok = false;
      try { await navigator.clipboard.writeText(mail); ok = true; } catch (e) { const t = D.createElement('textarea'); t.value = mail; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;opacity:0'; D.body.append(t); t.select(); try { ok = D.execCommand('copy'); } catch (er) {} t.remove(); }
      if (!ok) {   /* the browser said no (some embedded previews block the clipboard): select the address so ⌘C / Ctrl+C works */
        let f = D.querySelector('.mx-sel'); if (!f) { f = D.createElement('input'); f.className = 'mx-sel'; f.readOnly = true; f.tabIndex = -1; f.setAttribute('aria-hidden', 'true'); D.body.append(f); }
        f.value = mail; f.focus({ preventScroll: true }); f.select(); f.onblur = () => btn.classList.remove('manual');
        btn.classList.remove('ok'); btn.classList.add('manual'); live.textContent = 'Address selected. Press Command C or Control C to copy.';
        clearTimeout(btn._t); btn._t = setTimeout(() => { btn.classList.remove('manual'); live.textContent = ''; }, 3200); return;
      }
      btn.classList.remove('ok', 'manual'); void btn.offsetWidth; btn.classList.add('ok'); live.textContent = 'Email address copied';
      clearTimeout(btn._t); btn._t = setTimeout(() => { btn.classList.remove('ok'); live.textContent = ''; }, 1900);
      if (reduce) return;
      const r = btn.querySelector('.mx-act').getBoundingClientRect();
      for (let i = 0; i < 12; i++) {
        const p = D.createElement('i'); p.className = 'mx-px'; p.setAttribute('aria-hidden', 'true'); D.body.append(p);
        const a = (i / 12) * Math.PI * 2 + Math.random() * .4, d = 34 + Math.random() * 38, s = 4 + ((Math.random() * 3) | 0) * 2;
        p.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;width:${s}px;height:${s}px;background:${i % 3 ? '#FF6A13' : '#FFC59C'}`;
        p.animate([{ transform: 'translate(-50%,-50%)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d}px))`, opacity: 0 }], { duration: 620 + Math.random() * 240, easing: 'cubic-bezier(.2,.8,.2,1)' }).onfinish = () => p.remove();
      }
    });
  });

  /* ---------- footer: the card rises out of the bottom edge as you arrive, on its own ---------- */
  const sfCard = D.querySelector('.sf5 .sf-card'), sfBank = sfCard && sfCard.parentElement;
  if (sfCard && !reduce) {
    let lastT = '';
    onFrame(() => {
      const r = sfBank.getBoundingClientRect(); if (r.top > innerHeight + 40) { if (lastT !== 'x') { sfCard.style.transform = 'translateY(70%)'; lastT = 'x'; } return; }
      const p = clamp((innerHeight - r.top) / Math.max(1, Math.min(r.height, innerHeight * .9)), 0, 1), e = 1 - Math.pow(1 - p, 3);
      const t = `translateY(${((1 - e) * 70).toFixed(2)}%)`; if (t !== lastT) { sfCard.style.transform = t; lastT = t; }
    });
  }

  /* ---------- cloud banks: each drift loop is exactly one tile wide, so it never jumps ---------- */
  const banks = [...D.querySelectorAll('.cloudbank[data-ar]')];
  const tileBanks = () => banks.forEach(b => { const tw = b.offsetHeight * +b.dataset.ar; if (tw > 0) { b.style.setProperty('--tw', tw.toFixed(2) + 'px'); b.style.animationDuration = Math.max(20, tw / 20).toFixed(1) + 's'; } });
  tileBanks(); addEventListener('resize', tileBanks); addEventListener('load', tileBanks);

  /* ---------- the cursor: a small orange dot with a soft trail. Fine pointers only ---------- */
  if (fine && !reduce) {
    H.classList.add('dotcur');
    const dot = D.createElement('div'); dot.className = 'cdot'; dot.setAttribute('aria-hidden', 'true');
    const tc = D.createElement('canvas'); tc.className = 'ctrail'; tc.setAttribute('aria-hidden', 'true');
    D.body.append(tc, dot);
    const tg = tc.getContext('2d'); let dpr = 1, W = 0, Hh = 0, x = -100, y = -100, seen = false, pts = [], busy = false;
    const sz = () => { dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; Hh = innerHeight; tc.width = W * dpr; tc.height = Hh * dpr; tg.setTransform(dpr, 0, 0, dpr, 0, 0); };
    sz(); addEventListener('resize', sz);
    const LIFE = 320;
    const draw = () => {
      const now = performance.now(); pts = pts.filter(p => now - p.t < LIFE); tg.clearRect(0, 0, W, Hh);
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i], k = 1 - (now - b.t) / LIFE;
        tg.strokeStyle = `rgba(255,106,19,${(k * .32).toFixed(3)})`; tg.lineWidth = 1 + k * 4; tg.lineCap = 'round';
        tg.beginPath(); tg.moveTo(a.x, a.y); tg.lineTo(b.x, b.y); tg.stroke();
      }
      if (pts.length) requestAnimationFrame(draw); else busy = false;
    };
    addEventListener('pointermove', e => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      x = e.clientX; y = e.clientY; dot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      if (!seen) { seen = true; dot.classList.add('on'); }
      pts.push({ x, y, t: performance.now() }); if (!busy) { busy = true; requestAnimationFrame(draw); }
      const t = e.target, hot = t && t.closest && t.closest('a, button, [role="tab"], label, summary, .puff, .hflip, [data-open], .ptile');
      dot.classList.toggle('hot', !!hot);
    }, { passive: true });
    addEventListener('pointerdown', () => dot.classList.add('down'));
    addEventListener('pointerup', () => dot.classList.remove('down'));
    D.addEventListener('pointerleave', () => dot.classList.remove('on'));
    D.addEventListener('pointerenter', () => { if (seen) dot.classList.add('on'); });
  }

  /* ---------- letters that roll: every letter of a nav or footer link rolls up and a fresh one rolls in, one after another ---------- */
  if (!reduce) {
    const roots = [...D.querySelectorAll('.pill a.l, .ask > span, .sf-col a .t, .sf-up')];
    roots.forEach(el => {
      const host = el.closest('a, button') || el; if (host.dataset.rolled) return; host.dataset.rolled = '1';
      if (!host.getAttribute('aria-label')) host.setAttribute('aria-label', host.textContent.replace(/\s+/g, ' ').trim());
      host.classList.add('rlx');
      let i = 0;
      const walk = node => [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const txt = n.textContent; if (!txt.trim()) return;
          const frag = D.createElement('span'); frag.className = 'rl-w';
          [...txt].forEach(ch => {
            const c = ch === ' ' ? '\u00A0' : ch, o = D.createElement('span'); o.className = 'rl-c'; o.setAttribute('aria-hidden', 'true');
            const inner = D.createElement('span'); inner.className = 'rl-i'; inner.dataset.c = c; inner.textContent = c; inner.style.setProperty('--i', i++);
            o.append(inner); frag.append(o);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && !n.matches('svg, canvas, img')) walk(n);
      });
      walk(el);
    });
  }

  /* ---------- the loop ---------- */
  const loop = now => { for (let i = 0; i < ticks.length; i++) ticks[i](now); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
})();
