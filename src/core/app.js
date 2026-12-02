/**
 * app.js — wiring only (the TEKKEN counterpart of Vesperhold's main.js).
 *
 * React renders the page; this module boots the scroll/WebGL "engine" on top
 * of it. It's dynamically imported AFTER first paint (see Hero.jsx), so
 * Three.js, Lenis and the shaders never block the LCP <img>.
 *
 * Boot order (and why it's this order):
 *  1. startLoop()        the single gsap.ticker loop must exist before anything
 *                        subscribes to it.
 *  2. createScroll()     Lenis + ScrollTrigger bridge.
 *  3. createWebGL()      fixed canvas + renderer. Returns a null facade (and
 *                        the hero stays a plain <img>, no pin) if WebGL fails.
 *  4. initDebug()        BEFORE sections: ScrollTrigger.defaults({markers})
 *                        only applies to triggers created afterwards.
 *  5. sections.init()    IN DOCUMENT ORDER (pins shift every trigger below).
 *  6. ScrollTrigger.refresh()  one clean measurement pass.
 *
 * The loading screen (index.html #loader, lib/loader.js) stays up until this
 * boot has finished and the Story intro media is ready. The canvas sits
 * behind the plain <img> hero until burn/index.js has precompiled everything
 * and drawn a real frame, then (after the reveal) the <img> fades out.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { DEBUG } from '../config.js';
import { startLoop, stopLoop } from './loop.js';
import { createScroll } from './scroll.js';
import { createPointer } from './pointer.js';
import { initDebug } from './debug.js';
import { createWebGL } from './webgl/index.js';
import { isRevealed, whenRevealed } from '../lib/loader.js';
import * as burn from '../sections/burn/index.js';
import * as story from '../sections/story/index.js';

gsap.registerPlugin(ScrollTrigger);

/** Document order — see step 5 above. */
const SECTIONS = { burn, story };

export async function boot() {
  startLoop();
  const scroll = createScroll();
  // no scrolling under the loading screen
  if (!isRevealed()) {
    scroll.stop();
    whenRevealed().then(() => {
      scroll.start();
      // The pins were measured while the loading screen hid the scrollbar;
      // re-measure now that it's back, or the pinned hero stays ~15 px too
      // wide (a sideways scrollbar on desktop browsers with classic scrollbars).
      requestAnimationFrame(() => ScrollTrigger.refresh());
    });
  }
  const pointer = createPointer();

  // ONE fixed canvas behind all DOM content.
  const canvas = document.createElement('canvas');
  canvas.className = 'webgl';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);
  const webgl = createWebGL({ canvas, scroll });

  const offDebug = DEBUG ? initDebug({ scroll }) : () => {};

  // An opaque section that fully covers the screen hides the canvas: skip
  // rendering behind it.
  const story = document.querySelector('[data-section="story"]');
  if (story) webgl.addOccluder(story);

  const ctx = { scroll, pointer, webgl };
  let destroyed = false;
  const sections = Object.values(SECTIONS);
  for (const section of sections) {
    await section.init(ctx);
    if (destroyed) break;
  }
  if (!destroyed) ScrollTrigger.refresh();

  if (DEBUG || import.meta.env.DEV) window.app = { ctx, sections: SECTIONS };

  return function destroy() {
    destroyed = true;
    [...sections].reverse().forEach((section) => section.destroy());
    if (story) webgl.removeOccluder(story);
    offDebug();
    webgl.destroy();
    canvas.remove();
    pointer.destroy();
    scroll.destroy();
    stopLoop();
  };
}
