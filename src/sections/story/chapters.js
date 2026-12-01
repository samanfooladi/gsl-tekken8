/**
 * chapters.js — the Story chapters after the intro ("Story" / "StoryMobile").
 *
 *  setupCovers(root, { autoplay })   video covers: play only while on screen
 *  animateChapters(root)             enter motion + spine + background
 *
 * Both are called from inside a gsap.matchMedia() branch in story/index.js,
 * so every tween and ScrollTrigger created here is reverted with the branch.
 */
import { gsap } from 'gsap';

/**
 * Covers: <video muted loop playsinline preload="none"> with a poster.
 * Nothing downloads until a cover scrolls into view; it plays while visible
 * and pauses when it leaves. A cover whose sources fail (chapter 2 has no
 * clip yet) keeps its placeholder and is never retried.
 *
 * @param {HTMLElement} root
 * @param {{ autoplay: boolean }} opts  false with reduced motion: posters only
 * @returns {() => void} cleanup
 */
export function setupCovers(root, { autoplay }) {
  const covers = [...root.querySelectorAll('[data-cover]')];
  const cleanups = [];

  for (const cover of covers) {
    const video = cover.querySelector('[data-cover-video]');
    if (!video) continue;
    let failed = false;

    const onFrames = () => cover.classList.add('has-video');
    const sources = video.querySelectorAll('source');
    const onFail = () => {
      failed = true;
      cover.classList.add('is-missing');
    };
    video.addEventListener('loadeddata', onFrames);
    // <source> errors don't reach the <video>; the LAST failing one means none worked.
    sources[sources.length - 1]?.addEventListener('error', onFail);
    cleanups.push(() => {
      video.removeEventListener('loadeddata', onFrames);
      sources[sources.length - 1]?.removeEventListener('error', onFail);
      video.pause();
    });

    if (!autoplay) {
      // Reduced motion: no autoplay. Posters show as-is; the placeholder
      // stays for a cover with no poster.
      continue;
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        if (failed) return;
        if (entry.isIntersecting) {
          if (video.preload === 'none') video.preload = 'auto';
          video.play().catch(() => {}); // a missing file rejects; the error handler marks it
        } else {
          video.pause();
        }
      },
      { threshold: 0.25 },
    );
    io.observe(cover);
    cleanups.push(() => io.disconnect());
  }

  return () => cleanups.forEach((fn) => fn());
}

/** Enter motion (once, not scrubbed) + the scrubbed spine + the background. */
export function animateChapters(root) {
  const chapters = root.querySelector('[data-story-chapters]');
  if (!chapters) return;
  const q = gsap.utils.selector(chapters);

  // ── Chapter 1: label + headline rise, pink bar wipes in, paragraph, cover ─
  const ch1 = q('[data-chapter="1"]')[0];
  gsap
    .timeline({
      defaults: { ease: 'power3.out' },
      scrollTrigger: { id: 'story-ch1', trigger: ch1, start: 'top 75%', once: true },
    })
    .from(q('[data-chapter="1"] [data-ch-rise]'), { y: 34, autoAlpha: 0, duration: 0.7, stagger: 0.1 }, 0)
    .from(q('[data-ch-bar-bg]'), { scaleX: 0, duration: 0.55, ease: 'power3.inOut' }, 0.3)
    .from(q('[data-ch-bar-text]'), { autoAlpha: 0, x: -12, duration: 0.35 }, 0.62)
    .from(q('[data-ch-lead]'), { y: 20, autoAlpha: 0, duration: 0.6 }, 0.7)
    .from(q('[data-cover="ch1"]'), { scale: 0.96, autoAlpha: 0, duration: 0.9, ease: 'power2.out' }, 0.82);

  // ── Chapters 2–3: cover slides in from its own side with a clip reveal,
  //    the text rises in with a stagger ──────────────────────────────────────
  for (const n of [2, 3]) {
    const row = q(`[data-chapter="${n}"]`)[0];
    if (!row) continue;
    const cover = row.querySelector('[data-cover]');
    const fromRight = row.classList.contains('chapter--right');
    const hidden = fromRight ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)';
    gsap
      .timeline({
        defaults: { ease: 'power3.out' },
        scrollTrigger: { id: `story-ch${n}`, trigger: row, start: 'top 75%', once: true },
      })
      .fromTo(
        cover,
        { x: fromRight ? 80 : -80, clipPath: hidden },
        { x: 0, clipPath: 'inset(0% 0% 0% 0%)', duration: 0.9, ease: 'power3.inOut', clearProps: 'clipPath' },
        0,
      )
      .from(row.querySelector('[data-ch-text]').children, { y: 26, autoAlpha: 0, duration: 0.6, stagger: 0.08 }, 0.25);
  }

  // ── The spine draws itself between the chapters (scrubbed) ──────────────
  const pair = q('[data-story-pair]')[0];
  gsap.fromTo(
    q('[data-story-spine]'),
    { scaleY: 0 },
    { scaleY: 1, ease: 'none', scrollTrigger: { id: 'story-spine', trigger: pair, start: 'top 70%', end: 'bottom 70%', scrub: true } },
  );

  // ── Closing row ──────────────────────────────────────────────────────────
  gsap.from(q('[data-story-close] > *'), {
    y: 20,
    autoAlpha: 0,
    duration: 0.6,
    stagger: 0.1,
    ease: 'power3.out',
    scrollTrigger: { id: 'story-close', trigger: q('[data-story-close]')[0], start: 'top 85%', once: true },
  });

  // ── Background: fade in after the face-off, slow parallax, fade out where
  //    the next section starts (scrubbed) ─────────────────────────────────────
  const bg = q('.story-bg')[0];
  const sticky = q('[data-story-bg]')[0];
  gsap.fromTo(
    bg,
    { autoAlpha: 0 },
    { autoAlpha: 1, ease: 'none', scrollTrigger: { id: 'story-bg-in', trigger: chapters, start: 'top bottom', end: 'top 35%', scrub: true } },
  );
  gsap.fromTo(
    q('[data-story-bg-img]'),
    { yPercent: 0 },
    { yPercent: -6, ease: 'none', scrollTrigger: { id: 'story-bg-parallax', trigger: chapters, start: 'top bottom', end: 'bottom top', scrub: true } },
  );
  gsap.fromTo(
    sticky,
    { autoAlpha: 1 },
    { autoAlpha: 0, ease: 'none', scrollTrigger: { id: 'story-bg-out', trigger: chapters, start: 'bottom bottom', end: 'bottom 45%', scrub: true } },
  );

}
