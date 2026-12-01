/**
 * debug.js — `?debug` tooling: ScrollTrigger markers + an FPS/scroll HUD.
 *
 * ORDER MATTERS: `ScrollTrigger.defaults({ markers: true })` only affects
 * triggers created AFTER the call, so main.js calls initDebug() before any
 * section's init().
 */
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { onTick, PRIORITY } from './loop.js';
import { DEBUG } from '../config.js';

export function initDebug({ scroll }) {
  ScrollTrigger.defaults({ markers: true });
  document.documentElement.classList.add('is-debug');

  const hud = document.createElement('div');
  hud.className = 'debug-hud';
  hud.setAttribute('aria-hidden', 'true');
  document.body.appendChild(hud);

  // Average over half a second: a per-frame readout flickers too fast to read.
  let frames = 0;
  let elapsed = 0;
  let worst = 0;

  const offTick = onTick((time, dt) => {
    frames++;
    elapsed += dt;
    worst = Math.max(worst, dt);
    if (elapsed < 0.5) return;

    const fps = Math.round(frames / elapsed);
    hud.textContent =
      `${fps} fps · worst ${(worst * 1000).toFixed(1)} ms\n` +
      `scroll ${Math.round(scroll.y)} px · v ${Math.round(scroll.velocity)} px/s`;
    frames = 0;
    elapsed = 0;
    worst = 0;
  }, PRIORITY.DEBUG);

  return () => {
    offTick();
    hud.remove();
    ScrollTrigger.defaults({ markers: false });
  };
}

/**
 * A lil-gui folder for live-tuning, ONLY when ?debug is on.
 *
 * lil-gui is loaded with a dynamic import(), so Vite splits it into its own
 * chunk: normal visitors never download it. Resolves to `null` without
 * ?debug, so callers can simply write:
 *
 *   debugFolder('Burn').then((folder) => folder && folder.add(…));
 *
 * Callers must destroy their folder in cleanup (folder.destroy()).
 */
let guiPromise = null;

export function debugFolder(title) {
  if (!DEBUG) return Promise.resolve(null);
  guiPromise ??= import('lil-gui').then(({ default: GUI }) => new GUI({ title: 'TEKKEN 8 debug' }));
  return guiPromise.then((gui) => gui.addFolder(title));
}
