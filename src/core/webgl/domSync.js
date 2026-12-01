/**
 * domSync.js — glue WebGL planes to DOM elements.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * The idea
 * ─────────────────────────────────────────────────────────────────────────────
 * The DOM stays in charge of LAYOUT: a card is a normal <div> in a normal CSS
 * layout, responsive, accessible, selectable. The WebGL plane is only a
 * *visual skin* that we move to match that <div> every frame:
 *
 *   DOM rect (CSS px, origin top-left, +y down)
 *        │  x = left + width/2  - viewportWidth/2
 *        │  y = -(top + height/2) + viewportHeight/2     ← flip y, centre origin
 *        ▼
 *   mesh.position (world units = px at z=0, origin centre, +y up)
 *   mesh.scale    = (width, height, 1)                    ← geometry is 1×1
 *
 * Because renderer.js set up "1 unit = 1 px", no other conversion is needed.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * Two measuring strategies (and why both exist)
 * ─────────────────────────────────────────────────────────────────────────────
 * getBoundingClientRect() can be expensive: if anything invalidated layout
 * since the last read, the browser must recompute layout right now ("forced
 * synchronous layout"). Doing that for many elements every frame is a classic
 * jank source. So:
 *
 *  • 'cached' (default) — measure ONCE (on init and after every
 *    ScrollTrigger refresh), store the rect in *document* coordinates, and each
 *    frame just subtract the current scrollY. Zero layout reads per frame.
 *    Correct for elements that only move because the page scrolls.
 *
 *  • 'live' — call getBoundingClientRect() every frame. Required when the
 *    element is also moved by something else: a GSAP transform, or a pin
 *    (position: fixed during pinning means "document position - scrollY" is
 *    no longer true). The horizontal gallery is both pinned AND translated, so
 *    its cards use 'live'. Transforms don't invalidate layout, so these reads
 *    are cheap as long as we only READ in this phase (we never write to the
 *    DOM here — only to Three.js objects — so there's no read/write thrash).
 */

export class DomPlane {
  /**
   * @param {HTMLElement} el   the DOM element to follow
   * @param {import('three').Object3D} mesh  a mesh built on a 1×1 geometry
   * @param {{ live?: boolean, onSync?: (rect:{x:number,y:number,width:number,height:number}) => void }} [opts]
   */
  constructor(el, mesh, { live = false, onSync } = {}) {
    this.el = el;
    this.mesh = mesh;
    this.live = live;
    this.onSync = onSync;
    /** Rect in viewport coordinates for the current frame. */
    this.rect = { x: 0, y: 0, width: 0, height: 0 };
    /** Rect in document coordinates (cached mode only). */
    this.docRect = { x: 0, y: 0, width: 0, height: 0 };
  }

  /** Cached mode: store the rect relative to the document, not the viewport. */
  measure(scrollY) {
    const r = this.el.getBoundingClientRect();
    this.docRect.x = r.left;
    this.docRect.y = r.top + scrollY;
    this.docRect.width = r.width;
    this.docRect.height = r.height;
  }

  /** READ phase: work out where the element is on screen this frame. */
  read(scrollY) {
    if (this.live) {
      const r = this.el.getBoundingClientRect();
      this.rect.x = r.left;
      this.rect.y = r.top;
      this.rect.width = r.width;
      this.rect.height = r.height;
    } else {
      this.rect.x = this.docRect.x;
      this.rect.y = this.docRect.y - scrollY;
      this.rect.width = this.docRect.width;
      this.rect.height = this.docRect.height;
    }
  }

  /** WRITE phase: move the mesh (Three.js only — never touches the DOM). */
  write(viewport) {
    const { x, y, width, height } = this.rect;
    const mesh = this.mesh;

    mesh.scale.set(width, height, 1);
    mesh.position.x = x + width / 2 - viewport.width / 2;
    mesh.position.y = -(y + height / 2) + viewport.height / 2;

    // Skip drawing planes that are off-screen (with a margin, because vertex
    // shaders may displace geometry outside the original rect).
    const margin = Math.max(width, height) * 0.25;
    mesh.visible =
      width > 0 &&
      x + width > -margin &&
      x < viewport.width + margin &&
      y + height > -margin &&
      y < viewport.height + margin;

    this.onSync?.(this.rect);
  }
}

/**
 * Manages every DomPlane. The WebGL facade (core/webgl/index.js) calls
 * `measure()` after each ScrollTrigger refresh and `update()` once per frame.
 */
export function createDomSync(viewport) {
  /** @type {Set<DomPlane>} */
  const planes = new Set();

  return {
    add(plane) {
      planes.add(plane);
      if (!plane.live) plane.measure(window.scrollY);
      return plane;
    },

    remove(plane) {
      planes.delete(plane);
    },

    /** Re-measure cached planes (layout changed: resize, fonts, pin spacers…). */
    measure() {
      const scrollY = window.scrollY;
      for (const plane of planes) if (!plane.live) plane.measure(scrollY);
    },

    /**
     * Batch all READS, then all WRITES. Interleaving them (read A, write A,
     * read B, …) is harmless here because writes only touch Three.js, but
     * keeping the phases separate is a good habit: the moment someone adds a
     * DOM write to onSync, interleaving would force a layout per element.
     */
    update(scrollY) {
      for (const plane of planes) plane.read(scrollY);
      for (const plane of planes) plane.write(viewport);
    },
  };
}
