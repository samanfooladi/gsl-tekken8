// burn.vert.glsl — nothing fancy: the plane is glued to the pinned DOM box by
// domSync.js (position + scale), so the vertex shader only passes UVs along.
// All of the effect happens per pixel in burn.frag.glsl.

varying vec2 vUv;

void main() {
  vUv = uv; // (0,0) bottom-left … (1,1) top-right of the plane
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
