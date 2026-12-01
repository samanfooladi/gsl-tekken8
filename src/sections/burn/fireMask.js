/**
 * fireMask.js — TEKKEN addition: where is the fire in the key art?
 *
 * The "living fire" (flow, glow, haze, ambient embers) must only touch the
 * flames, never skin, faces or the background. We find them from the image
 * itself: a pixel is fire when it is bright, saturated and RED-DOMINANT
 * (r − max(g, b)). Pink-lit skin is bright and fairly saturated but its red
 * barely beats blue, so red dominance is what keeps faces still.
 *
 * Computed ONCE on the CPU into a small canvas (480 px wide), softened with a
 * canvas blur and uploaded as a CanvasTexture. The same pixels also give the
 * list of "hot" points the ambient embers spawn from. Re-run only when you
 * drag a threshold in ?debug.
 *
 * If /assets/fire-mask.png exists (white = fire) it replaces the computed one.
 *
 * Coordinates: hot points are in IMAGE uv with +v UP (same as a TextureLoader
 * texture with flipY = true, which is what the burn shader samples).
 */

export const MASK_DEFAULTS = {
  lumLow: 0.16, // luminance where the mask starts
  lumHigh: 0.4, // …and where it is full
  satLow: 0.45, // saturation ramp
  satHigh: 0.72,
  redLow: 0.24, // red dominance ramp: keeps pink skin out
  redHigh: 0.5,
  blur: 2, // softening, in mask pixels
};

const MASK_W = 480;

const smoothstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a || 1e-6)));
  return t * t * (3 - 2 * t);
};

/**
 * @param {HTMLImageElement|ImageBitmap} image   the key art (or a painted mask)
 * @param {object} params                        MASK_DEFAULTS shape
 * @param {{ painted?: boolean, canvas?: HTMLCanvasElement }} [opts]
 * @returns {{ canvas: HTMLCanvasElement, hot: Float32Array }}  hot = [u, v, weight, …]
 */
export function computeFireMask(image, params, { painted = false, canvas } = {}) {
  const w = MASK_W;
  const h = Math.round((MASK_W * image.height) / image.width);

  const src = document.createElement('canvas');
  src.width = w;
  src.height = h;
  const sctx = src.getContext('2d', { willReadFrequently: true });
  sctx.drawImage(image, 0, 0, w, h);
  const px = sctx.getImageData(0, 0, w, h);
  const d = px.data;

  for (let i = 0; i < d.length; i += 4) {
    let m;
    if (painted) {
      m = d[i] / 255;
    } else {
      const r = d[i] / 255;
      const g = d[i + 1] / 255;
      const b = d[i + 2] / 255;
      const mx = Math.max(r, g, b);
      const mn = Math.min(r, g, b);
      const sat = (mx - mn) / (mx + 1e-4);
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const redDom = r - Math.max(g, b);
      m =
        smoothstep(params.lumLow, params.lumHigh, lum) *
        smoothstep(params.satLow, params.satHigh, sat) *
        smoothstep(params.redLow, params.redHigh, redDom);
    }
    const v = Math.round(m * 255);
    d[i] = d[i + 1] = d[i + 2] = v;
    d[i + 3] = 255;
  }
  sctx.putImageData(px, 0, 0);

  // Soften: a hard mask would make the flow distortion tear at its border.
  const out = canvas ?? document.createElement('canvas');
  out.width = w;
  out.height = h;
  const octx = out.getContext('2d', { willReadFrequently: true });
  octx.filter = params.blur > 0 ? `blur(${params.blur}px)` : 'none';
  octx.drawImage(src, 0, 0);
  octx.filter = 'none';

  // Hot points for the ambient embers (every 2nd pixel is plenty).
  const blurred = octx.getImageData(0, 0, w, h).data;
  const hot = [];
  for (let y = 0; y < h; y += 2) {
    for (let x = 0; x < w; x += 2) {
      const v = blurred[(y * w + x) * 4] / 255;
      if (v > 0.3) hot.push((x + 0.5) / w, 1 - (y + 0.5) / h, v);
    }
  }
  return { canvas: out, hot: new Float32Array(hot) };
}
