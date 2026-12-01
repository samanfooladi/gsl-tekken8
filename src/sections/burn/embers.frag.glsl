// embers.frag.glsl — a soft, hot dot. Drawn with additive blending, so
// overlapping embers add up like light, and in HDR, so they bloom.

uniform vec3 uColor;    // HDR ember colour: #ff6a1f tinted ~30% toward TEKKEN pink #f2105a

varying float vLife;
varying float vGain;   // ambient embers stay dim (barely bloom); front sparks are full HDR

void main() {
  // gl_PointCoord: 0‥1 across the point sprite. Distance from its centre:
  float r = length(gl_PointCoord - 0.5);
  // Soft round falloff (squared for a hotter core).
  float a = 1.0 - smoothstep(0.0, 0.5, r);
  a *= a;
  // Young embers are hottest; they dim as they rise and die.
  vec3 color = uColor * (0.4 + 0.9 * vLife) * vGain;
  gl_FragColor = vec4(color, a * vLife);
  #include <colorspace_fragment>
}
