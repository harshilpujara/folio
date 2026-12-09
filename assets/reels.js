/* =====================================================================
   Brainfarts ring: loader and hero are the same 3D scene.
   Plain CSS 3D transforms. Two values drive everything, formation and
   expansion; everything else is read off reelPose().
     data-rl="page"     full entrance: loader, counter, brand word flies to the headline, scroll waits
     data-rl="section"  the same scene inside a page: it deals itself out when it scrolls into view
   ===================================================================== */
(() => {
  const P = window.ReelPose; if (!P) return;
  const D = document, H = D.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const FORM_MS = 2600, EXPAND_MS = 1900, WAIT_MAX = 7000;
  const BLOCKS = '▖▗▘▙▚▛▜▝▞▟█▀▄▌▐';

  D.querySelectorAll('.rl[data-rl]').forEach(mount);

  function mount(root) {
    const page = root.dataset.rl === 'page';
    const scrub = root.dataset.rl === 'section' && !reduce;      /* on the home page, scroll plays the entrance */
    const host = root.closest('section');
    const view = root.querySelector('.rl-view'), ring = root.querySelector('.rl-ring');
    const cards = [...ring.querySelectorAll('.rl-card')], N = cards.length;
    const reels = JSON.parse(root.querySelector('script.rl-data').textContent);
    const tune = JSON.parse(root.dataset.tune || '{}');                 /* per-mount camera trims */
    const count = root.querySelector('.rl-count'), cap = root.querySelector('.rl-caption'), skip = root.querySelector('.rl-skip');
    const digits = count ? [...count.querySelectorAll('.rl-strip')] : [];
    const clouds = [...root.querySelectorAll('.rl-sky .cloud')];

    /* ----- state ----- */
    let formation = 0, expansion = 0, phase = 'idle', t0 = 0, t1 = 0, readyAt = 0;
    let spin = 0, target = 0, vel = 0, last = 0, frame = 0;
    const slot = cards.map((el, i) => ({ el, i, angle: i * 360 / N, a: null, o: null, vis: null, reel: -1, front: null, face: el.querySelector('.rl-face') }));

    /* ----- real progress: covers and previews that have actually loaded ----- */
    let need = 0, got = 0;
    const track = el => {
      if (el.tagName === 'IMG') { need++; if (el.complete && el.naturalWidth) got++; else { el.addEventListener('load', () => got++, { once: true }); el.addEventListener('error', () => got++, { once: true }); } }
      if (el.tagName === 'VIDEO') { need++; el.addEventListener('loadeddata', () => got++, { once: true }); el.addEventListener('error', () => got++, { once: true }); el.preload = 'auto'; el.load(); }
    };

    /* ----- what a slot shows. Swapped only while the slot is at the back, where it can't be seen ----- */
    const fill = (s, k) => {
      const r = reels[k]; s.reel = k;
      s.el.href = r.href; s.el.setAttribute('aria-label', `${r.t}, ${r.m}. Open in the playground.`);
      const media = r.live ? `<canvas data-live="${r.live}" data-paused="1"></canvas>` : r.v ? `<video muted loop playsinline preload="none" poster="${r.img}" src="${r.v}"></video>` : `<img src="${r.img}" alt="" decoding="async" draggable="false">`;
      s.face.innerHTML = `<span class="rl-media">${media}</span><span class="rl-label"><b>${r.t}</b><small>${r.m}</small></span><i class="rl-tape" style="--tc:${r.tape || '#FBE59A'}"></i>`;
      const m = s.face.querySelector('img,video'); if (m && phase === 'idle') track(m);
      const cv = s.face.querySelector('canvas[data-live]'); if (cv && window.__liveToy) window.__liveToy(cv);
    };
    slot.forEach((s, i) => fill(s, P.reelForSlot(i, 0, N, reels.length)));

    /* ----- writes: only when a value changed ----- */
    const rv = {};
    const setVar = (el, store, k, v) => { if (store[k] !== v) { store[k] = v; el.style.setProperty(k, v); } };
    const fit = () => { const w = root.clientWidth, h = root.clientHeight; setVar(root, rv, '--fit', Math.min(1, Math.max(w / (tune.base || 1280), w < 760 ? .64 : .5), h / (tune.baseH || 820)).toFixed(3)); };
    fit(); addEventListener('resize', fit);

    /* ----- counter: each digit is a column that rolls ----- */
    let shown = 0;
    const paintCount = () => {
      const real = need ? got / need : 1; shown += (real * 100 - shown) * .12; if (real >= 1 && shown > 99.4) shown = 100;
      const v = Math.round(shown), s = String(v).padStart(3, '0');
      digits.forEach((d, i) => { const n = +s[i]; if (d._n !== n) { d._n = n; d.style.transform = `translateY(${-n * 10}%)`; d.parentElement.classList.toggle('dim', i < 3 - String(v).length); } });
      return real >= 1;
    };
    /* scrambled caption, resolving left to right */
    const capText = cap ? cap.textContent : '';
    const scramble = t => { if (!cap) return; const k = Math.floor(t / 45); let o = ''; for (let i = 0; i < capText.length; i++) o += capText[i] === ' ' ? ' ' : (i < k - 6 && (Math.random() > .04 || phase === 'live')) ? capText[i] : BLOCKS[(Math.random() * BLOCKS.length) | 0]; cap.textContent = o; };

    /* ----- the entrance ----- */
    const lock = on => {
      if (!page) return;
      H.classList.toggle('rl-locked', on);
      if (window.__lenis) on ? window.__lenis.stop() : window.__lenis.start();
    };
    const begin = () => { if (phase !== 'idle') return; phase = 'form'; t0 = performance.now(); root.classList.add('playing'); lock(true); };
    const handoff = () => {
      root.classList.add('handoff');
      const brand = root.querySelector('.rl-brand'), dest = page && D.querySelector(root.dataset.brandTo || 'h1');
      if (brand && dest) {
        const a = brand.getBoundingClientRect(), b = dest.getBoundingClientRect();
        const fa = parseFloat(getComputedStyle(brand).fontSize), fb = parseFloat(getComputedStyle(dest).fontSize);
        brand.style.transformOrigin = '0 0';
        brand.style.transform = `translate(${b.left - a.left}px, ${b.top - a.top}px) scale(${fb / fa})`;
        brand.addEventListener('transitionend', () => { dest.classList.add('landed'); brand.remove(); }, { once: true });
        setTimeout(() => { dest.classList.add('landed'); brand.isConnected && brand.remove(); }, 1600);
      }
    };
    const finish = () => {           /* Escape, Tab, Skip, or reduced motion: done, now */
      formation = 1; expansion = 1; phase = 'live'; target = spin;
      root.classList.add('playing', 'handoff', 'done'); D.querySelector(root.dataset.brandTo || 'h1')?.classList.add('landed');
      root.querySelector('.rl-brand')?.remove(); lock(false);
    };
    if (skip) skip.addEventListener('click', finish);
    if (page) addEventListener('keydown', e => { if (phase !== 'live' && phase !== 'idle' && (e.key === 'Escape' || e.key === 'Tab')) finish(); });
    /* scroll waits while the entrance plays */
    const hold = e => { if (page && phase !== 'live' && phase !== 'idle') e.preventDefault(); };
    addEventListener('wheel', hold, { passive: false }); addEventListener('touchmove', hold, { passive: false });

    if (reduce || (page && location.hash.length > 1)) finish();   /* deep links land straight on what they point at */
    else if (page) { const go = () => setTimeout(begin, 120); if (H.classList.contains('pt-in')) addEventListener('pt:clear', go, { once: true }); else if (D.readyState === 'complete') go(); else addEventListener('load', go, { once: true }); }
    else if (scrub) { host.classList.add('rl-scrub'); phase = 'scroll'; }
    else new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { begin(); o.disconnect(); } }), { threshold: .4 }).observe(root);

    /* ----- input: drag, swipe, wheel, keys. They move the target; the ring follows on a spring ----- */
    let drag = null, px = -1, py = -1, inside = false;
    const DEG_PX = () => (tune.dragK || .16) / (parseFloat(rv['--fit']) || 1);
    view.addEventListener('pointerdown', e => {
      if (e.button !== 0) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, last: e.clientX, v: 0, t: performance.now(), moved: false };
    });
    addEventListener('pointermove', e => {
      const r = root.getBoundingClientRect(); px = e.clientX; py = e.clientY; inside = px >= r.left && px <= r.right && py >= r.top && py <= r.bottom;
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.last, now = performance.now();
      if (!drag.moved && Math.abs(e.clientX - drag.x) > 6 && Math.abs(e.clientX - drag.x) > Math.abs(e.clientY - drag.y)) { drag.moved = true; root.classList.add('dragging'); try { view.setPointerCapture(e.pointerId); } catch (er) {} }
      if (drag.moved) { target -= dx * DEG_PX(); drag.v = dx / Math.max(1, now - drag.t); }
      drag.last = e.clientX; drag.t = now;
    });
    const up = e => { if (!drag || e.pointerId !== drag.id) return; if (drag.moved) { target -= drag.v * 260 * DEG_PX(); const stop = ev => { ev.preventDefault(); ev.stopPropagation(); }; root.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => root.removeEventListener('click', stop, { capture: true }), 50); } drag = null; root.classList.remove('dragging'); };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
    root.addEventListener('wheel', e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); target += e.deltaX * .12; } }, { passive: false });
    root.addEventListener('keydown', e => { if (e.target.closest('.rl-card') || e.target === root) { if (e.key === 'ArrowRight') { target += 360 / N; e.preventDefault(); } if (e.key === 'ArrowLeft') { target -= 360 / N; e.preventDefault(); } } });
    /* keyboard focus brings its card round to the front */
    cards.forEach((c, i) => c.addEventListener('focus', () => { const want = -slot[i].angle + (expansion > .5 ? 0 : 0); let d = P.norm180(want - spin); target = spin + d; }));
    let lastY = scrollY;

    /* ----- the loop ----- */
    const tick = now => {
      requestAnimationFrame(tick);
      const r = root.getBoundingClientRect(); const onScreen = r.bottom > -100 && r.top < innerHeight + 100;
      const dt = last ? Math.min(.05, (now - last) / 1000) : .016; last = now; frame++;
      const ready = paintCount();
      if (phase === 'scroll') {
        /* the pinned section's scroll is the timeline: first half deals the cards, second half opens the ring.
           Scroll back and it plays in reverse. */
        const hr = host.getBoundingClientRect(), p = clamp(-hr.top / Math.max(1, hr.height - innerHeight), 0, 1);
        formation = clamp(p / .42, 0, 1); expansion = P.easeReveal(clamp((p - .44) / .44, 0, 1));
        root.classList.toggle('playing', p > 0 || hr.top < innerHeight * .5);
        root.classList.toggle('handoff', expansion > .02); root.classList.toggle('done', expansion > .995);
        if (cap && formation < 1) scramble(formation * FORM_MS); else if (cap && cap.textContent !== capText) cap.textContent = capText;
      } else if (phase === 'form') {
        formation = clamp((now - t0) / FORM_MS, 0, 1); scramble(now - t0);
        if (formation >= 1 && (ready || now - t0 > WAIT_MAX)) { phase = 'expand'; t1 = now; handoff(); }
      } else if (phase === 'expand') {
        expansion = P.easeReveal((now - t1) / EXPAND_MS); scramble(now - t0);
        if (now - t1 >= EXPAND_MS) { expansion = 1; phase = 'live'; root.classList.add('done'); lock(false); if (cap) cap.textContent = capText; }
      }
      /* the ring drifts on its own, the page scroll nudges it, and it follows the target on a spring */
      if (!reduce && phase !== 'idle') target += dt * (tune.drift || 5) * (phase === 'scroll' ? .5 + expansion * .5 : 1);
      const y = scrollY; if ((phase === 'live' || phase === 'scroll') && onScreen && !reduce) target += (y - lastY) * (phase === 'scroll' ? .09 : (tune.scrollK || .05)); lastY = y;
      const k = 70, c = 13; vel += (target - spin) * k * dt; vel *= Math.exp(-c * dt); spin += vel * dt;
      if (!onScreen && phase === 'live') return;

      const sc = P.sceneAt(expansion, spin);
      if (tune.to) for (const key of Object.keys(tune.to)) sc[key] = P.SCENE_FROM[key] + (tune.to[key] - P.SCENE_FROM[key]) * expansion;
      setVar(root, rv, '--r', sc.radius.toFixed(1)); setVar(root, rv, '--s', sc.scale.toFixed(4)); setVar(root, rv, '--tilt', sc.tilt.toFixed(3) + 'deg');
      setVar(root, rv, '--roll', sc.roll.toFixed(3) + 'deg'); setVar(root, rv, '--spin', spin.toFixed(3) + 'deg'); setVar(root, rv, '--persp', sc.perspective.toFixed(1) + 'px');
      setVar(root, rv, '--x', expansion.toFixed(4));
      clouds.forEach((cl, i) => { const k2 = (i % 3 + 1) * .9; const x = (((-spin * k2) % 140) + 140) % 140 - 20; const v = x.toFixed(1) + 'vw'; if (cl._x !== v) { cl._x = v; cl.style.left = v; } });

      for (const s of slot) {
        const p = P.reelPose(s.angle, formation, sc);
        const a = p.local.toFixed(2), o = p.appear.toFixed(3), vis = p.behindCamera ? 'hidden' : 'visible';
        if (s.a !== a) { s.a = a; s.el.style.setProperty('--a', a + 'deg'); }
        if (s.o !== o) { s.o = o; s.el.style.setProperty('--o', o); }
        if (s.vis !== vis) { s.vis = vis; s.el.style.visibility = vis; }
        const want = P.reelForSlot(s.i, spin, N, reels.length);
        if (want !== s.reel) fill(s, want);
        /* only cards facing the camera play */
        const facing = Math.abs(P.norm180(p.yaw)) < (expansion > .5 ? 38 : 62) && !p.behindCamera && p.appear > .5;
        if (facing !== s.front) {
          s.front = facing; s.el.classList.toggle('front', facing);
          const m = s.face.querySelector('video'); if (m) facing ? m.play().catch(() => {}) : m.pause();
          const cv = s.face.querySelector('canvas[data-live]'); if (cv) cv.dataset.paused = facing ? '' : '1';
        }
      }
      /* hover: hit-test every third frame */
      if (frame % 3 === 0 && fine && (phase === 'live' || (phase === 'scroll' && expansion > .99))) {
        const hit = inside && !drag ? D.elementFromPoint(px, py)?.closest('.rl-card') : null;
        if (hit !== root._hot) { root._hot?.classList.remove('hot'); hit?.classList.add('hot'); root._hot = hit; }
      }
    };
    const fine = matchMedia('(hover: hover)').matches;
    requestAnimationFrame(tick);
  }
})();
