/**
 * renderer.js — the fixed, full-screen canvas and a "pixel-perfect" camera.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * Layering: one canvas BEHIND the DOM
 * ─────────────────────────────────────────────────────────────────────────────
 *   z-index 1+  DOM (text, buttons, transparent "placeholder" boxes)
 *   z-index 0   <canvas class="webgl">  position: fixed; inset: 0
 *   body        background colour (visible wherever the canvas is transparent)
 *
 * The canvas never scrolls. Instead, every frame we move WebGL objects to
 * wherever their DOM counterparts currently are (see domSync.js). Keeping one
 * canvas for the whole page (instead of one per section) means one WebGL
 * context, one set of compiled shaders, and one draw pass per frame.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * The pixel-perfect camera
 * ─────────────────────────────────────────────────────────────────────────────
 * We want "1 world unit = 1 CSS pixel" on the z = 0 plane, so a mesh scaled to
 * (width, height) of a DOM rect covers exactly that rect. For a perspective
 * camera at distance D looking at z = 0, the visible height is
 *
 *     visibleHeight = 2 · D · tan(fov / 2)
 *
 * Setting visibleHeight = window.innerHeight and solving for fov:
 *
 *     fov = 2 · atan( (innerHeight / 2) / D )
 *
 * We keep a *perspective* (not orthographic) camera so shaders can push
 * vertices along z (the gallery's bend effect) and get real foreshortening.
 */
import * as THREE from 'three';
import { dprCap } from '../../config.js';

/** Camera distance in px. Larger = flatter perspective, smaller = more dramatic. */
export const CAMERA_DISTANCE = 1200;

export function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    // alpha: true + a transparent clear colour lets the page background show
    // through wherever nothing is drawn (e.g. when the fog is dissolved).
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setClearColor(0x000000, 0);
  // Three's default output colour space is sRGB. Our shaders work in linear
  // space and convert at the very end with `#include <colorspace_fragment>`,
  // which uses this setting. See "Colour management" in ARCHITECTURE.md.
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 10, CAMERA_DISTANCE * 4);
  camera.position.z = CAMERA_DISTANCE;

  /** Shared, mutable viewport description. Objects read it; only resize() writes it. */
  const viewport = { width: 1, height: 1, dpr: 1, aspect: 1 };

  function resize() {
    // clientWidth, not innerWidth: innerWidth counts the vertical scrollbar,
    // which made the fixed canvas ~15px wider than the page.
    viewport.width = document.documentElement.clientWidth || window.innerWidth;
    viewport.height = window.innerHeight;
    viewport.aspect = viewport.width / viewport.height;
    viewport.dpr = Math.min(window.devicePixelRatio || 1, dprCap()); // 1.75 desktop, 1.5 phone

    renderer.setPixelRatio(viewport.dpr);
    // updateStyle = true: also sets the canvas' CSS width/height so the drawing
    // buffer and the displayed size can never disagree (which would stretch).
    renderer.setSize(viewport.width, viewport.height, true);

    camera.aspect = viewport.aspect;
    camera.fov = 2 * Math.atan(viewport.height / 2 / CAMERA_DISTANCE) * (180 / Math.PI);
    camera.updateProjectionMatrix();
  }
  resize();

  return { renderer, scene, camera, viewport, resize };
}
