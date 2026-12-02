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
 *   story    the Story intro media: face-off + lightning images, and the
 *            intro clip downloaded in full (MP4, 0.46 MB) into memory
 *
 * The hero's load-in timeline and the WebGL hand-over wait for whenRevealed(),
 * so they play AFTER the overlay lifts instead of underneath it.
 * Every step is required: the site is revealed (and scrolling unlocked) only
 * when the engine has built its pins AND the Story intro clip is fully
 * downloaded. HARD_MAX_MS is the failsafe for a step that never reports in.
 */

const HARD_MAX_MS = 45000; // failsafe: reveal even if something never reports in
const MIN_SHOW_MS = 700; // never just flash the overlay
const STORY_VIDEO_WAIT_MS = 4000; // decode of the in-memory clip (not its download)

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

const STORY_CLIP = { mp4: '/assets/story-intro.mp4', webm: '/assets/story-intro.webm' };

/**
 * Download the WHOLE intro clip into memory, so the cinematic never waits on
 * the network. MP4 first: it's the same clip at 0.46 MB vs 1.7 MB for the
 * WebM, which keeps the wait around 2 s on a normal connection.
 * Resolves an object URL, or null if neither file loads (the intro then runs
 * its flash + lightning + titles without the clip).
 */
async function downloadClip() {
  const probe = document.createElement('video');
  const order = probe.canPlayType('video/mp4') ? [STORY_CLIP.mp4, STORY_CLIP.webm] : [STORY_CLIP.webm, STORY_CLIP.mp4];
  for (const url of order) {
    try {
      const res = await fetch(url);
      const type = res.headers.get('content-type') || '';
      if (!res.ok || !type.startsWith('video/')) continue; // dev server answers 404s with HTML
      return URL.createObjectURL(await res.blob());
    } catch {
      /* try the next format */
    }
  }
  return null;
}

/**
 * Story intro media, all of it before the site is revealed: the face-off +
 * lightning images (decoded) and the intro clip, fully downloaded and handed
 * to its real <video>. Downloads start at once, in parallel with the engine;
 * the clip is attached once the engine has decided the motion intro runs.
 */
async function storyMedia() {
  const mobile = window.matchMedia('(max-width: 767px)').matches;
  const reduced =
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    new URLSearchParams(window.location.search).has('reduced');
  const face = mobile ? '/assets/story-faceoff-mobile.webp' : '/assets/story-faceoff.webp';
  const images = Promise.all([face, '/assets/lightning-clash.webp'].map(imgDecoded));
  // reduced motion never plays the intro: don't download the clip at all
  const clipUrl = reduced ? Promise.resolve(null) : downloadClip();

  // (this runs before React has rendered: query the DOM only after the boot)
  await tasks.get('engine').promise;
  const root = document.querySelector('[data-section="story"]');
  const video = root?.querySelector('[data-story-video]');
  const motion = root?.classList.contains('is-motion');
  const url = await clipUrl;

  if (!motion || !video?.isConnected || video.dataset.loaded) {
    if (url) URL.revokeObjectURL(url); // no intro to play
    return images;
  }
  // Same `data-loaded` flag sections/story uses, so it won't fetch the clip
  // again. Without a URL (both files failed) the flag stays unset and the
  // story section falls back to its own loading.
  if (!url) return images;
  video.dataset.loaded = '1';
  for (const s of video.querySelectorAll('source')) s.remove();
  video.src = url;
  video.load();
  const decoded = new Promise((resolve) => {
    if (video.readyState >= 4) return resolve();
    const done = () => (clearTimeout(timer), resolve());
    const timer = setTimeout(done, STORY_VIDEO_WAIT_MS); // in memory: this is quick
    video.addEventListener('canplaythrough', done, { once: true });
    video.addEventListener('error', done, { once: true });
  });
  await Promise.all([images, decoded]);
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

  // Everything above is required: the engine (revealing before the pins exist
  // lets the visitor scroll ahead and get thrown back) and the Story intro
  // media (so the cinematic plays fully loaded). Only a hard failsafe remains.
  setTimeout(reveal, HARD_MAX_MS);
}
