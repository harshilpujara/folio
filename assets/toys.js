/* Live code toys. Any canvas[data-live] becomes one; a toy only draws while it's on screen and not paused
   (the brainfarts ring pauses every card that isn't facing the camera). */
(() => {
  const D = document, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const OR = '#FF7A00', PE = '#FFB877';
  const pointer = (cv, fn) => { const p = { x: -1, y: -1, down: false }; const at = e => { const r = cv.getBoundingClientRect(); p.x = (e.clientX - r.left) / r.width; p.y = (e.clientY - r.top) / r.height; };
    cv.addEventListener('pointermove', e => { at(e); fn && fn('move', p); }); cv.addEventListener('pointerdown', e => { at(e); p.down = true; fn && fn('down', p); });
    cv.addEventListener('pointerup', () => { p.down = false; }); cv.addEventListener('pointerleave', () => { p.down = false; p.x = p.y = -1; }); return p; };

  const TOYS = {
    /* the site's mark as a 3D object, drawn in 2,000 pixels */
    asterisk(cv) {
      const W = 40, H = 50; cv.width = W; cv.height = H; const g = cv.getContext('2d');
      const arms = []; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; arms.push([Math.cos(a), Math.sin(a), 0]); } arms.push([0, 0, 1]);
      const p = pointer(cv);
      return { tick(t) {
        if (reduce) t = 0;
        const px = p.x < 0 ? 0 : p.x - .5, py = p.y < 0 ? 0 : p.y - .5;
        const ay = t * .6 + px * 2, ax = .5 + py * 1.5 + Math.sin(t * .4) * .3, cy = Math.cos(ay), sy = Math.sin(ay), cx = Math.cos(ax), sx = Math.sin(ax);
        const P = arms.map(([x, y, z]) => { const x1 = x * cy + z * sy, z1 = -x * sy + z * cy; return [x1, y * cx - z1 * sx, y * sx + z1 * cx]; });
        g.fillStyle = '#121214'; g.fillRect(0, 0, W, H);
        for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
          const u = (i + .5 - W / 2) / 15, v = (j + .5 - H / 2) / 15; let best = 9, dep = 0;
          P.forEach(([x, y, z]) => { const L = x * x + y * y || 1e-6, tt = clamp((u * x + v * y) / L, -1, 1), dx = u - tt * x, dy = v - tt * y, d = dx * dx + dy * dy; if (d < best) { best = d; dep = z * tt; } });
          if (best >= .028) { if ((i + j) % 2 === 0 && best < .06) { g.fillStyle = '#2A1606'; g.fillRect(i, j, 1, 1); } continue; }
          const lit = .5 + dep * .5; g.fillStyle = lit > .62 ? PE : lit > .3 ? OR : ((i + j) % 2 ? OR : '#8A3E00'); g.fillRect(i, j, 1, 1);
        }
      } };
    },
    /* Conway on the site grid; young cells are white, older ones cool to peach */
    life(cv) {
      const W = 40, H = 50; cv.width = W; cv.height = H; const g = cv.getContext('2d');
      let a = new Uint8Array(W * H), b = new Uint8Array(W * H), age = new Uint16Array(W * H), last = 0, quiet = 0;
      const seed = () => { for (let i = 0; i < a.length; i++) a[i] = Math.random() < .2 ? 1 : 0; age.fill(0); };
      const glider = (x, y) => [[1, 0], [2, 1], [0, 2], [1, 2], [2, 2]].forEach(([i, j]) => { a[((y + j + H) % H) * W + (x + i + W) % W] = 1; });
      seed(); pointer(cv, (k, p) => { if (k === 'down' || (k === 'move' && p.down)) glider(Math.floor(p.x * W) - 1, Math.floor(p.y * H) - 1); });
      return { tick(t) {
        if (t - last > (reduce ? 1 : .11)) { last = t; let alive = 0, changed = 0;
          for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let n = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (i || j) n += a[((y + j + H) % H) * W + (x + i + W) % W];
            const k = y * W + x, v = a[k] ? (n === 2 || n === 3 ? 1 : 0) : (n === 3 ? 1 : 0); b[k] = v; if (v !== a[k]) changed++; alive += v; age[k] = v ? Math.min(999, age[k] + 1) : 0; }
          [a, b] = [b, a]; quiet = changed < 6 ? quiet + 1 : 0; if (alive < 30 || quiet > 40) { seed(); quiet = 0; } }
        g.fillStyle = '#121214'; g.fillRect(0, 0, W, H);
        for (let k = 0; k < a.length; k++) if (a[k]) { const x = k % W, y = (k / W) | 0, ag = age[k]; g.fillStyle = ag < 3 ? '#FFFFFF' : ag < 12 ? OR : ((x + y) % 2 ? PE : OR); g.fillRect(x, y, 1, 1); }
      } };
    },
    /* a flow field poured through cells, like the hero; drag to stir */
    river(cv) {
      const W = 48, H = 60; cv.width = W; cv.height = H; const g = cv.getContext('2d');
      const heat = new Float32Array(W * H), Pt = []; for (let i = 0; i < 420; i++) Pt.push([Math.random() * W, Math.random() * H]);
      const p = pointer(cv); let last = 0;
      const field = (x, y, t) => { const s = .09; return (Math.sin(x * s + t * .5) + Math.cos(y * s * 1.3 - t * .3) + Math.sin((x + y) * s * .6 + t * .2)) * 1.6; };
      const pal = h => h > .9 ? '#FFFFFF' : h > .55 ? PE : h > .25 ? OR : h > .08 ? '#7A3500' : null;
      return { tick(t) {
        const dt = last ? Math.min(.05, t - last) : .016; last = t;
        for (const q of Pt) {
          const a = field(q[0], q[1], t); let vx = Math.cos(a) * 9 + 6, vy = Math.sin(a) * 9;
          if (p.x >= 0) { const dx = q[0] - p.x * W, dy = q[1] - p.y * H, d2 = dx * dx + dy * dy + 6, f = p.down ? 900 : 320; vx += -dy / d2 * f * .1; vy += dx / d2 * f * .1; }
          q[0] += vx * dt; q[1] += vy * dt;
          if (q[0] >= W || q[0] < 0 || q[1] >= H || q[1] < 0) { q[0] = Math.random() * 3; q[1] = Math.random() * H; }
          const k = (q[1] | 0) * W + (q[0] | 0); heat[k] = Math.min(1.2, heat[k] + .22);
        }
        g.fillStyle = '#121214'; g.fillRect(0, 0, W, H);
        for (let k = 0; k < heat.length; k++) { heat[k] *= Math.pow(.18, dt); const c = pal(heat[k]); if (c) { const x = k % W, y = (k / W) | 0; g.fillStyle = (c === PE && (x + y) % 2) ? OR : c; g.fillRect(x, y, 1, 1); } }
      } };
    },
  };

  const io = new IntersectionObserver(es => es.forEach(e => { e.target._on = e.isIntersecting; }), { rootMargin: '10% 0px' });
  const live = [];
  window.__liveToy = cv => {
    if (cv._toy || !TOYS[cv.dataset.live]) return;
    cv._toy = TOYS[cv.dataset.live](cv); cv._on = false; io.observe(cv); live.push(cv);
    cv._toy.tick(0);   /* a first frame, so a paused card still shows something */
  };
  D.querySelectorAll('canvas[data-live]').forEach(window.__liveToy);
  const loop = now => {
    requestAnimationFrame(loop);
    for (let i = live.length - 1; i >= 0; i--) { const cv = live[i]; if (!cv.isConnected) { io.unobserve(cv); live.splice(i, 1); continue; }
      if (cv._on && cv.dataset.paused !== '1' && !cv.closest('[hidden]')) cv._toy.tick(now / 1000); }
  };
  requestAnimationFrame(loop);
})();
