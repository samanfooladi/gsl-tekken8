/**
 * sections/burn — "Burn transition" on the TEKKEN hero: ONE fire sweeps
 * bottom→top through the key art and Layer B is revealed underneath. Layer B
 * is the FIRST FRAME of the Story intro clip, so when the pin releases the
 * Story section's video (scrubbed from that same frame) takes over seamlessly.
 *
 *   uProgress  0 ──────────────────────── 1 ── hold
 *              hero burning → clip frame shows
 *
 * Scroll → scrubbed timeline → uProgress → shader. Because the timeline is
 * scrubbed (not played), scrolling back up simply runs it backwards: the
 * hero un-burns. No extra code for "reverse".
 *
 * Before the burn (progress 0 → 0.15) the same shader plays the "living
 * fire" on the key art: flames flowing inside the fire mask, glow, heat
 * haze, ambient embers, breathing and parallax. One plane, not two.
 *
 * The hero's DOM content (logo, title bar, columns, review strip) is NOT in
 * the texture: it fades out and drifts up 40 px over the first 0.3 of phase
 * 1, on the same scrubbed timeline, so text never floats over ash. The nav
 * stays.
 *
 * Pieces:
 *   BurnPlane.js      plane + textures + ember particles (THREE.Points)
 *   burn.frag.glsl    the threshold / edge / char maths + living fire
 *   fireMask.js       where the fire is in keyart.jpg (or fire-mask.png)
 *   burnLayers.js     paints Layer B if neither burn-b.jpg nor the clip loads
 *   core postfx       UnrealBloomPass, requested only while this section is
 *                     on screen, so the HDR edge actually glows
 *   ?debug            lil-gui folder to tune edge, noise, colour, bloom live
 */
import './burn.css';
import * as THREE from 'three';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MQ } from '../../config.js';
import { onTick, PRIORITY } from '../../core/loop.js';
import { debugFolder } from '../../core/debug.js';
import { assetExists } from '../../lib/media.js';
import { isRevealed } from '../../lib/loader.js';
import { CHAR_TINT, createBurnPlane, EDGE_COLOR, HOT_COLOR } from './BurnPlane.js';
import { computeFireMask, MASK_DEFAULTS } from './fireMask.js';

const KEYART = '/assets/keyart.jpg';
const KEYART_VIDEO = '/assets/keyart-loop.mp4';
const LAYER_B = '/assets/burn-b.jpg';
const STORY_CLIP = { webm: '/assets/story-intro.webm', mp4: '/assets/story-intro.mp4' };
/** Frame 0 of the Story clip as a still (15 KB) — far cheaper than downloading
 *  the whole 1.7 MB clip just to read one frame from it (clipFirstFrame). */
const STORY_FRAME0 = '/assets/story-intro-frame0.jpg';

/**
 * Layer B = the Story clip's first frame, grabbed into a canvas. The clip is
 * small (480×270) and every frame is a keyframe, so this is one quick decode.
 * Resolves null if the browser can't decode either file (→ painted layer).
 */
async function clipFirstFrame() {
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.src = video.canPlayType('video/webm') ? STORY_CLIP.webm : STORY_CLIP.mp4;
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('timeout')), 8000);
      video.addEventListener('loadeddata', () => (clearTimeout(timer), resolve()), { once: true });
      video.addEventListener('error', () => (clearTimeout(timer), reject(video.error)), { once: true });
    });
    // Seek explicitly: some browsers report loadeddata before frame 0 is
    // ready to draw. The Story scrubber starts at exactly this time too.
    if (video.currentTime !== 0) video.currentTime = 0;
    else await new Promise((r) => requestAnimationFrame(r));
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  } catch {
    return null;
  } finally {
    video.removeAttribute('src');
    video.load(); // release the decoder
  }
}
const PAINTED_MASK = '/assets/fire-mask.png';

let mm = null;
let assets = null;

// ── Assets (loaded once, shared by every matchMedia branch) ─────────────────

function loadTexture(url) {
  return new THREE.TextureLoader().loadAsync(url).then((texture) => {
    texture.colorSpace = THREE.SRGBColorSpace; // JPEG pixels are sRGB
    texture.anisotropy = 4;
    return texture;
  });
}

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

/** keyart-loop.mp4 as Layer A, if it exists (living fire off: the video moves already). */
async function loadVideoTexture(url) {
  const video = document.createElement('video');
  Object.assign(video, { src: url, muted: true, loop: true, playsInline: true, preload: 'auto', poster: KEYART });
  video.setAttribute('muted', '');
  video.setAttribute('playsinline', '');
  await new Promise((resolve, reject) => {
    video.addEventListener('loadeddata', resolve, { once: true });
    video.addEventListener('error', reject, { once: true });
  });
  video.play().catch(() => {});
  const texture = new THREE.VideoTexture(video);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

async function loadAssets() {
  const [hasVideo, hasB, hasMask] = await Promise.all([
    assetExists(KEYART_VIDEO, 'video/'),
    assetExists(LAYER_B, 'image/'),
    assetExists(PAINTED_MASK, 'image/'),
  ]);
  const [textureA, textureB, keyartImg, maskImg] = await Promise.all([
    hasVideo ? loadVideoTexture(KEYART_VIDEO).catch(() => loadTexture(KEYART)) : loadTexture(KEYART),
    hasB ? loadTexture(LAYER_B) : loadTexture(STORY_FRAME0).catch(() => clipFirstFrame()),
    loadImage(KEYART),
    hasMask ? loadImage(PAINTED_MASK).catch(() => null) : null,
    // burnLayers paints with these: canvas text silently falls back otherwise.
    document.fonts.load('400 100px "Front Lines"'),
    document.fonts.load('600 20px "Barlow Condensed"'),
  ]);
  const maskParams = { ...MASK_DEFAULTS };
  const mask = maskImg
    ? computeFireMask(maskImg, maskParams, { painted: true })
    : computeFireMask(keyartImg, maskParams);
  return {
    textureA,
    textureB,
    keyartImg,
    maskParams,
    mask,
    paintedMask: !!maskImg,
    living: !(textureA instanceof THREE.VideoTexture),
    /** Layer B is the Story clip's frame 0 → the burn can hand over to the live video. */
    layerBIsClip: !hasB && !!textureB,
  };
}

export async function init({ webgl, pointer }) {
  const root = document.querySelector('[data-section="burn"]');
  const pinEl = root.querySelector('[data-burn-pin]');
  const surface = root.querySelector('[data-burn-surface]');
  const artEl = root.querySelector('[data-burn-art]');
  const fadeEls = root.querySelectorAll('[data-burn-fade]');
  const shadeEls = root.querySelectorAll('[data-burn-shade]');

  if (!webgl.enabled) return; // WebGL unavailable: the normal <img> hero, no pin

  assets = await loadAssets();
  if (!root.isConnected) return; // torn down while loading

  mm = gsap.matchMedia();

  mm.add({ motion: MQ.motion, mobile: MQ.mobile }, (context) => {
    const { motion, mobile } = context.conditions;
    if (!motion) return; // handled by the reduced branch below

    const burn = createBurnPlane({
      viewport: webgl.viewport,
      pointer,
      textureA: assets.textureA,
      textureB: assets.textureB,
      maskCanvas: assets.mask.canvas,
      maskHot: assets.mask.hot,
      living: assets.living,
      maxEmbers: mobile ? 250 : 600,
    });
    const u = burn.uniforms;
    webgl.add(burn);

    // The art box inside the pinned hero: the whole hero on desktop, the top
    // ~66% on a phone (HeroMobile). offset* ignore the intro's CSS scale.
    let lastW = 0;
    let lastH = 0;
    // 0 at rest (the DOM gradient does the fade), 1 once that gradient is gone.
    const artFade = { mix: 0 };
    // Offsets are layout values the browser already has (no forced layout
    // unless something changed), so reading them per frame is cheap; the
    // computed-style read only happens when the size changes.
    const syncArt = () => {
      const w = pinEl.clientWidth || 1;
      const h = pinEl.clientHeight || 1;
      const aw = artEl.offsetWidth;
      const ah = artEl.offsetHeight;
      u.uArtRect.value.set(artEl.offsetLeft / w, 1 - (artEl.offsetTop + ah) / h, aw / w, ah / h);
      // Phone: the DOM gradient that fades the art into the ground goes away
      // with the hero text, so the shader takes over that soft bottom edge.
      u.uArtFade.value = ah / h < 0.98 ? 0.18 * artFade.mix : 0;
      if (w === lastW && h === lastH) return;
      lastW = w;
      lastH = h;
      const cs = getComputedStyle(artEl);
      const fx = parseFloat(cs.getPropertyValue('--art-focus-x'));
      const fy = parseFloat(cs.getPropertyValue('--art-focus-y'));
      u.uFocus.value.set(Number.isFinite(fx) ? fx / 100 : 0.5, 1 - (Number.isFinite(fy) ? fy / 100 : 0.28));
    };

    // live: the surface sits inside a PINNED element (position: fixed while
    // pinned), so a cached document offset would be wrong.
    const plane = webgl.addPlane(surface, burn.mesh, {
      live: true,
      onSync: (rect) => {
        u.uPlaneSize.value.set(rect.width, rect.height);
        burn.setRect(rect);
        syncArt();
      },
    });
    // Pay shader-compile, texture-upload and bloom render-target costs now,
    // while the plain <img> hero still covers the canvas (our "preloader"),
    // not on the first frame of the burn.
    webgl.precompile(burn.mesh, burn.textures);
    webgl.postfx.prepare();

    // Hand over from the <img> to the canvas once a real frame has been drawn
    // and the hero's load-in has finished animating the DOM art.
    let frames = 0;
    const offReveal = onTick(() => {
      if (++frames < 2 || !isRevealed() || gsap.isTweening(artEl)) return;
      root.classList.add('is-webgl');
      offReveal();
    }, PRIORITY.DEBUG);

    // ── Join the Story intro: no still picture between hero and video ──────
    // The Story section is pulled up by the hero's height, so its intro sits
    // exactly where the pinned hero is when the burn ends, and its own pin
    // starts at that same scroll position. At the end of the burn the hero
    // (showing the clip's frame 0) is swapped for the live <video> (also on
    // frame 0): nothing visibly changes, and the next scroll scrubs the clip.
    const story = document.querySelector('[data-section="story"]');
    const storyIntro = story?.querySelector('[data-story-intro]');
    const joined = !!(storyIntro && assets.layerBIsClip);
    const syncOverlap = () => {
      story.style.marginTop = `-${pinEl.offsetHeight}px`;
    };
    if (joined) {
      story.classList.add('is-joined');
      syncOverlap();
      ScrollTrigger.addEventListener('refreshInit', syncOverlap);
    }

    // ── The scrubbed timeline ───────────────────────────────────────────────
    // ONE burn. uProgress stops at 0.92, not 1: by then the noisy front (with
    // its overshoot) has cleared the top edge, so the whole screen is Layer B
    // and the swap to the live video can happen with no still-frame stretch.
    const tl = gsap
      .timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          id: 'burn',
          trigger: root,
          pin: pinEl,
          start: 'top top',
          end: mobile ? '+=180%' : '+=250%',
          scrub: true,
        },
      })
      .fromTo(u.uProgress, { value: 0 }, { value: joined ? 0.92 : 1, duration: 1 }) // the burn: hero → Layer B
      // TEKKEN: hero text out over the first 0.3 of the burn (nav stays).
      .to(fadeEls, { autoAlpha: 0, y: -40, duration: 0.3 }, 0)
      .to(shadeEls, { autoAlpha: 0, duration: 0.3 }, 0)
      .to(artFade, { mix: 1, duration: 0.3 }, 0);
    if (joined) {
      // The swap hero ⇄ Story intro, driven from the scroll position:
      //  • first time down: at the very end of the burn, so the live video
      //    takes over on its frame 0.
      //  • once the intro has played (story/index.js adds .is-played), the
      //    Story title screen must not vanish the moment you scroll back up.
      //    It stays STUCK at the top for the last HOLD of the burn's scroll
      //    (we cancel the scroll with a transform), then the hero frame comes
      //    back and the fire un-burns into the hero.
      const HOLD = 0.15; // share of the burn's scroll the title screen stays put
      const swap = () => {
        const st = tl.scrollTrigger;
        if (!st) return;
        const played = story.classList.contains('is-played');
        const show = tl.progress() >= (played ? 1 - HOLD : 0.999);
        const y = show ? Math.min(0, st.scroll() - st.end) : 0;
        gsap.set(storyIntro, { autoAlpha: show ? 1 : 0, y });
        gsap.set(pinEl, { autoAlpha: show ? 0 : 1 });
      };
      tl.eventCallback('onUpdate', swap);
      swap();
    } else {
      tl.to({}, { duration: 0.2 }); // no live video to hand to: hold on Layer B
    }

    // ── Bloom + embers only while the section is on screen ──────────────────
    const visibility = ScrollTrigger.create({
      id: 'burn-visibility',
      trigger: root,
      start: 'top bottom',
      end: 'bottom top',
      onToggle: (self) => {
        if (self.isActive) webgl.postfx.request('burn');
        else webgl.postfx.release('burn');
        burn.setEmitting(self.isActive);
      },
    });

    // ── ?debug: live tuning panel ───────────────────────────────────────────
    let folder = null;
    let alive = true;
    let offTick = () => {};
    debugFolder('Burn transition').then((f) => {
      if (!f) return;
      if (!alive) return f.destroy(); // section destroyed before lil-gui loaded
      folder = f;
      const color = { edge: EDGE_COLOR, intensity: 3.2, hot: HOT_COLOR, hotIntensity: 1.6, char: CHAR_TINT };
      const applyColor = () => {
        u.uEmberColor.value.set(color.edge).multiplyScalar(color.intensity);
        u.uEmberHot.value.set(color.hot).multiplyScalar(color.hotIntensity);
        u.uCharTint.value.set(color.char);
      };
      folder.add(u.uEdgeWidth, 'value', 0.002, 0.1, 0.001).name('edge width');
      folder.add(u.uCharWidth, 'value', 0, 0.4, 0.005).name('char width');
      folder.add(u.uNoiseScale, 'value', 0.5, 12, 0.1).name('noise scale');
      folder.add(u.uNoiseStrength, 'value', 0, 1, 0.01).name('noise strength');
      folder.add(u.uHeat, 'value', 0, 0.05, 0.001).name('heat distortion');
      folder.addColor(color, 'edge').name('edge color').onChange(applyColor);
      folder.add(color, 'intensity', 0.5, 15, 0.1).name('edge HDR ×').onChange(applyColor);
      folder.addColor(color, 'hot').name('flame core color').onChange(applyColor);
      folder.add(color, 'hotIntensity', 0, 10, 0.1).name('flame core HDR ×').onChange(applyColor);
      folder.addColor(color, 'char').name('scorch tint').onChange(applyColor);
      folder.add(burn.emberColor, 'mix', 0, 1, 0.01).name('ember → pink').onChange(burn.applyEmberColor);
      folder.add(burn.emberColor, 'intensity', 0.5, 15, 0.1).name('ember HDR ×').onChange(burn.applyEmberColor);
      const bloom = webgl.postfx.bloom;
      folder.add(bloom, 'strength', 0, 3, 0.01).name('bloom strength');
      folder.add(bloom, 'radius', 0, 1, 0.01).name('bloom radius');
      folder.add(bloom, 'threshold', 0, 2, 0.01).name('bloom threshold');
      // Read-out of scroll-driven progress. (Drag it to preview; the next
      // scroll overrides it.) Refreshed from THE loop, not lil-gui's .listen().
      const progress = folder.add(u.uProgress, 'value', 0, 1, 0.001).name('progress');
      offTick = onTick(() => progress.updateDisplay(), PRIORITY.DEBUG);

      // TEKKEN: the living fire (Layer A before the burn).
      const live = folder.addFolder('Living fire');
      const p = burn.params;
      const bind = (key, uni, min, max, step) =>
        live.add(p, key, min, max, step).onChange((v) => (u[uni].value = v));
      bind('flowSpeed', 'uFlowSpeed', 0, 1.5, 0.01);
      bind('distortion', 'uDistortion', 0, 0.03, 0.0005);
      bind('sway', 'uSway', 0, 1.5, 0.01);
      bind('flowScale', 'uFlowScale', 1, 20, 0.1);
      bind('glow', 'uGlow', 0, 2, 0.01);
      bind('haze', 'uHaze', 0, 0.01, 0.0001);
      bind('hazeReach', 'uHazeReach', 0, 0.2, 0.005);
      live.add(p, 'ambientRate', 0, 200, 1).name('ambient embers / s');
      live.add(p, 'repelRadius', 0, 400, 1).name('cursor push radius px');
      live.add(p, 'repelStrength', 0, 3000, 10).name('cursor push strength');
      live.add(p, 'breathe', 0, 0.1, 0.001);
      live.add(p, 'breathePeriod', 2, 30, 0.5);
      live.add(p, 'parallaxPx', 0, 40, 1);

      const maskFolder = folder.addFolder(assets.paintedMask ? 'Fire mask (fire-mask.png in use)' : 'Fire mask');
      let maskTimer = 0;
      const remask = () => {
        clearTimeout(maskTimer);
        maskTimer = setTimeout(() => {
          if (assets.paintedMask) return;
          assets.mask = computeFireMask(assets.keyartImg, assets.maskParams, { canvas: assets.mask.canvas });
          burn.setMask(assets.mask.canvas, assets.mask.hot);
        }, 120);
      };
      for (const key of ['lumLow', 'lumHigh', 'satLow', 'satHigh', 'redLow', 'redHigh']) {
        maskFolder.add(assets.maskParams, key, 0, 1, 0.005).onChange(remask);
      }
      maskFolder.add(assets.maskParams, 'blur', 0, 8, 0.5).onChange(remask);
      maskFolder.close();
    });

    return () => {
      alive = false;
      offTick();
      offReveal();
      folder?.destroy();
      visibility.kill();
      webgl.postfx.release('burn');
      webgl.removePlane(plane);
      webgl.remove(burn); // detaches + disposes GPU resources
      root.classList.remove('is-webgl');
      if (joined) {
        ScrollTrigger.removeEventListener('refreshInit', syncOverlap);
        gsap.set(storyIntro, { clearProps: 'opacity,visibility,transform' });
        gsap.set(pinEl, { clearProps: 'opacity,visibility' });
        story.classList.remove('is-joined');
        story.style.marginTop = '';
      }
      // The timeline, its ScrollTrigger, the pin and the DOM fade are
      // reverted by gsap.matchMedia itself (it records everything created here).
    };
  });

  // Reduced motion: no pin, no burning, no particles — Layer A, still. The
  // plain <img> already IS Layer A, so we keep it instead of spending a GPU
  // plane on a picture that never changes.
  mm.add(MQ.reduced, () => {
    root.classList.add('is-reduced');
    return () => root.classList.remove('is-reduced');
  });
}

export function destroy() {
  mm?.revert();
  mm = null;
  if (assets) {
    assets.textureA.image?.pause?.();
    assets.textureA.dispose();
    assets.textureB?.dispose();
    assets = null;
  }
}
