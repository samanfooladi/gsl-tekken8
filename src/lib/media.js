// Small browser helpers.

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * True when `url` really serves a file of the given MIME prefix.
 * (Vite's dev server answers unknown paths with index.html + 200, so a status check alone lies.)
 */
export async function assetExists(url, mimePrefix) {
  try {
    const res = await fetch(url, { method: 'HEAD', cache: 'no-store' })
    if (!res.ok) return false
    const type = res.headers.get('content-type') || ''
    return type.startsWith(mimePrefix)
  } catch {
    return false
  }
}


/**
 * Run `fn` once the page has painted and the main thread is idle.
 * `waitForLoad: false` skips waiting for the window `load` event (use it when
 * a loading screen covers the page, so the wait only delays the reveal).
 */
export function afterFirstPaint(fn, { waitForLoad = true } = {}) {
  let id = 0
  let idle = 0
  const go = () => {
    if ('requestIdleCallback' in window) idle = requestIdleCallback(fn, { timeout: 1500 })
    else idle = setTimeout(fn, 200)
  }
  const start = () => {
    id = requestAnimationFrame(() => requestAnimationFrame(go))
  }
  if (!waitForLoad || document.readyState === 'complete') start()
  else window.addEventListener('load', start, { once: true })
  return () => {
    window.removeEventListener('load', start)
    cancelAnimationFrame(id)
    if ('cancelIdleCallback' in window) cancelIdleCallback(idle)
    clearTimeout(idle)
  }
}
