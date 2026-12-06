import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { FaFacebookF, FaInstagram, FaTiktok, FaXTwitter, FaYoutube } from 'react-icons/fa6'
import {
  FOOTER_GAME_LINKS,
  FOOTER_LEGAL_LINKS,
  FOOTER_SUPPORT_LINKS,
  OFFICIAL_SITE,
  PLATFORMS,
  SOCIAL_LINKS,
} from '../content.js'
import { MQ } from '../config.js'
import '../sections/footer/footer.css'

gsap.registerPlugin(ScrollTrigger)

/**
 * Section 7 · Footer ("Footer" 1440×796 / "FooterMobile" 390×1059 artboards).
 *
 *  1  pink→cyan line along the top edge (draws left → right on enter)
 *  2  CTA: "Ready to fight?" (letter-by-letter reveal, shake on "fight?"),
 *     Choose your edition (Lenis anchor to #editions) + Watch trailer (opens
 *     the Hero's trailer <dialog>), "Out now on" platform logos
 *  3  four columns: brand + socials · Game · Support · Newsletter
 *     (phones: Game / Support become GSAP height accordions)
 *  4  bottom bar: legal links + copyright · credit box → tekken.com
 *
 * Reduced motion: no scroll reveal, accordions snap, hover effects are static.
 */

const ICONS = { x: FaXTwitter, youtube: FaYoutube, instagram: FaInstagram, facebook: FaFacebookF, tiktok: FaTiktok }
const LOGO = '/assets/tekken8-logo-white.png'
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

const isExternal = (href) => /^https?:/.test(href)
const extProps = (href) => (isExternal(href) ? { target: '_blank', rel: 'noopener noreferrer' } : {})
const reducedNow = () => window.matchMedia(MQ.reduced).matches

function useMedia(query) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const on = () => setMatches(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [query])
  return matches
}

/** One letter per span, so GSAP can reveal them one by one. */
function Letters({ text }) {
  return [...text].map((ch, i) => (
    // Front Lines has a decorative glyph for "?", so it's set in Barlow Condensed
    <span className={ch === '?' ? 'ft-char ft-char--q' : 'ft-char'} key={i}>
      {ch}
    </span>
  ))
}

function Platforms() {
  return (
    <div className="footer__platforms">
      <span className="footer__platforms-label">Out now on</span>
      <ul className="footer__platform-list">
        {PLATFORMS.map((p) => (
          <li key={p.id}>
            <img src={p.logo} alt={p.name} style={{ height: p.h * 0.75 }} loading="lazy" decoding="async" />
          </li>
        ))}
      </ul>
    </div>
  )
}

/** A heading + link list. On phones the heading becomes an accordion toggle. */
function LinkGroup({ title, links, mobile }) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const panelRef = useRef(null)
  const first = useRef(true)

  useLayoutEffect(() => {
    const panel = panelRef.current
    if (!mobile) {
      gsap.killTweensOf(panel)
      gsap.set(panel, { clearProps: 'height,opacity,visibility' })
      first.current = true
      return
    }
    const to = open ? { height: 'auto', autoAlpha: 1 } : { height: 0, autoAlpha: 0 }
    if (first.current || reducedNow()) {
      gsap.set(panel, to)
      first.current = false
      return
    }
    gsap.to(panel, { ...to, duration: 0.45, ease: open ? 'power3.out' : 'power2.inOut', overwrite: true })
  }, [open, mobile])

  return (
    <nav className="footer__col ft-group" aria-labelledby={`${id}-h`} data-rise>
      <h3 className="footer__heading" id={`${id}-h`}>
        {mobile ? (
          <button
            type="button"
            className="ft-group__toggle"
            aria-expanded={open}
            aria-controls={`${id}-p`}
            onClick={() => setOpen((o) => !o)}
          >
            {title}
            <span className="ft-group__sign" aria-hidden="true" />
          </button>
        ) : (
          title
        )}
      </h3>
      <div className="ft-group__panel" id={`${id}-p`} ref={panelRef}>
        <ul className="ft-links">
          {links.map((l) => (
            <li key={l.label}>
              <a className="ft-link" href={l.href} {...extProps(l.href)}>
                {l.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  )
}

function Newsletter() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState('idle') // idle | error | done
  const inputId = useId()

  const submit = (e) => {
    e.preventDefault()
    if (!EMAIL_RE.test(email.trim())) {
      setStatus('error')
      return
    }
    setStatus('done')
    setEmail('')
  }

  return (
    <div className="footer__col footer__news" data-rise>
      <h3 className="footer__heading footer__heading--cyan">Newsletter</h3>
      <p className="footer__text">News, patch notes and tournament drops, straight to your inbox.</p>
      <form className="ft-form" onSubmit={submit} noValidate>
        <label className="sr-only" htmlFor={inputId}>
          Email address
        </label>
        <input
          id={inputId}
          className="ft-form__input"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="Your email"
          value={email}
          aria-invalid={status === 'error'}
          aria-describedby={`${inputId}-msg`}
          onChange={(e) => {
            setEmail(e.target.value)
            if (status !== 'idle') setStatus('idle')
          }}
        />
        <button className="ft-form__btn" type="submit">
          Subscribe
        </button>
      </form>
      <p id={`${inputId}-msg`} className={`ft-form__msg ft-form__msg--${status}`} role="status" aria-live="polite">
        {status === 'error' && 'Please enter a valid email address.'}
        {status === 'done' && 'You’re in. Watch your inbox for the next round.'}
      </p>
      <p className="footer__note">18+ only</p>
    </div>
  )
}

export default function Footer() {
  const rootRef = useRef(null)
  const mobile = useMedia(MQ.mobile)

  // Scroll-in: line draws, title letters rise, "fight?" shakes, blocks stagger up.
  useLayoutEffect(() => {
    const mm = gsap.matchMedia()
    mm.add(MQ.motion, () => {
      const q = gsap.utils.selector(rootRef)
      const tl = gsap.timeline({
        defaults: { ease: 'power3.out' },
        scrollTrigger: { trigger: rootRef.current, start: 'top 85%', once: true },
      })
      tl.from(q('.footer__line'), { scaleX: 0, duration: 1.1, ease: 'power4.inOut' }, 0)
        .from(q('.footer__eyebrow'), { autoAlpha: 0, y: 14, duration: 0.6 }, 0.15)
        .from(q('.ft-char'), { yPercent: 110, autoAlpha: 0, rotate: 6, duration: 0.55, stagger: 0.035 }, 0.25)
        .to(q('.footer__fight'), {
          keyframes: { x: [0, -6, 5, -4, 3, -1, 0], rotate: [0, -1.5, 1.2, -0.8, 0.4, 0, 0] },
          duration: 0.45,
          ease: 'none',
        })
        .from(q('[data-rise]'), { autoAlpha: 0, y: 32, duration: 0.7, stagger: 0.08, clearProps: 'transform' }, 0.55)
        .from(q('.footer__bottom'), { autoAlpha: 0, duration: 0.6 }, '-=0.3')
    })
    return () => mm.revert()
  }, [])

  const openTrailer = () => {
    const d = document.querySelector('dialog.trailer')
    if (!d) {
      window.open(OFFICIAL_SITE, '_blank', 'noopener')
      return
    }
    d.showModal()
    d.dispatchEvent(new Event('open-trailer'))
  }

  return (
    <footer className="footer" ref={rootRef} aria-labelledby="footer-title">
      <div className="footer__scan" aria-hidden="true" />
      <div className="footer__line" aria-hidden="true" />

      <div className="footer__inner">
        {/* ── CTA ─────────────────────────────────────────────────────── */}
        <div className="footer__cta">
          <div className="footer__titles">
            <p className="footer__eyebrow">The King of Iron Fist Tournament awaits</p>
            <h2 className="footer__title" id="footer-title" aria-label="Ready to fight?">
              <span className="ft-word" aria-hidden="true">
                <Letters text="Ready" />
              </span>{' '}
              <span className="ft-word" aria-hidden="true">
                <Letters text="to" />
              </span>{' '}
              <span className="ft-word footer__fight" aria-hidden="true">
                <Letters text="fight?" />
              </span>
            </h2>
          </div>

          <div className="footer__actions">
            <div className="footer__btns" data-rise>
              <a className="ft-btn ft-btn--primary" href="#editions">
                Choose your edition <span className="ft-btn__arrow" aria-hidden="true">→</span>
              </a>
              <button type="button" className="ft-btn ft-btn--outline" onClick={openTrailer} aria-haspopup="dialog">
                <svg width="11" height="13" viewBox="0 0 14 16" aria-hidden="true">
                  <path d="M0 0l14 8-14 8z" fill="currentColor" />
                </svg>
                Watch trailer
              </button>
            </div>
            <div data-rise>
              <Platforms />
            </div>
          </div>
        </div>

        <hr className="footer__rule" />

        {/* ── columns ─────────────────────────────────────────────────── */}
        <div className="footer__cols">
          <div className="footer__col footer__brand" data-rise>
            <a href="#top" className="footer__logo-link" aria-label="TEKKEN 8, back to top">
              <img className="footer__logo" src={LOGO} alt="" width="200" height="70" loading="lazy" decoding="async" />
            </a>
            <p className="footer__text">The legendary fighting game series, reborn on new-gen power.</p>
            <ul className="ft-socials">
              {SOCIAL_LINKS.map(({ id, label, href }) => {
                const Icon = ICONS[id]
                return (
                  <li key={id}>
                    <a className="ft-social" href={href} target="_blank" rel="noopener noreferrer" aria-label={label}>
                      <Icon aria-hidden="true" focusable="false" />
                    </a>
                  </li>
                )
              })}
            </ul>
          </div>

          <LinkGroup title="Game" links={FOOTER_GAME_LINKS} mobile={mobile} />
          <LinkGroup title="Support" links={FOOTER_SUPPORT_LINKS} mobile={mobile} />
          <Newsletter />
        </div>

        {/* ── bottom bar ──────────────────────────────────────────────── */}
        <div className="footer__bottom">
          <div className="footer__legal">
            <nav aria-label="Legal">
              <ul className="footer__legal-links">
                {FOOTER_LEGAL_LINKS.map((l) => (
                  <li key={l.label}>
                    <a className="ft-link ft-link--small" href={l.href} {...extProps(l.href)}>
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
            <p className="footer__copy">TEKKEN™8 &amp; ©Bandai Namco Entertainment Inc.</p>
          </div>

          <a className="footer__credit" href={OFFICIAL_SITE} target="_blank" rel="noopener">
            <span>Unofficial redesign concept by Saman · see the official site</span>
            <strong>
              tekken.com <span aria-hidden="true">↗</span>
            </strong>
          </a>
        </div>
      </div>
    </footer>
  )
}
