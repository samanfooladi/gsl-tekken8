/**
 * pointer.js — one shared, smoothed pointer position.
 *
 * WHY centralize it: several things react to the mouse (the fog shader, the
 * hero title, the parallax layers). If each added its own `pointermove`
 * listener they'd each do their own normalization and smoothing, and would
 * drift slightly out of sync. Here we listen once, normalize once, and smooth
 * once per frame in the loop's INPUT phase, so every consumer reads the same
 * values.
 *
 * Coordinates are normalized to [-1, 1] with +y pointing UP (the WebGL/GLSL
 * convention), so the same numbers can go straight into a shader uniform.
 */
import { onTick, PRIORITY } from './loop.js';
import { damp } from './utils.js';

export function createPointer({ smoothing = 5 } = {}) {
  const state = {
    /** Raw target, updated by the event listener. */
    targetX: 0,
    targetY: 0,
    /** Smoothed values — what consumers should read. */
    x: 0,
    y: 0,
    /** TEKKEN: is a pointer over the page right now? (embers flee from it) */
    active: false,
    /** TEKKEN: 'mouse' | 'touch' | 'pen' — parallax only follows a mouse. */
    type: 'mouse',
  };

  // The listener only stores numbers; all "work" happens in the loop.
  // Event handlers can fire several times per frame, so doing work here
  // would waste time on positions that never reach the screen.
  const onMove = (e) => {
    state.targetX = (e.clientX / window.innerWidth) * 2 - 1;
    state.targetY = -((e.clientY / window.innerHeight) * 2 - 1);
    state.active = true;
    state.type = e.pointerType;
  };
  // A touch has no hover: once the finger lifts, nothing should push embers.
  const onLeave = (e) => {
    if (e.type === 'pointerup' && e.pointerType === 'mouse') return;
    if (e.type === 'pointerout' && e.relatedTarget) return;
    state.active = false;
  };
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerdown', onMove, { passive: true });
  window.addEventListener('pointerup', onLeave, { passive: true });
  window.addEventListener('pointercancel', onLeave, { passive: true });
  document.addEventListener('pointerout', onLeave, { passive: true });

  const offTick = onTick((time, dt) => {
    state.x = damp(state.x, state.targetX, smoothing, dt);
    state.y = damp(state.y, state.targetY, smoothing, dt);
  }, PRIORITY.INPUT);

  return {
    get x() {
      return state.x;
    },
    get y() {
      return state.y;
    },
    /** Unsmoothed target, for effects that must react instantly (ember repel). */
    get rawX() {
      return state.targetX;
    },
    get rawY() {
      return state.targetY;
    },
    get active() {
      return state.active;
    },
    get type() {
      return state.type;
    },
    destroy() {
      offTick();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onMove);
      window.removeEventListener('pointerup', onLeave);
      window.removeEventListener('pointercancel', onLeave);
      document.removeEventListener('pointerout', onLeave);
    },
  };
}
