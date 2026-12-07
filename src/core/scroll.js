/**
 * scroll.js — Lenis smooth scrolling, wired into ScrollTrigger and the loop.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * How Lenis and ScrollTrigger talk to each other
 * ─────────────────────────────────────────────────────────────────────────────
 * Lenis does NOT fake scrolling with CSS transforms. It intercepts wheel input,
 * eases toward the target position, and then calls the browser's native
 * `window.scrollTo()` every frame. The page's real scroll position therefore
 * always equals what you see on screen.
 *
 * That's why we don't need `ScrollTrigger.scrollerProxy()`. scrollerProxy is
 * for libraries that DO fake scrolling (e.g. Locomotive Scroll v4 translating a
 * wrapper div): ScrollTrigger would read `window.scrollY === 0` forever, so you
 * must teach it where the "virtual" scroll position lives. With Lenis,
 * ScrollTrigger already reads the right number; it only needs to be told WHEN
 * to re-read it, which is what this line does:
 *
 *     lenis.on('scroll', ScrollTrigger.update)
 *
 * The sequence each frame is therefore:
 *
 *   loop tick (PRIORITY.SCROLL)
 *     └─ lenis.raf(ms)                  ease toward target, window.scrollTo()
 *          └─ 'scroll' event (sync)
 *               └─ ScrollTrigger.update()  recompute every trigger's progress,
 *                                          scrub timelines, toggle pins
 *
 * Everything later in the same frame (DOM sync, WebGL render) sees the final,
 * consistent scroll position.
 */
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { onTick, PRIORITY } from './loop.js';
import { MQ } from '../config.js';
import { setScroll } from './scrollRef.js';

gsap.registerPlugin(ScrollTrigger);

/**
 * @returns {{
 *   lenis: Lenis,
 *   readonly y: number,          current scroll position in px (window.scrollY)
 *   readonly velocity: number,   px per second, frame-rate independent, signed
 *   start(): void, stop(): void,
 *   scrollTo(target: number|string|HTMLElement, opts?: object): void,
 *   destroy(): void,
 * }}
 */
export function createScroll() {
  /**
   * Browsers restore the previous scroll position on reload. Our preloader and
   * hero intro assume we start at the top, and ScrollTrigger calculates
   * start/end positions at load; restoring mid-page before those exist causes
   * pins to snap into place with a visible jump. So: always start at the top.
   */
  // TEKKEN: scroll.js is created lazily, AFTER first paint, so the visitor
  // may already have scrolled a little. `scrollRestoration = 'manual'` is set
  // in main.jsx (before anything paints) instead of jumping to the top here.

  const lenis = new Lenis({
    // lerp: fraction of the remaining distance covered per 60fps frame.
    // 0.1 feels "weighty" without being sluggish. Lenis normalizes this for
    // high-refresh displays internally.
    lerp: 0.1,
    smoothWheel: true,
    // Touch devices already have native momentum scrolling that users trust;
    // re-smoothing it tends to feel laggy, so we leave touch native.
    syncTouch: false,
    // Let Lenis animate in-page anchor links (#story, #chapters, …).
    anchors: true,
    // Lenis makes programmatic scrollTo() calls instant under the OS
    // "reduce motion" setting. Wheel smoothing is handled below.
    respectReducedMotion: true,
    // CRUCIAL: don't let Lenis start its own requestAnimationFrame loop.
    // The single loop in loop.js drives it (see onTick below).
    autoRaf: false,
  });

  /**
   * Reduced motion → lerp 1 (scroll tracks the wheel 1:1, no easing).
   * Lenis reads `options.lerp` on every wheel event, so flipping it live is
   * enough; no need to destroy and recreate the instance. Using MQ.reduced
   * (not the raw media query) makes the `?reduced` URL override work too.
   */
  const reducedMq = window.matchMedia(MQ.reduced);
  const applyMotionPreference = () => {
    lenis.options.lerp = reducedMq.matches ? 1 : 0.1;
  };
  applyMotionPreference();
  reducedMq.addEventListener('change', applyMotionPreference);

  // 1) Tell ScrollTrigger to re-read the scroll position whenever Lenis moves it.
  lenis.on('scroll', ScrollTrigger.update);

  // 2) When ScrollTrigger refreshes (after a resize, or after pins add spacer
  //    elements), the document height changes. Lenis observes size changes
  //    on its own, but syncing explicitly avoids a frame where Lenis still
  //    clamps scrolling to the old, shorter limit.
  const onRefresh = () => lenis.resize();
  ScrollTrigger.addEventListener('refresh', onRefresh);

  // 3) Frame-rate-independent velocity (px/s), measured in the loop.
  //    Lenis exposes `lenis.velocity`, but that is px *per frame*, so on a
  //    120 Hz monitor it's half the value of a 60 Hz one. Shader effects keyed
  //    to velocity would then look different per monitor. Dividing the
  //    per-frame delta by dt fixes that.
  const state = { y: window.scrollY, velocity: 0 };

  const offTick = onTick((time, dt) => {
    // gsap.ticker time is in seconds; Lenis expects milliseconds.
    lenis.raf(time * 1000);

    // Read window.scrollY (not lenis.scroll): it's the value the browser
    // actually used for layout, so it matches getBoundingClientRect() exactly.
    const y = window.scrollY;
    state.velocity = dt > 0 ? (y - state.y) / dt : 0;
    state.y = y;
  }, PRIORITY.SCROLL);

  const api = {
    lenis,
    get y() {
      return state.y;
    },
    get velocity() {
      return state.velocity;
    },
    /**
     * Freeze user scrolling (used while the preloader is up). Lenis adds the
     * `lenis-stopped` class to <html>, and lenis.css turns that into
     * `overflow: clip`, which also blocks keyboard and scrollbar scrolling.
     */
    stop() {
      lenis.stop();
    },
    start() {
      lenis.start();
    },
    scrollTo(target, opts) {
      lenis.scrollTo(target, opts);
    },
    destroy() {
      offTick();
      ScrollTrigger.removeEventListener('refresh', onRefresh);
      reducedMq.removeEventListener('change', applyMotionPreference);
      lenis.destroy();
      setScroll(null);
    },
  };
  setScroll(api);
  return api;
}
