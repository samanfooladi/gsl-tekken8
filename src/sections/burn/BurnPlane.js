/**
 * BurnPlane — the full-screen burn plane + its ember particles, packaged as a
 * scene object for core/webgl (see sceneManager.js for the contract).
 *
 *   mesh (PlaneGeometry 1×1, glued to the pinned hero by domSync)
 *    └─ embers (THREE.Points, a CHILD of the mesh → shares its position/scale,
 *               so particles scroll in and out with the plane for free)
 *
 * TEKKEN changes vs. Vesperhold:
 *  - Layer A is the key art texture (loaded by index.js, not painted), and it
 *    is ALIVE at progress 0: fire-mask flow/glow/haze, camera breathing and
 *    mouse parallax, all in the same shader (burn.frag.glsl, step 5b).
 *  - Layer B is /assets/burn-b.jpg when it exists, otherwise painted by
 *    burnLayers.js (the Story section's opening frame).
 *  - The same ember pool has two emitters: the burn front (full HDR, as
 *    before) and ambient fire embers rising off the mask at progress 0
 *    (dim, aGain ≈ 0.2). Every ember is pushed away from the pointer.
 *  - ONE burn (uProgress 0 → 1): the fire eats Layer A and Layer B is
 *    revealed underneath. No ash hold, no second "forming" pass.
 *  - Embers have their OWN colour uniform: the edge's red-pink tinted ~30%
 *    toward TEKKEN pink. (The original shared uEmberColor by reference.)
 *
 * Everything the shader needs to be tuned lives in `uniforms`.
 */
import * as THREE from 'three';
import noise from '../../shared/glsl/noise.glsl?raw';
import { fbm } from '../../shared/glsl/noise.js';
import burnVert from './burn.vert.glsl?raw';
import burnFrag from './burn.frag.glsl?raw';
import embersVert from './embers.vert.glsl?raw';
import embersFrag from './embers.frag.glsl?raw';
import { paintLayer, sizeFor } from './burnLayers.js';
import { createRandom } from '../../core/utils.js';

/**
 * TEKKEN fire palette, sampled from the key art's flames: a red-pink body,
 * white-pink cores, and crimson (not brown) scorching. Vesperhold used an
 * orange #ff6a1f; here the fire must look like the fire in the picture.
 */
export const EDGE_COLOR = '#ff2a4a'; // flame body (×3.2 HDR)
export const HOT_COLOR = '#ffc2d1'; // white-pink cores in the hottest patches (×1.6 HDR)
export const CHAR_TINT = '#7a2030'; // what the art toasts toward ahead of the fire
export const PINK = '#f2105a'; // TEKKEN accent: embers lean toward it

/** Living-fire defaults (tunable in ?debug). */
export const LIVING_DEFAULTS = {
  flowSpeed: 0.22,
  distortion: 0.0065,
  sway: 0.35,
  flowScale: 7.0,
  glow: 0.55,
  haze: 0.0022,
  hazeReach: 0.05,
  breathe: 0.03, // scale 1.00 → 1.03
  breathePeriod: 12, // seconds
  parallaxPx: 8,
  ambientRate: 45, // ambient embers per second at progress 0
  repelRadius: 140, // px
  repelStrength: 900, // px/s at the centre of the push
};

/**
 * @param {object} o
 * @param {object} o.viewport          shared viewport (core/webgl)
 * @param {object} o.pointer           core/pointer
 * @param {THREE.Texture} o.textureA   key art (or a VideoTexture)
 * @param {THREE.Texture|null} o.textureB  burn-b.jpg, or null → painted
 * @param {HTMLCanvasElement} o.maskCanvas  fire mask (fireMask.js)
 * @param {Float32Array} o.maskHot     hot points [u, v, weight, …] in image uv
 * @param {boolean} o.living           living fire on (false for a video layer)
 * @param {number} o.maxEmbers         pool size (600 desktop, 250 phone)
 */
export function createBurnPlane({ viewport, pointer, textureA, textureB, maskCanvas, maskHot, living, maxEmbers = 600 }) {
  const MAX_EMBERS = maxEmbers;
  const params = { ...LIVING_DEFAULTS };

  // ── Layer B: a real image, or a canvas → CanvasTexture ────────────────────
  const canvasB = textureB ? null : document.createElement('canvas');
  const paintedB = canvasB ? new THREE.CanvasTexture(canvasB) : null;
  if (paintedB) {
    paintedB.colorSpace = THREE.SRGBColorSpace; // canvas pixels are sRGB
    paintedB.generateMipmaps = false; // shown ~1:1 on screen: mipmaps are wasted memory
    paintedB.minFilter = THREE.LinearFilter;
  }
  const texB = textureB ?? paintedB;

  // ── Fire mask: canvas → CanvasTexture (data, not colour: no sRGB decode) ──
  const maskTexture = new THREE.CanvasTexture(maskCanvas);
  maskTexture.colorSpace = THREE.NoColorSpace;
  maskTexture.generateMipmaps = false;
  maskTexture.minFilter = THREE.LinearFilter;
  let hot = maskHot;

  function paint() {
    if (!canvasB) return;
    const { w, h } = sizeFor(viewport);
    const resized = canvasB.width !== w || canvasB.height !== h;
    canvasB.width = w;
    canvasB.height = h;
    paintLayer('b', canvasB);
    // WebGL2 textures are allocated with a FIXED size (texStorage2D). A
    // canvas that changed size needs a fresh GPU texture: dispose() drops
    // the old one, needsUpdate uploads the new pixels on the next render.
    if (resized) paintedB.dispose();
    paintedB.needsUpdate = true;
    uniforms.uImageAspectB.value = w / h;
  }

  const imageAspect = (tex) => {
    const img = tex.image;
    const w = img.videoWidth || img.naturalWidth || img.width;
    const h = img.videoHeight || img.naturalHeight || img.height;
    return w && h ? w / h : 16 / 9;
  };

  // ── The burn material ─────────────────────────────────────────────────────
  const uniforms = {
    uTexA: { value: textureA },
    uTexB: { value: texB },
    uImageAspect: { value: imageAspect(textureA) },
    uImageAspectB: { value: textureB ? imageAspect(textureB) : 16 / 9 },
    uFocus: { value: new THREE.Vector2(0.5, 0.72) }, // CSS 50% 28% → +y up
    uArtRect: { value: new THREE.Vector4(0, 0, 1, 1) },
    uArtFade: { value: 0 },
    uGround: { value: new THREE.Color('#05070d') },
    uPlaneSize: { value: new THREE.Vector2(1, 1) },
    uProgress: { value: 0 },
    uTime: { value: 0 },
    uEdgeWidth: { value: 0.022 },
    uCharWidth: { value: 0.13 },
    uNoiseScale: { value: 3.2 },
    uNoiseStrength: { value: 0.34 },
    // HDR: way above 1.0 so the edge clears the bloom threshold.
    uEmberColor: { value: new THREE.Color(EDGE_COLOR).multiplyScalar(3.2) },
    uEmberHot: { value: new THREE.Color(HOT_COLOR).multiplyScalar(1.6) },
    uCharTint: { value: new THREE.Color(CHAR_TINT) },
    uHeat: { value: 0.012 },

    uMask: { value: maskTexture },
    uLiving: { value: living ? 1 : 0 },
    uFlowSpeed: { value: params.flowSpeed },
    uDistortion: { value: params.distortion },
    uSway: { value: params.sway },
    uFlowScale: { value: params.flowScale },
    uGlow: { value: params.glow },
    uHaze: { value: params.haze },
    uHazeReach: { value: params.hazeReach },
    uScale: { value: 1 },
    uParallax: { value: new THREE.Vector2(0, 0) },
  };
  paint();

  const geometry = new THREE.PlaneGeometry(1, 1);
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: burnVert,
    fragmentShader: noise + burnFrag,
    // Alpha is always 1, but `transparent` keeps the plane in the transparent
    // list so renderOrder puts it before the embers (2). (Vesperhold also had
    // a fog layer to sort against; the rule is kept so adding one later works.)
    transparent: true,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.renderOrder = 1;

  // ── Embers: a fixed pool of particles (no allocation while scrolling) ─────
  const positions = new Float32Array(MAX_EMBERS * 3);
  const life = new Float32Array(MAX_EMBERS); // 1 → 0; 0 = free slot
  const size = new Float32Array(MAX_EMBERS);
  const gain = new Float32Array(MAX_EMBERS);
  const velocity = new Float32Array(MAX_EMBERS * 2);
  const lifespan = new Float32Array(MAX_EMBERS);
  const phase = new Float32Array(MAX_EMBERS);

  const emberGeometry = new THREE.BufferGeometry();
  const positionAttr = new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage);
  const lifeAttr = new THREE.BufferAttribute(life, 1).setUsage(THREE.DynamicDrawUsage);
  emberGeometry.setAttribute('position', positionAttr);
  emberGeometry.setAttribute('aLife', lifeAttr);
  emberGeometry.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  emberGeometry.setAttribute('aGain', new THREE.BufferAttribute(gain, 1));

  // Ember colour: #ff6a1f mixed ~30% toward #f2105a, ×5 HDR.
  const emberColor = { mix: 0.3, intensity: 5 };
  const emberUniform = { value: new THREE.Color() };
  const applyEmberColor = () =>
    emberUniform.value
      .set(EDGE_COLOR)
      .lerp(new THREE.Color(PINK), emberColor.mix)
      .multiplyScalar(emberColor.intensity);
  applyEmberColor();

  const emberMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uColor: emberUniform,
      uPixelRatio: { value: viewport.dpr },
    },
    vertexShader: embersVert,
    fragmentShader: embersFrag,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending, // overlapping embers add up like light
  });
  const embers = new THREE.Points(emberGeometry, emberMaterial);
  embers.frustumCulled = false; // positions change every frame; skip the bounds test
  embers.renderOrder = 2; // on top of the burn plane
  mesh.add(embers);

  const rand = createRandom(1234);
  let spawnBudget = 0;
  let ambientBudget = 0;
  let lastProgress = 0;
  let next = 0;
  let emitting = false;
  /** Plane rect on screen (CSS px), from setRect() — for the pointer push. */
  const rect = { x: 0, y: 0, width: 1, height: 1 };

  /**
   * Where is the burn front at column x (0‥1)? Solve the shader's equation
   *     y + (fbm(x·aspect·scale, y·scale) − 0.47) · strength = t
   * for y. The noise depends on y itself, so we iterate (fixed point):
   * guess y = t, correct by the noise there, repeat. 4 steps is plenty.
   */
  function frontY(x) {
    const local = Math.min(1, Math.max(0, uniforms.uProgress.value));
    const s = uniforms.uNoiseStrength.value;
    const reach = s * 0.5 + uniforms.uEdgeWidth.value + uniforms.uCharWidth.value;
    const t = -reach + (1 + 2 * reach) * local;
    const aspect = uniforms.uPlaneSize.value.x / uniforms.uPlaneSize.value.y;
    const scale = uniforms.uNoiseScale.value;
    let y = t;
    for (let k = 0; k < 4; k++) y = t - (fbm(x * aspect * scale, y * scale) - 0.47) * s;
    return y;
  }

  /**
   * TEKKEN: image uv (Layer A, +v up) → plane uv. The exact inverse of the
   * shader's step 5b (art box → breathing/parallax → coverUv with focus).
   */
  function imageToPlane(u, v, out) {
    const r = uniforms.uArtRect.value;
    const plane = uniforms.uPlaneSize.value;
    const artAspect = (plane.x * r.z) / (plane.y * r.w);
    const ia = uniforms.uImageAspect.value;
    const sx = artAspect > ia ? 1 : artAspect / ia;
    const sy = artAspect > ia ? ia / artAspect : 1;
    const f = uniforms.uFocus.value;
    const camX = (u - (1 - sx) * f.x) / sx;
    const camY = (v - (1 - sy) * f.y) / sy;
    const sc = uniforms.uScale.value;
    const par = uniforms.uParallax.value;
    const artX = (camX - 0.5 - par.x) * sc + 0.5;
    const artY = (camY - 0.5 - par.y) * sc + 0.5;
    out.x = r.x + artX * r.z;
    out.y = r.y + artY * r.w;
    return out;
  }

  function take() {
    // Round-robin through the pool; if it's full we recycle the oldest slot.
    const i = next;
    next = (next + 1) % MAX_EMBERS;
    return i;
  }

  function spawn() {
    const i = take();
    const x = rand();
    const y = frontY(x);
    if (y < 0 || y > 1) return; // front is off the plane at this column
    positions[i * 3] = x - 0.5; // plane-local coordinates (−0.5‥0.5)
    positions[i * 3 + 1] = y - 0.5 + 0.005;
    positions[i * 3 + 2] = 1; // 1 px in front of the plane
    velocity[i * 2] = rand.range(-0.02, 0.02); // plane-widths / s
    velocity[i * 2 + 1] = rand.range(0.06, 0.2); // plane-heights / s (rising)
    lifespan[i] = rand.range(1.2, 2.8);
    size[i] = rand.range(2, 8);
    gain[i] = 1;
    phase[i] = rand() * Math.PI * 2;
    life[i] = 1;
  }

  const tmp = { x: 0, y: 0 };
  /** TEKKEN: an ambient ember rising off the fire mask. */
  function spawnAmbient() {
    const count = hot.length / 3;
    let u;
    let v;
    if (count > 0) {
      // Rejection-sample by mask strength: brighter fire, more embers.
      let k = 0;
      for (let tries = 0; tries < 6; tries++) {
        k = Math.floor(rand() * count);
        if (rand() < hot[k * 3 + 2]) break;
      }
      u = hot[k * 3] + rand.range(-0.006, 0.006);
      v = hot[k * 3 + 1] + rand.range(-0.006, 0.006);
    } else {
      u = rand();
      v = rand.range(0, 0.5);
    }
    imageToPlane(u, v, tmp);
    if (tmp.x < 0 || tmp.x > 1 || tmp.y < 0 || tmp.y > 1) return;
    const i = take();
    positions[i * 3] = tmp.x - 0.5;
    positions[i * 3 + 1] = tmp.y - 0.5;
    positions[i * 3 + 2] = 1;
    velocity[i * 2] = rand.range(-0.012, 0.012);
    velocity[i * 2 + 1] = rand.range(0.025, 0.09);
    lifespan[i] = rand.range(2, 4.5);
    size[i] = rand.range(1.5, 4.5);
    gain[i] = rand.range(0.14, 0.3); // dim: they mostly stay below the bloom threshold
    phase[i] = rand() * Math.PI * 2;
    life[i] = 1;
  }

  function updateEmbers(time, dt) {
    const p = uniforms.uProgress.value;
    const local = Math.min(1, Math.max(0, p));
    // Only emit while a front is actually crossing the plane.
    const frontOnScreen = emitting && local > 0.02 && local < 0.98;
    if (frontOnScreen) {
      // A steady trickle, plus more when the user scrolls the fire faster.
      const speed = dt > 0 ? Math.abs(p - lastProgress) / dt : 0;
      spawnBudget += dt * (70 + Math.min(speed, 2) * 500) * (MAX_EMBERS / 600);
      while (spawnBudget >= 1) {
        spawn();
        spawnBudget -= 1;
      }
    } else {
      spawnBudget = 0;
    }
    lastProgress = p;

    // Ambient embers: same fade as the living fire (gone by progress 0.15).
    const livingAmount = uniforms.uLiving.value * (1 - smoothstep(0, 0.15, p));
    if (emitting && livingAmount > 0.01) {
      ambientBudget += dt * params.ambientRate * livingAmount * (MAX_EMBERS / 600);
      while (ambientBudget >= 1) {
        spawnAmbient();
        ambientBudget -= 1;
      }
    } else {
      ambientBudget = 0;
    }

    // Pointer in plane-local coordinates (+y up), and plane size in px.
    const pw = rect.width;
    const ph = rect.height;
    const pointerOn = pointer?.active;
    let mx = 0;
    let my = 0;
    if (pointerOn) {
      mx = (((pointer.rawX + 1) / 2) * viewport.width - rect.x) / pw - 0.5;
      my = 0.5 - (((1 - pointer.rawY) / 2) * viewport.height - rect.y) / ph;
    }
    const R = params.repelRadius;

    let anyAlive = false;
    for (let i = 0; i < MAX_EMBERS; i++) {
      if (life[i] <= 0) continue;
      anyAlive = true;
      life[i] = Math.max(0, life[i] - dt / lifespan[i]);
      // Rise, with a little sideways sway (embers ride turbulent air).
      let px = positions[i * 3] + (velocity[i * 2] + Math.sin(time * 2.5 + phase[i]) * 0.012) * dt;
      let py = positions[i * 3 + 1] + velocity[i * 2 + 1] * dt;
      // TEKKEN: pushed away from the cursor (distance measured in px).
      if (pointerOn) {
        const dx = (px - mx) * pw;
        const dy = (py - my) * ph;
        const dist = Math.hypot(dx, dy);
        if (dist < R && dist > 0.001) {
          const f = 1 - dist / R;
          const push = f * f * params.repelStrength * dt;
          px += (dx / dist) * (push / pw);
          py += (dy / dist) * (push / ph);
        }
      }
      positions[i * 3] = px;
      positions[i * 3 + 1] = py;
    }
    // Upload to the GPU only when something changed.
    if (anyAlive || frontOnScreen) {
      positionAttr.needsUpdate = true;
      lifeAttr.needsUpdate = true;
      emberGeometry.attributes.aSize.needsUpdate = true;
      emberGeometry.attributes.aGain.needsUpdate = true;
    }
  }

  /** TEKKEN: camera breathing + mouse parallax for Layer A. */
  function updateCamera(time) {
    const breath = 0.5 - 0.5 * Math.cos((2 * Math.PI * time) / params.breathePeriod);
    uniforms.uScale.value = 1 + params.breathe * breath * uniforms.uLiving.value;
    const r = uniforms.uArtRect.value;
    const artW = Math.max(1, rect.width * r.z);
    const artH = Math.max(1, rect.height * r.w);
    const mouse = pointer && pointer.type === 'mouse' ? 1 : 0;
    uniforms.uParallax.value.set(
      (-pointer.x * params.parallaxPx * mouse) / artW,
      (-pointer.y * params.parallaxPx * mouse) / artH,
    );
  }

  // Repaint the layers when the viewport changes, debounced: painting a
  // full-screen canvas on every resize event would stutter the drag.
  let repaintTimer = 0;

  return {
    object3d: mesh,
    mesh,
    uniforms,
    params,
    emberColor,
    applyEmberColor,
    textures: [textureA, texB, maskTexture],

    /** Embers only emit while the section is on screen and animating. */
    setEmitting(value) {
      emitting = value;
    },

    /** Plane rect in CSS px (from the DomPlane's onSync). */
    setRect(r) {
      rect.x = r.x;
      rect.y = r.y;
      rect.width = r.width || 1;
      rect.height = r.height || 1;
    },

    /** New fire mask (?debug threshold drag). */
    setMask(canvas, hotPoints) {
      maskTexture.image = canvas;
      maskTexture.needsUpdate = true;
      hot = hotPoints;
    },

    // ── scene-manager contract ──
    update({ time, dt }) {
      uniforms.uTime.value = time;
      updateCamera(time);
      updateEmbers(time, dt);
    },
    resize(vp) {
      emberMaterial.uniforms.uPixelRatio.value = vp.dpr;
      // Only repaint if the texture size actually changes. resize() is also
      // called once when the object is registered (sceneManager contract);
      // an unconditional repaint there would mark the texture dirty AFTER
      // precompile() uploaded it, pushing a re-upload into the first frame.
      if (!canvasB) return;
      const { w, h } = sizeFor(vp);
      if (w === canvasB.width && h === canvasB.height) return;
      clearTimeout(repaintTimer);
      repaintTimer = setTimeout(paint, 150);
    },
    dispose() {
      clearTimeout(repaintTimer);
      geometry.dispose();
      material.dispose();
      emberGeometry.dispose();
      emberMaterial.dispose();
      paintedB?.dispose();
      maskTexture.dispose();
      // textureA / burn-b.jpg belong to index.js (shared across matchMedia
      // branches) and are disposed in its destroy().
    },
  };
}

function smoothstep(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
