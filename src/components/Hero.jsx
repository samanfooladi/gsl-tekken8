import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import KeyArt from './KeyArt.jsx'
import ReviewStrip from './ReviewStrip.jsx'
import { NAV_LINKS, OFFICIAL_SITE, PLATFORMS, TRAILER_EMBED_URL } from '../content.js'
import { afterFirstPaint } from '../lib/media.js'
import { complete, isRevealed, whenRevealed } from '../lib/loader.js'

const LOGO = '/assets/tekken8-logo-white.png'

function PlayIcon({ size = 11 }) {
  return (
    <svg width={size} height={Math.round(size * 1.18)} viewBox="0 0 14 16" aria-hidden="true">
      <path d="M0 0l14 8-14 8z" />
    </svg>
  )
}

function Nav() {
  const [open, setOpen] = useState(false)
  const btnRef = useRef(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false)
        btnRef.current?.focus()
      }
    }
    const mq = window.matchMedia('(min-width: 901px)')
    const onMq = () => mq.matches && setOpen(false)
    document.addEventListener('keydown', onKey)
    mq.addEventListener('change', onMq)
    return () => {
      document.removeEventListener('keydown', onKey)
      mq.removeEventListener('change', onMq)
    }
  }, [open])

  return (
    <nav className="nav" aria-label="Main" data-intro="nav">
      <a className="nav__home" href="#top" aria-label="TEKKEN 8 home">
        <img src={LOGO} alt="" width="155" height="22" />
      </a>
      <ul className="nav__links">
        {NAV_LINKS.map((l) => (
          <li key={l.label}>
            <a href={l.href} aria-current={l.current ? 'page' : undefined}>
              <span>{l.label}</span>
            </a>
          </li>
        ))}
      </ul>
      <a className="nav__publisher" href="https://www.bandainamcoent.com" target="_blank" rel="noopener noreferrer">
        Bandai Namco <span aria-hidden="true">&nbsp;▾</span>
      </a>
      <a className="btn btn--outline nav__buy" href={OFFICIAL_SITE} target="_blank" rel="noopener noreferrer">
        Buy now <span className="btn__arrow" aria-hidden="true">→</span>
      </a>
      <button
        ref={btnRef}
        type="button"
        className="nav__menu-btn"
        aria-label={open ? 'Close menu' : 'Open menu'}
        aria-expanded={open}
        aria-controls="nav-panel"
        onClick={() => setOpen((o) => !o)}
      >
        <span />
        <span />
      </button>
      <div className="nav__panel" id="nav-panel" hidden={!open}>
        <ul>
          {NAV_LINKS.map((l) => (
            <li key={l.label}>
              <a href={l.href} aria-current={l.current ? 'page' : undefined} onClick={() => setOpen(false)}>
                {l.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  )
}

function TrailerDialog({ dialogRef }) {
  const [shown, setShown] = useState(false)
  useEffect(() => {
    const d = dialogRef.current
    const onOpen = () => setShown(true)
    const onClose = () => setShown(false)
    d.addEventListener('open-trailer', onOpen)
    d.addEventListener('close', onClose)
    return () => {
      d.removeEventListener('open-trailer', onOpen)
      d.removeEventListener('close', onClose)
    }
  }, [dialogRef])

  return (
    <dialog
      className="trailer"
      ref={dialogRef}
      aria-label="TEKKEN 8 trailer"
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
    >
      <div className="trailer__frame">
        <form method="dialog">
          <button className="trailer__close" aria-label="Close trailer">
            ×
          </button>
        </form>
        {shown && TRAILER_EMBED_URL ? (
          <iframe
            src={TRAILER_EMBED_URL}
            title="TEKKEN 8 trailer"
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <p className="trailer__msg">
            Watch the launch trailer on{' '}
            <a href={OFFICIAL_SITE} target="_blank" rel="noopener noreferrer">
              tekken.com
            </a>
            .
          </p>
        )}
      </div>
    </dialog>
  )
}

export default function Hero() {
  const heroRef = useRef(null)
  const artRef = useRef(null)
  const stripRef = useRef(null)
  const dialogRef = useRef(null)

  // load-in motion
  useLayoutEffect(() => {
    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const q = gsap.utils.selector(heroRef)
      // built now (hidden under the loading screen), played once it lifts
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' }, paused: !isRevealed() })
      whenRevealed().then(() => tl.play())
      tl.from(artRef.current, { opacity: 0, scale: 1.08, duration: 1.8, ease: 'power2.out', clearProps: 'transform,opacity' }, 0)
        .from(q('[data-intro="nav"]'), { opacity: 0, y: -12, duration: 0.7 }, 0.2)
        .from(q('.title__logo'), { opacity: 0, y: 46, skewY: 5, duration: 0.9 }, 0.3)
        .from(q('.title__bar'), { opacity: 0, y: 30, skewY: 4, duration: 0.8 }, 0.42)
        .from(q('.title__bar-bg'), { scaleX: 0, duration: 0.7, ease: 'power4.inOut' }, 0.42)
        .from(q('.title__bar-text'), { xPercent: -8, opacity: 0, duration: 0.6 }, 0.72)
        .from(q('.hero__copy, .hero__actions'), { opacity: 0, y: 20, duration: 0.7, stagger: 0.1 }, 0.75)
        .from(q('.release > *'), { opacity: 0, y: 24, duration: 0.7, stagger: 0.08 }, 0.85)
        .from(stripRef.current, { opacity: 0, y: 16, duration: 0.7 }, 1.05)
        .from(q('.hero__corner'), { opacity: 0, scale: 0.4, duration: 0.6, stagger: 0.05, ease: 'back.out(2)' }, 0.5)
    })
    return () => mm.revert()
  }, [])

  // Scroll + WebGL engine (Lenis, the pinned burn, the living fire): started
  // right after first paint. The loading screen covers the page until it's
  // ready, so waiting for the window `load` event would only make that wait
  // longer (and the page must not be scrollable before the pins exist).
  useEffect(() => {
    let cancelled = false
    let destroy = null
    const cancelIdle = afterFirstPaint(async () => {
      try {
        const { boot } = await import('../core/app.js')
        if (cancelled) return
        destroy = await boot()
        if (cancelled) destroy()
      } catch (err) {
        console.warn('[hero] scroll/WebGL engine failed to start; keeping the static hero.', err)
      } finally {
        if (!cancelled) complete('engine')
      }
    }, { waitForLoad: false })
    return () => {
      cancelled = true
      cancelIdle()
      destroy?.()
    }
  }, [])

  const openTrailer = () => {
    const d = dialogRef.current
    if (!d) return
    d.showModal()
    d.dispatchEvent(new Event('open-trailer'))
  }

  return (
    <div className="burn" data-section="burn">
    <section className="hero" id="top" ref={heroRef} aria-label="TEKKEN 8" data-burn-pin>
      {/* the box the WebGL burn plane follows (see sections/burn) */}
      <div className="burn__surface" data-burn-surface aria-hidden="true" />
      <KeyArt ref={artRef} />

      <span className="hero__corner hero__corner--tl" aria-hidden="true" />
      <span className="hero__corner hero__corner--tr" aria-hidden="true" />
      <span className="hero__corner hero__corner--bl" aria-hidden="true" />
      <span className="hero__corner hero__corner--br" aria-hidden="true" />

      <Nav />

      {/* everything here fades out + drifts up over the first 0.3 of the burn */}
      <div className="hero__content" data-burn-fade>
      <div className="hero__body">
        {/* left: title, copy, actions */}
        <div className="hero__main">
          <h1 className="title">
            <img className="title__logo" src={LOGO} alt="TEKKEN 8" width="420" height="59" />
            <span className="title__bar">
              <span className="title__bar-bg" aria-hidden="true" />
              <span className="title__bar-text">Fist meets fate</span>
            </span>
          </h1>
          <p className="hero__copy">
            <span className="hero__copy-long">
              The Mishima feud ends here. 32+ fighters, the new Heat System and rollback netcode on every platform.
            </span>
            <span className="hero__copy-short">The Mishima feud ends here. 32+ fighters and the new Heat System.</span>
          </p>
          <div className="hero__actions">
            <a className="btn btn--primary" href={OFFICIAL_SITE} target="_blank" rel="noopener noreferrer">
              Choose <span className="btn__long">your&nbsp;</span>edition <span className="btn__arrow" aria-hidden="true">→</span>
            </a>
            <button type="button" className="btn btn--ghost" onClick={openTrailer} aria-haspopup="dialog">
              <PlayIcon />
              Trailer
            </button>
          </div>
        </div>

        {/* right: out now + platforms */}
        <section className="release" aria-labelledby="release-title">
          <div className="release__head">
            <span className="release__eyebrow">
              Available<span className="release__eyebrow-extra"> today</span>
            </span>
            <h2 className="release__title" id="release-title">
              Out now
            </h2>
          </div>
          <span className="release__divider" aria-hidden="true" />
          <ul className="platforms">
            {PLATFORMS.map((p) => (
              <li key={p.id}>
                <a
                  className="platform"
                  href={OFFICIAL_SITE}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={p.label}
                  style={{ '--logo-h': `${p.h}px`, '--logo-mh': `${p.mh}px` }}
                >
                  <span className="platform__logo">
                    <img src={p.logo} alt="" />
                  </span>
                  <span className="platform__name">{p.name}</span>
                  <span className="platform__arrow" aria-hidden="true">
                    →
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <ReviewStrip ref={stripRef} />
      </div>
      <TrailerDialog dialogRef={dialogRef} />
    </section>
    </div>
  )
}
