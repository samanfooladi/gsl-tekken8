import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import '../sections/gameplay/gameplay.css'

gsap.registerPlugin(ScrollTrigger)

/**
 * Section 5 · Gameplay ("Gameplay" / "GameplayMobile" artboards).
 *
 *  A  "A fighter for a new generation": a full-section background loop.
 *  B  "Aggressive new gameplay": text + a Heat meter, beside the combat clip.
 *     The meter follows the clip's currentTime (HEAT_STEPS); bar changes are
 *     tweened with GSAP, and it drops back to low when the loop restarts.
 *  C  "New game, new rivalry": showdown footage + the Guinness record. No
 *     clip yet: the frame shows the artboard's placeholder until
 *     public/assets/rivalry.webm / .mp4 exist (dropping them in is all it takes).
 *
 * B + C share one sticky, full-viewport wallpaper (.arena__wall) that fades
 * in at the top of B and out at the end of C, with a slow parallax drift.
 *
 * Videos are preload="none" and play only while on screen.
 * Reduced motion: no autoplay (posters only), the meter sits at max and the
 * wallpaper doesn't drift.
 */

const HEAT_CELLS = 10
/** [clip time (s) from which it applies, lit cells, label] — combat.mp4 is 23.02 s */
const HEAT_STEPS = [
  [0, 2, 'low'],
  [5.96, 5, 'mid'],
  [11.45, 10, 'max'],
]
const heatAt = (t) => HEAT_STEPS.reduce((acc, step) => (t >= step[0] ? step : acc), HEAT_STEPS[0])
const MAX = HEAT_STEPS[HEAT_STEPS.length - 1]

/** yellow → orange → pink, left to right */
const RAMP = ['#ffd23f', '#ffc23a', '#ffb14a', '#ff9a3d', '#ff7a35', '#ff5a36', '#ff3d4a', '#f2105a', '#e0105a', '#c80f55']

const prefersReduced = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
  new URLSearchParams(window.location.search).has('reduced')

/** Play `video` only while `target` is on screen (and load nothing before). */
function playWhileVisible(video, target, canPlay = () => true) {
  const io = new IntersectionObserver(
    ([e]) => {
      if (e.isIntersecting) {
        if (!canPlay()) return
        if (video.preload === 'none') video.preload = 'auto'
        video.play().catch(() => {})
      } else {
        video.pause()
      }
    },
    { threshold: 0.2 },
  )
  io.observe(target)
  return () => {
    io.disconnect()
    video.pause()
  }
}

function Loop({ className, name, label, poster = true }) {
  return (
    <video
      className={className}
      muted
      loop
      playsInline
      preload="none"
      poster={poster ? `/assets/${name}-poster.jpg` : undefined}
      aria-label={label}
      disablePictureInPicture
    >
      <source src={`/assets/${name}.webm`} type="video/webm" />
      <source src={`/assets/${name}.mp4`} type="video/mp4" />
    </video>
  )
}

export default function Gameplay() {
  const [reduced] = useState(prefersReduced)
  const [heat, setHeat] = useState(() => (reduced ? MAX : HEAT_STEPS[0]))
  const newgenRef = useRef(null)
  const frameRef = useRef(null)
  const meterRef = useRef(null)
  const arenaRef = useRef(null)
  const rivalryRef = useRef(null)
  const shownLit = useRef(0)

  // ── C: the showdown clip, if there is one (placeholder until it has frames)
  useEffect(() => {
    const frame = rivalryRef.current
    const video = frame.querySelector('video')
    const sources = video.querySelectorAll('source')
    const onFrames = () => frame.classList.add('has-video')
    let failed = false
    // <source> errors don't reach the <video>; the LAST failing one means none worked
    const onFail = () => (failed = true)
    video.addEventListener('loadeddata', onFrames)
    sources[sources.length - 1].addEventListener('error', onFail)
    const stop = reduced
      ? () => {}
      : playWhileVisible(video, frame, () => !failed)
    return () => {
      stop()
      video.removeEventListener('loadeddata', onFrames)
      sources[sources.length - 1].removeEventListener('error', onFail)
    }
  }, [reduced])

  // ── B + C wallpaper: a very slow drift while scrolling through them ──────
  useEffect(() => {
    if (reduced) return
    const img = arenaRef.current.querySelector('.arena__img')
    const tween = gsap.fromTo(
      img,
      { yPercent: 0 },
      {
        yPercent: -4,
        ease: 'none',
        scrollTrigger: {
          trigger: arenaRef.current,
          // the span the wallpaper is stuck to the screen
          start: 'top top',
          end: 'bottom bottom',
          scrub: true,
          // created before the burn/story pins (app.js boots after React);
          // measure after them so their pin spacing is counted
          refreshPriority: -1,
        },
      },
    )
    return () => {
      tween.scrollTrigger?.kill()
      tween.kill()
    }
  }, [reduced])

  // ── videos: play only while on screen; the combat clip drives the meter ──
  useEffect(() => {
    if (reduced) return
    const bg = newgenRef.current.querySelector('video')
    const combat = frameRef.current.querySelector('video')
    const stopBg = playWhileVisible(bg, newgenRef.current)
    const stopCombat = playWhileVisible(combat, frameRef.current)

    const onTime = () => {
      const step = heatAt(combat.currentTime)
      setHeat((cur) => (cur === step ? cur : step))
    }
    combat.addEventListener('timeupdate', onTime)
    combat.addEventListener('seeked', onTime)
    return () => {
      stopBg()
      stopCombat()
      combat.removeEventListener('timeupdate', onTime)
      combat.removeEventListener('seeked', onTime)
    }
  }, [reduced])

  // ── meter: tween the cells from what's shown to the new level ───────────
  const lit = heat[1]
  useEffect(() => {
    const fills = [...meterRef.current.querySelectorAll('.heat__fill')]
    const from = shownLit.current
    shownLit.current = lit
    gsap.killTweensOf(fills)
    if (reduced || from === 0) {
      // first paint (or reduced motion): just show the level
      fills.forEach((f, i) => gsap.set(f, { autoAlpha: i < lit ? 1 : 0, scaleX: 1 }))
      return
    }
    if (lit > from) {
      // charging: the new cells fill in one after another, left to right
      gsap.fromTo(
        fills.slice(from, lit),
        { autoAlpha: 0, scaleX: 0 },
        { autoAlpha: 1, scaleX: 1, duration: 0.18, ease: 'power2.out', stagger: 0.05 },
      )
    } else {
      // loop restarted: drain right to left
      gsap.to(fills.slice(lit, from).reverse(), {
        autoAlpha: 0,
        scaleX: 0,
        duration: 0.14,
        ease: 'power2.in',
        stagger: 0.03,
      })
    }
  }, [lit, reduced])

  return (
    <section className="gameplay" id="gameplay" aria-label="Gameplay">
      {/* ── A: a fighter for a new generation ─────────────────────────────── */}
      <div className="newgen" ref={newgenRef}>
        <Loop className="newgen__video" name="newgen-bg" label="TEKKEN 8 next-gen footage" />
        <div className="newgen__shade" aria-hidden="true" />
        <div className="newgen__copy">
          <span className="gameplay__eyebrow gameplay__eyebrow--cyan">Unreal Engine 5</span>
          <h2 className="newgen__title">
            A fighter for a <span className="gameplay__accent">new generation</span>
          </h2>
          <p className="newgen__text">
            Powered by Unreal Engine 5 and available exclusively on PS5, Xbox Series X|S, and PC Digital, TEKKEN 8 pushes the limits
            of new-gen hardware and technologies. The game features high-definition character models built from the ground-up with
            high-fidelity skin, hair, and muscles that flex realistically to portray lifelike character animation.
          </p>
        </div>
        <span className="newgen__platforms">PS5 · Xbox Series X|S · PC</span>
      </div>

      {/* ── B + C, over one sticky wallpaper ─────────────────────────────── */}
      <div className="arena" ref={arenaRef}>
        <div className="arena__wall" aria-hidden="true">
          <img className="arena__img" src="/assets/combat-wallpaper.webp" alt="" loading="lazy" decoding="async" />
        </div>
        {/* fade the wallpaper in at the top of B and out at the end of C */}
        <div className="arena__fade arena__fade--top" aria-hidden="true" />
        <div className="arena__fade arena__fade--bottom" aria-hidden="true" />

        {/* ── B: aggressive new gameplay ────────────────────────────────────── */}
        <div className="combat">
          <div className="combat__head">
            <span className="gameplay__eyebrow gameplay__eyebrow--amber">Combat</span>
            <h2 className="combat__title">
              Aggressive <span className="gameplay__accent">new gameplay</span>
            </h2>
          </div>

          <div
            className="heat"
            ref={meterRef}
            role="meter"
            aria-label="Heat"
            aria-valuemin={0}
            aria-valuemax={HEAT_CELLS}
            aria-valuenow={lit}
            aria-valuetext={`Heat ${heat[2]}`}
          >
            <span className="heat__label" aria-hidden="true">
              Heat
            </span>
            <span className="heat__bar" aria-hidden="true">
              {RAMP.map((c) => (
                <span className="heat__cell" key={c}>
                  <span className="heat__fill" style={{ '--c': c }} />
                </span>
              ))}
            </span>
          </div>

          <div className="combat__frame" ref={frameRef}>
            <Loop className="combat__video" name="combat" label="TEKKEN 8 combat footage" />
            <span className="combat__tag" aria-hidden="true">
              Heat · {heat[2]}
            </span>
            <span className="combat__line" aria-hidden="true" />
            <span className="combat__corner" aria-hidden="true" />
          </div>

          <div className="combat__copy">
            <p>
              The latest entry in the series introduces an all-new game mechanic called the “Heat System,” giving players the ability
              to harness aggressiveness as their weapon, and incorporate these new offensive tactics into their playstyle. The Heat
              System gives characters access to special movements and enhances their abilities based on each character’s unique
              features.
            </p>
            <p>
              Staples such as “Rage Arts” and all of the series’ signature moves and bone-crushing combos make their return in TEKKEN 8
              as well.
            </p>
          </div>
        </div>

        {/* ── C: new game, new rivalry ──────────────────────────────────────── */}
        <div className="rivalry">
          <div className="rivalry__head">
            <span className="gameplay__eyebrow gameplay__eyebrow--cyan">Rivalry</span>
            <h2 className="rivalry__title">
              New game, <span className="gameplay__accent">new rivalry</span>
            </h2>
          </div>

          <div className="rivalry__frame" ref={rivalryRef}>
            <Loop className="rivalry__video" name="rivalry" label="Jin and Kazuya showdown footage" poster={false} />
            <span className="rivalry__placeholder" aria-hidden="true">
              <span className="rivalry__note rivalry__note--long">Footage · city-shattering showdown · loop</span>
              <span className="rivalry__note rivalry__note--short">Showdown footage · loop</span>
            </span>
            <span className="rivalry__line" aria-hidden="true" />
            <span className="rivalry__corner" aria-hidden="true" />
          </div>

          <p className="rivalry__record">
            <span className="rivalry__rank">#1</span>
            <span className="rivalry__record-text">Guinness World Record · longest-running video game storyline</span>
          </p>

          <p className="rivalry__text">
            The TEKKEN series holds the Guinness World Record for the longest-running video game storyline. TEKKEN 8 continues the
            tragic saga of the Mishima bloodline, and its world-shaking father-and-son grudge matches. This latest saga begins with Jin
            Kazama meeting Kazuya Mishima in a city-shattering face-to-face showdown.
          </p>
        </div>
      </div>
    </section>
  )
}
