/**
 * loader.js — the loading screen.
 *
 * The overlay itself (#loader) lives in index.html with inline styles, so it
 * paints on the very first frame, before React or any CSS bundle arrives.
 * This module only tracks what the first screens need and lifts it once all
 * of it is ready:
 *
 *   fonts    the display + UI faces (no text reflow after reveal)
 *   keyart   the hero <img> (decoded)
 *   engine   Lenis + the WebGL burn: textures uploaded, shaders compiled
 *            (resolved by Hero.jsx when boot() returns, or fails)
 *   story    the Story intro media: face-off + lightning images, intro clip
 *
 * The hero's load-in timeline and the WebGL hand-over wait for whenRevealed(),
 * so they play AFTER the overlay lifts instead of underneath it.
 * After MAX_WAIT_MS the optional steps are skipped, but scrolling is never
 * unlocked before the engine is ready (pins built); HARD_MAX_MS is the
 * failsafe for an engine that never reports in.
 */

const MAX_WAIT_MS = 12000; // stop waiting for the NON-essential steps (story media) after this
const HARD_MAX_MS = 45000; // failsafe: reveal even if the engine never reports in
const MIN_SHOW_MS = 700; // never just flash the overlay
const STORY_VIDEO_WAIT_MS = 6000;

const t0 = performance.now();
const tasks = new Map(); // name → { done, resolve }
let revealed = false; // finishing: the bar runs to 100
let lifted = false; // the overlay is lifting: the site plays
let resolveRevealed;
const revealedPromise = new Promise((r) => (resolveRevealed = r));

let shown = 0; // displayed progress (eased toward the real one)
let raf = 0;

function task(name) {
  const t = { done: false };
  t.promise = new Promise((r) => (t.resolve = r));
  tasks.set(name, t);
  return t;
}

/** Mark a tracked step as finished (idempotent; unknown names are ignored). */
export function complete(name) {
  const t = tasks.get(name);
  if (!t || t.done) return;
  t.done = true;
  t.resolve();
  if ([...tasks.values()].every((x) => x.done)) finish();
}

const progress = () => [...tasks.values()].filter((t) => t.done).length / (tasks.size || 1);

export const isRevealed = () => lifted;
export const whenRevealed = () => revealedPromise;

function render() {
  const el = document.getElementById('loader');
  if (!el) return;
  const target = revealed ? 1 : progress();
  // a slow creep while waiting, so a long step never looks frozen
  const creep = revealed ? 0 : Math.min(0.08, (performance.now() - t0) / 60000);
  const goal = Math.min(1, target + creep * (1 - target));
  shown += (goal - shown) * (revealed ? 0.25 : 0.12);
  if (goal - shown < 0.002) shown = goal;
  el.style.setProperty('--p', shown.toFixed(4));
  const pct = el.querySelector('[data-loader-pct]');
  if (pct) pct.textContent = String(Math.round(shown * 100)).padStart(2, '0');
  raf = requestAnimationFrame(render);
}

function finish() {
  if (revealed) return;
  const wait = Math.max(0, MIN_SHOW_MS - (performance.now() - t0));
  setTimeout(reveal, wait);
}

function lift() {
  lifted = true;
  document.documentElement.classList.remove('is-loading');
  resolveRevealed(); // hero intro plays while the overlay lifts
}

function reveal() {
  if (revealed) return;
  revealed = true;
  const el = document.getElementById('loader');
  if (!el) {
    cancelAnimationFrame(raf);
    lift();
    return;
  }
  // let the bar visibly reach 100 before lifting
  setTimeout(() => {
    el.classList.add('is-done');
    el.setAttribute('aria-busy', 'false');
    lift();
    setTimeout(() => {
      cancelAnimationFrame(raf);
      el.remove();
    }, 900);
  }, 380);
}

const imgDecoded = (src) =>
  new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(resolve);
    img.onerror = resolve;
    img.src = src;
  });

/**
 * Story intro media: the face-off + lightning images (into the HTTP cache)
 * and the intro clip on its real <video>. Waits for the engine first, since
 * sections/story decides there whether the motion intro runs at all.
 */
async function storyMedia() {
  const mobile = window.matchMedia('(max-width: 767px)').matches;
  const face = mobile ? '/assets/story-faceoff-mobile.webp' : '/assets/story-faceoff.webp';
  const images = Promise.all([face, '/assets/lightning-clash.webp'].map(imgDecoded));

  // (this runs before React has rendered: query the DOM only after the boot)
  await tasks.get('engine').promise;
  const root = document.querySelector('[data-section="story"]');
  if (!root) return images;
  const video = root.querySelector('[data-story-video]');
  // Only the motion intro plays the clip. Attach its sources the same way
  // sections/story does (same `data-loaded` flag, so it won't load it twice).
  const motion = root.classList.contains('is-motion');
  if (motion && video?.isConnected && !video.dataset.loaded) {
    video.dataset.loaded = '1';
    for (const s of video.querySelectorAll('source[data-src]')) s.src = s.dataset.src;
    video.load();
  }
  const clip =
    motion && video?.isConnected && video.dataset.loaded
      ? new Promise((resolve) => {
          if (video.readyState >= 4) return resolve();
          const done = () => (clearTimeout(timer), resolve());
          const timer = setTimeout(done, STORY_VIDEO_WAIT_MS);
          video.addEventListener('canplaythrough', done, { once: true });
          video.addEventListener('error', done, { once: true, capture: true });
        })
      : null;
  await Promise.all([images, clip]);
}

/** Call once, as early as possible (main.jsx). */
export function startLoader() {
  if (!document.getElementById('loader')) {
    revealed = true;
    lift();
    return;
  }
  ['fonts', 'keyart', 'engine', 'story'].forEach(task);
  raf = requestAnimationFrame(render);

  Promise.all([
    document.fonts.load('400 100px "Front Lines"'),
    document.fonts.load('600 20px "Barlow Condensed"'),
    document.fonts.load('400 16px "Barlow"'),
  ])
    .catch(() => {})
    .then(() => complete('fonts'));
  imgDecoded('/assets/keyart.jpg').then(() => complete('keyart'));
  storyMedia()
    .catch(() => {})
    .then(() => complete('story'));

  // At the cap, give up on the slow-but-optional steps — but NOT on the engine:
  // revealing before Lenis + the pins exist lets the visitor scroll natively,
  // and when the pins then build, their spacing throws them back up the page.
  setTimeout(() => tasks.get('engine').promise.then(reveal), MAX_WAIT_MS);
  setTimeout(reveal, HARD_MAX_MS);
}
