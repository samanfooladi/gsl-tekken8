/**
 * core/webgl — the public face of the WebGL layer.
 *
 * Sections only ever see this facade (as `ctx.webgl`):
 *
 *   webgl.add(obj) / webgl.remove(obj)        scene objects (sceneManager.js)
 *   webgl.addPlane(el, mesh, opts) → DomPlane planes glued to DOM (domSync.js)
 *   webgl.removePlane(plane)
 *   webgl.addOccluder(el) / removeOccluder    skip rendering behind opaque sections
 *   webgl.precompile(object3d, textures)      pay GPU setup costs up front
 *   webgl.postfx.request(owner) / release     bloom on demand (postfx.js)
 *   webgl.enabled                              false if WebGL is unavailable
 *
 * Per frame (driven by the ONE loop in loop.js):
 *   SYNC   domSync.update()  → planes follow their DOM elements
 *          objects.update()  → uniforms, animations
 *   RENDER composer or renderer.render() → unless an opaque section covers
 *          the screen. The composer (bloom) is used only while some section
 *          has requested it; otherwise we render straight to the canvas.
 */
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { onTick, PRIORITY } from '../loop.js';
import { createRenderer } from './renderer.js';
import { createSceneManager } from './sceneManager.js';
import { createDomSync, DomPlane } from './domSync.js';
import { createPostFx } from './postfx.js';

export { DomPlane };

export function createWebGL({ canvas, scroll }) {
  let core;
  try {
    core = createRenderer(canvas);
  } catch (error) {
    // No WebGL (old GPU, blocklisted driver, disabled by policy…). Return a
    // facade with the same shape so sections don't need special cases beyond
    // checking `webgl.enabled` where they'd rely on WebGL for content.
    console.warn('[webgl] unavailable, falling back to DOM-only rendering.', error);
    return createNullWebGL(canvas);
  }

  const { renderer, scene, camera, viewport, resize: resizeRenderer } = core;
  const objects = createSceneManager(scene, viewport);
  const domSync = createDomSync(viewport);
  const occluders = new Set();
  const postfx = createPostFx({ renderer, scene, camera, viewport });
  const frame = { time: 0, dt: 0, viewport };

  document.documentElement.classList.add('has-webgl');

  /**
   * Resize strategy:
   *  - The renderer resizes IMMEDIATELY on 'resize', so the canvas is never
   *    stretched for a frame.
   *  - Cached DomPlanes re-measure on ScrollTrigger's 'refresh' event instead,
   *    because ScrollTrigger refreshes *after* a (debounced) resize and after
   *    it has rebuilt pin spacers. Measuring before that would record rects
   *    from the old layout.
   */
  const onResize = () => {
    resizeRenderer();
    postfx.resize();
    objects.resize();
  };
  window.addEventListener('resize', onResize);
  // The vertical scrollbar coming or going (the loader and the Story intro
  // lock scrolling) changes the page width without a window 'resize', so
  // watch the root's width too and keep the canvas exactly page-wide.
  let lastWidth = document.documentElement.clientWidth;
  const widthObserver = new ResizeObserver(() => {
    const w = document.documentElement.clientWidth;
    if (w === lastWidth) return;
    lastWidth = w;
    onResize();
  });
  widthObserver.observe(document.documentElement);

  const onRefresh = () => domSync.measure();
  ScrollTrigger.addEventListener('refresh', onRefresh);

  /**
   * Occlusion: when an opaque section (sequence, parallax, outro) fully covers
   * the viewport, the canvas behind it is invisible — so don't pay for a
   * full-screen fog shader nobody can see. A few getBoundingClientRect() reads
   * per frame are far cheaper than shading millions of pixels.
   */
  const isOccluded = () => {
    for (const el of occluders) {
      const r = el.getBoundingClientRect();
      if (r.top <= 0 && r.bottom >= viewport.height) return true;
    }
    return false;
  };

  const offSync = onTick((time, dt) => {
    frame.time = time;
    frame.dt = dt;
    domSync.update(scroll.y);
    objects.update(frame);
  }, PRIORITY.SYNC);

  const offRender = onTick((time, dt) => {
    if (isOccluded()) return;
    if (postfx.active) postfx.render(dt);
    else renderer.render(scene, camera);
  }, PRIORITY.RENDER);

  // NOTE on context loss: Three's WebGLRenderer already listens for
  // 'webglcontextlost'/'restored' and rebuilds its GPU state, so we don't.

  return {
    enabled: true,
    renderer,
    scene,
    camera,
    viewport,
    postfx,

    add: (obj) => objects.add(obj),
    remove: (obj) => objects.remove(obj),

    /**
     * Glue `mesh` to `el`. The mesh must use a 1×1 geometry.
     * @param {HTMLElement} el
     * @param {import('three').Object3D} mesh
     * @param {{ live?: boolean, onSync?: Function }} [opts]
     */
    addPlane: (el, mesh, opts) => domSync.add(new DomPlane(el, mesh, opts)),
    removePlane: (plane) => domSync.remove(plane),

    addOccluder: (el) => occluders.add(el),
    removeOccluder: (el) => occluders.delete(el),

    /**
     * Compile shader programs and upload textures NOW, instead of in the
     * frame where the object first becomes visible. Without this, that first
     * frame stalls on shader compilation + texture upload — a 100 ms+ hitch
     * right in the middle of a scroll. Sections call it during init(), while
     * the preloader still covers the page.
     */
    precompile(object3d, textures = []) {
      textures.forEach((texture) => renderer.initTexture(texture));
      // compile(objects, camera, targetScene): builds programs for every
      // material under `object3d` (visible or not), using the real scene's
      // lighting setup so the compiled program matches what render() needs.
      renderer.compile(object3d, camera, scene);
    },

    destroy() {
      offSync();
      offRender();
      window.removeEventListener('resize', onResize);
      widthObserver.disconnect();
      ScrollTrigger.removeEventListener('refresh', onRefresh);
      objects.clear();
      postfx.dispose();
      renderer.dispose();
      document.documentElement.classList.remove('has-webgl');
    },
  };
}

/** Same API, does nothing. Lets the rest of the app run without WebGL. */
function createNullWebGL(canvas) {
  canvas.remove();
  document.documentElement.classList.add('no-webgl');
  const viewport = { width: window.innerWidth, height: window.innerHeight, dpr: 1, aspect: 1 };
  const noop = () => {};
  return {
    enabled: false,
    viewport,
    add: (obj) => obj,
    remove: noop,
    addPlane: noop,
    removePlane: noop,
    addOccluder: noop,
    removeOccluder: noop,
    precompile: noop,
    postfx: { prepare: noop, request: noop, release: noop, active: false, bloom: null, resize: noop },
    destroy: noop,
  };
}
