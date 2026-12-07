import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { DEFAULT_FIGHTER, FIGHTERS } from '../data/fighters.js'
import '../sections/fighters/fighters.css'
import { usePhone } from '../lib/usePhone.js'
import FightersMobile from './FightersMobile.jsx'

/**
 * Section 3 · Fighters ("Characters" artboard).
 *
 * Data-driven from src/data/fighters.js. The stage <img>s are created and
 * animated imperatively (GSAP), so an outgoing and an incoming render can
 * overlap without React re-rendering them; the info and roster are React.
 *
 * Switch (~0.45 s): old render slides out + fades, new one slides in from the
 * side it came from with a small scale-up, the stage light flickers once,
 * the name pops. Reduced motion: instant swap, no flicker.
 */

const DASH = '—'
const show = (v) => v || DASH
const prefersReduced = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
  new URLSearchParams(window.location.search).has('reduced')

/** Load every stage render once the section is near, so switches are instant. */
const preloaded = new Set()
function preloadRenders() {
  for (const f of FIGHTERS) {
    if (!f.render || preloaded.has(f.render)) continue
    preloaded.add(f.render)
    const img = new Image()
    img.decoding = 'async'
    img.src = f.render
  }
}

/** Name pops in with an overshoot; the other lines (and the bio) rise after it. */
function popInfo(tl, info, at) {
  tl.fromTo(
    info.querySelector('[data-pop]'),
    { scale: 1.25, autoAlpha: 0, y: 0 },
    { scale: 1, autoAlpha: 1, duration: 0.3, ease: 'back.out(2.4)' },
    at,
  ).fromTo(
    info.querySelectorAll('[data-rise]'),
    { y: 10, autoAlpha: 0 },
    { y: 0, autoAlpha: 1, duration: 0.25, stagger: 0.03, ease: 'power2.out' },
    at + 0.05,
  )
}

function Tile({ fighter, selected, onPick, tabIndex }) {
  return (
    <button
      type="button"
      className={`roster__tile${selected ? ' is-selected' : ''}`}
      aria-pressed={selected}
      aria-label={fighter.full || fighter.short}
      title={fighter.full || fighter.short}
      tabIndex={tabIndex}
      data-fighter={fighter.id}
      onClick={() => onPick(fighter.id)}
    >
      {fighter.portrait ? (
        <img
          className={`roster__portrait${fighter.face ? ' roster__portrait--focus' : ''}`}
          src={fighter.portrait}
          alt=""
          loading="lazy"
          decoding="async"
          style={fighter.face ? { '--fx': fighter.face.x, '--fy': fighter.face.y } : undefined}
        />
      ) : null}
      <span className={`roster__name${fighter.portrait ? ' roster__name--over' : ''}`}>{fighter.short}</span>
    </button>
  )
}

function FightersDesktop() {
  const [selectedId, setSelectedId] = useState(DEFAULT_FIGHTER)
  // reduced motion: no enter sequence, the stage shows straight away
  const [entered, setEntered] = useState(prefersReduced)
  const sectionRef = useRef(null)
  const stageRef = useRef(null)
  const lightRef = useRef(null)
  const infoRef = useRef(null)
  const rosterRef = useRef(null)
  const prevIndex = useRef(-1)
  const tlRef = useRef(null)
  const focusAfterPick = useRef(false)

  const index = Math.max(
    0,
    FIGHTERS.findIndex((f) => f.id === selectedId),
  )
  const fighter = FIGHTERS[index]
  // The info column trails the stage: on a switch the old name + bio fade
  // out first, then this index catches up and the new ones pop in.
  // (Reduced motion: no fades, the info follows the selection directly.)
  const [infoIndex, setInfoIndex] = useState(index)
  const infoFighter = prefersReduced() ? fighter : FIGHTERS[infoIndex]
  const firstInfo = useRef(true)

  // ── On section enter: tiles stagger up from the bottom, then Jin appears ──
  useEffect(() => {
    const section = sectionRef.current
    const tiles = rosterRef.current.querySelectorAll('.roster__tile')
    if (prefersReduced()) {
      preloadRenders()
      return
    }
    gsap.set(tiles, { autoAlpha: 0, y: 34 })
    gsap.set(infoRef.current, { autoAlpha: 0 })
    // start fetching renders a screen early
    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        near.disconnect()
        preloadRenders()
      },
      { rootMargin: '100% 0px' },
    )
    near.observe(section)
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        io.disconnect()
        gsap.to(tiles, {
          autoAlpha: 1,
          y: 0,
          duration: 0.5,
          ease: 'power3.out',
          stagger: 0.012,
          clearProps: 'transform,opacity,visibility', // hand the lift back to CSS
        })
        gsap.delayedCall(0.45, () => setEntered(true))
      },
      { threshold: 0.3 },
    )
    io.observe(section)
    return () => {
      near.disconnect()
      io.disconnect()
      gsap.killTweensOf(tiles)
    }
  }, [])

  // ── Stage: swap the render ─────────────────────────────────────────────────
  useLayoutEffect(() => {
    if (!entered) return
    const stage = stageRef.current
    const reduced = prefersReduced()
    const first = prevIndex.current === -1
    const dir = Math.sign(index - prevIndex.current) || 1
    prevIndex.current = index

    tlRef.current?.kill()
    const old = [...stage.querySelectorAll('.stage__render')]
    // Each render is a full-stage wrapper (GSAP animates it) holding the
    // centred <img>. The centring lives on the img in CSS, never in a tweened
    // transform: GSAP would bake a -50% offset into px while the image is
    // still 0 px wide (not yet decoded), pushing it off-centre.
    let img = null
    if (fighter.render) {
      img = document.createElement('div')
      img.className = 'stage__render'
      const pic = document.createElement('img')
      pic.className = 'stage__img'
      pic.src = fighter.render
      pic.alt = ''
      pic.decoding = 'async'
      img.appendChild(pic)
      stage.appendChild(img)
    }

    if (reduced) {
      old.forEach((el) => el.remove())
      return
    }

    const tl = gsap.timeline()
    tlRef.current = tl
    old.forEach((el) =>
      tl.to(el, { x: -60 * dir, autoAlpha: 0, duration: 0.2, ease: 'power2.in', onComplete: () => el.remove() }, 0),
    )
    if (img) {
      tl.fromTo(
        img,
        { x: (first ? 0 : 70) * dir, y: first ? 30 : 0, autoAlpha: 0, scale: 0.94 },
        { x: 0, y: 0, autoAlpha: 1, scale: 1, duration: first ? 0.6 : 0.28, ease: 'power3.out' },
        old.length ? 0.16 : 0,
      )
    }
    // the stage light flickers once
    tl.fromTo(
      lightRef.current,
      { opacity: 1 },
      {
        keyframes: [
          { opacity: 0.3, duration: 0.05 },
          { opacity: 1, duration: 0.05 },
          { opacity: 0.55, duration: 0.04 },
          { opacity: 1, duration: 0.07 },
        ],
        ease: 'none',
      },
      0.08,
    )
    // info: first time, pop straight in; on a switch, fade the old name + bio
    // out, then let the info column catch up (its effect pops the new ones in)
    const info = infoRef.current
    tl.set(info, { autoAlpha: 1 }, 0)
    if (first) {
      popInfo(tl, info, 0.15)
    } else {
      tl.to(
        info.querySelectorAll('[data-pop], [data-rise]'),
        { autoAlpha: 0, y: -6, duration: 0.12, ease: 'power1.in', onComplete: () => setInfoIndex(index) },
        0,
      )
    }
  }, [index, entered, fighter.render])

  // ── Info: the new name pops, the rest (bio included) rises in after it ──────
  useLayoutEffect(() => {
    if (firstInfo.current) {
      firstInfo.current = false
      return
    }
    if (prefersReduced()) return
    const tl = gsap.timeline()
    popInfo(tl, infoRef.current, 0)
    return () => tl.kill()
  }, [infoIndex])

  useEffect(() => () => tlRef.current?.kill(), [])

  // keep keyboard focus on the newly selected tile
  useEffect(() => {
    if (!focusAfterPick.current) return
    focusAfterPick.current = false
    rosterRef.current.querySelector(`[data-fighter="${selectedId}"]`)?.focus()
  }, [selectedId])

  const pick = (id) => {
    if (id !== selectedId) setSelectedId(id)
  }

  // ── Arrow keys move through the roster (grid-aware: 11 cols desktop, 4 phone)
  const onKeyDown = (e) => {
    const cols = getComputedStyle(rosterRef.current).gridTemplateColumns.split(' ').length || 1
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.key]
    let next
    if (step) next = index + step
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = FIGHTERS.length - 1
    else return
    e.preventDefault()
    if (next < 0 || next >= FIGHTERS.length) return // the "?" tile and beyond: not selectable
    focusAfterPick.current = true
    setSelectedId(FIGHTERS[next].id)
  }

  return (
    <section className="fighters" id="fighters" ref={sectionRef} aria-labelledby="fighters-title">
      <img className="fighters__bg" src="/assets/characters-bg.webp" alt="" loading="lazy" decoding="async" />
      <div className="fighters__shade" aria-hidden="true" />
      <div className="fighters__light" ref={lightRef} aria-hidden="true" />

      <h2 className="fighters__title" id="fighters-title">
        Fighters
      </h2>

      {/* the selected fighter standing under the spotlight (images added by the effect above) */}
      <div className="fighters__stage" ref={stageRef} aria-hidden="true" />

      <div className="fighters__info" ref={infoRef} aria-live="polite">
        <span className="fighters__short" data-pop>
          {infoFighter.short}
        </span>
        <span className="fighters__full" data-rise>
          {show(infoFighter.full)}
        </span>
        <span className="fighters__label" data-rise>
          Fighting style
        </span>
        <span className="fighters__value" data-rise>
          {show(infoFighter.style)}
        </span>
        <span className="fighters__label" data-rise>
          Origin
        </span>
        <span className="fighters__value" data-rise>
          {show(infoFighter.origin)}
        </span>
        {/* no bio → no divider, no paragraph */}
        {infoFighter.bio ? (
          <>
            <span className="fighters__divider" data-rise aria-hidden="true" />
            <p className="fighters__bio" data-rise>
              {infoFighter.bio}
            </p>
          </>
        ) : null}
      </div>

      <div
        className="roster"
        ref={rosterRef}
        role="group"
        aria-label="Choose a fighter (arrow keys move)"
        onKeyDown={onKeyDown}
        data-lenis-prevent
      >
        {FIGHTERS.map((f) => (
          <Tile key={f.id} fighter={f} selected={f.id === selectedId} onPick={pick} tabIndex={f.id === selectedId ? 0 : -1} />
        ))}
        <button type="button" className="roster__tile roster__tile--next" disabled aria-label="Coming next season" title="Coming next season">
          <span aria-hidden="true">?</span>
        </button>
      </div>
    </section>
  )
}

/** Phones (≤767px) get their own layout; laptops and desktops keep the stage. */
export default function Fighters() {
  return usePhone() ? <FightersMobile /> : <FightersDesktop />
}
