/**
 * sections/story — "Father vs son".
 *
 * PART A: a one-shot, TIME-BASED cinematic (not scroll-scrubbed). It plays
 * once per page load, the first time the section arrives, with scrolling
 * locked (≤ 4.5 s):
 *
 *   align → video (3 s) ─ended─► CLASH ─────────────────────────► FACE-OFF ───► unlock
 *                                flash at the fists                 story-faceoff.webp,
 *                                lightning-clash.webp wipes out       slow zoom 1 → 1.06 (6 s)
 *                                ← left half · right half →          title pops (top),
 *                                flicker + 150 ms shake, fade        plates snap (bottom)
 *                                video fades + removed
 *
 * One GSAP timeline holds all of it; it pauses after starting the video and
 * resumes on the video's `ended` event. "Skip ▸" jumps to the final state.
 *
 * CHAPTERS: the "Story" / "StoryMobile" artboards (chapters.js): an opening
 * chapter, two alternating chapters joined by a spine, a closing row, over one
 * sticky background. Enter motion plays once; the spine is scrubbed.
 *
 * Run-once rules: a module-level flag (not storage). After the intro has
 * played or been skipped it never plays again until a refresh; scrolling back
 * shows the final state. Loading the page already past the section skips it.
 * Reduced motion: no intro, no animations, no autoplay — the chapters directly.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MQ } from '../../config.js';
import { debugFolder } from '../../core/debug.js';
import { isRevealed } from '../../lib/loader.js';
import { animateChapters, setupCovers } from './chapters.js';

/** Where the fists meet, in VIDEO space (0‥1 of the 480×270 frame). */
export const CLASH = { x: 0.48, y: 0.5 };
/** The bright core of lightning-clash.webp (0‥1 of the 1672×941 image). */
export const LIGHTNING_CORE = { x: 0.51, y: 0.53 };
const LIGHTNING_ASPECT = 1672 / 941;

/** Seconds, after the clash (tunable in ?debug). */
export const TIMING_DEFAULTS = {
  wipe: 0.35, // both halves reach their edge
  videoFade: 0.2, // clip fades out behind the flash
  boltFadeAt: 0.45, // lightning starts fading…
  boltFade: 0.4, // …over this long
  faceIn: 0.35, // face-off art comes in at
  title: 0.45, // FATHER drops in, SON rises (title layout A)
  vs: 0.63, // VS slams in with a white flash
  plates: 0.8, // name plates snap in from the bottom corners (ends ≈ 1.0 s)
};
export const FX_DEFAULTS = {
  flashPeak: 1,
  flashScale: 1.1,
  shakePx: 9, // screen shake amplitude
  shakeMs: 150,
  flicker: 2.2, // brightness peak of the flicker
  zoom: 1.06, // face-off slow zoom target…
  zoomSeconds: 6, // …over this long
};

/** Scrolling is never locked longer than this (the animation may finish after). */
const MAX_LOCK_MS = 4500;
/** If the whole intro is somehow stuck, jump to the final state after this. */
const HARD_STOP_MS = 8000;
/** Give up waiting for the clip to buffer after this and run without it. */
const VIDEO_WAIT_MS = 900;

/** Module-level: once per page load. */
let played = false;
let mm = null;
let loader = null;

/** Attach the lazy sources: clip (webm first, mp4 second) + the two images. */
function loadMedia(root, video) {
  // <source> before <img>: the browser picks the candidate when the img's src is set
  for (const source of root.querySelectorAll('picture source[data-srcset]')) {
    if (!source.srcset) source.srcset = source.dataset.srcset;
  }
  for (const img of root.querySelectorAll('img[data-src]')) {
    if (!img.src) img.src = img.dataset.src;
  }
  if (!video || video.dataset.loaded) return;
  video.dataset.loaded = '1';
  for (const source of video.querySelectorAll('source[data-src]')) source.src = source.dataset.src;
  video.load();
}

/** Remove the clip from the DOM and release its decoder/buffers. */
function releaseVideo(video) {
  if (!video?.isConnected) return;
  video.pause();
  for (const source of video.querySelectorAll('source')) source.remove();
  // the loading screen hands over the clip as an in-memory blob: free it
  if (video.src.startsWith('blob:')) URL.revokeObjectURL(video.src);
  video.removeAttribute('src');
  video.load();
  video.remove();
}

/** Clip point (video space) → px inside the element, through object-fit: cover. */
function coverPoint(el, vw, vh, p) {
  const w = el.clientWidth || 1;
  const h = el.clientHeight || 1;
  const s = Math.max(w / vw, h / vh);
  const dw = vw * s;
  const dh = vh * s;
  return { x: (w - dw) / 2 + p.x * dw, y: (h - dh) / 2 + p.y * dh, w, h };
}

/** Resolve true once the clip can play, false on error/timeout. */
function videoReady(video, ms) {
  if (!video?.isConnected) return Promise.resolve(false);
  if (video.readyState >= 3) return Promise.resolve(true);
  return new Promise((resolve) => {
    const done = (ok) => {
      clearTimeout(timer);
      video.removeEventListener('canplay', onOk);
      video.removeEventListener('error', onErr, true);
      resolve(ok);
    };
    const onOk = () => done(true);
    const onErr = () => done(false);
    const timer = setTimeout(() => done(false), ms);
    video.addEventListener('canplay', onOk);
    video.addEventListener('error', onErr, true); // <source> errors don't bubble
  });
}

/** Wait for an <img> to be decoded (or give up quietly). */
const imgReady = (img) => (img?.decode ? img.decode().catch(() => {}) : Promise.resolve());

export function init({ scroll }) {
  const root = document.querySelector('[data-section="story"]');
  if (!root) return;
  const intro = root.querySelector('[data-story-intro]');
  const stage = root.querySelector('[data-story-stage]');
  const video = root.querySelector('[data-story-video]');
  const flash = root.querySelector('[data-story-flash]');
  const face = root.querySelector('[data-story-face]');
  const faceImg = root.querySelector('[data-story-face-img]');
  const clashBox = root.querySelector('[data-story-clash]');
  const boltL = root.querySelector('[data-story-bolt="left"]');
  const boltR = root.querySelector('[data-story-bolt="right"]');
  const title = root.querySelector('[data-story-title]');
  const plates = root.querySelectorAll('[data-story-plate]');
  const word = (name) => root.querySelector(`[data-story-word="${name}"]`);
  const kicker = word('kicker');
  const father = word('father');
  const vsWord = word('vs');
  const son = word('son');
  const vsPop = root.querySelector('[data-story-vs-pop]');
  const skipBtn = root.querySelector('[data-story-skip]');

  // Start fetching one screen before the section arrives.
  loader = ScrollTrigger.create({
    trigger: root,
    start: 'top bottom+=100%',
    once: true,
    // While the loading screen is up it downloads the clip itself (in full,
    // into memory) and hands it to the <video>; attaching the streaming
    // sources here would beat it to it. (This trigger can fire during boot,
    // before the burn pin exists and the section still measures near the top.)
    // If that download fails, start() below attaches the files as usual.
    onEnter: () => !played && isRevealed() && loadMedia(root, video),
  });

  mm = gsap.matchMedia();

  // ── Motion ────────────────────────────────────────────────────────────────
  mm.add({ motion: MQ.motion }, (context) => {
    if (!context.conditions.motion) return;
    root.classList.add('is-motion');
    // Where the page was when this was set up: if that's already past the
    // intro (a restored/deep-linked scroll position), skip it.
    const initialY = window.scrollY;

    const timing = { ...TIMING_DEFAULTS };
    const fx = { ...FX_DEFAULTS };
    const clash = { ...CLASH };
    const core = { ...LIGHTNING_CORE };

    // Map the clash point onto the screen (object-fit: cover), centre the
    // flash on it, and size/position the lightning image so its bright core
    // sits on it with both ends past the screen edges. Re-done on resize.
    const placeClash = () => {
      const p = coverPoint(intro, video?.videoWidth || 480, video?.videoHeight || 270, clash);
      intro.style.setProperty('--clash-x', `${p.x}px`);
      intro.style.setProperty('--clash-y', `${p.y}px`);
      // cover the screen, plus margin so the shorter side still reaches its edge
      const reach = Math.max(p.x / core.x, (p.w - p.x) / (1 - core.x));
      const w = Math.max(reach, p.h * LIGHTNING_ASPECT) * 1.04;
      const h = w / LIGHTNING_ASPECT;
      Object.assign(clashBox.style, {
        left: `${p.x - core.x * w}px`,
        top: `${p.y - core.y * h}px`,
        width: `${w}px`,
        height: `${h}px`,
      });
    };
    const ro = new ResizeObserver(placeClash);
    ro.observe(intro);
    placeClash();

    // Two wipes from the core outward (clip-path insets, in % of the image).
    const cx = () => core.x * 100;
    const closed = () => `inset(0% ${100 - cx()}% 0% ${cx()}%)`;
    const openLeft = () => `inset(0% ${100 - cx()}% 0% 0%)`;
    const openRight = () => `inset(0% 0% 0% ${cx()}%)`;

    // The face-off's slow zoom: time-based, once, survives the timeline.
    let zoom = null;
    const startZoom = () => {
      zoom ??= gsap.fromTo(faceImg, { scale: 1 }, { scale: fx.zoom, duration: fx.zoomSeconds, ease: 'none' });
    };

    // ── Final state (also what Skip and "already played" jump to) ───────────
    let tl = null;
    let locked = false;
    let lockTimer = 0;
    let hardStop = 0;
    let stallTimer = 0;
    const unlock = () => {
      clearTimeout(lockTimer);
      if (locked) scroll.start();
      locked = false;
    };
    const showFinal = () => {
      clearTimeout(hardStop);
      clearTimeout(stallTimer);
      tl?.kill();
      tl = null;
      releaseVideo(video);
      loadMedia(root, null); // final state needs the face-off image
      gsap.set([flash, clashBox, skipBtn], { autoAlpha: 0 });
      gsap.set(stage, { x: 0, y: 0 });
      gsap.set([face, title, kicker, father, vsWord, son, ...plates], { autoAlpha: 1, scale: 1, x: 0, y: 0 });
      gsap.set(vsPop, { autoAlpha: 0 });
      startZoom();
      played = true;
      root.classList.add('is-played'); // the burn holds this screen on the way back up
      unlock();
    };

    // ── The cinematic: ONE time-based timeline ──────────────────────────────
    function play(withVideo) {
      const t = timing;
      tl = gsap.timeline({ onComplete: showFinal });
      gsap.set(skipBtn, { autoAlpha: 1 });

      if (withVideo) {
        // 1. Video from frame 0; the timeline waits here until `ended`.
        // (The pause sits just AFTER 0: a pause exactly at the start time is
        // never "crossed", so GSAP would run straight through it.)
        tl.call(
          () => {
            video.currentTime = 0;
            video.play().catch(() => tl?.play()); // can't play → straight to the clash
            // Stall guard: if `ended` hasn't come ~0.6 s after it should
            // have, run the clash anyway (never skip the payoff).
            const ms = ((video.duration || 3.2) + 0.6) * 1000;
            stallTimer = setTimeout(() => tl?.paused() && tl.play(), ms);
          },
          null,
          0,
        );
        tl.addPause(0.01);
        video.addEventListener(
          'ended',
          () => {
            clearTimeout(stallTimer);
            tl?.play();
          },
          { once: true },
        );
      }

      // 2. CLASH at the fists: flash, lightning wipes out to both edges with a
      //    brightness flicker, a short screen shake, the clip fades + goes.
      const shake = fx.shakePx;
      const step = fx.shakeMs / 1000 / 5;
      tl.addLabel('clash', withVideo ? 0.02 : 0)
        .fromTo(
          flash,
          { autoAlpha: 0, scale: 0.15 },
          { autoAlpha: fx.flashPeak, scale: fx.flashScale, duration: 0.12, ease: 'power2.out' },
          'clash',
        )
        .to(flash, { autoAlpha: 0, duration: 0.45, ease: 'power1.in' }, 'clash+=0.14')
        .set(clashBox, { autoAlpha: 1 }, 'clash')
        .fromTo(boltL, { clipPath: closed() }, { clipPath: openLeft(), duration: t.wipe, ease: 'power2.out' }, 'clash')
        .fromTo(boltR, { clipPath: closed() }, { clipPath: openRight(), duration: t.wipe, ease: 'power2.out' }, 'clash')
        .fromTo(
          clashBox,
          { filter: `brightness(${fx.flicker})` },
          { filter: 'brightness(1)', duration: 0.05, repeat: 4, yoyo: true, ease: 'none' }, // even repeat count → ends on brightness(1)
          'clash',
        )
        .to(
          stage,
          {
            keyframes: [
              { x: -shake, y: shake * 0.5 },
              { x: shake * 0.8, y: -shake * 0.6 },
              { x: -shake * 0.5, y: shake * 0.3 },
              { x: shake * 0.3, y: -shake * 0.2 },
              { x: 0, y: 0 },
            ],
            duration: step * 5,
            ease: 'none',
          },
          'clash',
        )
        .to(clashBox, { autoAlpha: 0, duration: t.boltFade, ease: 'power1.in' }, `clash+=${t.boltFadeAt}`);
      if (withVideo) {
        tl.to(video, { autoAlpha: 0, duration: t.videoFade }, 'clash').call(
          () => releaseVideo(video),
          null,
          `clash+=${t.videoFade}`,
        );
      }

      // 3. The section starts: face-off art (slow zoom), then title layout A
      //    "center stack": FATHER drops in, SON rises, VS slams in with a
      //    white flash, then the plates snap in from the bottom corners.
      const at = (s) => `clash+=${s}`;
      tl.fromTo(face, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.35, onStart: startZoom }, at(t.faceIn))
        .set(title, { autoAlpha: 1 }, at(t.title))
        .fromTo(kicker, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.25 }, at(t.title))
        .fromTo(father, { autoAlpha: 0, y: -70 }, { autoAlpha: 1, y: 0, duration: 0.26, ease: 'power3.out' }, at(t.title))
        .fromTo(son, { autoAlpha: 0, y: 70 }, { autoAlpha: 1, y: 0, duration: 0.26, ease: 'power3.out' }, at(t.title + 0.04))
        .fromTo(vsWord, { autoAlpha: 0, scale: 1.4 }, { autoAlpha: 1, scale: 1, duration: 0.22, ease: 'back.out(2)' }, at(t.vs))
        .fromTo(vsPop, { autoAlpha: 0, scale: 0.4 }, { autoAlpha: 1, scale: 1.3, duration: 0.08, ease: 'power2.out' }, at(t.vs + 0.12))
        .to(vsPop, { autoAlpha: 0, duration: 0.25 }, at(t.vs + 0.2))
        .fromTo(plates[0], { autoAlpha: 0, x: -80, y: 40 }, { autoAlpha: 1, x: 0, y: 0, duration: 0.22, ease: 'power4.out' }, at(t.plates))
        .fromTo(plates[1], { autoAlpha: 0, x: 80, y: 40 }, { autoAlpha: 1, x: 0, y: 0, duration: 0.22, ease: 'power4.out' }, at(t.plates + 0.04));
      // 4. Unlock: onComplete → showFinal() → unlock().
    }

    async function start() {
      played = true; // claim it now: even an interrupted intro never replays
      locked = true;
      gsap.set(skipBtn, { autoAlpha: 1 });
      // Bring the intro exactly to the top, then freeze scrolling.
      scroll.scrollTo(intro, { duration: 0.35, force: true, lock: true });
      await new Promise((r) => setTimeout(r, 360));
      if (!locked) return; // skipped already
      scroll.stop();
      // ≤ 4.5 s lock: release scrolling on time even if a slow device is still
      // finishing the last beats (they keep playing). Separate hard stop in
      // case the whole thing is stuck.
      lockTimer = setTimeout(unlock, MAX_LOCK_MS - 360);
      hardStop = setTimeout(showFinal, HARD_STOP_MS);
      loadMedia(root, video); // in case the visitor got here faster than the preload
      const [ok] = await Promise.all([
        videoReady(video, VIDEO_WAIT_MS),
        imgReady(boltL),
        imgReady(faceImg),
      ]);
      if (!locked) return; // skipped while waiting
      if (!ok) releaseVideo(video); // fails to load → flash + lightning + titles without it
      placeClash();
      play(ok);
    }

    const onSkip = () => showFinal();
    skipBtn.addEventListener('click', onSkip);

    // ── Trigger: first arrival ──────────────────────────────────────────────
    // Joined to the hero burn (sections/burn), the intro appears exactly when
    // the burn ends, at the top of the screen. Otherwise: top reaches 60%.
    const joined = root.classList.contains('is-joined');
    const trigger = ScrollTrigger.create({
      id: 'story-intro',
      trigger: intro,
      start: joined ? 'top top+=2' : 'top 60%',
      once: true,
      onEnter: (self) => {
        // Final state (no intro) when: it already played; the page loaded
        // scrolled past it; or the visitor JUMPED past it (a nav link such as
        // #fighters, an immediate scroll) — playing would yank them back up.
        // Normal scrolling crosses `start` by a few px per frame, never half a screen.
        const jumpedPast = window.scrollY > self.start + window.innerHeight * 0.5;
        if (played || initialY >= self.start - 1 || jumpedPast) showFinal();
        else start();
      },
    });
    if (played) showFinal();

    // ── Chapters: covers play while visible, enter motion, spine, background
    const offCovers = setupCovers(root, { autoplay: true });
    animateChapters(root);

    // ── ?debug ──────────────────────────────────────────────────────────────
    let folder = null;
    let alive = true;
    debugFolder('Story intro').then((f) => {
      if (!f) return;
      if (!alive) return f.destroy();
      folder = f;
      const C = folder.addFolder('Clash point');
      C.add(clash, 'x', 0, 1, 0.005).name('fists x (video)').onChange(placeClash);
      C.add(clash, 'y', 0, 1, 0.005).name('fists y (video)').onChange(placeClash);
      C.add(core, 'x', 0, 1, 0.005).name('lightning core x').onChange(placeClash);
      C.add(core, 'y', 0, 1, 0.005).name('lightning core y').onChange(placeClash);
      const F = folder.addFolder('Effects');
      F.add(fx, 'flashPeak', 0, 1, 0.01).name('flash peak');
      F.add(fx, 'flashScale', 0.3, 3, 0.05).name('flash size');
      F.add(fx, 'flicker', 1, 4, 0.05).name('flicker brightness');
      F.add(fx, 'shakePx', 0, 30, 1).name('shake px');
      F.add(fx, 'shakeMs', 0, 400, 10).name('shake ms');
      F.add(fx, 'zoom', 1, 1.2, 0.005).name('face-off zoom');
      F.add(fx, 'zoomSeconds', 1, 15, 0.5).name('zoom seconds');
      const T = folder.addFolder('Timing (s after the clash)');
      for (const key of Object.keys(TIMING_DEFAULTS)) T.add(timing, key, 0, 1.5, 0.01);
      folder.add({ note: 'runs once per load: refresh to replay' }, 'note').name('intro').disable();
    });

    return () => {
      alive = false;
      folder?.destroy();
      clearTimeout(hardStop);
      clearTimeout(stallTimer);
      tl?.kill();
      zoom?.kill();
      unlock();
      ro.disconnect();
      trigger.kill();
      skipBtn.removeEventListener('click', onSkip);
      offCovers();
      root.classList.remove('is-motion');
    };
  });

  // ── Reduced motion: no intro (no video, no lightning), no animations, no
  //    autoplay — the chapters with their posters ─────────────────────────────
  mm.add(MQ.reduced, () => {
    root.classList.add('is-static');
    releaseVideo(video);
    const offCovers = setupCovers(root, { autoplay: false });
    return () => {
      offCovers();
      root.classList.remove('is-static');
    };
  });
}

export function destroy() {
  mm?.revert();
  mm = null;
  loader?.kill();
  loader = null;
}
