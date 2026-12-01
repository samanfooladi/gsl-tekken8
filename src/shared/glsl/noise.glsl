// ─────────────────────────────────────────────────────────────────────────────
// noise.glsl — shared GLSL "chunk": hashing, value noise and fBm.
//
// HOW IT'S SHARED: there is no #include in WebGL GLSL. We import this file as a
// string (`import noise from './noise.glsl?raw'`) and prepend it to any
// fragment shader that needs it:  fragmentShader: noise + myShader
// Three.js already injects `precision` and its own uniforms at the very top,
// so this chunk can start straight away with functions.
// ─────────────────────────────────────────────────────────────────────────────

// Hash without Sine — Dave Hoskins (MIT). Maps a 2D point to a pseudo-random
// number in [0,1). Classic `fract(sin(dot(p, k)) * 43758.5)` hashes lose
// precision on some mobile GPUs and produce visible patterns; this one doesn't.
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

// Value noise: random values on an integer grid, smoothly interpolated.
// The quintic curve (6t^5 - 15t^4 + 10t^3) has zero 1st AND 2nd derivatives
// at grid points, which hides the grid better than smoothstep's cubic.
// Returns [0,1].
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);

  float a = hash12(i);
  float b = hash12(i + vec2(1.0, 0.0));
  float c = hash12(i + vec2(0.0, 1.0));
  float d = hash12(i + vec2(1.0, 1.0));

  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

// Fractional Brownian motion: sum several octaves of noise, each at double the
// frequency and half the amplitude. Low octaves give big soft shapes, high
// octaves add detail — the recipe for clouds, fog, smoke.
// Rotating the domain between octaves stops grid artefacts from lining up.
// Returns roughly [0, 0.94], mean ~0.47.
const mat2 FBM_ROTATE = mat2(0.8, -0.6, 0.6, 0.8);

float fbm(vec2 p) {
  float value = 0.0;
  float amplitude = 0.5;
  for (int i = 0; i < 4; i++) {        // 4 octaves: the cost/quality sweet spot
    value += amplitude * vnoise(p);     // for a full-screen shader
    p = FBM_ROTATE * p * 2.03 + 17.1;   // 2.03 (not 2.0) avoids exact overlaps
    amplitude *= 0.5;
  }
  return value;
}
