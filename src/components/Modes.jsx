import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { MODES } from '../data/modes.js'
import '../sections/modes/modes.css'

/**
 * Section 4 · New game. New modes. ("Modes" / "ModesMobile" artboards).
 *
 * Data-driven from src/data/modes.js. Desktop: a vertical menu of slanted
 * buttons on the left, a 16:9 preview + details on the right. Phone: the same
 * buttons become a swipeable row of chips above a full-width preview.
 *
 * The preview <img>s are added imperatively so an outgoing and an incoming
 * image can overlap: the new one wipes in over the old (clip-path) while
 * fading, then the old one is removed. Name, text and chips fade up.
 *
 * Autoplay: the next mode every 6 s while the section is on screen, until the
 * user clicks, taps or keys through the menu. Reduced motion: instant swaps,
 * no enter animation, no autoplay.
 */

const AUTOPLAY_MS = 6000
const prefersReduced = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
  new URLSearchParams(window.location.search).has('reduced')

/** Fetch every preview once the section is near, so switches are instant. */
let preloaded = false
function preloadPreviews() {
  if (preloaded) return
  preloaded = true
  for (const m of MODES) {
    const img = new Image()
    img.decoding = 'async'
    img.src = m.img
  }
}

/** The trailer dialog lives in the Hero; open it the same way the Hero does. */
function openTrailer() {
  const d = document.querySelector('dialog.trailer')
  if (!d) return
  d.showModal()
  d.dispatchEvent(new Event('open-trailer'))
}

export default function Modes() {
  const [index, setIndex] = useState(0)
  const [autoplay, setAutoplay] = useState(() => !prefersReduced())
  const [onScreen, setOnScreen] = useState(false)
  const sectionRef = useRef(null)
  const menuRef = useRef(null)
  const mediaRef = useRef(null)
  const previewRef = useRef(null)
  const detailsRef = useRef(null)
  const prevIndex = useRef(-1)
  const tlRef = useRef(null)
  const focusAfterPick = useRef(false)
  const mode = MODES[index]

  // ── Section enter: buttons stagger in from the left, preview from the right ─
  useEffect(() => {
    const section = sectionRef.current
    const buttons = menuRef.current.querySelectorAll('.modes__btn')
    const preview = previewRef.current
    const details = detailsRef.current

    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        near.disconnect()
        preloadPreviews()
      },
      { rootMargin: '100% 0px' },
    )
    near.observe(section)

    // autoplay only runs while the section is on screen
    const seen = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { threshold: 0.35 })
    seen.observe(section)

    if (prefersReduced()) {
      return () => {
        near.disconnect()
        seen.disconnect()
      }
    }

    gsap.set(buttons, { autoAlpha: 0, x: -48 })
    gsap.set([preview, details], { autoAlpha: 0, x: 64 })
    const enter = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        enter.disconnect()
        gsap.to(buttons, {
          autoAlpha: 1,
          x: 0,
          duration: 0.55,
          ease: 'power3.out',
          stagger: 0.06,
          clearProps: 'transform,opacity,visibility',
        })
        gsap.to([preview, details], {
          autoAlpha: 1,
          x: 0,
          duration: 0.8,
          ease: 'power3.out',
          stagger: 0.08,
          delay: 0.1,
          clearProps: 'transform,opacity,visibility',
        })
      },
      { threshold: 0.25 },
    )
    enter.observe(section)
    return () => {
      near.disconnect()
      seen.disconnect()
      enter.disconnect()
      gsap.killTweensOf([...buttons, preview, details])
    }
  }, [])

  // ── Preview: wipe the new image in over the old one ───────────────────────
  useLayoutEffect(() => {
    const media = mediaRef.current
    const first = prevIndex.current === -1
    const dir = Math.sign(index - prevIndex.current) || 1
    prevIndex.current = index

    tlRef.current?.kill()
    const old = [...media.querySelectorAll('.modes__img')]
    const img = document.createElement('img')
    img.className = 'modes__img'
    img.src = MODES[index].img
    img.alt = ''
    img.decoding = 'async'
    media.appendChild(img)

    if (first || prefersReduced()) {
      old.forEach((el) => el.remove())
      return
    }

    // forwards wipes left→right, backwards right→left
    const from = dir > 0 ? 'inset(0% 100% 0% 0%)' : 'inset(0% 0% 0% 100%)'
    const tl = gsap.timeline({ onComplete: () => old.forEach((el) => el.remove()) })
    tlRef.current = tl
    tl.fromTo(
      img,
      { clipPath: from, autoAlpha: 0.2, scale: 1.04 },
      { clipPath: 'inset(0% 0% 0% 0%)', autoAlpha: 1, scale: 1, duration: 0.55, ease: 'power3.inOut' },
      0,
    )
    old.forEach((el) => tl.to(el, { autoAlpha: 0.35, duration: 0.55, ease: 'power1.in' }, 0))
  }, [index])

  useEffect(() => () => tlRef.current?.kill(), [])

  // ── Name, text, chips and tag fade up ──────────────────────────────────────
  const firstText = useRef(true)
  useLayoutEffect(() => {
    if (firstText.current) {
      firstText.current = false
      return
    }
    if (prefersReduced()) return
    const els = sectionRef.current.querySelectorAll('[data-rise]')
    const tw = gsap.fromTo(
      els,
      { y: 14, autoAlpha: 0 },
      { y: 0, autoAlpha: 1, duration: 0.4, ease: 'power2.out', stagger: 0.04, delay: 0.12 },
    )
    return () => tw.kill()
  }, [index])

  // ── Autoplay ───────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!autoplay || !onScreen) return
    const id = setTimeout(() => {
      if (document.hidden) return
      setIndex((i) => (i + 1) % MODES.length)
    }, AUTOPLAY_MS)
    return () => clearTimeout(id)
  }, [autoplay, onScreen, index])

  // phone: keep the selected chip in view inside the swipeable row
  // (scrolls the row only, never the page)
  useEffect(() => {
    const menu = menuRef.current
    if (menu.scrollWidth <= menu.clientWidth) return
    const btn = menu.querySelector(`[data-mode="${MODES[index].id}"]`)
    if (!btn) return
    const left = btn.offsetLeft - (menu.clientWidth - btn.offsetWidth) / 2
    menu.scrollTo({ left, behavior: prefersReduced() ? 'auto' : 'smooth' })
  }, [index])

  // keep keyboard focus on the newly selected button
  useEffect(() => {
    if (!focusAfterPick.current) return
    focusAfterPick.current = false
    menuRef.current.querySelector(`[data-mode="${MODES[index].id}"]`)?.focus()
  }, [index])

  const pick = (i) => {
    setAutoplay(false)
    setIndex(i)
  }

  // ↑ ↓ (and ← → for the phone's row) move through the menu; wraps around
  const onKeyDown = (e) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]
    let next
    if (step) next = (index + step + MODES.length) % MODES.length
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = MODES.length - 1
    else return
    e.preventDefault()
    focusAfterPick.current = true
    pick(next)
  }

  return (
    <section className="modes" id="modes" ref={sectionRef} aria-labelledby="modes-title">
      <div className="modes__scan" aria-hidden="true" />

      <header className="modes__head">
        <div className="modes__titles">
          <span className="modes__eyebrow">Select mode</span>
          <h2 className="modes__title" id="modes-title">
            New game. <span className="modes__accent">New modes.</span>
          </h2>
        </div>
        <span className="modes__hint" aria-hidden="true">
          ↑ ↓ to switch · {MODES.length} modes
        </span>
      </header>

      <div className="modes__body">
        <div
          className="modes__menu"
          ref={menuRef}
          role="group"
          aria-label="Game modes (arrow keys switch)"
          onKeyDown={onKeyDown}
          data-lenis-prevent-horizontal
        >
          {MODES.map((m, i) => (
            <button
              key={m.id}
              type="button"
              className={`modes__btn${i === index ? ' is-selected' : ''}`}
              aria-pressed={i === index}
              tabIndex={i === index ? 0 : -1}
              data-mode={m.id}
              onClick={() => pick(i)}
            >
              <span className="modes__btn-text">
                <span className="modes__btn-name">{m.name}</span>
                <span className="modes__btn-tag">{m.tag}</span>
              </span>
              <span className="modes__btn-arrow" aria-hidden="true">
                ▸
              </span>
            </button>
          ))}
        </div>

        <div className="modes__main">
          <div className="modes__preview" ref={previewRef}>
            {/* preview images are added by the effect above */}
            <div className="modes__media" ref={mediaRef} role="img" aria-label={`${mode.name} screenshot`} />
            <div className="modes__shade" aria-hidden="true" />
            <span className="modes__line" aria-hidden="true" />
            <span className="modes__tag" data-rise>
              {mode.tag}
            </span>
          </div>

          {/* announce switches the user makes, not every autoplay tick */}
          <div className="modes__details" ref={detailsRef} aria-live={autoplay ? 'off' : 'polite'}>
            <div className="modes__copy">
              <span className="modes__type" data-rise>
                {mode.tag}
              </span>
              <h3 className="modes__name" data-rise>
                {mode.name}
              </h3>
              <p className="modes__text" data-rise>
                <span className="modes__text-long">{mode.text}</span>
                <span className="modes__text-short">{mode.short}</span>
              </p>
            </div>
            <div className="modes__side">
              <ul className="modes__chips" aria-label="Mode info">
                {mode.chips.map((c) => (
                  <li className="modes__chip" key={c} data-rise>
                    {c}
                  </li>
                ))}
              </ul>
              <button type="button" className="btn btn--primary modes__cta" onClick={openTrailer}>
                Watch mode trailer <span className="btn__arrow">→</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
