/**
 * config.js — global flags and constants (ported from Vesperhold).
 *
 * Everything here is read-only after page load. Modules import what they need
 * instead of reaching into `window`, which keeps dependencies explicit.
 */

const params = new URLSearchParams(window.location.search);

/**
 * `?debug` in the URL turns on ScrollTrigger markers, the FPS meter and the
 * lil-gui tuning folders (see core/debug.js).
 */
export const DEBUG = params.has('debug');

/**
 * Reduced-motion media queries, as strings for `gsap.matchMedia()`, so a
 * section's setup re-runs (and reverts cleanly) when the OS setting changes.
 * `?reduced` forces the static layout without touching OS settings.
 */
const FORCE_REDUCED = params.has('reduced');

export const MQ = {
  motion: FORCE_REDUCED ? 'not all' : '(prefers-reduced-motion: no-preference)',
  reduced: FORCE_REDUCED ? 'all' : '(prefers-reduced-motion: reduce)',
  /** Same breakpoint as the phone layout in index.css. */
  mobile: '(max-width: 767px)',
};

/** One-time snapshot, for code that is not re-run by gsap.matchMedia(). */
export const isReducedMotion = () => window.matchMedia(MQ.reduced).matches;
export const isMobile = () => window.matchMedia(MQ.mobile).matches;

/**
 * Device-pixel-ratio cap for the WebGL canvas. Fragment cost scales with
 * pixel count; phones get the lower cap. Read on every resize, so rotating
 * or resizing across the breakpoint picks the right one.
 */
export const DPR_CAP_DESKTOP = 1.75;
export const DPR_CAP_MOBILE = 1.5;
export const dprCap = () => (isMobile() ? DPR_CAP_MOBILE : DPR_CAP_DESKTOP);
