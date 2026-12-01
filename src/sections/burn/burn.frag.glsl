// ─────────────────────────────────────────────────────────────────────────────
// burn.frag.glsl — ONE burn: the fire eats Layer A bottom→top and Layer B is
// already there underneath, revealed through the hole. Driven by one number:
// uProgress ∈ [0, 1]. (Vesperhold burned to ash, then formed B in a second
// pass; TEKKEN skips the ash: the fire itself is the transition.)
//
// noise.glsl (hash12, vnoise, fbm) is prepended in BurnPlane.js.
//
// TEKKEN: Layer A is the hero key art, and it is ALIVE before the burn starts:
// inside the fire mask the flames flow upward and flicker, and the air above
// them shimmers. That "living fire" fades out over uProgress 0 → 0.15, so the
// burn takes over from it. One plane, one shader, one draw call.
//
// THE IDEA IN ONE PICTURE (phase 1, burning A):
//
//        uv.y = 1 ┌────────────────────┐
//                 │   Layer A (intact) │   d > edge + char
//                 │░░░ scorched/brown ░│   edge < d < edge + char
//                 │▓▓▓ HOT EMBER EDGE ▓│   0 < d < edge         (HDR → bloom)
//          front →│~~~~~~~~~~~~~~~~~~~~│   d = 0
//                 │  Layer B (revealed)│   d < 0  (charred rim just behind the front)
//        uv.y = 0 └────────────────────┘
//
//   d = (height of this pixel) − (height of the front)
// The front is a horizontal line, but each pixel's HEIGHT is its uv.y pushed
// up or down by noise — that's what makes the line ragged and organic.
// ─────────────────────────────────────────────────────────────────────────────

uniform sampler2D uTexA;        // Layer A (key art, TextureLoader, sRGB)
uniform sampler2D uTexB;        // Layer B (burn-b.jpg, or the painted Story frame)
uniform float uImageAspect;     // Layer A width / height
uniform float uImageAspectB;    // Layer B width / height
uniform vec2  uFocus;           // Layer A object-position, 0‥1, +y up
uniform vec4  uArtRect;         // where Layer A sits inside the plane (uv: x, y, w, h)
uniform float uArtFade;         // soft bottom edge of that box (fraction of its height)
uniform vec3  uGround;          // page ground colour (linear) outside the art box
uniform vec2  uPlaneSize;       // plane size in CSS px (from domSync onSync)
uniform float uProgress;        // 0 → 1: A burns away, revealing B
uniform float uTime;            // seconds, for flicker and shimmer

// Tunables (lil-gui with ?debug):
uniform float uEdgeWidth;       // thickness of the glowing band, in uv-heights
uniform float uCharWidth;       // thickness of the scorched band ahead of it
uniform float uNoiseScale;      // size of the noise blobs (higher = smaller)
uniform float uNoiseStrength;   // how far noise pushes the front up/down
uniform vec3  uEmberColor;      // HDR colour of the edge (components > 1.0): TEKKEN red-pink
uniform vec3  uEmberHot;        // HDR white-pink core of the flames, right at the front
uniform vec3  uCharTint;        // what Layer A toasts toward ahead of the fire (deep crimson)
uniform float uHeat;            // strength of the heat-shimmer UV distortion

// Living fire (Layer A before the burn):
uniform sampler2D uMask;        // fire mask, white = fire (fireMask.js or fire-mask.png)
uniform float uLiving;          // 1 = on, 0 = off (reduced motion / video layer)
uniform float uFlowSpeed;       // how fast the flow noise scrolls upward
uniform float uDistortion;      // flow UV offset (fraction of the image)
uniform float uSway;            // sideways share of that offset
uniform float uFlowScale;       // flow noise frequency
uniform float uGlow;            // flickering brightness boost inside the mask
uniform float uHaze;            // heat haze strength just above the fire
uniform float uHazeReach;       // how far above the fire the haze reaches (uv)
uniform float uScale;           // camera breathing (1.00 → 1.03)
uniform vec2  uParallax;        // mouse parallax, in art-box uv

varying vec2 vUv;

// Same "object-fit: cover" mapping as the gallery cards, plus an
// object-position `focus` (0.5, 0.5 = centred, i.e. the original behaviour).
vec2 coverUv(vec2 uv, float planeAspect, float imageAspect, vec2 focus) {
  vec2 scale = planeAspect > imageAspect
    ? vec2(1.0, imageAspect / planeAspect)
    : vec2(planeAspect / imageAspect, 1.0);
  return (1.0 - scale) * focus + uv * scale;
}

// fbm() is ~[0, 0.94] with mean 0.47 → roughly [-1, 1].
float signedFbm(vec2 p) { return (fbm(p) - 0.47) * 2.1; }

void main() {
  float aspect = uPlaneSize.x / uPlaneSize.y;

  // ── 1. Height map: h = uv.y + noise ───────────────────────────────────────
  // Noise coordinates are aspect-corrected (x scaled by aspect) so the blobs
  // are round on wide screens instead of stretched sideways.
  vec2 np = vec2(vUv.x * aspect, vUv.y) * uNoiseScale;
  float n = fbm(np) - 0.47;
  float h = vUv.y + n * uNoiseStrength;

  // ── 2. The threshold (where the front is), with OVERSHOOT ─────────────────
  // "reach" covers the noise amplitude plus both bands, guaranteeing a clean
  // start (nothing burnt at 0) and a fully cleared end (nothing left at 1).
  float reach = uNoiseStrength * 0.5 + uEdgeWidth + uCharWidth;
  float t = mix(-reach, 1.0 + reach, clamp(uProgress, 0.0, 1.0));

  // ── 3. Signed distance to the front: d > 0 = Layer A, d < 0 = Layer B ─────
  float d = h - t;

  // ── 4. Heat shimmer near the edge ─────────────────────────────────────────
  float heat = 1.0 - smoothstep(0.0, uEdgeWidth * 4.0, abs(d));
  vec2 wobble = vec2(
    vnoise(np * 6.0 + vec2(0.0, -uTime * 3.0)),
    vnoise(np * 6.0 + vec2(17.0, -uTime * 3.0))
  ) - 0.5;
  vec2 shimmer = wobble * uHeat * heat;

  // Layer B fills the whole plane (it's the next section's background).
  // Only sampled where the fire has already passed (the branch is coherent:
  // whole screen regions are on one side of the front).
  vec3 imageB = vec3(0.0);
  if (d < uEdgeWidth) {
    imageB = texture2D(uTexB, coverUv(vUv + shimmer, aspect, uImageAspectB, vec2(0.5))).rgb;
  }

  vec3 image = vec3(0.0);
  if (d > -uEdgeWidth) {
    // ── 5b. Layer A: the key art, inside its box, alive ─────────────────────
    // On desktop the art box is the whole plane; on a phone it's the top
    // ~66% (HeroMobile), with the ground colour below.
    vec2 artUv = (vUv - uArtRect.xy) / uArtRect.zw;
    float artAspect = aspect * uArtRect.z / uArtRect.w;
    // Camera breathing (scale about the centre) + mouse parallax.
    vec2 cam = (artUv - 0.5) / uScale + 0.5 + uParallax;
    vec2 uvA = coverUv(cam + shimmer, artAspect, uImageAspect, uFocus);

    // Living fire: full at progress 0, gone by 0.15. `living` is the same for
    // every pixel, so the branch is free once the burn has taken over.
    float living = uLiving * (1.0 - smoothstep(0.0, 0.15, uProgress));
    vec2 flow = vec2(0.0);
    float m = 0.0;
    float flick = 0.0;
    if (living > 0.001) {
      m = texture2D(uMask, uvA).r * living;
      float ft = uTime * uFlowSpeed;
      // Noise lives in IMAGE space, so the pattern sticks to the flames.
      vec2 p = uvA * vec2(uImageAspect, 1.0) * uFlowScale;
      // Scrolling the noise by −t moves its pattern UP (+y is up here).
      float nx = signedFbm(p * 0.8 + vec2(13.1, -ft * 0.7));
      float ny = signedFbm(p + vec2(0.0, -ft));
      // Sample from slightly BELOW → the flames appear to stream upward.
      flow = vec2(nx * uSway, -(0.35 + 0.65 * ny)) * uDistortion * m;

      // Heat haze: only in the air just ABOVE bright fire (mask sampled below).
      float above = max(texture2D(uMask, uvA - vec2(0.0, uHazeReach)).r,
                        texture2D(uMask, uvA - vec2(0.0, uHazeReach * 0.5)).r);
      float hz = above * (1.0 - m / max(living, 1e-3)) * living;
      flow += (vec2(vnoise(p * 2.2 + vec2(0.0, -ft * 3.0)),
                    vnoise(p * 2.2 + vec2(7.7, -ft * 3.4))) - 0.5) * 2.0 * uHaze * hz;

      flick = (0.5 + 0.5 * signedFbm(p * 1.4 + vec2(5.0, -ft * 2.2)))
            * (0.82 + 0.18 * sin(uTime * 9.0 + p.x * 3.0 + p.y));
    }

    image = texture2D(uTexA, clamp(uvA + flow, 0.0, 1.0)).rgb;
    // Flickering glow inside the mask (stays ≤ ~1, so it doesn't bloom).
    image += image * m * uGlow * flick;
    image += vec3(1.0, 0.3, 0.24) * m * m * uGlow * 0.16 * flick;

    // Outside the art box: ground. A soft bottom edge stands in for the
    // phone layout's DOM gradient, which fades out when the burn starts.
    vec2 inside = step(0.0, artUv) * step(artUv, vec2(1.0));
    float cover = inside.x * inside.y;
    if (uArtFade > 0.0) cover *= smoothstep(0.0, uArtFade, artUv.y);
    image = mix(uGround, image, cover);
  }

  // ── 6. The bands, as 0‥1 masks ────────────────────────────────────────────
  // revealed: 1 where the fire has passed (d < 0). Tiny ramp = anti-aliasing.
  float revealed = 1.0 - smoothstep(0.0, 0.003, d);
  // glow: 1 at the front, fading to 0 at d = edgeWidth, bleeding a little
  // behind it so the edge reads as a burning rim.
  float glow = (1.0 - smoothstep(0.0, uEdgeWidth, d))
             * smoothstep(-uEdgeWidth * 0.5, 0.0, d);
  // hot core: the thin white-pink line right on the front.
  float core = (1.0 - smoothstep(0.0, uEdgeWidth * 0.35, abs(d)));
  // char: Layer A toasting ahead of the flames.
  float charAmount = 1.0 - smoothstep(uEdgeWidth, uEdgeWidth + uCharWidth, d);

  // ── 7. Scorching Layer A (deep crimson, near-black right at the fire) ─────
  vec3 scorched = image * uCharTint;
  scorched = mix(scorched, vec3(0.015, 0.004, 0.006), smoothstep(0.5, 1.0, charAmount) * 0.85);
  vec3 color = mix(image, scorched, charAmount);

  // ── 8. Layer B through the hole, with a charred rim ───────────────────────
  // Just behind the front, B is still dark and smouldering; a little further
  // back it's clean. That rim is what sells "burnt through" vs. "wiped".
  float rim = 1.0 - smoothstep(-uCharWidth * 0.6, 0.0, d); // 1 = clean B
  vec3 burntB = imageB * mix(0.08, 1.0, rim);
  float smoulder = smoothstep(0.62, 0.8, fbm(np * 7.0 + vec2(0.0, -uTime * 0.4)))
                 * (1.0 - rim);
  burntB += uEmberColor * smoulder * 0.25;
  color = mix(color, burntB, revealed);

  // ── 9. The fire ───────────────────────────────────────────────────────────
  // Not a line: flame TONGUES licking up into Layer A above the front, a
  // broken red-pink body along it, and white-pink cores only in patches —
  // the same look as the flames in the key art. All ADDED in HDR (bloom).
  float flicker = 0.75 + 0.25 * vnoise(np * 9.0 + vec2(uTime * 4.0, 0.0));

  // Tongues: vertically stretched noise scrolling upward; near the front most
  // of it burns, higher up only the peaks do → pointed, wavering flames.
  float tongueReach = uEdgeWidth * 6.0;
  float above = clamp(d / tongueReach, 0.0, 1.0);
  vec2 tp = vec2(vUv.x * aspect * uNoiseScale * 2.6, vUv.y * uNoiseScale * 0.9 - uTime * 1.7);
  float tn = fbm(tp) + 0.25 * vnoise(tp * 3.0 + vec2(0.0, -uTime * 2.0));
  float tongue = smoothstep(above * 0.75 + 0.18, above * 0.75 + 0.42, tn)
               * step(0.0, d) * (1.0 - above);

  // Body along the front, patchy rather than uniform.
  float patchy = smoothstep(0.25, 0.75, fbm(np * 2.5 + vec2(0.0, -uTime * 1.2)));
  float body = glow * (0.15 + 0.85 * patchy);

  // Hot cores: thin, and only where the fire is strongest.
  float hot = core * smoothstep(0.45, 0.75, tn);

  vec3 fire = uEmberColor * (body + tongue * 0.55) * flicker + uEmberHot * hot * flicker;
  color += fire;

  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}
