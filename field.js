/* Hero field explorations: a vast meadow behind the hero, in two renderings.
   Both draw into the hero's sky layer and honour the same states as the old pixel sky:
   load (blocks pop in), live (m = scroll progress: the scene compiles into 22px blocks,
   blocks drop out, strays fly into the headline's mark). */
(() => {
  const S = 22;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const inOut = t => t <= 0 ? 0 : t >= 1 ? 1 : t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const h3 = (x, y, z) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const sm = t => t * t * (3 - 2 * t);
  function vn3(x, y, z) {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), u = sm(x - xi), v = sm(y - yi), w = sm(z - zi);
    const a = h3(xi, yi, zi), b = h3(xi + 1, yi, zi), c = h3(xi, yi + 1, zi), d = h3(xi + 1, yi + 1, zi);
    const e = h3(xi, yi, zi + 1), f = h3(xi + 1, yi, zi + 1), g = h3(xi, yi + 1, zi + 1), k = h3(xi + 1, yi + 1, zi + 1);
    const l1 = a + (b - a) * u, l2 = c + (d - c) * u, l3 = e + (f - e) * u, l4 = g + (k - g) * u;
    const m1 = l1 + (l2 - l1) * v, m2 = l3 + (l4 - l3) * v;
    return m1 + (m2 - m1) * w;
  }
  const fbm1 = (x, s) => .55 * vn3(x, s, 3.3) + .3 * vn3(x * 2.1, s + 1.5, 7.7) + .15 * vn3(x * 4.3, s + 2.5, 1.1);
  const PTR = { x: -1e4, y: -1e4, t: 0 };
  addEventListener('pointermove', e => { PTR.x = e.clientX; PTR.y = e.clientY; PTR.t = performance.now(); }, { passive: true });

  /* ---- shared: 22px blocks for the load reveal and the scroll compile ---- */
  let BL = null;
  function blocks(W, H) {
    const bc = Math.ceil(W / S), br = Math.ceil(H / S), diag = Math.hypot(W, H), n = bc * br;
    const a = new Float32Array(n), c = new Float32Array(n), st = new Uint8Array(n);
    for (let j = 0; j < br; j++) for (let i = 0; i < bc; i++) {
      const k = j * bc + i, x = i * S, y = j * S, r = Math.random(), stray = Math.random() < .035;
      const dTop = Math.hypot(x - W / 2, y) / diag, dBot = Math.hypot(x - W / 2, H - y) / diag * 1.15;
      a[k] = .02 + .5 * (.55 * Math.random() + .45 * Math.min(dTop, dBot) * 1.6);
      c[k] = stray ? .2 + r * .1 : .02 + r * .15; st[k] = stray ? 1 : 0;
    }
    BL = { bc, br, a, c, st, W, H };
    return BL;
  }
  function frameClip(g, W, H) {
    const gx = Math.max(0, (W - 1352) / 2);
    g.save(); g.beginPath(); g.rect(gx + 1, 0, W - 2 * gx - 2, H); g.clip();
  }
  /* where the meadow starts: just under the intro block, so it never sits behind text */
  function meadowTop(H, W) {
    const hi = document.querySelector('.hero-in'), it = document.getElementById('intro');
    const ib = hi && it ? hi.offsetTop + it.offsetTop + it.offsetHeight : H * .7;
    return clamp(ib / H + .035, W < 760 ? .76 : .7, .93) * H;
  }

  const FIELDS = {};

  /* =================== 2D: a pixel-art meadow in the site's checker dither =================== */
  FIELDS['2d'] = (() => {
    const C = 11;
    const SKY = ['#E7E1FA', '#EEEAFD', '#F6F3FF', '#FFF6EF', '#FFEEE1'];
    const FAR = ['#E9E5F5', '#DED8EF', '#D1CAE7'];
    const MID = ['#E2E9EA', '#CFDDD9', '#BBD0C6'];
    const NEAR = ['#D2E6C2', '#B9D9A3', '#9ECB87'];
    const GR = ['#CDE6AE', '#ADD68C', '#8AC26F', '#68AB58', '#4A9148', '#33753B', '#245C2F'];
    const FL = [['#FF7A00', '#FFB877'], ['#F28CB1', '#FBD0E0'], ['#A88EEA', '#D9CDFA'], ['#FFFFFF', '#FFF0C2'], ['#FFC93C', '#FFEEA6'], ['#4E9CF2', '#B5D7FB']];
    let W, H, cols, rows, BOT, keys, A, J, PH, R = {}, ext = 80, blades = [], flowers = [], tufts, bugs = [], chk = new Map(), t = 0, z = 0, drift = 0, par = 0, last = 0;
    const ramp = (Rm, v) => { const q = Math.round(clamp(v, 0, Rm.length - 1) * 2) / 2, i = q | 0; return q === i ? Rm[i] : Rm[i] + '|' + Rm[i + 1]; };
    function style(ctx, k) {
      const p = k.indexOf('|'); if (p < 0) return k;
      let s = chk.get(k); if (!s) { const a = k.slice(0, p), b = k.slice(p + 1), c = document.createElement('canvas'); c.width = c.height = 4; const x = c.getContext('2d'); x.fillStyle = b; x.fillRect(0, 0, 4, 4); x.fillStyle = a; x.fillRect(0, 0, 2, 2); x.fillRect(2, 2, 2, 2); s = ctx.createPattern(c, 'repeat'); chk.set(k, s); }
      return s;
    }
    function build(w, h) {
      W = w; H = h; cols = Math.ceil(W / C); rows = Math.ceil(H / C); chk.clear();
      BOT = meadowTop(H, W);
      const n = W + ext * 2, f = (fn) => { const a = new Float32Array(n); for (let x = 0; x < n; x++) a[x] = fn(x - ext); return a; };
      const narrow = W < 760, k = narrow ? .75 : 1;
      R.r1 = f(x => BOT - H * .15 * k - H * .4 * k * Math.pow(fbm1(x / 300 + 1.3, .5), 1.8));
      R.r2 = f(x => BOT - H * .1 * k - H * .075 * k * fbm1(x / 240 + 7.7, 4.5));
      R.r3 = f(x => BOT - H * .04 * k - H * .04 * k * fbm1(x / 170 + 3.3, 9.5));
      R.mt = f(x => BOT - H * .05 * Math.exp(-(((x - W * .8) / (W * .14)) ** 2)) - H * .035 * Math.exp(-(((x - W * .14) / (W * .12)) ** 2)) + H * .012 * (fbm1(x / 90, 13) - .5));
      keys = new Array(cols * rows); J = new Float32Array(cols * rows); PH = new Float32Array(cols * rows);
      for (let i = 0; i < J.length; i++) { J[i] = Math.random() - .5; PH[i] = Math.random(); }
      tufts = new Uint8Array(cols); for (let i = 0; i < cols; i++) tufts[i] = Math.random() < .55 ? 1 + ((Math.random() * 3) | 0) : 0;
      blades = []; flowers = [];
      for (let i = 0; i < cols; i++) {
        const mt = R.mt[i * C + ext];
        for (let j = Math.ceil(mt / C); j < rows; j++) {
          const d = clamp((j * C - mt) / (H - mt), 0, 1);
          const patch = vn3(i / 8, j / 4, 4.2), dens = .35 + 1.3 * vn3(i / 6, j / 3.5, 9.1);
          if (Math.random() < (.025 + .17 * d * d) * dens) {
            const pal = FL[Math.min(FL.length - 1, (patch * FL.length * 1.15) | 0)];
            flowers.push({ i, j, d, pal, big: d > .55 && Math.random() < .6, stem: d > .3 ? Math.round(1 + d * 4 * Math.random()) : 0, ph: Math.random() * 6.28 });
          }
          if (d > .25 && Math.random() < .07 + .25 * d) blades.push({ i, j, len: Math.round(2 + d * 7 * (.4 + .6 * Math.random())), col: Math.random() < .5 ? GR[5] : GR[6], tip: GR[3], ph: Math.random() * 6.28 });
        }
      }
      bugs = [0, 1, 2].map(k => ({ x: W * (.2 + .3 * k), y: BOT + 30 + k * 20, vx: 0, vy: 0, c: ['#FF7A00', '#4E9CF2', '#FFFFFF'][k], s: Math.random() * 100 }));
    }
    let lastW = 0, lastH = 0;
    function lean(i, j, ph, push) { return Math.sin(t * 1.5 + ph + i * .045) * .55 + Math.sin(t * .7 - i * .03) * .35 + push; }
    function draw(sx, st) {
      const now = performance.now() / 1000, dt = last ? Math.min(.05, now - last) : .016; last = now; t += dt; z += dt * .06; drift += dt * .085;
      if (st.W !== lastW || st.H !== lastH) { lastW = st.W; lastH = st.H; build(st.W, st.H); blocks(st.W, st.H); }
      if (st.mode === 'wait' || (st.mode === 'live' && st.m >= .32)) return;
      const tx = PTR.y > 0 && performance.now() - PTR.t < 4000 ? (PTR.x / W - .5) : 0; par += (tx - par) * .05;
      const px = [par * 10, par * 18, par * 28, par * 40];
      const cx0 = PTR.x, cy0 = PTR.y, hot = performance.now() - PTR.t < 1500;
      /* base layers */
      for (let i = 0; i < cols; i++) {
        const x = i * C + C / 2;
        const r1 = R.r1[clamp(Math.round(x + px[0]) + ext, 0, W + 2 * ext - 1)], r2 = R.r2[clamp(Math.round(x + px[1]) + ext, 0, W + 2 * ext - 1)], r3 = R.r3[clamp(Math.round(x + px[2]) + ext, 0, W + 2 * ext - 1)], mt = R.mt[clamp(Math.round(x + px[3]) + ext, 0, W + 2 * ext - 1)];
        for (let j = 0; j < rows; j++) {
          const y = j * C + C / 2, k = j * cols + i; let key;
          if (y < r1) {
            const yn = y / r1;
            const n = .62 * vn3(i / 15 + drift, j / 5, z) + .38 * vn3(i / 6 + drift * 2.4 + 3, j / 2.5, z * 1.7 + 5);
            const band = Math.max(1 - y / (H * .2), smooth(.55, 1, yn) * .7);
            const th = .66 - .13 * band;
            key = n > th + .07 ? '#FFFFFF' : n > th ? '#FFFFFF|' + SKY[Math.min(4, Math.round(yn * 4))] : ramp(SKY, yn * 4.2);
          } else if (y < r2) key = ramp(FAR, 2.2 - 2.2 * clamp((y - r1) / 80, 0, 1));
          else if (y < r3) key = ramp(MID, 2.2 - 2.2 * clamp((y - r2) / 60, 0, 1));
          else if (y < mt) key = ramp(NEAR, 2.2 - 1.8 * clamp((y - r3) / 50, 0, 1));
          else {
            const d = clamp((y - mt) / (H - mt), 0, 1);
            const sheen = Math.pow(Math.max(0, Math.sin(x * .011 + y * .006 - t * 1.35 + PH[k] * .8)), 8);
            key = ramp(GR, .5 + d * 4.6 + J[k] * .9 - sheen * 1.5 * (1 - d * .4));
          }
          keys[k] = key;
        }
        /* grass tufts breaking the meadow's skyline */
        const th = tufts[i]; if (th) { const j0 = Math.floor(mt / C), sway = Math.sin(t * 2 + i * .7) > .55 ? 1 : 0; for (let q = 1; q <= th + sway; q++) if (j0 - q >= 0) keys[(j0 - q) * cols + i] = q === th + sway ? GR[1] + '|' + NEAR[0] : GR[1]; }
      }
      /* flowers and foreground blades, swaying, parting around the cursor */
      const push = (i, j) => { if (!hot) return 0; const dx = i * C - cx0, dy = j * C - cy0, d2 = dx * dx + dy * dy; return d2 < 26000 ? Math.sign(dx) * 1.6 * (1 - d2 / 26000) : 0; };
      const set = (i, j, k) => { if (i >= 0 && i < cols && j >= 0 && j < rows) keys[j * cols + i] = k; };
      for (const f of flowers) {
        const l = f.stem ? lean(f.i, f.j, f.ph, push(f.i, f.j)) : 0, dx = Math.round(l * (f.stem * .5 + .3)), hi = f.i + dx;
        for (let q = 1; q <= f.stem; q++) set(f.i + Math.round(l * q / (f.stem + 1) * .6), f.j + q, GR[5]);
        if (f.big) { set(hi, f.j, f.pal[1]); set(hi - 1, f.j, f.pal[0]); set(hi + 1, f.j, f.pal[0]); set(hi, f.j - 1, f.pal[0]); set(hi, f.j + 1, f.pal[0]); }
        else set(hi, f.j, f.d < .15 ? f.pal[0] + '|' + GR[1] : f.pal[0]);
      }
      for (const b of blades) {
        const l = lean(b.i, b.j, b.ph, push(b.i, b.j));
        for (let q = 0; q < b.len; q++) { const u = q / b.len; set(b.i + Math.round(l * u * u * b.len * .45), b.j - q, q === b.len - 1 ? b.tip : b.col); }
      }
      /* butterflies */
      for (const g of bugs) {
        const tx2 = hot && cy0 > BOT - 120 ? cx0 + Math.sin(t * 2 + g.s) * 60 : W * (.5 + .42 * Math.sin(t * .13 + g.s)), ty2 = hot && cy0 > BOT - 120 ? cy0 - 50 + Math.cos(t * 1.7 + g.s) * 40 : BOT - 20 + 70 * Math.sin(t * .31 + g.s * 2);
        g.vx += ((tx2 - g.x) * .6 - g.vx) * dt * 1.4 + Math.sin(t * 3.1 + g.s) * 12 * dt; g.vy += ((ty2 - g.y) * .6 - g.vy) * dt * 1.4 + Math.cos(t * 4.3 + g.s) * 18 * dt;
        g.x += g.vx * dt; g.y += g.vy * dt;
        const i = Math.round(g.x / C), j = Math.round(g.y / C), open = Math.sin(t * 16 + g.s) > 0;
        set(i, j, '#2A1C10');
        if (open) { set(i - 1, j, g.c); set(i + 1, j, g.c); set(i - 1, j - 1, g.c); set(i + 1, j - 1, g.c); }
        else { set(i - 1, j - 1, g.c); set(i + 1, j - 1, g.c); }
      }
      /* emit */
      const paths = new Map(), P = k => { let p = paths.get(k); if (!p) { p = new Path2D(); paths.set(k, p); } return p; };
      const { bc, a: BA, c: BC, st: BS } = BL;
      if (st.mode === 'live' && st.m > 0) {
        const m = st.m, cx = st.cx, cy = st.cy;
        for (let k = 0; k < BC.length; k++) {
          if (m > BC[k]) continue;
          const bi = k % bc, bj = (k / bc) | 0; let x = bi * S, y = bj * S;
          const key = keys[Math.min(rows - 1, bj * 2 + 1) * cols + Math.min(cols - 1, bi * 2 + 1)];
          if (BS[k]) { const e = inOut(smooth(.02, BC[k], m)); x = Math.round((x + (cx - x) * e * .8) / S) * S; y = Math.round((y + (cy - y) * e * .8) / S) * S; }
          P(key).rect(x, y, S, S);
        }
      } else {
        const L = st.mode === 'load' ? st.L : 1;
        for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
          if (L < 1 && L < BA[((j * C / S) | 0) * bc + ((i * C / S) | 0)]) continue;
          P(keys[j * cols + i]).rect(i * C, j * C, C, C);
        }
      }
      frameClip(sx, W, H); for (const [k, p] of paths) { sx.fillStyle = style(sx, k); sx.fill(p); } sx.restore();
    }
    return { draw, enter() { lastW = 0; }, leave() {} };
  })();

  /* =================== 3D: a detailed meadow to the horizon, through a fine pixel filter =================== */
  FIELDS['3d'] = (() => {
    const Q = new URLSearchParams(location.search), DENS = +(Q.get('dens') || 1);
    let cv, gl, ok = null, W = 0, H = 0, dpr = 1, PX = 3, lw = 0, lh = 0, fbo, ctex, drb, btex, P = {}, T = {}, last = 0, t = 0, read = null, nGrass = 0, nFlow = 0, bugs = [], par = 0, BOT = 0;
    const NOISE = `
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * vnoise(p); p = p * 2.03 + 17.1; a *= .5; } return s; }
float ridged(vec2 p){ float a = .5, s = 0., w = 1.; for (int i = 0; i < 6; i++) { float n = 1. - abs(vnoise(p) * 2. - 1.); n *= n; s += a * n * w; w = clamp(n * 1.7, 0., 1.); p = p * 2.07 + 11.3; a *= .5; } return s; }
float terrain(vec2 xz){
  float d = -xz.y;
  float far = smoothstep(240., 640., d);
  float hills = (fbm(xz * .035 + 2.) - .45) * 2.6 * (.15 + .85 * smoothstep(4., 30., length(xz)));
  if (d > 35.) hills += (fbm(xz * .011 + 7.) - .42) * 16. * smoothstep(35., 150., d);
  if (far > 0.) hills += pow(ridged(xz * .0042 + vec2(3., 1.)), 1.8) * 230. * far;
  return hills;
}
const vec3 SUN = normalize(vec3(-.55, .19, -1.));
const vec3 SUNC = vec3(1., .85, .64);
vec3 skyc(vec3 d){
  float h = d.y;
  vec3 top = vec3(.69, .67, .95), mid = vec3(.87, .85, .99), hor = vec3(1., .91, .85);
  vec3 c = mix(hor, mid, smoothstep(0., .2, h)); c = mix(c, top, smoothstep(.2, .75, h));
  float sd = max(dot(d, SUN), 0.);
  c += SUNC * (pow(sd, 5.) * .2 + pow(sd, 90.) * .7);
  return c;
}
float fogf(vec3 p, vec3 cam, out vec3 fc){
  vec3 v = p - cam; float d = length(v); vec3 dir = v / d;
  float f = 1. - exp(-d * .0045);
  fc = skyc(normalize(vec3(dir.x, max(dir.y, 0.) * .35 + .02, dir.z)));
  return clamp(f * 1.05, 0., 1.);
}`;
    const VS_FULL = `#version 300 es
layout(location=0) in vec2 p; out vec2 v; void main(){ v = p * .5 + .5; gl_Position = vec4(p, 0, 1); }`;
    const FS_SKY = `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
uniform mat4 uIVP; uniform float uT;
${NOISE}
void main(){
  vec4 a = uIVP * vec4(v * 2. - 1., 1., 1.); vec3 d = normalize(a.xyz / a.w);
  vec3 c = skyc(d);
  float h = d.y;
  if (h > 0.) {
    vec2 uv = d.xz / (h + .07) * 1.1 + vec2(uT * .012, 0.);
    vec2 wq = vec2(fbm(uv * .55), fbm(uv * .55 + 5.2));
    float n = fbm(uv * .75 + wq * 1.3);
    float cov = smoothstep(.5, .68, n) * smoothstep(0., .16, h);
    float lt = fbm(uv * .75 + wq * 1.3 - SUN.xz * .18);
    vec3 cc = mix(vec3(.76, .74, .9), vec3(1., .985, .97), clamp((n - lt) * 5. + .55, 0., 1.));
    cc += SUNC * pow(max(dot(d, SUN), 0.), 6.) * .3;
    c = mix(c, cc, cov * .96);
  }
  o = vec4(c, 1.);
}`;
    const VS_TER = `#version 300 es
layout(location=0) in vec2 g; uniform mat4 uVP; out vec3 w;
${NOISE}
void main(){
  float z = 6. - 900. * g.y * g.y, x = (g.x - .5) * 2. * (10. + 1300. * g.y * g.y);
  w = vec3(x, terrain(vec2(x, z)), z);
  gl_Position = uVP * vec4(w, 1.);
}`;
    const FS_TER = `#version 300 es
precision highp float;
in vec3 w; out vec4 o; uniform vec3 uCam;
${NOISE}
void main(){
  vec3 n = normalize(cross(dFdx(w), dFdy(w))); if (n.y < 0.) n = -n;
  float d = length(w - uCam);
  float p = fbm(w.xz * .04), q = fbm(w.xz * .3 + 9.);
  vec3 c = mix(vec3(.15, .31, .1), vec3(.36, .53, .16), p);
  c = mix(c, vec3(.58, .6, .26), smoothstep(.55, .8, q) * .35);
  float tr = smoothstep(.6, .66, fbm(w.xz * .045 + 4.)) * smoothstep(30., 70., d) * (1. - smoothstep(170., 280., -w.z));
  c = mix(c, vec3(.07, .18, .09), tr * .9);
  float fd = smoothstep(.48, .74, fbm(w.xz * .06 + 3.)) * (1. - smoothstep(110., 190., d)) * smoothstep(10., 22., d);
  vec2 cell = floor(w.xz * 6.); float sp = hash(cell);
  if (sp > 1. - .3 * fd) { float k = hash(cell + 7.); c = k < .3 ? vec3(.97, .96, .92) : k < .52 ? vec3(.92, .52, .72) : k < .74 ? vec3(.6, .5, .9) : k < .88 ? vec3(1., .5, .12) : vec3(1., .8, .22); }
  float rock = smoothstep(.4, .85, 1. - n.y) * smoothstep(200., 400., -w.z);
  c = mix(c, vec3(.42, .42, .52), rock);
  float snow = smoothstep(120., 170., w.y + 40. * n.y); c = mix(c, vec3(.97, .97, 1.), snow);
  float dif = max(dot(n, SUN), 0.) * .75 + .42;
  c *= dif * mix(.45, 1., smoothstep(5., 26., d));
  vec3 fc; float f = fogf(w, uCam, fc);
  o = vec4(mix(c, fc, f), 1.);
}`;
    /* grass: each blade a 4-segment strip bent along an arc, lit by a low sun behind it */
    const VS_GRASS = `#version 300 es
layout(location=0) in vec2 aV; layout(location=1) in vec4 aI; layout(location=2) in vec4 aJ;
uniform mat4 uVP; uniform float uT; uniform vec3 uCur; uniform vec3 uCam;
out vec3 vC;
${NOISE}
void main(){
  vec2 xz = aI.xy; float h = aI.z, r = aI.w, k = aV.y;
  float y0 = terrain(xz);
  float gust = sin(dot(xz, vec2(.13, .05)) - uT * 1.05) * .5 + .5; gust *= gust;
  float flick = sin(uT * 2.4 + r * 40. + xz.x * .7) * .5 + .5;
  vec2 wind = vec2(.6, -.2) * (.2 + .95 * gust) + vec2(.1, .06) * flick;
  vec2 dc = xz - uCur.xy;
  vec2 push = normalize(dc + 1e-4) * uCur.z * 2.2 * exp(-dot(dc, dc) / 2.);
  vec2 lean = aJ.yz + wind * .8 + push;
  float B = min(length(lean), 1.35) + 1e-3; vec2 ld = normalize(lean + 1e-5);
  float a = B * k;
  vec3 off = vec3(ld.x * (1. - cos(a)), sin(a), ld.y * (1. - cos(a))) * h / B;
  vec3 tng = vec3(ld.x * sin(a), cos(a), ld.y * sin(a));
  vec3 side = vec3(cos(aJ.x), 0., sin(aJ.x));
  vec3 p = vec3(xz.x, y0, xz.y) + off + side * aV.x * aJ.w * (1. - pow(k, 1.5));
  vec3 n = normalize(cross(side, tng)); vec3 vd = normalize(p - uCam); if (dot(n, vd) > 0.) n = -n;
  float dif = max(dot(n, SUN), 0.);
  float trans = pow(max(dot(vd, SUN), 0.), 2.5) * k;
  float ao = mix(.16, 1., pow(k, .75));
  vec3 base = mix(vec3(.04, .11, .035), vec3(.09, .19, .05), r);
  vec3 tipc = r > .9 ? vec3(.8, .72, .38) : mix(vec3(.4, .6, .15), vec3(.64, .77, .27), fract(r * 7.3));
  vec3 alb = mix(base, tipc, smoothstep(0., 1., k));
  vec3 col = alb * (vec3(.5, .53, .72) * .55 + SUNC * dif * .85) * ao + alb * SUNC * trans * 1.5 + SUNC * pow(max(dot(reflect(-SUN, n), -vd), 0.), 18.) * .12 * k;
  vec3 fc; float f = fogf(p, uCam, fc);
  vC = mix(col, fc, f);
  gl_Position = uVP * vec4(p, 1.);
}`;
    const FS_COL = `#version 300 es
precision highp float;
in vec3 vC; out vec4 o; void main(){ o = vec4(vC, 1.); }`;
    /* flowers (daisy, poppy, clover, spike), their stems, and butterflies */
    const VS_FL = `#version 300 es
layout(location=0) in vec2 aV; layout(location=1) in vec4 aI; layout(location=2) in vec4 aC;
uniform mat4 uVP; uniform float uT, uStem; uniform vec3 uCur, uCam, uR, uU;
out vec3 vC; out vec2 vq; out vec3 vFc; out float vF; out float vSh; flat out float vTy;
${NOISE}
void main(){
  float ty = aC.w; vTy = floor(ty); vq = aV;
  vec3 head, base;
  if (ty < 9.5) {
    vec2 xz = aI.xy; float h = aI.z;
    float gust = sin(dot(xz, vec2(.13, .05)) - uT * 1.05) * .5 + .5; gust *= gust;
    vec2 lean = vec2(.6, -.2) * (.2 + .95 * gust) * .55 + vec2(sin(uT * 1.9 + xz.x * 3.), cos(uT * 1.6 + xz.y * 3.)) * .04;
    vec2 dc = xz - uCur.xy; lean += normalize(dc + 1e-4) * uCur.z * 1.6 * exp(-dot(dc, dc) / 2.);
    base = vec3(xz.x, terrain(xz), xz.y);
    head = base + vec3(lean.x * h * .55, h * (1. - dot(lean, lean) * .25), lean.y * h * .55);
  } else { head = aI.xyz; base = head; }
  vec3 p;
  if (uStem > .5) {
    if (ty > 9.5 || ty > 2.5 && ty < 3.5) { gl_Position = vec4(2., 2., 2., 1.); return; }
    float k = aV.y * .5 + .5;
    vec3 m = mix(base, head, .5) + vec3(0., 0., 0.); m.xz = mix(base.xz, base.xz + (head.xz - base.xz) * .35, 1.);
    p = mix(mix(base, m, k), mix(m, head, k), k) + uR * aV.x * .0045;
    vC = mix(vec3(.05, .13, .04), vec3(.2, .36, .1), k); vSh = 1.;
  } else {
    vec2 q = aV; float s = aI.w; float sy = (ty > 2.5 && ty < 3.5) ? 2.8 : 1.;
    if (ty > 9.5) q.x *= .18 + .82 * abs(sin(uT * 16. + fract(ty) * 60.));
    p = head + (uR * q.x + uU * (q.y * sy + (sy > 1. ? sy - 1. : 0.))) * s;
    vC = aC.rgb;
    vec3 vd = normalize(p - uCam);
    vSh = .62 + .38 * clamp(SUN.y + .5, 0., 1.) + pow(max(dot(vd, SUN), 0.), 3.) * .55;
  }
  vF = fogf(p, uCam, vFc);
  gl_Position = uVP * vec4(p, 1.);
}`;
    const FS_FL = `#version 300 es
precision highp float;
in vec3 vC; in vec2 vq; in vec3 vFc; in float vF; in float vSh; flat in float vTy; out vec4 o;
uniform float uStem;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main(){
  vec3 c = vC;
  if (uStem < .5) {
    float r = length(vq), th = atan(vq.y, vq.x);
    if (vTy < .5) {                       /* daisy */
      if (r > .42 + .58 * pow(abs(cos(th * 4.)), .55)) discard;
      if (r < .3) c = vec3(.98, .74, .14);
    } else if (vTy < 1.5) {               /* poppy */
      if (r > .68 + .32 * abs(cos(th * 2.))) discard;
      if (r < .2) c = vec3(.12, .08, .08); else c *= .82 + .3 * r;
    } else if (vTy < 2.5) {               /* clover / yarrow: a dotted dome */
      if (r > 1. || hash(floor(vq * 3.5 + 7.)) < .2) discard;
      c *= .8 + .35 * (1. - r);
    } else if (vTy < 3.5) {               /* spike: lavender, lupin */
      float y = vq.y * .5 + .5, wd = (.55 - .3 * y) * (.7 + .3 * sin(y * 26.));
      if (abs(vq.x) > wd) discard;
      c *= .75 + .4 * y;
    } else {                               /* butterfly */
      float wing = min(length((abs(vq) - vec2(.48, .2)) * vec2(1.1, 1.3)), length((abs(vq) - vec2(.38, -.45)) * vec2(1.6, 1.8)));
      if (abs(vq.x) < .1 && abs(vq.y) < .7) c = vec3(.1, .07, .05); else if (wing > .5) discard;
    }
    c *= vSh;
  }
  o = vec4(mix(c, vFc, vF), 1.);
}`;
    const FS_OUT = `#version 300 es
precision highp float;
uniform sampler2D uS, uB; uniform vec2 uRes, uLow; uniform float uDpr, uM, uL, uLive;
uniform vec3 uClip;
out vec4 o;
float bayer(vec2 p){ ivec2 i = ivec2(mod(p, 4.)); int b[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5); return (float(b[i.x + i.y * 4]) + .5) / 16.; }
void main(){
  vec2 pc = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr;
  vec2 cs = uRes / uDpr;
  vec2 bq = abs(pc - cs * .5) - (cs * .5 - uClip.x - uClip.y);
  if (length(max(bq, 0.)) + min(max(bq.x, bq.y), 0.) > uClip.y) { o = vec4(0); return; }
  vec2 blk = floor(pc / 22.);
  vec4 B = texelFetch(uB, ivec2(blk), 0);
  vec2 lp;
  if (uLive > .5 && uM > 0.) {
    if (B.b > .5 || uM > B.g) { o = vec4(0); return; }
    lp = floor((blk * 22. + 11.) / cs * uLow);
  } else {
    if (uL < B.r) { o = vec4(0); return; }
    lp = floor(pc / cs * uLow);
  }
  vec3 c = texelFetch(uS, ivec2(lp.x, uLow.y - 1. - lp.y), 0).rgb;
  c = floor(c * 30. + bayer(lp)) / 30.;
  o = vec4(c, 1.);
}`;
    function sh(t, s) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }
    function prog(vs, fs) {
      const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
      return { p, u };
    }
    const persp = (f, a, n, fr) => { const t = 1 / Math.tan(f / 2); return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (fr + n) / (n - fr), -1, 0, 0, 2 * fr * n / (n - fr), 0]; };
    const mul = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
    function inv(m) {
      const o = new Array(16), [a00, a01, a02, a03, a10, a11, a12, a13, a20, a21, a22, a23, a30, a31, a32, a33] = m;
      const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10, b03 = a01 * a12 - a02 * a11, b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12, b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30, b08 = a20 * a33 - a23 * a30, b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
      const d = 1 / (b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06);
      o[0] = (a11 * b11 - a12 * b10 + a13 * b09) * d; o[1] = (a02 * b10 - a01 * b11 - a03 * b09) * d; o[2] = (a31 * b05 - a32 * b04 + a33 * b03) * d; o[3] = (a22 * b04 - a21 * b05 - a23 * b03) * d;
      o[4] = (a12 * b08 - a10 * b11 - a13 * b07) * d; o[5] = (a00 * b11 - a02 * b08 + a03 * b07) * d; o[6] = (a32 * b02 - a30 * b05 - a33 * b01) * d; o[7] = (a20 * b05 - a22 * b02 + a23 * b01) * d;
      o[8] = (a10 * b10 - a11 * b08 + a13 * b06) * d; o[9] = (a01 * b08 - a00 * b10 - a03 * b06) * d; o[10] = (a30 * b04 - a31 * b02 + a33 * b00) * d; o[11] = (a21 * b02 - a20 * b04 - a23 * b00) * d;
      o[12] = (a11 * b07 - a10 * b09 - a12 * b06) * d; o[13] = (a00 * b09 - a01 * b07 + a02 * b06) * d; o[14] = (a31 * b01 - a30 * b03 - a32 * b00) * d; o[15] = (a20 * b03 - a21 * b01 + a22 * b00) * d;
      return o;
    }
    function view(eye, yaw, pitch) {
      const f = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
      const r = [Math.cos(yaw), 0, Math.sin(yaw)], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
      const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
      return { m: [r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -dot(r, eye), -dot(u, eye), dot(f, eye), 1], r, u, f };
    }
    function init() {
      cv = document.getElementById('sky3'); if (!cv) return false;
      gl = cv.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true });
      if (!gl) return false;
      P.sky = prog(VS_FULL, FS_SKY); P.ter = prog(VS_TER, FS_TER); P.grass = prog(VS_GRASS, FS_COL); P.fl = prog(VS_FL, FS_FL); P.out = prog(VS_FULL, FS_OUT);
      const buf = (data, tgt = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(tgt, b); gl.bufferData(tgt, data, gl.STATIC_DRAW); return b; };
      const attr = (loc, n, div) => { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 0, 0); if (div) gl.vertexAttribDivisor(loc, 1); };
      T.full = gl.createVertexArray(); gl.bindVertexArray(T.full); buf(new Float32Array([-1, -1, 3, -1, -1, 3])); attr(0, 2);
      const N = 300, gv = [], gi = [];
      for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) gv.push(i / N, j / N);
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; gi.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1); }
      T.ter = gl.createVertexArray(); gl.bindVertexArray(T.ter); buf(new Float32Array(gv)); attr(0, 2);
      buf(new Uint32Array(gi), gl.ELEMENT_ARRAY_BUFFER); T.terN = gi.length;
      /* grass */
      const narrow = innerWidth < 760;
      nGrass = Math.round((narrow ? 140000 : 260000) * DENS);
      const gI = new Float32Array(nGrass * 4), gJ = new Float32Array(nGrass * 4); let k = 0;
      while (k < nGrass) {
        const u = Math.pow(Math.random(), 2.3), z = -.25 - 62 * u, x = (Math.random() - .5) * 2 * (.9 + Math.abs(z) * .66);
        const patch = vn3(x * .22, z * .22, 2.2), tall = vn3(x * .09, z * .09, 5.5);
        if (Math.random() > .35 + .9 * patch) continue;
        const la = Math.random() * 6.283, lm = .08 + .3 * Math.random();
        gI.set([x, z, (.22 + .55 * Math.random()) * (.5 + 1.1 * tall), Math.random()], k * 4);
        gJ.set([Math.random() * 6.283, Math.cos(la) * lm, Math.sin(la) * lm, .014 + .02 * Math.random()], k * 4); k++;
      }
      const strip = []; for (let s = 0; s < 4; s++) strip.push(-1, s / 4, 1, s / 4); strip.push(0, 1);
      T.grass = gl.createVertexArray(); gl.bindVertexArray(T.grass);
      buf(new Float32Array(strip)); attr(0, 2); buf(gI); attr(1, 4, 1); buf(gJ); attr(2, 4, 1);
      T.grassV = strip.length / 2;
      /* flowers, in drifts of species */
      const SP = [
        { ty: 0, c: [[.97, .96, .92], [.97, .94, .9]], s: [.028, .05] },     // daisy
        { ty: 0, c: [[.95, .62, .78], [.98, .78, .86]], s: [.03, .055] },    // pink cosmos
        { ty: 1, c: [[1, .42, .06], [.96, .3, .1]], s: [.035, .06] },        // poppy, in the brand orange
        { ty: 2, c: [[.93, .6, .76], [.98, .95, .96]], s: [.022, .036] },    // clover / yarrow
        { ty: 3, c: [[.58, .46, .9], [.4, .5, .95]], s: [.016, .026] },      // lavender, lupin
        { ty: 0, c: [[1, .8, .18], [1, .86, .3]], s: [.018, .03] },          // buttercup
      ];
      const fI = [], fC = [], nF = Math.round((narrow ? 26000 : 46000) * DENS);
      for (let tries = 0; fI.length / 4 < nF && tries < nF * 8; tries++) {
        const u = Math.pow(Math.random(), 1.9), z = -.5 - 50 * u, x = (Math.random() - .5) * 2 * (.9 + Math.abs(z) * .66);
        const dr = vn3(x * .16, z * .16, 6.1); if (Math.random() > Math.pow(dr, 2.6) * 3.2 * (z > -1.6 ? .3 : 1)) continue;
        const WT = [.26, .14, .2, .14, .09, .17], pick = v => { let a = 0; for (let i = 0; i < WT.length; i++) { a += WT[i]; if (v < a) return SP[i]; } return SP[0]; };
        const spv = clamp((vn3(x * .1 + 9, z * .1, 1.7) - .2) / .6, 0, .999), sp = pick(Math.random() < .75 ? spv : Math.random());
        const c = sp.c[Math.random() < .7 ? 0 : 1], v = .9 + .2 * Math.random();
        fI.push(x, z, .2 + .5 * Math.random() * (.6 + vn3(x * .09, z * .09, 5.5)), sp.s[0] + (sp.s[1] - sp.s[0]) * Math.random());
        fC.push(c[0] * v, c[1] * v, c[2] * v, sp.ty);
      }
      nFlow = fI.length / 4;
      T.fl = gl.createVertexArray(); gl.bindVertexArray(T.fl);
      buf(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])); attr(0, 2); buf(new Float32Array(fI)); attr(1, 4, 1); buf(new Float32Array(fC)); attr(2, 4, 1);
      /* butterflies */
      bugs = [[1, .5, .08], [.35, .55, .98], [.98, .97, .95], [1, .75, .3], [.35, .55, .98], [1, .5, .08]].map((c, k) => ({ p: [(k - 2.5) * 1.4, 1, -3 - k * 1.3], v: [0, 0, 0], c, s: Math.random() * 10 }));
      T.bugBuf = gl.createBuffer();
      T.bug = gl.createVertexArray(); gl.bindVertexArray(T.bug);
      buf(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])); attr(0, 2);
      gl.bindBuffer(gl.ARRAY_BUFFER, T.bugBuf); gl.bufferData(gl.ARRAY_BUFFER, bugs.length * 16, gl.DYNAMIC_DRAW); attr(1, 4, 1);
      buf(new Float32Array(bugs.flatMap(b => [...b.c, 10 + Math.random() * .9]))); attr(2, 4, 1);
      gl.bindVertexArray(null);
      fbo = gl.createFramebuffer(); ctex = gl.createTexture(); drb = gl.createRenderbuffer(); btex = gl.createTexture();
      return true;
    }
    function resize(w, h) {
      W = w; H = h; dpr = Math.min(2, devicePixelRatio || 1);
      PX = +(window.FIELD_PX || Q.get('px') || (W < 760 ? 2.5 : 3));
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      lw = Math.ceil(W / PX); lh = Math.ceil(H / PX);
      gl.bindTexture(gl.TEXTURE_2D, ctex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, lw, lh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.bindRenderbuffer(gl.RENDERBUFFER, drb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, lw, lh);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, ctex, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, drb);
      const b = blocks(W, H), d = new Uint8Array(b.bc * b.br * 4);
      for (let k = 0; k < b.a.length; k++) { d[k * 4] = Math.round(b.a[k] * 255); d[k * 4 + 1] = Math.round(b.c[k] * 255); d[k * 4 + 2] = b.st[k] * 255; d[k * 4 + 3] = 255; }
      gl.bindTexture(gl.TEXTURE_2D, btex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, b.bc, b.br, 0, gl.RGBA, gl.UNSIGNED_BYTE, d);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      read = new Uint8Array(lw * lh * 4);
      BOT = meadowTop(H, W);
    }
    let pxSeen = null;
    function draw(sx, st) {
      if (ok === null) { try { ok = init(); } catch (e) { console.error(e); ok = false; } }
      if (!ok) return FIELDS['2d'].draw(sx, st);
      if (st.W !== W || st.H !== H || pxSeen !== window.FIELD_PX) { pxSeen = window.FIELD_PX; resize(st.W, st.H); }
      const now = performance.now() / 1000, dt = last ? Math.min(.05, now - last) : .016; last = now; t += dt;
      const hide = st.mode === 'wait' || (st.mode === 'live' && st.m >= .32);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      if (hide) return;
      const narrow = W < 760, fov = narrow ? .98 : .66, asp = W / H;
      const hy = clamp(BOT / H - (narrow ? .06 : .07), .4, .85);
      const tx = PTR.y > 0 && performance.now() - PTR.t < 4000 ? (PTR.x / W - .5) : 0; par += (tx - par) * .04;
      const pitch = Math.atan((hy - .5) * 2 * Math.tan(fov / 2));
      const eye = [par * .5 + Math.sin(t * .045) * .7, 1.02 + Math.sin(t * .4) * .02, 1.2];
      const V = view(eye, par * .07 + Math.sin(t * .09) * .012, pitch + Math.sin(t * .23) * .003);
      const Pm = persp(fov, asp, .04, 1800), VP = mul(Pm, V.m), IVP = inv(VP);
      let cur = [0, 0, 0];
      if (performance.now() - PTR.t < 1500 && PTR.y > 0) {
        const nx = PTR.x / W * 2 - 1, ny = 1 - PTR.y / H * 2, a = IVP, pt = (x, y, z) => { const w = a[3] * x + a[7] * y + a[11] * z + a[15]; return [(a[0] * x + a[4] * y + a[8] * z + a[12]) / w, (a[1] * x + a[5] * y + a[9] * z + a[13]) / w, (a[2] * x + a[6] * y + a[10] * z + a[14]) / w]; };
        const p0 = pt(nx, ny, -1), p1 = pt(nx, ny, 1), d = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
        if (d[1] < 0) { const k = (0 - p0[1]) / d[1]; cur = [p0[0] + d[0] * k, p0[2] + d[2] * k, 1]; }
      }
      const bd = new Float32Array(bugs.length * 4);
      bugs.forEach((b, k) => {
        const tg = cur[2] ? [cur[0] + Math.sin(t * 1.7 + b.s) * .8, .55 + .25 * Math.sin(t * 2.3 + b.s), cur[1] + Math.cos(t * 1.3 + b.s) * .5] : [eye[0] + Math.sin(t * .17 + b.s) * 4, .7 + .4 * Math.sin(t * .5 + b.s), -4.5 - 3 * Math.sin(t * .23 + b.s * 2)];
        for (let i = 0; i < 3; i++) { b.v[i] += ((tg[i] - b.p[i]) * 1.1 - b.v[i] * 1.1) * dt + Math.sin(t * (3 + i) + b.s * (i + 1)) * 1.5 * dt; b.p[i] += b.v[i] * dt; }
        bd.set([b.p[0], b.p[1], b.p[2], .04], k * 4);
      });
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, lw, lh);
      gl.disable(gl.DEPTH_TEST); gl.useProgram(P.sky.p); gl.uniformMatrix4fv(P.sky.u.uIVP, false, IVP); gl.uniform1f(P.sky.u.uT, t);
      gl.bindVertexArray(T.full); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(P.ter.p); gl.uniformMatrix4fv(P.ter.u.uVP, false, VP); gl.uniform3fv(P.ter.u.uCam, eye);
      gl.bindVertexArray(T.ter); gl.drawElements(gl.TRIANGLES, T.terN, gl.UNSIGNED_INT, 0);
      gl.useProgram(P.grass.p); gl.uniformMatrix4fv(P.grass.u.uVP, false, VP); gl.uniform1f(P.grass.u.uT, t); gl.uniform3fv(P.grass.u.uCur, cur); gl.uniform3fv(P.grass.u.uCam, eye);
      gl.bindVertexArray(T.grass); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, T.grassV, nGrass);
      gl.useProgram(P.fl.p); gl.uniformMatrix4fv(P.fl.u.uVP, false, VP); gl.uniform1f(P.fl.u.uT, t); gl.uniform3fv(P.fl.u.uCur, cur); gl.uniform3fv(P.fl.u.uCam, eye); gl.uniform3fv(P.fl.u.uR, V.r); gl.uniform3fv(P.fl.u.uU, V.u);
      gl.bindVertexArray(T.fl);
      gl.uniform1f(P.fl.u.uStem, 1); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nFlow);
      gl.uniform1f(P.fl.u.uStem, 0); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nFlow);
      gl.bindBuffer(gl.ARRAY_BUFFER, T.bugBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, bd);
      gl.bindVertexArray(T.bug); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, bugs.length);
      gl.disable(gl.DEPTH_TEST);
      const live = st.mode === 'live' && st.m > 0;
      if (live) gl.readPixels(0, 0, lw, lh, gl.RGBA, gl.UNSIGNED_BYTE, read);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.useProgram(P.out.p);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ctex); gl.uniform1i(P.out.u.uS, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, btex); gl.uniform1i(P.out.u.uB, 1);
      gl.uniform2f(P.out.u.uRes, cv.width, cv.height); gl.uniform2f(P.out.u.uLow, lw, lh); gl.uniform1f(P.out.u.uDpr, cv.width / W);
      gl.uniform1f(P.out.u.uM, st.m || 0); gl.uniform1f(P.out.u.uL, st.mode === 'load' ? st.L : 1); gl.uniform1f(P.out.u.uLive, st.mode === 'live' ? 1 : 0);
      gl.uniform3f(P.out.u.uClip, narrow ? 8 : 14, narrow ? 20 : 28, 0);
      gl.bindVertexArray(T.full); gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (live) {
        const { bc, c: BC, st: BS } = BL, m = st.m;
        frameClip(sx, W, H);
        for (let k = 0; k < BC.length; k++) {
          if (!BS[k] || m > BC[k]) continue;
          const bi = k % bc, bj = (k / bc) | 0; let x = bi * S, y = bj * S;
          const lx = Math.min(lw - 1, ((x + 11) / W * lw) | 0), ly = Math.min(lh - 1, lh - 1 - (((y + 11) / H * lh) | 0)), q = (ly * lw + lx) * 4;
          const e = inOut(smooth(.02, BC[k], m)); x = Math.round((x + (st.cx - x) * e * .8) / S) * S; y = Math.round((y + (st.cy - y) * e * .8) / S) * S;
          sx.fillStyle = `rgb(${read[q]},${read[q + 1]},${read[q + 2]})`; sx.fillRect(x, y, S, S);
        }
        sx.restore();
      }
    }
    return { draw, enter() { if (cv) cv.style.display = 'block'; }, leave() { if (cv) { cv.style.display = 'none'; } } };
  })();

  /* =================== QUILT: a band of pixel-pattern panels you can cut pieces out of =================== */
  FIELDS.quilt = (() => {
    const C = { ink: '#141414', or: '#FF7A00', pe: '#FFB877', cr: '#FFF1E2', vi: '#6B4CF0', li: '#C9BBFF', pk: '#E85BC9', pl: '#FFB0E8', ye: '#FFC531', wh: '#FFFFFF' };
    const LV = [C.cr, C.pe + '|' + C.wh, C.pe, C.or + '|' + C.pe, C.or];
    const MARK = [[3, 3, 4, 4, 3, 2], [3, 1, 0, 0, 1, 3], [4, 1, 0, 0, 1, 3], [3, 2, 1, 1, 2, 4], [2, 3, 3, 4, 3, 3]];
    const md = (a, n) => ((a % n) + n) % n;
    /* the motifs, each a function of a cell and time, each moving its own way in whole-cell steps */
    const MOTIF = {
      waves: (x, y, t) => { const o = Math.floor(t * 3); return md(y + Math.round(2.2 * Math.sin((x + o) * .55)), 7) < 3 ? C.li : C.vi; },
      stripes: (x, y, t) => md(x + y - Math.floor(t * 4), 6) < 3 ? C.ink : C.or,
      zig: (x, y, t) => { const u = md(x, 8), d = Math.round(Math.abs(u - 3.5) + .5); return md(y + Math.floor(t * 3.2) - d, 8) < 4 ? C.pk : C.pl; },
      sky: (x, y, t) => { const n = .6 * vn3(x / 5.5 + t * .35, y / 5.5, t * .05) + .4 * vn3(x / 2.4 + 5.2 + t * .9, y / 2.4 + 1.7, t * .08 + 9.1); const F = (n - .26) * 2.6; return LV[F <= 0 ? 0 : Math.min(4, Math.floor(F * 5))]; },
      domes: (x, y, t) => { const u = md(x, 6), v = md(y - Math.floor(t * 2.6), 6), hw = [0, 1.2, 2, 2.6, 2.7, 2.7][v]; return v > 0 && Math.abs(u - 2.5) <= hw ? C.ye : C.or; },
      marks: (x, y, t) => { const u = md(x + Math.floor(t * 2.2), 8) - 1, v = md(y, 7) - 1; const lv = u >= 0 && u < 6 && v >= 0 && v < 5 ? MARK[v][u] : 0; return lv ? LV[lv] : C.vi; },
    };
    let W = 0, H = 0, cols, rows, top0, bandRows, panels, keys, A, holes = new Set(), stickers = [], carry = null, hov = null, t = 0, last = 0, chk = new Map();
    let hit, cur, stk, stx, rst, hint, dpr = 1, built = false, live = false, justPicked = 0;
    function style(ctx, k) {
      const p = k.indexOf('|'); if (p < 0) return k;
      let s = chk.get(k); if (!s) { const a = k.slice(0, p), b = k.slice(p + 1), c = document.createElement('canvas'); c.width = c.height = 4; const x = c.getContext('2d'); x.fillStyle = b; x.fillRect(0, 0, 4, 4); x.fillStyle = a; x.fillRect(0, 0, 2, 2); x.fillRect(2, 2, 2, 2); s = ctx.createPattern(c, 'repeat'); chk.set(k, s); }
      return s;
    }
    function ui() {
      hit = document.createElement('div'); hit.className = 'qband-hit'; document.body.append(hit);
      cur = document.createElement('div'); cur.className = 'qcur'; document.body.append(cur);
      stk = document.createElement('canvas'); stk.className = 'qstk'; document.body.append(stk); stx = stk.getContext('2d');
      rst = document.createElement('button'); rst.type = 'button'; rst.className = 'qreset'; rst.textContent = 'Put them back'; document.body.append(rst);
      hint = document.createElement('p'); hint.className = 'qhint2'; hint.textContent = 'Cut a piece out. Stick it anywhere.'; document.body.append(hint);
      rst.onclick = e => { e.stopPropagation(); holes.clear(); stickers = []; carry = null; document.documentElement.classList.remove('q-carry'); };
      const cell = e => [Math.floor(e.clientX / S), Math.floor(e.clientY / S)];
      hit.addEventListener('pointermove', e => { const [x, y] = cell(e); hov = [x - 3, y - 2]; });
      hit.addEventListener('pointerleave', () => { hov = null; });
      hit.addEventListener('pointerdown', e => {
        if (carry || !live) return; e.preventDefault();
        const [x, y] = cell(e), ox = x - 3, oy = y - 2, piece = []; let any = false;
        for (let r = 0; r < 5; r++) { piece.push([]); for (let c = 0; c < 6; c++) {
          const gx = ox + c, gy = oy + r, k = gy * cols + gx, inBand = gy >= top0 && gy < rows && gx >= 0 && gx < cols;
          if (MARK[r][c] && inBand && !holes.has(k)) { piece[r].push(keys[k]); holes.add(k); any = true; } else piece[r].push(null);
        } }
        if (!any) return;
        carry = { piece, x: e.clientX, y: e.clientY, born: performance.now() }; justPicked = performance.now();
        document.documentElement.classList.add('q-carry');
      });
      addEventListener('pointermove', e => { if (carry) { carry.x = e.clientX; carry.y = e.clientY; } }, { passive: true });
      addEventListener('pointerdown', e => {
        if (!carry || performance.now() - justPicked < 120) return;
        e.preventDefault(); e.stopPropagation();
        const gx = Math.round(e.clientX / S - 3), gy = Math.round(e.clientY / S - 2.5);
        stickers.push({ gx, gy, piece: carry.piece, born: performance.now() }); carry = null;
        document.documentElement.classList.remove('q-carry');
      }, true);
      addEventListener('keydown', e => { if (e.key === 'Escape' && carry) { carry = null; document.documentElement.classList.remove('q-carry'); } });
    }
    function build(w, h) {
      W = w; H = h; cols = Math.ceil(W / S); rows = Math.ceil(H / S);
      const hi = document.querySelector('.hero-in'), it = document.getElementById('intro'), ib = hi && it ? hi.offsetTop + it.offsetTop + it.offsetHeight : H * .6;
      top0 = Math.ceil(clamp(ib + 40, H * .55, H * .9) / S); bandRows = rows - top0;
      const narrow = W < 760, list = narrow ? ['stripes', 'sky', 'zig', 'marks'] : ['waves', 'stripes', 'zig', 'sky', 'domes', 'marks'];
      const wts = narrow ? [1, 1.3, 1, 1.1] : [1.05, 1, .95, 1.35, 1, 1.1], tot = wts.reduce((a, b) => a + b, 0);
      let acc = 0; panels = list.map((m, i) => { const x0 = acc / tot * cols; acc += wts[i]; return { m: MOTIF[m], x0 }; });
      keys = new Array(cols * rows).fill(null); A = new Float32Array(cols * rows);
      for (let j = top0; j < rows; j++) for (let i = 0; i < cols; i++) A[j * cols + i] = .05 + .55 * (1 - (j - top0) / Math.max(1, bandRows)) * .6 + .3 * Math.random();
      holes.clear(); stickers = []; carry = null;
      dpr = Math.min(2, devicePixelRatio || 1); stk.width = Math.round(W * dpr); stk.height = Math.round(H * dpr); stx.setTransform(dpr, 0, 0, dpr, 0, 0); stx.imageSmoothingEnabled = false;
      hit.style.top = top0 * S + 'px'; hint.style.top = (top0 * S - 26) + 'px';
    }
    const slope = .42;
    function panelAt(i, j) {
      const yy = j - top0 - bandRows / 2; let p = 0;
      for (let k = 1; k < panels.length; k++) if (i >= Math.round(panels[k].x0 + slope * yy)) p = k;
      return p;
    }
    function drawPiece(g, piece, x, y, alpha, lift) {
      g.globalAlpha = alpha * .22; g.fillStyle = '#000';
      if (lift) for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) if (piece[r][c]) g.fillRect(x + c * S + lift * .6, y + r * S + lift * 1.4, S, S);
      g.globalAlpha = alpha;
      for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) { const k = piece[r][c]; if (!k) continue; g.fillStyle = style(g, k); g.fillRect(x + c * S, y + r * S, S, S); }
      g.globalAlpha = 1;
    }
    function draw(sx, st) {
      if (!built) { ui(); built = true; }
      const now = performance.now() / 1000, dt = last ? Math.min(.05, now - last) : .016; last = now; t += dt;
      if (st.W !== W || st.H !== H) { build(st.W, st.H); blocks(st.W, st.H); }
      live = st.mode === 'live' && st.m < .005;
      document.documentElement.classList.toggle('q-live', live);
      const sky = document.getElementById('sky'); if (stk.style.transform !== sky.style.transform) stk.style.transform = hit.style.transform = sky.style.transform;
      stx.clearRect(0, 0, W, H);
      rst.classList.toggle('on', live && (holes.size > 0 || stickers.length > 0));
      if (st.mode === 'wait' || (st.mode === 'live' && st.m >= .32)) return;
      for (let j = top0; j < rows; j++) for (let i = 0; i < cols; i++) { const p = panels[panelAt(i, j)]; keys[j * cols + i] = p.m(i - Math.round(p.x0), j - top0, t + p.x0 * .37); }
      const paths = new Map(), P = k => { let p = paths.get(k); if (!p) { p = new Path2D(); paths.set(k, p); } return p; };
      if (st.mode === 'live' && st.m > 0) {
        const { bc, c: BC, st: BS } = BL, m = st.m;
        for (let j = top0; j < rows; j++) for (let i = 0; i < cols; i++) {
          const k = j * cols + i, b = j * bc + i; if (holes.has(k) || m > BC[b]) continue;
          let x = i * S, y = j * S;
          if (BS[b]) { const e = inOut(smooth(.02, BC[b], m)); x = Math.round((x + (st.cx - x) * e * .8) / S) * S; y = Math.round((y + (st.cy - y) * e * .8) / S) * S; }
          P(keys[k]).rect(x, y, S, S);
        }
      } else {
        const L = st.mode === 'load' ? st.L : 1;
        for (let j = top0; j < rows; j++) for (let i = 0; i < cols; i++) { const k = j * cols + i; if (holes.has(k) || L < A[k]) continue; P(keys[k]).rect(i * S, j * S, S, S); }
      }
      frameClip(sx, W, H); for (const [k, p] of paths) { sx.fillStyle = style(sx, k); sx.fill(p); }
      /* the aim: the mark's outline, lit, wherever you'd cut */
      if (live && hov && !carry) {
        sx.fillStyle = 'rgba(255,255,255,.42)';
        for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) { const gx = hov[0] + c, gy = hov[1] + r; if (MARK[r][c] && gy >= top0 && !holes.has(gy * cols + gx)) sx.fillRect(gx * S, gy * S, S, S); }
      }
      sx.restore();
      /* stickers, and the one in your hand */
      const fade = st.mode === 'live' ? 1 - smooth(0, .1, st.m) : 1;
      for (const s of stickers) { const pop = clamp((performance.now() - s.born) / 160, 0, 1); drawPiece(stx, s.piece, s.gx * S, s.gy * S - (1 - pop) * 6, fade, 4 * (1 - pop) + 2); }
      if (carry) drawPiece(stx, carry.piece, Math.round(carry.x / S - 3) * S - 4, Math.round(carry.y / S - 2.5) * S - 8, 1, 10);
      if (hov && live && !carry) { cur.style.transform = `translate(${(hov[0] + 3) * S}px, ${(hov[1] + 2.5) * S}px)`; cur.classList.add('on'); } else cur.classList.remove('on');
    }
    return { draw, enter() {}, leave() {} };
  })();

  /* =================== SPECIMENS: five interaction behaviours, live, in pixels =================== */
  FIELDS.spec = (() => {
    const c = 11;
    const K = { ink: '#141414', or: '#FF7A00', or2: '#FF9A3D', pe: '#FFB877', cr: '#FFF1E2', vi: '#6B4CF0', li: '#C9BBFF', pk: '#E85BC9', pk2: '#FF8ED8', pk3: '#FFC9EF', pkd: '#A93596', ye: '#FFC531', wh: '#FFFFFF' };
    let W = 0, H = 0, y0 = 0, bh = 0, cols = 0, rows = 0, pid, P = [], band, bx, hit, built = false, last = 0, t = 0, acc = 0, live = false, chk = new Map(), slope = .42;
    const ptr = { x: -1e4, y: -1e4, in: false, down: false, t: 0, px: 0, py: 0 };
    function style(g, k) {
      const p = k.indexOf('|'); if (p < 0) return k;
      let s = chk.get(k); if (!s) { const a = k.slice(0, p), b = k.slice(p + 1), cv = document.createElement('canvas'); cv.width = cv.height = 4; const x = cv.getContext('2d'); x.fillStyle = b; x.fillRect(0, 0, 4, 4); x.fillStyle = a; x.fillRect(0, 0, 2, 2); x.fillRect(2, 2, 2, 2); s = g.createPattern(cv, 'repeat'); chk.set(k, s); }
      return s;
    }
    const rnd = Math.random;
    const inP = (k, i, r) => i >= 0 && i < cols && r >= 0 && r < rows && pid[r * cols + i] === k;
    const panelAtPx = (x, y) => { const i = Math.floor(x / c), r = Math.floor(y / c); return i >= 0 && i < cols && r >= 0 && r < rows ? pid[r * cols + i] : -1; };
    const hot = () => ptr.in && performance.now() - ptr.t < 900;

    /* ---- gravity: falling sand you can dig through ---- */
    function Gravity(k) {
      const g = new Uint8Array(cols * rows);
      for (let i = 0; i < cols; i++) { const h = Math.round(rows * (.4 + .25 * vn3(i * .11, 1.3, 3.1))); for (let r = rows - h; r < rows; r++) if (inP(k, i, r)) g[r * cols + i] = 1 + Math.min(2, Math.floor((rows - r) / h * 2.4 + rnd() * .8)); }
      const COL = [null, K.or, K.or2, K.pe];
      return {
        name: 'Gravity', spec: 'g 9.8', bg: K.cr,
        step() {
          for (let r = rows - 2; r >= 0; r--) {
            const dir = rnd() < .5; for (let q = 0; q < cols; q++) {
              const i = dir ? q : cols - 1 - q, idx = r * cols + i; if (!g[idx] || pid[idx] !== k) continue;
              const b = idx + cols;
              if (inP(k, i, r + 1) && !g[b]) { g[b] = g[idx]; g[idx] = 0; continue; }
              const d = rnd() < .5 ? -1 : 1;
              if (inP(k, i + d, r + 1) && !g[b + d]) { g[b + d] = g[idx]; g[idx] = 0; }
              else if (inP(k, i - d, r + 1) && !g[b - d]) { g[b - d] = g[idx]; g[idx] = 0; }
            }
          }
          if (hot() && panelAtPx(ptr.x, ptr.y) === k) {
            const ci = ptr.x / c, cr = ptr.y / c, R = 3.4;
            for (let r = Math.floor(cr - R); r <= cr + R; r++) for (let i = Math.floor(ci - R); i <= ci + R; i++) {
              if (!inP(k, i, r) || (i + .5 - ci) ** 2 + (r + .5 - cr) ** 2 > R * R) continue; const idx = r * cols + i; if (!g[idx]) continue;
              for (let up = Math.ceil(R) + 1; up < Math.ceil(R) + 9; up++) { const rr = Math.floor(cr) - up, ii = i + Math.round((rnd() - .5) * 4); if (inP(k, ii, rr) && !g[rr * cols + ii]) { g[rr * cols + ii] = g[idx]; g[idx] = 0; break; } }
            }
          }
        },
        draw(x) { for (let idx = 0; idx < g.length; idx++) if (g[idx] && pid[idx] === k) { x.fillStyle = COL[g[idx]]; x.fillRect((idx % cols) * c, Math.floor(idx / cols) * c, c, c); } }
      };
    }
    /* ---- spring: a field of pixels on springs, with visible overshoot ---- */
    function Spring(k) {
      const ids = []; for (let idx = 0; idx < pid.length; idx++) if (pid[idx] === k) ids.push(idx);
      const n = ids.length, dx = new Float32Array(n), dy = new Float32Array(n), vx = new Float32Array(n), vy = new Float32Array(n);
      const KS = 170, CD = 7;
      return {
        name: 'Spring', spec: 'tension 170 · friction 7', bg: K.vi,
        step(h) {
          const on = hot() && panelAtPx(ptr.x, ptr.y) === k, R = 74;
          for (let q = 0; q < n; q++) {
            const idx = ids[q], i = idx % cols, r = (idx / cols) | 0, cx = i * c + c / 2 + dx[q], cy = r * c + c / 2 + dy[q];
            let fx = -KS * dx[q] - CD * vx[q], fy = -KS * dy[q] - CD * vy[q];
            if (on) { const ex = cx - ptr.x, ey = cy - ptr.y, d = Math.hypot(ex, ey); if (d < R && d > .01) { const f = (1 - d / R) ** 2 * 5200; fx += ex / d * f; fy += ey / d * f; } }
            fy += Math.sin(t * 2.2 - i * .35 + r * .2) * 14;
            vx[q] += fx * h; vy[q] += fy * h; dx[q] += vx[q] * h; dy[q] += vy[q] * h;
          }
        },
        draw(x) {
          for (let q = 0; q < n; q++) { const idx = ids[q], i = idx % cols, r = (idx / cols) | 0; const mm = (i + r) & 3; x.fillStyle = mm < 2 ? K.li : mm === 2 ? K.wh : style(x, K.li + '|' + K.wh); x.fillRect(Math.round(i * c + dx[q]) + 1, Math.round(r * c + dy[q]) + 1, c - 2, c - 2); }
        }
      };
    }
    /* ---- magnet: a swarm that comes to you ---- */
    function Magnet(k) {
      const cells = []; for (let idx = 0; idx < pid.length; idx++) if (pid[idx] === k) cells.push(idx);
      const N = Math.min(90, Math.floor(cells.length * .12)), ps = [];
      for (let q = 0; q < N; q++) { const idx = cells[(rnd() * cells.length) | 0]; ps.push({ x: (idx % cols) * c + c / 2, y: ((idx / cols) | 0) * c + c / 2, vx: 0, vy: 0, s: rnd() * 10 }); }
      const trail = new Float32Array(pid.length);
      let cx = 0, cy = 0; cells.forEach(idx => { cx += (idx % cols) * c; cy += ((idx / cols) | 0) * c; }); cx /= cells.length; cy /= cells.length;
      return {
        name: 'Magnet', spec: 'swarm · ' + N, bg: K.ink,
        step(h) {
          const on = hot() && panelAtPx(ptr.x, ptr.y) === k;
          for (const p of ps) {
            const tx = on ? ptr.x : cx + Math.sin(t * .7 + p.s) * 60, ty = on ? ptr.y : cy + Math.cos(t * .9 + p.s * 1.3) * 50;
            let ax = (tx - p.x) * 6, ay = (ty - p.y) * 6; const d = Math.hypot(tx - p.x, ty - p.y) + 1;
            ax += -(ty - p.y) / d * 260; ay += (tx - p.x) / d * 260;
            p.vx = (p.vx + ax * h) * .965; p.vy = (p.vy + ay * h) * .965;
          }
          for (let a = 0; a < ps.length; a++) for (let b = a + 1; b < ps.length; b++) { const A = ps[a], B = ps[b], ex = B.x - A.x, ey = B.y - A.y, d2 = ex * ex + ey * ey; if (d2 < 140 && d2 > .01) { const d = Math.sqrt(d2), f = (12 - d) * 4; A.vx -= ex / d * f; A.vy -= ey / d * f; B.vx += ex / d * f; B.vy += ey / d * f; } }
          for (const p of ps) {
            p.x += p.vx * h; p.y += p.vy * h;
            const i = Math.floor(p.x / c), r = Math.floor(p.y / c);
            if (!inP(k, i, r)) { p.x += (cx - p.x) * .08; p.y += (cy - p.y) * .08; p.vx *= .5; p.vy *= .5; }
            else trail[r * cols + i] = 1;
          }
          for (let q = 0; q < cells.length; q++) trail[cells[q]] *= .955;
        },
        draw(x) {
          for (const idx of cells) { const v = trail[idx]; if (v < .08) continue; x.fillStyle = v > .5 ? style(x, K.or + '|' + K.ink) : style(x, '#4A2A10|' + K.ink); x.fillRect((idx % cols) * c, ((idx / cols) | 0) * c, c, c); }
          x.fillStyle = K.or; for (const p of ps) { const i = Math.floor(p.x / c), r = Math.floor(p.y / c); if (inP(k, i, r)) x.fillRect(i * c, r * c, c, c); }
          x.fillStyle = K.pe; for (const p of ps) { const i = Math.floor(p.x / c), r = Math.floor(p.y / c); if (inP(k, i, r) && p.s < 2) x.fillRect(i * c, r * c, c, c); }
        }
      };
    }
    /* ---- ripple: waves through the field ---- */
    function Ripple(k) {
      let a = new Float32Array(pid.length), b = new Float32Array(pid.length), nextDrop = 0, lx = -1, ly = -1;
      const cells = []; for (let idx = 0; idx < pid.length; idx++) if (pid[idx] === k) cells.push(idx);
      const drop = (i, r, v) => { for (let dr = -1; dr <= 1; dr++) for (let di = -1; di <= 1; di++) if (inP(k, i + di, r + dr)) a[(r + dr) * cols + i + di] += v * (di || dr ? .5 : 1); };
      const at = (arr, idx, i, r) => inP(k, i, r) ? arr[idx] : 0;
      return {
        name: 'Ripple', spec: 'damping 0.975', bg: K.pk,
        step() {
          if (hot() && panelAtPx(ptr.x, ptr.y) === k) { const i = Math.floor(ptr.x / c), r = Math.floor(ptr.y / c); if (i !== lx || r !== ly) { drop(i, r, 2.6); lx = i; ly = r; } }
          if (t > nextDrop) { const idx = cells[(rnd() * cells.length) | 0]; drop(idx % cols, (idx / cols) | 0, 4); nextDrop = t + .5 + rnd() * .7; }
          for (const idx of cells) { const i = idx % cols, r = (idx / cols) | 0; b[idx] = ((at(a, idx - 1, i - 1, r) + at(a, idx + 1, i + 1, r) + at(a, idx - cols, i, r - 1) + at(a, idx + cols, i, r + 1)) / 2 - b[idx]) * .975; }
          const s = a; a = b; b = s;
        },
        draw(x) {
          for (const idx of cells) {
            const v = a[idx]; if (Math.abs(v) < .25) continue;
            x.fillStyle = v > 1.4 ? K.pk3 : v > .7 ? style(x, K.pk3 + '|' + K.pk2) : v > .25 ? K.pk2 : v < -1.4 ? K.pkd : v < -.7 ? style(x, K.pkd + '|' + K.pk) : style(x, K.pk + '|' + '#C744AE');
            x.fillRect((idx % cols) * c, ((idx / cols) | 0) * c, c, c);
          }
        }
      };
    }
    /* ---- snap: drag a tile anywhere; let go and it snaps to the 22px grid ---- */
    function Snap(k) {
      const slots = [];
      for (let r = 0; r + 1 < rows; r += 2) for (let i = 0; i + 1 < cols; i += 2) if (inP(k, i, r) && inP(k, i + 1, r) && inP(k, i, r + 1) && inP(k, i + 1, r + 1)) slots.push({ x: i * c, y: r * c });
      const PAL = [K.or, K.or, K.pe, K.or + '|' + K.pe, K.ink, K.pe + '|' + K.wh, K.or];
      const tiles = slots.map((s, q) => ({ slot: q, x: s.x, y: s.y, vx: 0, vy: 0, col: PAL[Math.floor(vn3(s.x * .02, s.y * .02, 4.4) * PAL.length * 1.3) % PAL.length] }));
      let drag = null, nextHop = 1;
      const bySlot = () => { const m = new Array(slots.length); tiles.forEach(tl => m[tl.slot] = tl); return m; };
      const swap = (tl, q) => { const m = bySlot(), other = m[q]; if (other && other !== tl) other.slot = tl.slot; tl.slot = q; };
      return {
        name: 'Snap', spec: 'grid 22px', bg: K.cr,
        down(x, y) { const tl = tiles.find(tl => x >= tl.x && x < tl.x + 2 * c && y >= tl.y && y < tl.y + 2 * c); if (tl) { drag = { tl, ox: x - tl.x, oy: y - tl.y }; return true; } return false; },
        move(x, y) { if (drag) { drag.tl.x = x - drag.ox; drag.tl.y = y - drag.oy; drag.tl.vx = drag.tl.vy = 0; } },
        up() { if (!drag) return; const tl = drag.tl; let best = tl.slot, bd = 1e9; slots.forEach((s, q) => { const d = (s.x - tl.x) ** 2 + (s.y - tl.y) ** 2; if (d < bd) { bd = d; best = q; } }); swap(tl, best); drag = null; },
        step(h) {
          if (t > nextHop && !drag) { const tl = tiles[(rnd() * tiles.length) | 0], s = slots[tl.slot]; const nb = slots.findIndex(o => Math.abs(o.x - s.x) + Math.abs(o.y - s.y) === 2 * c && rnd() < .5); if (nb >= 0) swap(tl, nb); nextHop = t + 1.4 + rnd(); }
          for (const tl of tiles) { if (drag && drag.tl === tl) continue; const s = slots[tl.slot]; tl.vx += ((s.x - tl.x) * 260 - tl.vx * 15) * h; tl.vy += ((s.y - tl.y) * 260 - tl.vy * 15) * h; tl.x += tl.vx * h; tl.y += tl.vy * h; }
        },
        draw(x) {
          x.fillStyle = 'rgba(20,20,20,.12)'; for (const s of slots) x.fillRect(s.x + c - 1, s.y + c - 1, 2, 2);
          const order = drag ? tiles.filter(tl => tl !== drag.tl).concat([drag.tl]) : tiles;
          for (const tl of order) {
            const lifted = drag && drag.tl === tl;
            if (lifted) { x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(Math.round(tl.x) + 4, Math.round(tl.y) + 8, 2 * c, 2 * c); }
            x.fillStyle = style(x, tl.col); x.fillRect(Math.round(tl.x) + 1, Math.round(tl.y) + 1 - (lifted ? 3 : 0), 2 * c - 2, 2 * c - 2);
          }
        },
        get dragging() { return !!drag; }
      };
    }
    const MAKERS = { gravity: Gravity, spring: Spring, magnet: Magnet, ripple: Ripple, snap: Snap };
    function ui() {
      hit = document.createElement('div'); hit.className = 'qband-hit'; document.body.append(hit);
      const loc = e => { ptr.x = e.clientX; ptr.y = e.clientY - y0; ptr.t = performance.now(); ptr.in = true; };
      hit.addEventListener('pointermove', e => { loc(e); const sp = P.find(p => p.down); if (sp && sp.dragging) sp.move(ptr.x, ptr.y); hit.style.cursor = (sp && sp.dragging) ? 'grabbing' : P[panelAtPx(ptr.x, ptr.y)] && P[panelAtPx(ptr.x, ptr.y)].down ? 'grab' : 'crosshair'; });
      hit.addEventListener('pointerleave', () => { ptr.in = false; });
      hit.addEventListener('pointerdown', e => { loc(e); const p = P[panelAtPx(ptr.x, ptr.y)]; if (p && p.down && p.down(ptr.x, ptr.y)) { hit.setPointerCapture(e.pointerId); e.preventDefault(); } });
      const up = () => P.forEach(p => p.up && p.up());
      hit.addEventListener('pointerup', up); hit.addEventListener('pointercancel', up);
      band = document.createElement('canvas');
    }
    function build(w, h) {
      W = w; H = h;
      const hi = document.querySelector('.hero-in'), it = document.getElementById('intro'), ib = hi && it ? hi.offsetTop + it.offsetTop + it.offsetHeight : H * .6;
      y0 = Math.ceil(clamp(ib + 52, H * .55, H * .9) / S) * S; bh = H - y0;
      cols = Math.ceil(W / c); rows = Math.ceil(bh / c);
      band.width = cols * c; band.height = rows * c;
      const narrow = W < 760, names = narrow ? ['gravity', 'spring', 'ripple'] : ['gravity', 'spring', 'magnet', 'ripple', 'snap'];
      const wts = narrow ? [1, 1, 1] : [1.08, 1, 1, 1, 1.02], tot = wts.reduce((a, b) => a + b, 0);
      let accw = 0; bx = names.map((_, k) => { const x0 = accw / tot * cols; accw += wts[k]; return x0; });
      pid = new Uint8Array(cols * rows);
      for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) { let p = 0; for (let k = 1; k < names.length; k++) if (i >= Math.round(bx[k] + slope * (r - rows / 2))) p = k; pid[r * cols + i] = p; }
      P = names.map((n, k) => MAKERS[n](k));
      hit.style.top = y0 + 'px';
    }
    function drawBand(x) {
      x.imageSmoothingEnabled = false;
      for (let k = 0; k < P.length; k++) { x.fillStyle = P[k].bg; for (let r = 0; r < rows; r++) { let a = -1; for (let i = 0; i <= cols; i++) { const on = i < cols && pid[r * cols + i] === k; if (on && a < 0) a = i; if (!on && a >= 0) { x.fillRect(a * c, r * c, (i - a) * c, c); a = -1; } } } }
      P.forEach(p => p.draw(x));
      /* spec labels, one per specimen */
      x.font = '500 12px Geist, system-ui, sans-serif'; x.textBaseline = 'middle';
      P.forEach((p, k) => {
        const r = 2, i0 = k === 0 ? 1 : Math.round(bx[k] + slope * (r - rows / 2)) + 1, lx = i0 * c + 6, ly = r * c;
        const t1 = p.name, t2 = W < 760 ? '' : p.spec, w1 = x.measureText(t1).width; x.font = '400 12px Geist, system-ui, sans-serif'; const w2 = x.measureText(t2).width;
        x.fillStyle = '#FFFFFF'; x.fillRect(lx, ly, w1 + w2 + (t2 ? 26 : 18), 24);
        x.fillStyle = '#141414'; x.font = '500 12px Geist, system-ui, sans-serif'; x.fillText(t1, lx + 9, ly + 12.5);
        x.fillStyle = '#7A7A80'; x.font = '400 12px Geist, system-ui, sans-serif'; x.fillText(t2, lx + 17 + w1, ly + 12.5);
      });
    }
    let img = null;
    function draw(sx, st) {
      if (!built) { ui(); built = true; }
      const now = performance.now() / 1000, dt = last ? Math.min(.05, now - last) : .016; last = now; t += dt;
      if (st.W !== W || st.H !== H) { build(st.W, st.H); blocks(st.W, st.H); }
      live = st.mode === 'live' && st.m < .005;
      document.documentElement.classList.toggle('q-live', live);
      const sky = document.getElementById('sky'); if (hit.style.transform !== sky.style.transform) hit.style.transform = sky.style.transform;
      if (st.mode === 'wait' || (st.mode === 'live' && st.m >= .32)) return;
      acc += dt; let n = 0; while (acc > 1 / 60 && n < 3) { P.forEach(p => p.step(1 / 60)); acc -= 1 / 60; n++; } if (n === 3) acc = 0;
      const bc = band.getContext('2d'); drawBand(bc);
      frameClip(sx, W, H);
      if (st.mode === 'live' && st.m > 0) {
        img = bc.getImageData(0, 0, band.width, band.height).data;
        const { bc: BCn, c: BC, st: BS } = BL, m = st.m, top0 = y0 / S;
        for (let bj = top0; bj < BL.br; bj++) for (let bi = 0; bi < BCn; bi++) {
          const b = bj * BCn + bi; if (m > BC[b]) continue;
          const lx = Math.min(band.width - 1, bi * S + 11), ly = Math.min(band.height - 1, (bj - top0) * S + 11), q = (ly * band.width + lx) * 4;
          let x = bi * S, y = bj * S;
          if (BS[b]) { const e = inOut(smooth(.02, BC[b], m)); x = Math.round((x + (st.cx - x) * e * .8) / S) * S; y = Math.round((y + (st.cy - y) * e * .8) / S) * S; }
          sx.fillStyle = `rgb(${img[q]},${img[q + 1]},${img[q + 2]})`; sx.fillRect(x, y, S, S);
        }
      } else {
        sx.imageSmoothingEnabled = false; sx.drawImage(band, 0, y0);
        if (st.mode === 'load') { const { bc: BCn, a: BA } = BL; for (let bj = y0 / S; bj < BL.br; bj++) for (let bi = 0; bi < BCn; bi++) if (st.L < BA[bj * BCn + bi]) sx.clearRect(bi * S, bj * S, S, S); }
        /* the specimen board: a pixel ruler along the band, and where you are on it */
        sx.fillStyle = 'rgba(20,20,20,.28)';
        for (let x = 0; x < W; x += c) { const big = (x / c) % 5 === 0; sx.fillRect(x, y0 - (big ? 9 : 5), 1, big ? 9 : 5); }
        sx.font = '400 12px Geist, system-ui, sans-serif'; sx.textBaseline = 'alphabetic'; sx.fillStyle = '#55555A';
        const pad = W < 760 ? 22 : Math.max(44, (W - 1264) / 2);
        sx.textAlign = 'left'; sx.fillText(W < 760 ? 'Five behaviours, live' : 'Behaviour specimens · live · play with them', pad, y0 - 18);
        sx.textAlign = 'right'; sx.fillText(ptr.in ? `x ${String(Math.round(ptr.x)).padStart(4, '0')}   y ${String(Math.round(ptr.y)).padStart(4, '0')}` : 'x ----   y ----', W - pad, y0 - 18);
        sx.textAlign = 'left';
      }
      sx.restore();
    }
    return { draw, enter() {}, leave() {} };
  })();

  /* =================== FLUX: one live fluid, seen through five pixel lenses =================== */
  FIELDS.flux = (() => {
    const RIB = !!window.FLUX_RIBBON, RN = 280, T = {};
    let cv, gl, ok = null, W = 0, H = 0, dpr = 1, y0 = 0, bh = 0, P = {}, quad, vel, dye, prs, div, crl, small, btex, bc = 0, br = 0, read = null, last = 0, t = 0, nextAmb = 0, burst = 0;
    const ptr = { x: -1, y: -1, px: -1, py: -1, moved: false };
    addEventListener('pointermove', e => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.moved = true; ptr.t = performance.now(); }, { passive: true });
    let hov = 0, hmLast = -1;
    const BRAND = [[1, 1, 1], [1, 1, 1], [1, 1, 1]];   /* soft sky: only cloud white */   /* Scrapbit sky: mostly cloud white, with butter, peach and a little orange */
    const VS = `#version 300 es
layout(location=0) in vec2 p; uniform vec2 uTx; out vec2 v, vL, vR, vT, vB;
void main(){ v = p * .5 + .5; vL = v - vec2(uTx.x, 0); vR = v + vec2(uTx.x, 0); vT = v + vec2(0, uTx.y); vB = v - vec2(0, uTx.y); gl_Position = vec4(p, 0, 1); }`;
    const H0 = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 v, vL, vR, vT, vB; out vec4 o;`;
    const FS = {
      splat: `${H0} uniform sampler2D uT; uniform vec3 uC; uniform vec2 uP; uniform float uR, uA;
void main(){ vec2 d = v - uP; d.x *= uA; o = vec4(texture(uT, v).xyz + exp(-dot(d, d) / uR) * uC, 1.); }`,
      advect: `${H0} uniform sampler2D uV, uS; uniform vec2 uVt; uniform float uDt, uDis;
void main(){ vec2 c = v - uDt * texture(uV, v).xy * uVt; o = texture(uS, c) / (1. + uDis * uDt); }`,
      div: `${H0} uniform sampler2D uV;
void main(){ float L = texture(uV, vL).x, R = texture(uV, vR).x, T = texture(uV, vT).y, B = texture(uV, vB).y; vec2 C = texture(uV, v).xy;
  if (vL.x < 0.) L = -C.x; if (vR.x > 1.) R = -C.x; if (vT.y > 1.) T = -C.y; if (vB.y < 0.) B = -C.y; o = vec4(.5 * (R - L + T - B), 0, 0, 1); }`,
      curl: `${H0} uniform sampler2D uV;
void main(){ o = vec4(.5 * (texture(uV, vR).y - texture(uV, vL).y - texture(uV, vT).x + texture(uV, vB).x), 0, 0, 1); }`,
      vort: `${H0} uniform sampler2D uV, uC; uniform float uCurl, uDt;
void main(){ float L = texture(uC, vL).x, R = texture(uC, vR).x, T = texture(uC, vT).x, B = texture(uC, vB).x, C = texture(uC, v).x;
  vec2 f = .5 * vec2(abs(T) - abs(B), abs(R) - abs(L)); f /= length(f) + 1e-4; f *= uCurl * C; f.y *= -1.;
  o = vec4(clamp(texture(uV, v).xy + f * uDt, -1000., 1000.), 0, 1); }`,
      prs: `${H0} uniform sampler2D uP, uD;
void main(){ o = vec4((texture(uP, vL).x + texture(uP, vR).x + texture(uP, vB).x + texture(uP, vT).x - texture(uD, v).x) * .25, 0, 0, 1); }`,
      grad: `${H0} uniform sampler2D uP, uV;
void main(){ o = vec4(texture(uV, v).xy - vec2(texture(uP, vR).x - texture(uP, vL).x, texture(uP, vT).x - texture(uP, vB).x), 0, 1); }`,
      clear: `${H0} uniform sampler2D uT; uniform float uS; void main(){ o = uS * texture(uT, v); }`,
      show: `${H0}
uniform sampler2D uDye, uB; uniform vec2 uRes; uniform float uDpr, uY0, uBH, uW, uM, uL, uLive, uBlock, uN, uSlope; uniform vec4 uSeam; uniform vec4 uTy0; uniform float uTy4; uniform vec2 uBlk;
/* Soft sky: a blue-to-white sky, and the fluid read as clouds. Dense dye is a soft white body;
   where it thins, the cloud breaks into a grid of square dots. */
const vec3 TOP = vec3(.616, .827, .945), MID = vec3(.75, .886, .961), LOW = vec3(.918, .957, .984), PAPER = vec3(.976, .984, .992), DOT = vec3(.77, .812, .871), WH = vec3(1.);
vec3 skyAt(float yn){ return yn < .55 ? mix(TOP, MID, yn / .55) : mix(MID, LOW, clamp((yn - .55) / .45, 0., 1.)); }
float dens(vec2 lp){
  vec3 d = texture(uDye, vec2(lp.x / uW, 1. - lp.y / uBH)).rgb;
  float I = clamp(max(d.r, max(d.g, d.b)), 0., 1.);
  float yb = clamp(lp.y / max(uBH, 1.), 0., 1.);
  return clamp(I * .95 + smoothstep(.74, 1., yb) * .9 - .06, 0., 1.);   /* the bank fills in toward the bottom, into the page */
}
vec4 styled(vec2 p){
  float Hc = uRes.y / uDpr;
  vec3 c = skyAt(clamp(p.y / Hc, 0., 1.));
  float ly = p.y - uY0;
  if (ly >= 0.) {
    vec2 lp = vec2(p.x, ly);
    float body = smoothstep(.5, .74, dens(lp));
    float ps = 8.; vec2 co = floor(lp / ps) * ps, cc = co + ps * .5;
    float Ic = dens(cc), s = clamp((Ic - .14) / .42, 0., 1.) * (ps - 2.5);
    vec2 q = abs(lp - cc);
    if (Ic > .16 && s > 1.4 && max(q.x, q.y) < s * .5) c = mix(c, DOT, .9);
    c = mix(c, WH, body);
    c = mix(c, PAPER, smoothstep(.86, 1., ly / max(uBH, 1.)));
  }
  return vec4(c, 1.);
}
void main(){
  vec2 pc;
  if (uBlock > .5) { vec2 b = floor(gl_FragCoord.xy); pc = vec2(b.x * 22. + 11., (uBlk.y - 1. - b.y) * 22. + 11.); o = styled(pc); return; }
  pc = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr;
  vec2 cs = uRes / uDpr; float gx = max(0., (cs.x - 1352.) * .5);
  vec2 blk = floor(pc / 22.); vec4 Bk = texelFetch(uB, ivec2(blk), 0);
  if (uLive > .5 && uM > 0.) { if (Bk.b > .5 || uM > Bk.g) { o = vec4(0); return; } pc = blk * 22. + 11.; }
  else if (uL < Bk.r) { o = vec4(0); return; }
  o = styled(pc);
}`,
    };
    function sh(t, s) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }
    function prog(fs, vs = VS) {
      const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name); }
      return { p, u };
    }
    function target(w, h, ifmt, fmt, type, filt) {
      const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filt);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, type, null);
      const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tx, 0);
      gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      return { tx, fb, w, h };
    }
    const dbl = (...a) => { let r = target(...a), w = target(...a); return { get read() { return r; }, get write() { return w; }, swap() { const s = r; r = w; w = s; }, w: r.w, h: r.h }; };
    function init() {
      cv = document.getElementById('sky3'); if (!cv) return false;
      gl = cv.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: false });
      if (!gl || !gl.getExtension('EXT_color_buffer_float')) return false;
      for (const k in FS) P[k] = prog(FS[k]);
      quad = gl.createVertexArray(); gl.bindVertexArray(quad);
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      btex = gl.createTexture();
      if (RIB) {
        const a = FS.show.indexOf('uniform sampler2D uDye'), b = FS.show.lastIndexOf('void main(){');
        P.rib = prog(`#version 300 es
precision highp float; precision highp sampler2D;
in vec3 vA; out vec4 o;
` + FS.show.slice(a, b) + `void main(){
  float f = vA.z; vec2 pb = vec2(clamp(vA.x, 0., 1.) * uW, uY0 + clamp(vA.y * .5 + .5, 0., .999) * uBH);
  vec3 c = styled(pb).rgb;
  if (f < 0.) c = mix(c, vec3(.42, .3, .94), .35) * .82;
  c *= .72 + .28 * abs(f);
  o = vec4(c, 1.);
}`, `#version 300 es
layout(location=0) in vec2 aP; layout(location=1) in vec3 aA; uniform vec2 uCss; out vec3 vA;
void main(){ vA = aA; gl_Position = vec4(aP.x / uCss.x * 2. - 1., 1. - aP.y / uCss.y * 2., 0, 1); }`);
        T.rib = gl.createVertexArray(); gl.bindVertexArray(T.rib); T.ribBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, T.ribBuf);
        gl.bufferData(gl.ARRAY_BUFFER, (RN + 1) * 2 * 5 * 4, gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 20, 8);
        gl.bindVertexArray(null);
      }
      return true;
    }
    function resize(w, h) {
      W = w; H = h; dpr = Math.min(2, devicePixelRatio || 1);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      const hi = document.querySelector('.hero-in'), it = document.getElementById('intro'), ib = hi && it ? hi.offsetTop + it.offsetTop + it.offsetHeight : H * .6;
      const bt = Math.ceil(clamp(ib + (W < 760 ? 120 : 96), H * .5, H * .84) / S) * S;
      document.documentElement.style.setProperty('--band-top', bt + 'px');
      y0 = 0; bh = H;   /* the sky is the whole screen: clouds and the cursor's currents reach every corner */
      const sw = W < 760 ? 128 : 224, sh2 = Math.max(24, Math.round(sw * bh / W)), dw = W < 760 ? 512 : 1024, dh = Math.max(64, Math.round(dw * bh / W));
      const HF = gl.HALF_FLOAT, L = gl.LINEAR;
      vel = dbl(sw, sh2, gl.RG16F, gl.RG, HF, L); dye = dbl(dw, dh, gl.RGBA16F, gl.RGBA, HF, L);
      prs = dbl(sw, sh2, gl.R16F, gl.RED, HF, gl.NEAREST); div = target(sw, sh2, gl.R16F, gl.RED, HF, gl.NEAREST); crl = target(sw, sh2, gl.R16F, gl.RED, HF, gl.NEAREST);
      const B = blocks(W, H); bc = B.bc; br = B.br;
      const d = new Uint8Array(bc * br * 4);
      for (let k = 0; k < B.a.length; k++) { d[k * 4] = Math.round(B.a[k] * 255); d[k * 4 + 1] = Math.round(B.c[k] * 255); d[k * 4 + 2] = B.st[k] * 255; d[k * 4 + 3] = 255; }
      gl.bindTexture(gl.TEXTURE_2D, btex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, bc, br, 0, gl.RGBA, gl.UNSIGNED_BYTE, d);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      small = target(bc, br, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.NEAREST); read = new Uint8Array(bc * br * 4);
      burst = 6;
    }
    function pass(pr, tgt, set) {
      gl.useProgram(pr.p); if (tgt) { gl.bindFramebuffer(gl.FRAMEBUFFER, tgt.fb); gl.viewport(0, 0, tgt.w, tgt.h); }
      set(pr.u); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    const tex = (u, name, unit, tx) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tx); gl.uniform1i(u[name], unit); };
    function splat(x, y, dx, dy, col) {
      const asp = W / bh;
      pass(P.splat, vel.write, u => { tex(u, 'uT', 0, vel.read.tx); gl.uniform3f(u.uC, dx, dy, 0); gl.uniform2f(u.uP, x, y); gl.uniform1f(u.uR, .02); gl.uniform1f(u.uA, asp); gl.uniform2f(u.uTx, 1 / vel.w, 1 / vel.h); }); vel.swap();
      pass(P.splat, dye.write, u => { tex(u, 'uT', 0, dye.read.tx); gl.uniform3f(u.uC, col[0], col[1], col[2]); gl.uniform2f(u.uP, x, y); gl.uniform1f(u.uR, .026); gl.uniform1f(u.uA, asp); gl.uniform2f(u.uTx, 1 / dye.w, 1 / dye.h); }); dye.swap();
    }
    /* new currents drift in softly from just outside the band's edges */
    function edgeSplat(k) {
      const r = Math.random(), side = r < .38 ? 0 : r < .76 ? 1 : 2, a = Math.random(), sp = 360 + Math.random() * 180;
      if (side === 0) splat(-.04, .15 + .7 * a, sp, (Math.random() - .5) * 220, nextCol(k));
      else if (side === 1) splat(1.04, .15 + .7 * a, -sp, (Math.random() - .5) * 220, nextCol(k));
      else splat(.08 + .84 * a, -.07, (Math.random() - .5) * 220, sp * .8, nextCol(k));
    }
    /* a river: two slow streams always entering from the left edge, meandering across */
    let rf = 0;
    function river(tt) {
      for (let k = 0; k < 2; k++) {
        const y = .42 + .24 * Math.sin(tt * .32 + k * 2.6), c = BRAND[(Math.floor(tt / 5 + k * 2.5)) % BRAND.length], a = .075;
        splat(-.03, y, 320 + 90 * Math.sin(tt * .6 + k), 70 * Math.sin(tt * .45 + k * 3), [c[0] * a, c[1] * a, c[2] * a]);
      }
    }
    let ci = 0;
    const nextCol = (k = .32) => { const c = BRAND[ci++ % BRAND.length]; return [c[0] * k, c[1] * k, c[2] * k]; };
    function step(dt) {
      const tv = [1 / vel.w, 1 / vel.h];
      pass(P.curl, crl, u => { tex(u, 'uV', 0, vel.read.tx); gl.uniform2fv(u.uTx, tv); });
      pass(P.vort, vel.write, u => { tex(u, 'uV', 0, vel.read.tx); tex(u, 'uC', 1, crl.tx); gl.uniform1f(u.uCurl, 12); gl.uniform1f(u.uDt, dt); gl.uniform2fv(u.uTx, tv); }); vel.swap();
      pass(P.div, div, u => { tex(u, 'uV', 0, vel.read.tx); gl.uniform2fv(u.uTx, tv); });
      pass(P.clear, prs.write, u => { tex(u, 'uT', 0, prs.read.tx); gl.uniform1f(u.uS, .8); gl.uniform2fv(u.uTx, tv); }); prs.swap();
      for (let i = 0; i < 18; i++) { pass(P.prs, prs.write, u => { tex(u, 'uP', 0, prs.read.tx); tex(u, 'uD', 1, div.tx); gl.uniform2fv(u.uTx, tv); }); prs.swap(); }
      pass(P.grad, vel.write, u => { tex(u, 'uP', 0, prs.read.tx); tex(u, 'uV', 1, vel.read.tx); gl.uniform2fv(u.uTx, tv); }); vel.swap();
      pass(P.advect, vel.write, u => { tex(u, 'uV', 0, vel.read.tx); tex(u, 'uS', 1, vel.read.tx); gl.uniform2fv(u.uVt, tv); gl.uniform1f(u.uDt, dt); gl.uniform1f(u.uDis, .55); gl.uniform2fv(u.uTx, tv); }); vel.swap();
      pass(P.advect, dye.write, u => { tex(u, 'uV', 0, vel.read.tx); tex(u, 'uS', 1, dye.read.tx); gl.uniform2fv(u.uVt, tv); gl.uniform1f(u.uDt, dt); gl.uniform1f(u.uDis, .5); gl.uniform2f(u.uTx, 1 / dye.w, 1 / dye.h); }); dye.swap();
    }
    function draw(sx, st) {
      if (ok === null) { try { ok = init(); } catch (e) { console.error(e); ok = false; } }
      if (!ok) return FIELDS.spec.draw(sx, st);
      if (st.W !== W || st.H !== H) resize(st.W, st.H);
      const now = performance.now() / 1000, rdt = last ? Math.min(.033, now - last) : .016; last = now; t += rdt; const dt = rdt * .62;   /* slowed: calm, not busy */
      const hm = st.mode === 'live' ? st.m : 0; if (Math.abs(hm - hmLast) > .001) { hmLast = hm; document.documentElement.style.setProperty('--hm', hm.toFixed(3)); document.documentElement.classList.toggle('hm-on', hm > .55); }
      const sky = document.getElementById('sky'); if (cv.style.transform !== sky.style.transform) cv.style.transform = sky.style.transform;
      const hide = !RIB && st.mode === 'live' && st.m >= .32;   /* drawn from the very first frame, already flowing */
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      if (hide) return;
      /* stirring: an opening burst, ambient currents, and the cursor */
      /* already alive on arrival: run the fluid ahead before the first frame is seen */
      if (burst > 0) { for (let i = 0; i < 260; i++) { if (i % 2 === 0) river(i * .016); if (i % 40 === 0) edgeSplat(.6); step(.016 * .62); } for (let i = 0; i < 0; i++) { const q = Math.random() * 6.283; splat(.08 + .84 * Math.random(), .15 + .7 * Math.random(), Math.cos(q) * 260, Math.sin(q) * 180, nextCol(.75)); } burst = 0; nextAmb = t + .8; t += 260 * .016; }
      if ((rf++ & 1) === 0) river(t);
      if (t > nextAmb) { edgeSplat(.6); nextAmb = t + 1.1 + Math.random() * .9; }
      if (ptr.moved && ptr.y > y0 && ptr.px >= 0) { const dx = ptr.x - ptr.px, dy = ptr.y - ptr.py; if (dx * dx + dy * dy > 1) splat(ptr.x / W, 1 - (ptr.y - y0) / bh, dx * 8, -dy * 8, nextCol(.3)); }
      ptr.px = ptr.x; ptr.py = ptr.y; ptr.moved = false;
      step(dt);
      const narrow = W < 760, types = narrow ? [2, 3, 0] : [2, 1, 3, 0], wts = narrow ? [1, 1, 1] : [1, 1, 1, 1];
      const tot = wts.reduce((a, b) => a + b, 0); let acc = 0; const seams = [];
      types.forEach((_, k) => { if (k) seams.push(acc / tot * W); acc += wts[k]; }); while (seams.length < 4) seams.push(1e6);
      const setShow = (u, block) => {
        tex(u, 'uDye', 0, dye.read.tx); tex(u, 'uB', 1, btex);
        gl.uniform2f(u.uRes, cv.width, cv.height); gl.uniform1f(u.uDpr, cv.width / W); gl.uniform1f(u.uY0, y0); gl.uniform1f(u.uBH, bh); gl.uniform1f(u.uW, W);
        gl.uniform1f(u.uM, st.m || 0); gl.uniform1f(u.uL, 1); gl.uniform1f(u.uLive, st.mode === 'live' ? 1 : 0);
        gl.uniform1f(u.uBlock, block); gl.uniform1f(u.uN, types.length); gl.uniform1f(u.uSlope, .3);
        gl.uniform4f(u.uSeam, seams[0], seams[1], seams[2], seams[3]); gl.uniform4f(u.uTy0, types[0], types[1] ?? 0, types[2] ?? 0, types[3] ?? 0); gl.uniform1f(u.uTy4, types[4] ?? 0);
        gl.uniform2f(u.uBlk, bc, br); gl.uniform2f(u.uTx, 0, 0);
      };
      if (RIB && st.mode === 'live' && st.m > 0) { setShowRef = setShow; ribbon(st.m); return; }
      const live = st.mode === 'live' && st.m > 0;
      if (live) { pass(P.show, small, u => setShow(u, 1)); gl.readPixels(0, 0, bc, br, gl.RGBA, gl.UNSIGNED_BYTE, read); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height);
      pass(P.show, null, u => setShow(u, 0));
      if (live) {
        const { c: BC, st: BS } = BL, m = st.m;
        frameClip(sx, W, H);
        for (let k = 0; k < BC.length; k++) {
          if (!BS[k] || m > BC[k]) continue;
          const bi = k % bc, bj = (k / bc) | 0; if (bj * S < y0) continue;
          const q = ((br - 1 - bj) * bc + bi) * 4; if (!read[q + 3]) continue;
          let x = bi * S, y = bj * S; const e = inOut(smooth(.02, BC[k], m)); x = Math.round((x + (st.cx - x) * e * .8) / S) * S; y = Math.round((y + (st.cy - y) * e * .8) / S) * S;
          sx.fillStyle = `rgb(${read[q]},${read[q + 1]},${read[q + 2]})`; sx.fillRect(x, y, S, S);
        }
        sx.restore();
      }
    }
    /* the ribbon: the band peels from its left end, narrows, twists and dives under the next section */
    let setShowRef = null;
    const crPt = (P, s) => { const n = P.length - 1, x = Math.min(n - 1e-6, Math.max(0, s * n)), i = Math.floor(x), t = x - i, p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(n, i + 2)];
      const c = (a, b, c2, d) => .5 * ((2 * b) + (-a + c2) * t + (2 * a - 5 * b + 4 * c2 - d) * t * t + (-a + 3 * b - 3 * c2 + d) * t * t * t); return [c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1])]; };
    function ribbon(m) {
      const narrow = W < 760;
      const CP = (narrow ? [[.3, 1.45], [.5, 1.08], [.86, .86], [.94, .62], [.8, .42], [1.35, .3]] : [[.34, 1.5], [.42, 1.12], [.6, .9], [.83, .8], [.95, .63], [1.25, .56]]).map(q => [q[0] * W, q[1] * H]);
      const pts = [], es = [];
      for (let i = 0; i <= RN; i++) {
        const sN = i / RN, a = .03 + .3 * sN, x = clamp((m - a) / .34, 0, 1), e = x * x * x * (x * (x * 6 - 15) + 10);
        const c = crPt(CP, sN); c[1] += Math.sin(t * .7 + sN * 8) * 7 * e;
        pts.push([sN * W + (c[0] - sN * W) * e, (y0 + bh / 2) + (c[1] - (y0 + bh / 2)) * e]); es.push(e);
      }
      const data = new Float32Array((RN + 1) * 10), hw1 = narrow ? 26 : 42;
      for (let i = 0; i <= RN; i++) {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(RN, i + 1)]; let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
        const nx = -ty, ny = tx, e = es[i], sN = i / RN;
        const tw = e * (sN * 3.4 * Math.PI + m * 5 + t * .22), cs = Math.cos(tw), f = 1 + (cs - 1) * e;
        const hw = bh / 2 + (hw1 * (.12 + .88 * Math.abs(cs)) - bh / 2) * e, p = pts[i];
        data.set([p[0] - nx * hw, p[1] - ny * hw, sN, -1, f, p[0] + nx * hw, p[1] + ny * hw, sN, 1, f], i * 10);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height);
      gl.useProgram(P.rib.p); setShowRef(P.rib.u, 0); gl.uniform2f(P.rib.u.uCss, W, H);
      gl.bindVertexArray(T.rib); gl.bindBuffer(gl.ARRAY_BUFFER, T.ribBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, (RN + 1) * 2);
    }
    return { draw, enter() {}, leave() {} };
  })();

  window.FIELDS = FIELDS;
  const q = new URLSearchParams(location.search).get('field');
  window.FIELD = FIELDS[q] || FIELDS[window.FIELD_DEFAULT || '3d'];
  window.setField = k => { if (!FIELDS[k]) return; if (window.FIELD) window.FIELD.leave(); window.FIELD = FIELDS[k]; window.FIELD.enter(); };
})();
