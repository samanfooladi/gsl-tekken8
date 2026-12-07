import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { EDITIONS, DEFAULT_EDITION, ROWS, SEASON_3_PASS } from '../data/editions.js'
import { OFFICIAL_SITE, PLATFORMS } from '../content.js'
import '../sections/editions/editions.css'
import { usePhone } from '../lib/usePhone.js'
import EditionsMobile from './EditionsMobile.jsx'

gsap.registerPlugin(ScrollTrigger)

/**
 * Section 6 · Choose your edition ("Editions" / "EditionsMobile" artboards).
 *
 * Data-driven from src/data/editions.js.
 *
 * Desktop: header + 3-step indicator, a row of 4 edition cards, then the
 * comparison <table> beside a sticky summary card (included list, platform
 * picker, buy button). Below a divider, the Season 3 Pass banner (cyan: an
 * add-on, not an edition), which uses the platform picked above.
 *
 * Phone: the cards become a sideways-scrolling row of chips, the summary card
 * follows, and the table opens in a full-screen sheet ("Compare all editions").
 *
 * Motion: entrance on scroll (title wipe, cards stagger up, table rows one by
 * one); on switch, one highlight slides to the new table column, the column's
 * ✓ marks pop in / the old ones fade, the price counts and the included list
 * re-staggers. Cards tilt in 3D with a glare on hover. The S3 banner slides
 * in from the right under a cyan scanline sweep; its cover zooms slowly while
 * on screen. Reduced motion: all of that becomes instant.
 */

const prefersReduced = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
  new URLSearchParams(window.location.search).has('reduced')

const canHover = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches

const STEPS = ['Edition', 'Platform', 'Store']

/** Everything an edition includes, as list items for the summary card. */
const includedIn = (col) =>
  ROWS.filter((r) => r.has[col]).map((r) => ({
    id: r.id,
    label: r.label,
    note: typeof r.has[col] === 'string' ? r.has[col] : r.note,
  }))

/** '$69.99' → { pre: '$', value: 69.99, post: '', decimals: 2 }; '[PRICE]' → null */
function parsePrice(text) {
  const m = /^(\D*?)(\d[\d,]*(?:\.(\d+))?)(.*)$/.exec(text)
  if (!m) return null
  return { pre: m[1], value: parseFloat(m[2].replace(/,/g, '')), post: m[4], decimals: m[3]?.length ?? 0 }
}

/** The ✓ / — / '72 h' of one table cell. */
function Mark({ value }) {
  if (value === true)
    return (
      <span className="ed-mark ed-mark--yes">
        <span aria-hidden="true">✓</span>
        <span className="sr-only">Included</span>
      </span>
    )
  if (value === false)
    return (
      <span className="ed-mark ed-mark--no">
        <span aria-hidden="true">—</span>
        <span className="sr-only">Not included</span>
      </span>
    )
  return <span className="ed-mark ed-mark--text">{value}</span>
}

/**
 * The comparison table. Used twice: inline on desktop, in the sheet on phones.
 * One highlight element sits behind the selected column and slides to the
 * next one; the selected column's marks are "lit".
 */
function CompareTable({ col, reduced, tableRef }) {
  const wrapRef = useRef(null)
  const hlRef = useRef(null)
  const shownCol = useRef(null)

  // move the highlight onto column `col` (animated after the first time)
  const place = useCallback(
    (animate) => {
      const wrap = wrapRef.current
      const th = wrap?.querySelector(`th[data-col="${col}"]`)
      if (!th || !th.offsetWidth) return
      const w = wrap.getBoundingClientRect()
      const r = th.getBoundingClientRect()
      const to = { x: r.left - w.left, width: r.width }
      if (animate) gsap.to(hlRef.current, { ...to, duration: 0.55, ease: 'power3.inOut', overwrite: true })
      else gsap.set(hlRef.current, to)
    },
    [col],
  )

  useLayoutEffect(() => {
    const first = shownCol.current === null
    const from = shownCol.current
    shownCol.current = col
    place(!first && !reduced)
    if (first || reduced) return

    // marks that turn on pop in; the ones that turn off fade back
    const wrap = wrapRef.current
    const on = wrap.querySelectorAll(`td[data-col="${col}"] .ed-mark--yes, td[data-col="${col}"] .ed-mark--text`)
    const off = wrap.querySelectorAll(`td[data-col="${from}"] .ed-mark--yes, td[data-col="${from}"] .ed-mark--text`)
    gsap.fromTo(
      on,
      { scale: 0.3, autoAlpha: 0 },
      { scale: 1, autoAlpha: 1, duration: 0.45, ease: 'back.out(2.6)', stagger: 0.035, delay: 0.12, clearProps: 'all' },
    )
    gsap.fromTo(off, { autoAlpha: 1 }, { autoAlpha: 0.15, duration: 0.18, ease: 'power1.in', yoyo: true, repeat: 1, clearProps: 'all' })
  }, [col, reduced, place])

  // keep the highlight on its column when the layout changes
  useEffect(() => {
    const ro = new ResizeObserver(() => place(false))
    ro.observe(wrapRef.current)
    return () => ro.disconnect()
  }, [place])

  return (
    <div className="ed-table" ref={wrapRef}>
      <span className="ed-table__hl" ref={hlRef} aria-hidden="true" />
      <table ref={tableRef}>
        <caption className="sr-only">What each TEKKEN 8 edition includes</caption>
        <thead>
          <tr>
            <th scope="col" className="ed-table__corner">
              <span className="sr-only">Content</span>
            </th>
            {EDITIONS.map((e, i) => (
              <th scope="col" key={e.id} data-col={i} className={i === col ? 'is-selected' : undefined}>
                {e.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map((r) => (
            <tr key={r.id} className={r.has[col] ? 'is-in' : 'is-out'}>
              <th scope="row">
                <span className="ed-table__label">{r.label}</span>
                {r.note ? <span className="ed-table__note">{r.note}</span> : null}
              </th>
              {r.has.map((v, i) => (
                <td key={EDITIONS[i].id} data-col={i} className={i === col ? 'is-selected' : undefined}>
                  <Mark value={v} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Toggle button for one edition. Tilts toward the pointer, with a glare. */
function EditionCard({ edition, selected, onPick, reduced }) {
  const ref = useRef(null)

  const onMove = (e) => {
    if (reduced || !canHover()) return
    const el = ref.current
    const r = el.getBoundingClientRect()
    const px = (e.clientX - r.left) / r.width
    const py = (e.clientY - r.top) / r.height
    el.style.setProperty('--gx', `${px * 100}%`)
    el.style.setProperty('--gy', `${py * 100}%`)
    gsap.to(el, {
      rotateY: (px - 0.5) * 10,
      rotateX: (0.5 - py) * 8,
      transformPerspective: 900,
      duration: 0.4,
      ease: 'power2.out',
      overwrite: 'auto',
    })
  }
  const onLeave = () => {
    if (reduced) return
    gsap.to(ref.current, { rotateX: 0, rotateY: 0, duration: 0.6, ease: 'power3.out', overwrite: 'auto' })
  }

  return (
    <button
      ref={ref}
      type="button"
      className={`ed-card${selected ? ' is-selected' : ''}`}
      aria-pressed={selected}
      onClick={() => onPick(edition.id)}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      data-card
    >
      <span className="ed-card__inner">
        <span className="ed-card__media">
          <img src={edition.cover} alt="" loading="lazy" decoding="async" />
          <span className="ed-card__glare" aria-hidden="true" />
        </span>
        <span className={`ed-card__tag${edition.gold ? ' ed-card__tag--gold' : ''}`}>{edition.tag}</span>
        <span className="ed-card__body">
          <span className="ed-card__name">
            {edition.name}
            <span className="ed-card__suffix"> Edition</span>
          </span>
          <span className="ed-card__price">{edition.price}</span>
        </span>
      </span>
    </button>
  )
}

/** The three platform logo toggles (summary card). */
function PlatformPicker({ platform, onPick }) {
  return (
    <div className="ed-platforms" role="group" aria-label="Platform">
      {PLATFORMS.map((p) => (
        <button
          key={p.id}
          type="button"
          className={`ed-platform${p.id === platform ? ' is-selected' : ''}`}
          aria-pressed={p.id === platform}
          aria-label={p.name}
          title={p.name}
          onClick={() => onPick(p.id)}
          style={{ '--logo-h': `${p.mh}px` }}
        >
          <img src={p.logo} alt="" />
        </button>
      ))}
    </div>
  )
}

function EditionsDesktop() {
  const [reduced] = useState(prefersReduced)
  const [editionId, setEditionId] = useState(DEFAULT_EDITION)
  const [platformId, setPlatformId] = useState(PLATFORMS[0].id)
  // 1 Edition › 2 Platform › 3 Store: moves on as the user makes each choice
  const [step, setStep] = useState(1)
  const [sheetOpen, setSheetOpen] = useState(false)

  const sectionRef = useRef(null)
  const titleRef = useRef(null)
  const cardsRef = useRef(null)
  const tableRef = useRef(null)
  const priceRef = useRef(null)
  const listRef = useRef(null)
  const s3Ref = useRef(null)
  const sheetRef = useRef(null)

  const col = EDITIONS.findIndex((e) => e.id === editionId)
  const edition = EDITIONS[col]
  const platform = PLATFORMS.find((p) => p.id === platformId)
  const included = includedIn(col)

  const pickEdition = (id) => {
    setEditionId(id)
    setStep((s) => Math.max(s, 2))
  }
  const pickPlatform = (id) => {
    setPlatformId(id)
    setStep(3)
  }

  // ── entrance: title wipe, cards stagger up, then table rows ──────────────
  useLayoutEffect(() => {
    if (reduced) return
    const section = sectionRef.current
    const cards = cardsRef.current.querySelectorAll('[data-card]')
    const rows = tableRef.current.querySelectorAll('tr')
    const grid = section.querySelector('.editions__grid')
    const summary = section.querySelector('.ed-summary')
    const st = { start: 'top 75%', once: true, refreshPriority: -1 }

    const ctx = gsap.context(() => {
      gsap
        .timeline({ scrollTrigger: { trigger: section, ...st } })
        .fromTo(
          titleRef.current,
          { clipPath: 'inset(0% 100% 0% 0%)' },
          { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.8, ease: 'power3.inOut', clearProps: 'clipPath' },
        )
        .from('.ed-steps li', { autoAlpha: 0, x: 16, duration: 0.4, stagger: 0.08, ease: 'power2.out', clearProps: 'all' }, 0.3)
        .from(cards, { autoAlpha: 0, y: 48, duration: 0.7, stagger: 0.09, ease: 'power3.out', clearProps: 'opacity,visibility,y' }, 0.35)

      gsap
        .timeline({ scrollTrigger: { trigger: grid, ...st, start: 'top 85%' } })
        .from(rows, { autoAlpha: 0, x: -14, duration: 0.4, stagger: 0.05, ease: 'power2.out', clearProps: 'all' })
        .from(summary, { autoAlpha: 0, y: 32, duration: 0.6, ease: 'power3.out', clearProps: 'all' }, 0.1)
    }, section)
    return () => ctx.revert()
  }, [reduced])

  // ── S3 banner: slide in from the right under a scanline; cover zooms ─────
  useLayoutEffect(() => {
    if (reduced) return
    const s3 = s3Ref.current
    const ctx = gsap.context(() => {
      gsap
        .timeline({ scrollTrigger: { trigger: s3, start: 'top 85%', once: true, refreshPriority: -1 } })
        .from(s3, { autoAlpha: 0, x: 120, duration: 0.9, ease: 'power3.out', clearProps: 'opacity,visibility,transform' })
        .fromTo('.s3__sweep', { xPercent: -100, autoAlpha: 1 }, { xPercent: 100, duration: 1.1, ease: 'power2.inOut' }, 0.25)
        .set('.s3__sweep', { autoAlpha: 0 })
        .from('.s3__item', { autoAlpha: 0, y: 12, duration: 0.4, stagger: 0.06, ease: 'power2.out', clearProps: 'all' }, 0.6)

      // a slow push-in on the cover, only while the banner is on screen
      const zoom = gsap.to('.s3__cover img', {
        scale: 1.14,
        duration: 18,
        ease: 'sine.inOut',
        yoyo: true,
        repeat: -1,
        paused: true,
      })
      ScrollTrigger.create({
        trigger: s3,
        start: 'top bottom',
        end: 'bottom top',
        refreshPriority: -1,
        onToggle: (self) => (self.isActive ? zoom.play() : zoom.pause()),
      })
    }, s3)
    return () => ctx.revert()
  }, [reduced])

  // ── summary: price counts up, included list re-staggers ──────────────────
  // (the price text is written here, not by React, so the count can tick)
  const shownPrice = useRef(null)
  const firstSwap = useRef(true)
  useLayoutEffect(() => {
    const el = priceRef.current
    const to = parsePrice(edition.price)
    const from = shownPrice.current
    shownPrice.current = to
    el.textContent = edition.price
    if (firstSwap.current || reduced) {
      firstSwap.current = false
      return
    }

    let tween
    if (to && from) {
      // count from the old figure to the new one
      const o = { v: from.value }
      const show = () => (el.textContent = `${to.pre}${o.v.toFixed(to.decimals)}${to.post}`)
      show()
      tween = gsap.to(o, { v: to.value, duration: 0.6, ease: 'power2.out', onUpdate: show })
    } else {
      // no figure yet ([PRICE]): a quick flick instead
      tween = gsap.fromTo(el, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power2.out', clearProps: 'all' })
    }
    const items = listRef.current.querySelectorAll('li')
    const list = gsap.fromTo(
      items,
      { autoAlpha: 0, x: 12 },
      { autoAlpha: 1, x: 0, duration: 0.3, ease: 'power2.out', stagger: 0.035, clearProps: 'all' },
    )
    return () => {
      tween.kill()
      list.kill()
    }
  }, [edition.price, editionId, reduced])

  // phone: keep the selected chip in view (scrolls the row only). Not on
  // load: the row starts at Standard so it reads in order.
  const firstChip = useRef(true)
  useEffect(() => {
    if (firstChip.current) {
      firstChip.current = false
      return
    }
    const row = cardsRef.current
    if (row.scrollWidth <= row.clientWidth) return
    const card = row.children[col]
    const left = card.offsetLeft - (row.clientWidth - card.offsetWidth) / 2
    row.scrollTo({ left, behavior: reduced ? 'auto' : 'smooth' })
  }, [col, reduced])

  // ── phone: the comparison sheet ──────────────────────────────────────────
  const openSheet = () => {
    sheetRef.current.showModal()
    setSheetOpen(true)
  }
  useEffect(() => {
    const d = sheetRef.current
    const onClose = () => setSheetOpen(false)
    d.addEventListener('close', onClose)
    return () => d.removeEventListener('close', onClose)
  }, [])
  // the sheet is for phones: close it if the screen grows past that
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)')
    const onChange = () => mq.matches && sheetRef.current.open && sheetRef.current.close()
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  return (
    <section className="editions" id="editions" ref={sectionRef} aria-labelledby="editions-title">
      <div className="editions__scan" aria-hidden="true" />

      {/* ── header ───────────────────────────────────────────────────────── */}
      <header className="editions__head">
        <div className="editions__titles">
          <span className="editions__eyebrow">Buy TEKKEN 8</span>
          <h2 className="editions__title" id="editions-title" ref={titleRef}>
            Choose your <span className="editions__accent">edition</span>
          </h2>
        </div>
        <ol className="ed-steps" aria-label="Purchase steps">
          {STEPS.map((s, i) => (
            <li
              key={s}
              className={i + 1 === step ? 'is-current' : i + 1 < step ? 'is-done' : undefined}
              aria-current={i + 1 === step ? 'step' : undefined}
            >
              <span className="ed-steps__n">{i + 1}</span>
              <span className="ed-steps__label">{s}</span>
              {i < STEPS.length - 1 ? (
                <span className="ed-steps__sep" aria-hidden="true">
                  ›
                </span>
              ) : null}
            </li>
          ))}
        </ol>
      </header>

      {/* ── edition cards ────────────────────────────────────────────────── */}
      <div className="ed-cards" ref={cardsRef} role="group" aria-label="Editions" data-lenis-prevent-horizontal>
        {EDITIONS.map((e) => (
          <EditionCard key={e.id} edition={e} selected={e.id === editionId} onPick={pickEdition} reduced={reduced} />
        ))}
      </div>

      {/* ── comparison table | summary card ─────────────────────────────── */}
      <div className="editions__grid">
        <div className="ed-compare">
          <CompareTable col={col} reduced={reduced} tableRef={tableRef} />
        </div>

        <aside className="ed-summary" aria-labelledby="ed-summary-name">
          <span className="ed-summary__line" aria-hidden="true" />
          <div className="ed-summary__head">
            <div>
              <span className="ed-summary__eyebrow">Your edition</span>
              <h3 className="ed-summary__name" id="ed-summary-name">
                {edition.name} <span className="ed-summary__suffix">Edition</span>
              </h3>
              <span className={`ed-summary__tag${edition.gold ? ' ed-summary__tag--gold' : ''}`}>{edition.tag}</span>
            </div>
            <span className="ed-summary__price" ref={priceRef} />
          </div>

          <span className="ed-summary__label">What’s included</span>
          <ul className="ed-summary__list" ref={listRef}>
            {included.map((it) => (
              <li key={it.id}>
                <span className="ed-summary__check" aria-hidden="true">
                  ✓
                </span>
                <span>
                  {it.label}
                  {it.note ? <span className="ed-summary__note"> · {it.note}</span> : null}
                </span>
              </li>
            ))}
          </ul>

          <span className="ed-summary__label" id="ed-platform-label">
            Platform
          </span>
          <PlatformPicker platform={platformId} onPick={pickPlatform} />

          <a className="btn btn--primary ed-summary__buy" href={OFFICIAL_SITE} target="_blank" rel="noopener noreferrer">
            Buy on {platform.short} <span className="btn__arrow">→</span>
          </a>

          <button type="button" className="btn btn--outline ed-summary__compare" onClick={openSheet} aria-haspopup="dialog">
            Compare all editions
          </button>
        </aside>
      </div>

      {/* ── phone: comparison sheet ─────────────────────────────────────── */}
      <dialog className="ed-sheet" ref={sheetRef} aria-labelledby="ed-sheet-title">
        <div className="ed-sheet__head">
          <h3 className="ed-sheet__title" id="ed-sheet-title">
            Compare <span className="editions__accent">editions</span>
          </h3>
          <button type="button" className="ed-sheet__close" onClick={() => sheetRef.current.close()} aria-label="Close comparison">
            ✕
          </button>
        </div>
        <div className="ed-sheet__body" data-lenis-prevent>
          {sheetOpen ? <CompareTable col={col} reduced={reduced} /> : null}
        </div>
      </dialog>

      {/* ── divider ──────────────────────────────────────────────────────── */}
      <div className="ed-divider">
        <span>Already own TEKKEN 8?</span>
      </div>

      {/* ── Season 3 Pass (add-on, not an edition) ──────────────────────── */}
      <article className="s3" ref={s3Ref} aria-labelledby="s3-title">
        <span className="s3__sweep" aria-hidden="true" />
        <div className="s3__cover">
          <img src={SEASON_3_PASS.cover} alt="Season 3 Pass cover art" loading="lazy" decoding="async" />
          <span className="s3__tag">{SEASON_3_PASS.tag}</span>
        </div>

        <div className="s3__main">
          <span className="s3__eyebrow">Add-on</span>
          <h3 className="s3__title" id="s3-title">
            {SEASON_3_PASS.name}
          </h3>
          <ul className="s3__items">
            {SEASON_3_PASS.items.map((it) => (
              <li className="s3__item" key={it.label}>
                <span className="s3__item-label">{it.label}</span>
                {it.note ? <span className="s3__item-note">{it.note}</span> : null}
              </li>
            ))}
          </ul>
        </div>

        <div className="s3__side">
          <span className="s3__price">{SEASON_3_PASS.price}</span>
          <p className="s3__requires">{SEASON_3_PASS.requires}</p>
          <p className="s3__fine">{SEASON_3_PASS.fine}</p>
          <a className="btn s3__buy" href={OFFICIAL_SITE} target="_blank" rel="noopener noreferrer">
            Add on {platform.short} <span className="btn__arrow">→</span>
          </a>
        </div>
      </article>
    </section>
  )
}

/** Phones (≤767px) get their own layout; laptops and desktops keep the table. */
export default function Editions() {
  return usePhone() ? <EditionsMobile /> : <EditionsDesktop />
}
