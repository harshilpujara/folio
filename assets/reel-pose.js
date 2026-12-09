/* =====================================================================
   reelPose: the one function the brainfarts ring hangs off.
   Pure. No DOM, no clock. Same input, same output.

   Angles are degrees. A slot's resting angle is slot * 360 / slots.
   0 is the far centre of the ring, ±180 the card nearest the camera.
   Two values drive everything:
     formation 0..1  the deal (all cards stacked at 0, swung out to their slot)
     expansion 0..1  the reveal (small ring seen from outside -> big ring, camera inside)
   ===================================================================== */
(function (root) {
  const SLOTS = 16;
  const SCENE_FROM = { radius: 460, tilt: -22, roll: -20, perspective: 1000, scale: .52 };
  const SCENE_TO = { radius: 1800, tilt: 0, roll: 0, perspective: 450, scale: 2.3 };
  const DEAL = .34;          /* each card's swing takes this share of the formation */
  const NEAR = 110;          /* a card closer than this to the camera plane is treated as behind it */
  const RAD = Math.PI / 180;

  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOutCubic = t => 1 - Math.pow(1 - clamp01(t), 3);
  const norm360 = a => ((a % 360) + 360) % 360;          /* 0 .. <360 */
  const norm180 = a => { const n = norm360(a); return n > 180 ? n - 360 : n; };  /* -180 .. 180 */

  /* cubic-bezier(x1, y1, x2, y2) as an easing function, solved by Newton then bisection */
  function bezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const X = t => ((ax * t + bx) * t + cx) * t, Y = t => ((ay * t + by) * t + cy) * t, dX = t => (3 * ax * t + 2 * bx) * t + cx;
    return x => {
      x = clamp01(x); let t = x;
      for (let i = 0; i < 8; i++) { const e = X(t) - x, d = dX(t); if (Math.abs(e) < 1e-6) return Y(t); if (Math.abs(d) < 1e-6) break; t -= e / d; }
      let lo = 0, hi = 1; t = x; for (let i = 0; i < 30; i++) { const v = X(t); if (Math.abs(v - x) < 1e-6) break; if (v < x) lo = t; else hi = t; t = (lo + hi) / 2; }
      return Y(t);
    };
  }
  const easeReveal = bezier(.5, 0, .15, 1);

  /* the camera between its two poses */
  function sceneAt(expansion, spin = 0) {
    const e = clamp01(expansion);
    const s = { spin, expansion: e };
    for (const k of Object.keys(SCENE_FROM)) s[k] = lerp(SCENE_FROM[k], SCENE_TO[k], e);
    return s;
  }

  /* where a card sits in the deal: cards are ordered by resting angle, so the deal travels around the ring */
  function dealProgress(angle, formation, slots = SLOTS) {
    const order = norm360(angle) / 360;                 /* 0 for the first card dealt, just under 1 for the last */
    const start = order * (1 - DEAL);
    return clamp01((formation - start) / DEAL);
  }

  /* angle: the card's resting angle. formation: 0..1. scene: from sceneAt(), with spin in degrees. */
  function reelPose(angle, formation, scene) {
    const t = dealProgress(angle, formation, scene.slots || SLOTS);
    const local = norm360(angle) * easeOutCubic(t);      /* swings out from the stack at 0 */
    const world = local + (scene.spin || 0);
    const r = scene.radius, a = world * RAD;
    const x = -Math.sin(a) * r, z = -Math.cos(a) * r;
    const depth = z * Math.cos((scene.tilt || 0) * RAD); /* towards the camera, after the tilt */
    return {
      x, y: 0, z,
      yaw: world,
      local,                                              /* the same angle without the ring's spin: what a card writes */
      scale: scene.scale,
      appear: clamp01(t * 3),                             /* fades in as it leaves the stack, so the stack never shows */
      behindCamera: depth > scene.perspective - NEAR,
    };
  }

  /* which reel a slot shows. The ring is a window onto one long strip of reels: slot k sits at strip
     position k (or k - slots on the right-hand half), and each time it passes ±180°, behind the camera,
     it jumps a whole ring along the strip. So the cards you can see are always consecutive reels. */
  function reelForSlot(slot, spin, slots, reels) {
    const kc = slot >= slots / 2 ? slot - slots : slot;          /* -slots/2 .. slots/2 - 1, centred on the far side */
    const lap = Math.floor((kc * 360 / slots + spin + 180) / 360);
    const w = kc - lap * slots;
    return ((w % reels) + reels) % reels;
  }

  /* the transform CSS builds from a card's local angle: rotateY(a) translateZ(-R). Used by the tests to prove it matches. */
  function cssPoint(localDeg, spinDeg, radius) {
    const a = (localDeg + spinDeg) * RAD;                 /* ring rotateY(spin) then card rotateY(local), both about Y */
    return { x: -radius * Math.sin(a), z: -radius * Math.cos(a) };
  }

  const api = { SLOTS, SCENE_FROM, SCENE_TO, DEAL, NEAR, reelPose, sceneAt, dealProgress, reelForSlot, cssPoint, easeOutCubic, easeReveal, bezier, norm180, norm360 };
  root.ReelPose = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
