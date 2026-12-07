import { useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { EDITIONS, DEFAULT_EDITION, ROWS, SEASON_3_PASS } from '../data/editions.js'
import { OFFICIAL_SITE, PLATFORMS } from '../content.js'
import '../sections/editions/editions-mobile.css'

gsap.registerPlugin(ScrollTrigger)

/**
 * Section 6 · Choose your edition, phone layout (≤767px): "Editions · phone".
 *
 * One column, no table, no sideways scrolling:
 *   header → 2×2 edition tiles → featured card (what this edition adds over
 *   the previous one, platform picker, Buy) → compact Season 3 Pass row.
 * The featured card updates in place (a ~200 ms fade) when a tile is tapped;
 * the platform picked there drives both buy buttons.
 */

const reduced = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
  new URLSearchParams(window.location.search).has('reduced')

/** Items edition `col` has that the edition before it doesn't. */
const newIn = (col) =>
  ROWS.filter((r) => r.has[col] && !(col > 0 && r.has[col - 1])).map((r) => ({
    id: r.id,
    label: typeof r.has[col] === 'string' ? `${r.label} ${r.has[col]}` : r.label,
  }))

/** 'Season 3 Pass' → ['Season 3', 'Pass'] (the last word goes cyan) */
const splitLast = (text) => {
  const i = text.lastIndexOf(' ')
  return i < 0 ? ['', text] : [text.slice(0, i), text.slice(i + 1)]
}

export default function EditionsMobile() {
  const [editionId, setEditionId] = useState(DEFAULT_EDITION)
  const [platformId, setPlatformId] = useState(PLATFORMS[0].id)

  const sectionRef = useRef(null)
  const tilesRef = useRef(null)
  const featureRef = useRef(null)

  const col = EDITIONS.findIndex((e) => e.id === editionId)
  const edition = EDITIONS[col]
  const platform = PLATFORMS.find((p) => p.id === platformId)
  const chips = newIn(col)
  const [s3Lead, s3Last] = splitLast(SEASON_3_PASS.name)

  // ── entrance: the tiles fade up in a light stagger, once ──────────────────
  useLayoutEffect(() => {
    if (reduced()) return
    const ctx = gsap.context(() => {
      gsap.from(tilesRef.current.children, {
        autoAlpha: 0,
        y: 24,
        duration: 0.5,
        stagger: 0.07,
        ease: 'power2.out',
        clearProps: 'opacity,visibility,transform',
        scrollTrigger: { trigger: tilesRef.current, start: 'top 85%', once: true, refreshPriority: -1 },
      })
    }, sectionRef)
    return () => ctx.revert()
  }, [])

  // ── the featured card's content fades over to the new edition ────────────
  const firstSwap = useRef(true)
  useLayoutEffect(() => {
    if (firstSwap.current) {
      firstSwap.current = false
      return
    }
    if (reduced()) return
    const parts = featureRef.current.querySelectorAll('[data-swap]')
    const tw = gsap.fromTo(parts, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2, ease: 'power1.out', clearProps: 'opacity,visibility' })
    return () => tw.kill()
  }, [editionId])

  return (
    <section className="edm" id="editions" ref={sectionRef} aria-labelledby="editions-title">
      {/* ── header ── */}
      <header className="edm-head">
        <span className="edm-eyebrow">Buy TEKKEN 8</span>
        <h2 className="edm-title" id="editions-title">
          Choose your <span className="edm-accent">edition</span>
        </h2>
      </header>

      {/* ── 2 × 2 edition tiles ── */}
      <div className="edm-tiles" ref={tilesRef} role="group" aria-label="Editions">
        {EDITIONS.map((e) => {
          const on = e.id === editionId
          return (
            <button
              key={e.id}
              type="button"
              className={`edm-tile${on ? ' is-selected' : ''}`}
              aria-pressed={on}
              aria-label={`${e.name} Edition, ${e.price}`}
              onClick={() => setEditionId(e.id)}
            >
              <span className="edm-tile__cover">
                <img src={e.cover} alt="" loading="lazy" decoding="async" />
                <span className={`edm-tag${e.gold ? ' edm-tag--gold' : ''}`}>{e.tag}</span>
              </span>
              <span className="edm-tile__name">{e.name}</span>
              <span className="edm-tile__price">{e.price}</span>
            </button>
          )
        })}
      </div>

      {/* ── featured card: the selected edition ── */}
      <article className="edm-feature" ref={featureRef} aria-labelledby="edm-feature-name" aria-live="polite">
        <div className="edm-banner">
          <img data-swap src={edition.cover} alt="" decoding="async" />
          <span className="edm-banner__line" aria-hidden="true" />
          <span className="edm-tag edm-tag--pink edm-banner__tag">Selected</span>
          <h3 className="edm-banner__name" id="edm-feature-name" data-swap>
            {edition.name} <span className="edm-banner__suffix">Edition</span>
          </h3>
        </div>

        <div className="edm-feature__body">
          <p className="edm-lead" data-swap>
            {col === 0 ? 'Includes' : `Everything in ${EDITIONS[col - 1].name}, plus`}
          </p>
          <ul className="edm-chips" data-swap>
            {chips.map((c) => (
              <li className="edm-chip" key={c.id}>
                <span className="edm-chip__check" aria-hidden="true">
                  ✓
                </span>
                {c.label}
              </li>
            ))}
          </ul>

          <div className="edm-platforms" role="group" aria-label="Platform">
            {PLATFORMS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`edm-platform${p.id === platformId ? ' is-selected' : ''}`}
                aria-pressed={p.id === platformId}
                aria-label={p.name}
                title={p.name}
                onClick={() => setPlatformId(p.id)}
                style={{ '--logo-h': `${Math.round(p.mh * 0.85)}px` }}
              >
                <img src={p.logo} alt="" />
              </button>
            ))}
          </div>

          <a className="btn btn--primary edm-buy" href={OFFICIAL_SITE} target="_blank" rel="noopener noreferrer">
            Buy on {platform.short} <span className="btn__arrow">→</span>
          </a>
        </div>
      </article>

      {/* ── Season 3 Pass: a compact add-on row ── */}
      <article className="edm-s3" aria-labelledby="edm-s3-title">
        <div className="edm-s3__row">
          <img className="edm-s3__thumb" src={SEASON_3_PASS.cover} alt="Season 3 Pass cover art" loading="lazy" decoding="async" />
          <div className="edm-s3__text">
            <span className="edm-tag edm-tag--cyan">Add-on</span>
            <h3 className="edm-s3__title" id="edm-s3-title">
              {s3Lead} <span className="edm-s3__accent">{s3Last}</span>
            </h3>
            <span className="edm-s3__price">{SEASON_3_PASS.price}</span>
            <p className="edm-s3__line">{SEASON_3_PASS.short}</p>
          </div>
        </div>
        <a className="btn edm-s3__buy" href={OFFICIAL_SITE} target="_blank" rel="noopener noreferrer">
          Add on {platform.short} <span className="btn__arrow">→</span>
        </a>
      </article>
    </section>
  )
}
