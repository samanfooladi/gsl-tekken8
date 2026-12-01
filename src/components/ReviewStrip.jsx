import { forwardRef, useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { REVIEWS } from '../content.js'
import { prefersReducedMotion } from '../lib/media.js'

function ScoreList({ clone = false }) {
  return (
    <ul className={`reviews__list${clone ? ' reviews__list--clone' : ''}`} aria-hidden={clone || undefined}>
      {REVIEWS.map((r) => (
        <li className="score" key={r.outlet}>
          <span className="score__num">
            {r.score}
            <span className="score__slash">/</span>
            {r.of}
          </span>
          <span className="score__outlet">{r.outlet}</span>
          {!clone && <span className="sr-only">, </span>}
        </li>
      ))}
    </ul>
  )
}

/**
 * Static and evenly spread while it fits (desktop, as designed).
 * When it doesn't (phone, narrow tablet) the label stays put and the scores loop right → left.
 */
const ReviewStrip = forwardRef(function ReviewStrip(_, ref) {
  const stripRef = useRef(null)
  const labelRef = useRef(null)
  const listRef = useRef(null)
  const trackRef = useRef(null)
  const [marquee, setMarquee] = useState(false)

  const setRefs = (el) => {
    stripRef.current = el
    if (typeof ref === 'function') ref(el)
    else if (ref) ref.current = el
  }

  // does the static row fit? (sum of natural item widths + a minimum gap)
  useLayoutEffect(() => {
    const strip = stripRef.current
    const measure = () => {
      const items = listRef.current.querySelectorAll('.score')
      let need = labelRef.current.offsetWidth
      for (const li of items) need += li.scrollWidth - parseFloat(getComputedStyle(li).paddingLeft) + 28
      setMarquee(need > strip.clientWidth)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(strip)
    document.fonts?.ready.then(measure)
    return () => ro.disconnect()
  }, [])

  // the loop: two copies, xPercent -50, linear
  useEffect(() => {
    if (!marquee || prefersReducedMotion()) return
    const track = trackRef.current
    const viewport = track.parentElement
    const tween = gsap.fromTo(track, { xPercent: 0 }, { xPercent: -50, ease: 'none', duration: 25, repeat: -1 })

    const ease = (timeScale) => gsap.to(tween, { timeScale, duration: 0.6, overwrite: true })
    const onDown = (e) => {
      if (e.pointerType !== 'mouse') {
        gsap.killTweensOf(tween)
        tween.pause()
      }
    }
    const onUp = (e) => {
      if (e.pointerType !== 'mouse') {
        tween.timeScale(1)
        tween.resume()
      }
    }
    const onEnter = (e) => e.pointerType === 'mouse' && ease(0.25)
    const onLeave = (e) => e.pointerType === 'mouse' && ease(1)

    viewport.addEventListener('pointerdown', onDown)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    viewport.addEventListener('pointerenter', onEnter)
    viewport.addEventListener('pointerleave', onLeave)
    return () => {
      viewport.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      viewport.removeEventListener('pointerenter', onEnter)
      viewport.removeEventListener('pointerleave', onLeave)
      gsap.killTweensOf(tween)
      tween.kill()
      gsap.set(track, { clearProps: 'transform' })
    }
  }, [marquee])

  return (
    <section className={`reviews${marquee ? ' is-marquee' : ''}`} ref={setRefs} aria-label="Reviews">
      <p className="reviews__label" ref={labelRef} style={{ margin: 0 }}>
        <svg className="reviews__logo" viewBox="0 0 100 100" role="img" aria-label="Metacritic">
          <rect width="100" height="100" fill="var(--gold)" />
          <circle cx="50" cy="50" r="38" fill="#000" />
          <circle cx="50" cy="50" r="29" fill="#fff" />
          <path
            d="M-24 22V-4a12 12 0 0 1 24 0V22M0-4a12 12 0 0 1 24 0V22"
            transform="translate(50 52) rotate(-45) scale(.82)"
            fill="none"
            stroke="#000"
            strokeWidth="12"
          />
        </svg>
        <span className="reviews__label-text">
          <span className="reviews__label-long">Metacritic </span>
          Must-play
        </span>
      </p>
      <div className="reviews__viewport">
        <div className="reviews__track" ref={trackRef}>
          <div ref={listRef} style={{ display: 'contents' }}>
            <ScoreList />
          </div>
          <ScoreList clone />
        </div>
      </div>
    </section>
  )
})

export default ReviewStrip
