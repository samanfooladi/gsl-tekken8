/**
 * scrollRef.js — a dependency-free handle on the live scroll engine.
 *
 * scroll.js (Lenis) is loaded lazily after first paint. Components that only
 * need to pause/resume it (e.g. the phone Fighters transition) import this
 * instead, so Lenis stays out of the main bundle. Before the engine exists,
 * or after it is destroyed, getScroll() returns null and callers skip it.
 */
let current = null;

export const setScroll = (scroll) => {
  current = scroll;
};
export const getScroll = () => current;
