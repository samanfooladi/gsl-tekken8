/**
 * burnLayers.js — paint the burn layers that are not real images.
 *
 * TEKKEN: Layer A is the key art and Layer B is normally the Story clip's
 * first frame (both loaded in index.js). This painted Layer B is only the
 * last fallback: no /assets/burn-b.jpg and the clip couldn't be decoded. Layer B is the Story section's
 * background — the diagonal gradient #3a0c2a → #14101f → #0b2a36 — so the
 * burn still hands off cleanly into the Story section below.
 *
 * Like the original, it's painted at the VIEWPORT's aspect ratio and
 * repainted on resize: the title must always fit, and a fixed 16:9 canvas
 * cover-cropped onto a phone would cut it off.
 *
 * Painting happens after document.fonts has loaded Front Lines — canvas
 * fillText() silently falls back to a default font if it isn't loaded yet.
 */

/** Max texture width: plenty for a full-screen plane, bounded GPU memory. */
const MAX_W = 2048;

/** The gradient stops, shared with .story in burn.css (keep in sync). */
export const STORY_GRADIENT = ['#3a0c2a', '#14101f', '#0b2a36'];

/** Size the canvas to the viewport's aspect at (capped) device resolution. */
export function sizeFor(viewport) {
  const w = Math.min(MAX_W, Math.round(viewport.width * viewport.dpr));
  const h = Math.round(w / viewport.aspect);
  return { w, h };
}

export function paintLayer(kind, canvas) {
  const ctx = canvas.getContext('2d');
  const { width: w, height: h } = canvas;
  if (kind === 'b') paintStory(ctx, w, h);
}

// ── Layer B: the Story section's opening frame ──────────────────────────────
function paintStory(ctx, w, h) {
  // Same 135° diagonal as CSS `linear-gradient(135deg, …)`: CSS sizes the
  // gradient line so the corners land exactly on the first/last stop.
  const angle = (135 * Math.PI) / 180;
  const dx = Math.sin(angle);
  const dy = -Math.cos(angle);
  const half = (Math.abs(w * dx) + Math.abs(h * dy)) / 2;
  const g = ctx.createLinearGradient(w / 2 - dx * half, h / 2 - dy * half, w / 2 + dx * half, h / 2 + dy * half);
  g.addColorStop(0, STORY_GRADIENT[0]);
  g.addColorStop(0.5, STORY_GRADIENT[1]);
  g.addColorStop(1, STORY_GRADIENT[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // A soft pink rim of light behind the title, so it reads as "after the fire".
  const glow = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.45);
  glow.addColorStop(0, 'rgba(242, 16, 90, 0.18)');
  glow.addColorStop(1, 'rgba(242, 16, 90, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  // No title: the Story intro has its own "FATHER VS SON" moment.
}
