import { useEffect, useState } from 'react'
import { MQ, isMobile } from '../config.js'

/**
 * True on phones (≤767px), live across resizes/rotation. Sections with a
 * separate phone layout (Fighters, Editions) use it to pick which to render.
 */
export function usePhone() {
  const [phone, setPhone] = useState(isMobile)
  useEffect(() => {
    const mq = window.matchMedia(MQ.mobile)
    const on = () => setPhone(mq.matches)
    on()
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return phone
}
