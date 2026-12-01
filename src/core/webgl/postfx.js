/**
 * postfx.js — optional post-processing (bloom), paid for only when needed.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * Why "on request"
 * ─────────────────────────────────────────────────────────────────────────────
 * An EffectComposer renders the scene into an off-screen render target first,
 * then runs full-screen passes over it. UnrealBloomPass alone is a bright-pass
 * plus ~10 blur passes over a mip chain — a real cost on every frame. Most of
 * this page doesn't need bloom, so:
 *
 *   postfx.request('burn')   → frames go through the composer
 *   postfx.release('burn')   → frames go straight to the canvas again
 *
 * Sections request bloom only while they're on screen (ScrollTrigger onToggle).
 * Requests are keyed by owner so two sections can't switch each other off.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * How the glow happens: HDR + threshold
 * ─────────────────────────────────────────────────────────────────────────────
 * The composer's render targets are HalfFloat, so a shader can output colours
 * brighter than 1.0 ("HDR") without them being clipped. The bloom threshold is
 * 1.0: only pixels above it bleed light. Normal content (fog, cards, text,
 * all ≤ 1.0) passes through untouched; the burn edge writes ~5.0 and glows.
 *
 * Colour space: in a render target Three keeps colours linear (our shaders'
 * `#include <colorspace_fragment>` becomes a no-op), and OutputPass does the
 * linear → sRGB conversion at the very end. Direct and composed frames
 * therefore look identical apart from the bloom.
 */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export function createPostFx({ renderer, scene, camera, viewport }) {
  /** Built lazily on first prepare()/request(): pages that never bloom pay nothing. */
  let composer = null;
  let bloom = null;
  const requests = new Set();

  function ensure() {
    if (composer) return;
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    bloom = new UnrealBloomPass(
      new THREE.Vector2(viewport.width, viewport.height),
      0.9, // strength
      0.55, // radius (how far the glow spreads across the mip chain)
      1.0, // threshold: only HDR (> 1.0) pixels bloom
    );
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
    resize();
  }

  function resize() {
    if (!composer) return;
    composer.setPixelRatio(viewport.dpr);
    composer.setSize(viewport.width, viewport.height);
  }

  return {
    /**
     * Do ALL first-use work now (during init, behind the preloader) instead
     * of in the frame where bloom first switches on mid-scroll.
     *
     * Allocating render targets isn't enough: the bloom pipeline is ~8 shader
     * programs (bright-pass, one blur per mip, composite, output), and WebGL
     * compiles them on their first draw. Measured: a 459 ms frame the moment
     * the burn section scrolled in. One throwaway composer.render() compiles
     * them all; the preloader is covering the canvas, so nobody sees it.
     */
    prepare() {
      if (composer) return bloom;
      ensure();
      composer.render(0);
      return bloom;
    },
    request(owner) {
      ensure();
      requests.add(owner);
    },
    release(owner) {
      requests.delete(owner);
    },
    get active() {
      return requests.size > 0;
    },
    /** The UnrealBloomPass (strength / radius / threshold are tweakable). */
    get bloom() {
      ensure();
      return bloom;
    },
    render(dt) {
      composer.render(dt);
    },
    resize,
    dispose() {
      requests.clear();
      composer?.dispose();
      bloom?.dispose();
      composer = bloom = null;
    },
  };
}
