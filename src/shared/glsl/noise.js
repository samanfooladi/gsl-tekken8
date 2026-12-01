/**
 * noise.js — a CPU (JavaScript) mirror of noise.glsl.
 *
 * WHY: sometimes JS needs to know what a shader computed. The burn section
 * spawns ember particles exactly ON the burn front, and the front's shape
 * comes from fbm() in the fragment shader. Porting the same functions lets the
 * CPU evaluate the same height map.
 *
 * Float precision matters: GPUs compute in 32-bit floats, JavaScript in 64-bit.
 * The hash multiplies numbers into the thousands and keeps only the fraction,
 * so tiny precision differences would produce completely different "random"
 * values. `Math.fround()` rounds every intermediate to float32, emulating the
 * GPU closely enough that the CPU and GPU noise line up.
 *
 * Keep this file in sync with noise.glsl.
 */
const f = Math.fround;
const fract = (x) => f(x - Math.floor(x));

export function hash12(px, py) {
  // vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  let x = fract(f(px * f(0.1031)));
  let y = fract(f(py * f(0.1031)));
  let z = fract(f(px * f(0.1031)));
  // p3 += dot(p3, p3.yzx + 33.33);
  const d = f(f(f(x * f(y + f(33.33))) + f(y * f(z + f(33.33)))) + f(z * f(x + f(33.33))));
  x = f(x + d);
  y = f(y + d);
  z = f(z + d);
  // return fract((p3.x + p3.y) * p3.z);
  return fract(f(f(x + y) * z));
}

export function vnoise(px, py) {
  const ix = Math.floor(px);
  const iy = Math.floor(py);
  const fx = f(px - ix);
  const fy = f(py - iy);
  const ux = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
  const uy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const a = hash12(ix, iy);
  const b = hash12(ix + 1, iy);
  const c = hash12(ix, iy + 1);
  const d = hash12(ix + 1, iy + 1);
  const top = a + (b - a) * ux;
  const bottom = c + (d - c) * ux;
  return top + (bottom - top) * uy;
}

/** 4 octaves, same rotation/lacunarity/offset as fbm() in noise.glsl. */
export function fbm(px, py) {
  let value = 0;
  let amplitude = 0.5;
  let x = px;
  let y = py;
  for (let i = 0; i < 4; i++) {
    value += amplitude * vnoise(x, y);
    // GLSL: p = mat2(0.8, -0.6, 0.6, 0.8) * p * 2.03 + 17.1
    // (GLSL matrices are column-major: column 0 = (0.8, -0.6), column 1 = (0.6, 0.8))
    const nx = f(f(f(0.8 * x) + f(0.6 * y)) * 2.03 + 17.1);
    const ny = f(f(f(-0.6 * x) + f(0.8 * y)) * 2.03 + 17.1);
    x = nx;
    y = ny;
    amplitude *= 0.5;
  }
  return value;
}
