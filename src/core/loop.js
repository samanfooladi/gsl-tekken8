/**
 * loop.js — the ONE render loop.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * WHY a single loop?
 * ─────────────────────────────────────────────────────────────────────────────
 * GSAP, Lenis and Three.js each *can* run their own requestAnimationFrame
 * loop. If they all do, you get three callbacks per frame running in an order
 * you don't control:
 *
 *   rAF #1 (Three)  renders the scene using LAST frame's scroll position
 *   rAF #2 (Lenis)  advances the scroll position
 *   rAF #3 (GSAP)   updates tweens that depend on that scroll position
 *
 * The WebGL canvas is then always one frame behind the DOM, which shows up as
 * planes "swimming" against the HTML they're supposed to be glued to.
 *
 * So we let exactly one clock exist — `gsap.ticker` (itself a single rAF) — and
 * attach ONE listener to it that calls every subscriber in an explicit order:
 *
 *   ┌───────────────────────── one gsap.ticker frame ─────────────────────────┐
 *   │ GSAP root timeline renders tweens      (GSAP adds this listener first)  │
 *   │ └─ our tick():                                                          │
 *   │    SCROLL  lenis.raf()  → 'scroll' event → ScrollTrigger.update()       │
 *   │    INPUT   pointer smoothing                                            │
 *   │    UPDATE  per-section logic (uniform damping, particles, …)            │
 *   │    SYNC    read DOM rects → move WebGL planes to match                  │
 *   │    RENDER  renderer.render(scene, camera)                               │
 *   │    DEBUG   FPS meter (measures everything above)                        │
 *   └─────────────────────────────────────────────────────────────────────────┘
 *
 * Because RENDER always runs after SCROLL and SYNC in the same frame, the
 * canvas and the DOM can never disagree about where things are.
 *
 * Modules never call requestAnimationFrame themselves; they call
 * `onTick(fn, PRIORITY.X)` and keep the returned unsubscribe function for
 * their destroy().
 */
import { gsap } from 'gsap';

/** Lower numbers run first. Gaps leave room for new phases. */
export const PRIORITY = {
  SCROLL: 0,
  INPUT: 10,
  UPDATE: 20,
  SYNC: 30,
  RENDER: 40,
  DEBUG: 50,
};

/**
 * Upper bound for `dt` in seconds. When a tab regains focus after being in the
 * background, the first delta can be many seconds long; damping/physics code
 * would then "teleport". Clamping to ~1/15 s keeps everything stable.
 */
const MAX_DT = 1 / 15;

/** @type {{ fn: (time:number, dt:number, frame:number) => void, priority:number }[]} */
const subscribers = [];
let running = false;

/**
 * Subscribe to the loop.
 * @param {(time:number, dt:number, frame:number) => void} fn
 *        time = seconds since start, dt = clamped seconds since last frame.
 * @param {number} priority  one of PRIORITY.*
 * @returns {() => void}     call to unsubscribe (do this in destroy()).
 */
export function onTick(fn, priority = PRIORITY.UPDATE) {
  const sub = { fn, priority };
  // Insert after every subscriber with priority <= ours. This keeps the list
  // sorted and "first come, first served" within the same priority.
  let index = subscribers.findIndex((s) => s.priority > priority);
  if (index === -1) index = subscribers.length;
  subscribers.splice(index, 0, sub);

  return () => {
    const i = subscribers.indexOf(sub);
    if (i !== -1) subscribers.splice(i, 1);
  };
}

/**
 * The single gsap.ticker listener.
 * gsap.ticker passes (time in s, deltaTime in ms, frame number).
 */
function tick(time, deltaMs, frame) {
  const dt = Math.min(deltaMs / 1000, MAX_DT);
  // Iterate over a snapshot: a subscriber may unsubscribe itself (or another)
  // during this frame, and mutating an array while looping over it skips items.
  const snapshot = subscribers.slice();
  for (let i = 0; i < snapshot.length; i++) snapshot[i].fn(time, dt, frame);
}

export function startLoop() {
  if (running) return;
  running = true;

  /**
   * lagSmoothing(0): by default, if a frame takes > 500 ms GSAP pretends only
   * ~33 ms passed, so tweens don't jump. Lenis, however, measures real time.
   * If the two clocks disagree, smooth scroll and scroll-linked tweens drift.
   * Turning lag smoothing off keeps one honest timeline for everyone
   * (this is also what the Lenis docs recommend).
   */
  gsap.ticker.lagSmoothing(0);
  gsap.ticker.add(tick);
}

export function stopLoop() {
  if (!running) return;
  running = false;
  gsap.ticker.remove(tick);
}
