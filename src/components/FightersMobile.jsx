import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import gsap from 'gsap'
import { FIGHTERS } from '../data/fighters.js'
import { isReducedMotion } from '../config.js'
import { getScroll } from '../core/scrollRef.js'
import '../sections/fighters/fighters-mobile.css'

/**
 * Section 3 · Fighters, phone layout (≤767px): "Characters · phone" boards.
 *
 * One full-screen section with two stacked layers:
 *   1. roster: title + a 5-column grid of every fighter
 *   2. fighter page: back, counter, render with ‹ › stepping, name, facts, bio
 *
 * Tapping a tile plays a GSAP timeline: a diagonal slash sweeps right → left
 * and the fighter page is revealed to its right (an animated clip-path). The
 * back arrow (or the system back gesture, via a pushed history entry) plays
 * the same timeline in reverse. Reduced motion: a 150 ms fade instead.
 */

const N = FIGHTERS.length
const DASH = '—'
const pad = (n) => String(n).padStart(2, '0')
const reduced = () => isReducedMotion() || new URLSearchParams(window.location.search).has('reduced')

// slash sweep: p is the slash's mid-point, in % of the section width.
// The line's top sits 12% right of p and its bottom 12% left (a 24% lean).
const P_FROM = 110
const P_TO = -20
const LEAN = 12

function Tile({ fighter, index, onPick }) {
  return (
    <button
      type="button"
      className={`fm-tile${fighter.portrait ? '' : ' fm-tile--empty'}`}
      data-index={index}
      aria-label={fighter.full || fighter.short}
      title={fighter.full || fighter.short}
      onClick={() => onPick(index)}
    >
      {fighter.portrait ? (
        <img
          className={`fm-tile__img${fighter.face ? ' fm-tile__img--focus' : ''}`}
          src={fighter.portrait}
          alt=""
          loading="lazy"
          decoding="async"
          style={fighter.face ? { '--fx': fighter.face.x, '--fy': fighter.face.y } : undefined}
        />
      ) : null}
      <span className="fm-tile__name" aria-hidden="true">
        {fighter.short}
      </span>
    </button>
  )
}

export default function FightersMobile() {
  const [index, setIndex] = useState(0)
  const [view, setView] = useState('roster') // 'roster' | 'detail'
  const [busy, setBusy] = useState(false)

  const sectionRef = useRef(null)
  const rosterRef = useRef(null)
  const detailRef = useRef(null)
  const slashRef = useRef(null)
  const figureRef = useRef(null)
  const infoRef = useRef(null)
  const backRef = useRef(null)

  const tlRef = useRef(null)
  const busyRef = useRef(false)
  const viewRef = useRef('roster')
  const pushedRef = useRef(false) // we own a history entry for the open page
  const closeQueued = useRef(false)
  const stepDir = useRef(0) // ‹ › direction for the in-place image slide

  const fighter = FIGHTERS[index]

  // ── the hidden layer is inert (no taps, no tab stops, hidden from AT) ──────
  useLayoutEffect(() => {
    viewRef.current = view
    rosterRef.current.inert = view === 'detail'
    detailRef.current.inert = view !== 'detail'
  }, [view])

  // ── scroll lock while a transition runs (Lenis paused + overflow clipped) ──
  const lock = useCallback((on) => {
    busyRef.current = on
    setBusy(on)
    const sc = getScroll()
    if (sc) (on ? sc.stop() : sc.start())
    else document.documentElement.style.overflow = on ? 'hidden' : ''
  }, [])

  /** Bring the section's top to the top of the screen, instantly. */
  const alignSection = () => {
    const top = sectionRef.current.getBoundingClientRect().top
    if (Math.abs(top) < 1) return
    const sc = getScroll()
    if (sc) sc.scrollTo(sectionRef.current, { immediate: true, force: true })
    else window.scrollTo(0, window.scrollY + top)
  }

  /** The slash sweep (or the reduced-motion fade), paused at the roster end. */
  const buildTimeline = () => {
    const detail = detailRef.current
    const slash = slashRef.current
    const lines = slash.querySelectorAll('line')

    if (reduced()) {
      gsap.set(detail, { clipPath: 'none', visibility: 'visible', autoAlpha: 0 })
      return gsap
        .timeline({ paused: true })
        .to(detail, { autoAlpha: 1, duration: 0.15, ease: 'none' })
    }

    const s = { p: P_FROM }
    const apply = () => {
      const p = s.p
      const atRoster = p >= P_FROM
      const atDetail = p <= P_TO
      detail.style.visibility = atRoster ? 'hidden' : 'visible'
      detail.style.opacity = '1'
      detail.style.clipPath = atDetail ? 'none' : `polygon(${p + LEAN}% 0, 100% 0, 100% 100%, ${p - LEAN}% 100%)`
      slash.style.visibility = atRoster || atDetail ? 'hidden' : 'visible'
      lines.forEach((l) => {
        l.setAttribute('x1', p + LEAN)
        l.setAttribute('x2', p - LEAN)
      })
    }
    apply()
    return gsap
      .timeline({ paused: true })
      .to(s, { p: P_TO, duration: 0.5, ease: 'power2.inOut', onUpdate: apply })
  }

  const close = useCallback(() => {
    if (viewRef.current !== 'detail') return
    if (busyRef.current) {
      closeQueued.current = true // finish opening first, then come back
      return
    }
    const tl = tlRef.current
    lock(true)
    tl.eventCallback('onReverseComplete', () => {
      flushSync(() => setView('roster'))
      lock(false)
      rosterRef.current.querySelector(`[data-index="${tlRef.current?.openedIndex}"]`)?.focus({ preventScroll: true })
    })
    tl.reverse()
  }, [lock])

  const open = (i) => {
    if (busyRef.current || viewRef.current === 'detail') return
    stepDir.current = 0
    flushSync(() => setIndex(i))
    alignSection()
    lock(true)

    tlRef.current?.kill()
    const tl = buildTimeline()
    tl.openedIndex = i
    tlRef.current = tl
    tl.eventCallback('onComplete', () => {
      flushSync(() => setView('detail'))
      lock(false)
      backRef.current?.focus({ preventScroll: true })
      if (closeQueued.current) {
        closeQueued.current = false
        close()
      }
    })
    // the system back gesture should return to the roster
    window.history.pushState({ ...window.history.state, fightersDetail: true }, '')
    pushedRef.current = true
    tl.play(0)
  }

  /** Back arrow: go through history so the pushed entry is consumed. */
  const back = () => {
    if (pushedRef.current && window.history.state?.fightersDetail) window.history.back()
    else close()
  }

  // ── system back → roster ──────────────────────────────────────────────────
  useEffect(() => {
    const onPop = () => {
      if (!pushedRef.current) return
      pushedRef.current = false
      close()
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [close])

  // ── unmount (e.g. rotated past the phone breakpoint): leave nothing behind ─
  useEffect(
    () => () => {
      tlRef.current?.kill()
      if (busyRef.current) {
        const sc = getScroll()
        if (sc) sc.start()
        document.documentElement.style.overflow = ''
      }
      if (pushedRef.current && window.history.state?.fightersDetail) {
        window.history.replaceState({ ...window.history.state, fightersDetail: false }, '')
      }
    },
    [],
  )

  // ── ‹ › step in place, wrapping round; a short slide/fade, no slash ─────────
  const step = (d) => {
    if (busyRef.current) return
    stepDir.current = d
    setIndex((i) => (i + d + N) % N)
  }
  useLayoutEffect(() => {
    const d = stepDir.current
    if (!d || reduced()) return
    stepDir.current = 0
    const tw = gsap.timeline()
    tw.fromTo(figureRef.current.querySelector('.fm-figure__art'), { x: 28 * d, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.2, ease: 'power2.out' }, 0)
    tw.fromTo(infoRef.current, { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.2, ease: 'power2.out' }, 0.03)
    return () => tw.kill()
  }, [index])

  const onDetailKey = (e) => {
    if (e.key === 'ArrowLeft') step(-1)
    else if (e.key === 'ArrowRight') step(1)
    else if (e.key === 'Escape') back()
    else return
    e.preventDefault()
  }

  return (
    <section
      className={`fm${busy ? ' is-busy' : ''}`}
      id="fighters"
      ref={sectionRef}
      data-view={view}
      aria-labelledby="fighters-title"
    >
      <img className="fm-bg" src="/assets/characters-bg.webp" alt="" loading="lazy" decoding="async" />
      <div className="fm-shade" aria-hidden="true" />

      {/* ── layer 1: roster ── */}
      <div className="fm-roster" ref={rosterRef}>
        <h2 className="fm-title" id="fighters-title">
          Fighters
        </h2>
        <div className="fm-grid" role="group" aria-label="Choose a fighter">
          {FIGHTERS.map((f, i) => (
            <Tile key={f.id} fighter={f} index={i} onPick={open} />
          ))}
        </div>
      </div>

      {/* ── layer 2: fighter page ── */}
      <div
        className="fm-detail"
        ref={detailRef}
        role="region"
        aria-label={`${fighter.full || fighter.short}, fighter profile`}
        onKeyDown={onDetailKey}
      >
        <img className="fm-bg" src="/assets/characters-bg.webp" alt="" loading="lazy" decoding="async" />
        <div className="fm-shade fm-shade--detail" aria-hidden="true" />

        <div className="fm-bar">
          <button type="button" className="fm-back" ref={backRef} onClick={back} aria-label="Back to all fighters">
            <span aria-hidden="true">‹</span>
          </button>
          <span className="fm-count" aria-label={`Fighter ${index + 1} of ${N}`}>
            {pad(index + 1)} / {pad(N)}
          </span>
        </div>

        <div className="fm-figure" ref={figureRef}>
          <div className="fm-figure__art">
            {fighter.render ? (
              <img className="fm-figure__img" src={fighter.render} alt="" decoding="async" />
            ) : (
              <div className="fm-figure__empty" aria-hidden="true">
                {fighter.short}
              </div>
            )}
          </div>
          <button type="button" className="fm-step fm-step--prev" onClick={() => step(-1)} aria-label="Previous fighter">
            <span aria-hidden="true">‹</span>
          </button>
          <button type="button" className="fm-step fm-step--next" onClick={() => step(1)} aria-label="Next fighter">
            <span aria-hidden="true">›</span>
          </button>
        </div>

        <div className="fm-info" ref={infoRef} aria-live="polite">
          <h3 className="fm-name">{fighter.short}</h3>
          <p className="fm-full">{fighter.full || DASH}</p>
          <dl className="fm-facts">
            <div>
              <dt className="fm-label">Fighting style</dt>
              <dd className="fm-value">{fighter.style || DASH}</dd>
            </div>
            <div>
              <dt className="fm-label">Origin</dt>
              <dd className="fm-value">{fighter.origin || DASH}</dd>
            </div>
          </dl>
          {fighter.bio ? <p className="fm-bio">{fighter.bio}</p> : null}
        </div>
      </div>

      {/* the slash: pink core, cyan soft edge, thin white centre */}
      <svg className="fm-slash" ref={slashRef} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <line className="fm-slash__glow" x1={P_FROM + LEAN} y1="-2" x2={P_FROM - LEAN} y2="102" />
        <line className="fm-slash__edge" x1={P_FROM + LEAN} y1="-2" x2={P_FROM - LEAN} y2="102" />
        <line className="fm-slash__core" x1={P_FROM + LEAN} y1="-2" x2={P_FROM - LEAN} y2="102" />
        <line className="fm-slash__centre" x1={P_FROM + LEAN} y1="-2" x2={P_FROM - LEAN} y2="102" />
      </svg>
    </section>
  )
}
