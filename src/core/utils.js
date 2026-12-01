/**
 * utils.js — tiny math/timing helpers shared by core and sections.
 */

export const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));

export const lerp = (a, b, t) => a + (b - a) * t;

/**
 * Frame-rate independent smoothing ("exponential decay toward a target").
 *
 * The naive `x = lerp(x, target, 0.1)` converges twice as fast on a 120 Hz
 * screen as on a 60 Hz one, because it runs twice as often. Using
 * `1 - exp(-lambda * dt)` as the blend factor makes the motion depend on
 * elapsed *time* instead of on the number of frames.
 *
 * @param {number} a       current value
 * @param {number} b       target value
 * @param {number} lambda  responsiveness (higher = snappier; ~4–12 is typical)
 * @param {number} dt      seconds since the last frame
 */
export const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * dt));

/**
 * Give the main thread back to the browser so it can handle input and paint
 * (e.g. the preloader's progress bar) between chunks of heavy work.
 * `scheduler.yield()` is the modern API for exactly this; setTimeout(0) is the
 * fallback. We deliberately don't use requestAnimationFrame here: all
 * per-frame work belongs to the single loop in loop.js.
 */
export const yieldToMain = () =>
  globalThis.scheduler?.yield
    ? globalThis.scheduler.yield()
    : new Promise((resolve) => setTimeout(resolve, 0));

export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Deterministic PRNG (mulberry32). Procedural art uses a seeded generator so
 * the "random" mountains, stars and particles are identical on every load —
 * important when an image sequence must be consistent frame to frame.
 */
export function createRandom(seed = 1) {
  let a = seed >>> 0;
  const rand = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  rand.range = (min, max) => min + rand() * (max - min);
  rand.pick = (arr) => arr[Math.floor(rand() * arr.length)];
  return rand;
}
