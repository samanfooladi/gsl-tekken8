// embers.vert.glsl — THREE.Points: one vertex = one ember sprite.
//
// The Points object is a CHILD of the burn plane, so `position` is in the
// plane's local space (x, y ∈ [-0.5, 0.5]) and embers move with the plane
// when the section scrolls in/out. gl_PointSize is in device pixels and is
// NOT affected by the parent's scale, hence the explicit pixel-ratio factor.

attribute float aLife;   // 1 = just spawned … 0 = dead
attribute float aSize;   // base size in CSS px
attribute float aGain;   // TEKKEN: 1 = burn-front spark, ~0.2 = ambient fire ember

uniform float uPixelRatio;

varying float vLife;
varying float vGain;

void main() {
  vLife = aLife;
  vGain = aGain;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  // Shrink as they cool; dead embers (life 0) get size 0 = not drawn.
  gl_PointSize = aSize * uPixelRatio * (0.35 + 0.65 * aLife) * step(0.001, aLife);
}
