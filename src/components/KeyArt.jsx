import { forwardRef } from 'react'

const IMAGE = '/assets/keyart.jpg'
const ALT = 'Kazuya Mishima and Jin Kazama, back to back, wreathed in red fire'

/**
 * The DOM key art: the LCP <img>, plus the shade and scanline overlays.
 *
 * The living fire and the burn transition are drawn by ONE WebGL plane
 * (src/sections/burn) behind this element. Once it has drawn a real frame,
 * .burn.is-webgl fades this <img> out. Without WebGL, or with reduced
 * motion, the <img> simply stays: it is Layer A.
 */
const KeyArt = forwardRef(function KeyArt(_, ref) {
  return (
    <div className="hero__art" ref={ref} data-burn-art>
      <img
        className="keyart__img"
        src={IMAGE}
        alt={ALT}
        width="1672"
        height="941"
        fetchPriority="high"
        decoding="async"
      />
      <div className="hero__shade" aria-hidden="true" data-burn-shade />
      <div className="hero__scan" aria-hidden="true" />
    </div>
  )
})

export default KeyArt
