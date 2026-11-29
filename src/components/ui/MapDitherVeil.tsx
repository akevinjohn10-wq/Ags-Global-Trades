// @ts-nocheck
/**
 * Dither veil over a live canvas: adapted from React Bits' <DitherVeil /> (JS + CSS variant).
 *
 * The original veils a still photo. Here the "photo" is the animated dotted world map drawn by
 * <DotMap /> underneath, so the veil re-reads that canvas while it is on screen and prints it as
 * a 1-bit stipple in the site's navy on paper. Around the cursor the veil wipes away (with the
 * same soft dissolving edge and lingering trail) and the real, interactive map shows through.
 * Clicking sends a ring of clear map rippling out. The veil itself never takes pointer events,
 * so hover labels, clicks and region zooms on the map keep working.
 *
 * Kept from the original: the reveal mask with trail, the Bayer / blue-noise patterns, the click
 * bursts and the dissolving intro. Left out: image loading and the CPU error-diffusion patterns
 * (they can't keep up with a moving source).
 */
import { useEffect, useRef } from 'react';
import { Renderer, Program, Mesh, Triangle, Texture, RenderTarget } from 'ogl';
import './MapDitherVeil.css';

const MASK_SCALE = 0.5;
const MAX_BURSTS = 4;
const BURST_SECONDS = 1.2;
const HOLD = 1.6;
const INTRO_MS = 1400;
const FRAME_MS = 1000 / 30; // the map itself animates at a calm pace; 30fps is plenty for the veil

const hexToRgb = (hex) => {
  let h = String(hex || '').replace('#', '');
  if (h.length === 3) h = h.replace(/./g, (c) => c + c);
  const n = parseInt(h.slice(0, 6), 16);
  return Number.isNaN(n) ? [0, 0, 0] : [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

let blueNoise = null;
const getBlueNoise = () => {
  if (blueNoise) return blueNoise;
  // void-and-cluster blue noise, as in the original component
  const size = 64;
  const n = size * size;
  const wrap = size - 1;
  const taps = [];
  for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) taps.push(dx, dy, Math.exp(-(dx * dx + dy * dy) / 4.5));
  const energy = new Float32Array(n);
  const on = new Uint8Array(n);
  const splat = (i, sign) => {
    const x = i % size;
    const y = (i - x) / size;
    for (let k = 0; k < taps.length; k += 3) energy[((y + taps[k + 1]) & wrap) * size + ((x + taps[k]) & wrap)] += sign * taps[k + 2];
  };
  const find = (state, highest) => {
    let best = 0;
    let value = highest ? -Infinity : Infinity;
    for (let i = 0; i < n; i++) {
      if (on[i] !== state) continue;
      if (highest ? energy[i] > value : energy[i] < value) {
        value = energy[i];
        best = i;
      }
    }
    return best;
  };
  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const initial = Math.round(n * 0.1);
  for (let placed = 0; placed < initial; ) {
    const i = Math.floor(random() * n);
    if (on[i]) continue;
    on[i] = 1;
    splat(i, 1);
    placed++;
  }
  for (let guard = 0; guard < n; guard++) {
    const cluster = find(1, true);
    on[cluster] = 0;
    splat(cluster, -1);
    const gap = find(0, false);
    on[gap] = 1;
    splat(gap, 1);
    if (gap === cluster) break;
  }
  const seedOn = on.slice();
  const seedEnergy = energy.slice();
  const rank = new Uint16Array(n);
  for (let r = initial - 1; r >= 0; r--) {
    const cluster = find(1, true);
    on[cluster] = 0;
    splat(cluster, -1);
    rank[cluster] = r;
  }
  on.set(seedOn);
  energy.set(seedEnergy);
  for (let r = initial; r < n; r++) {
    const gap = find(0, false);
    on[gap] = 1;
    splat(gap, 1);
    rank[gap] = r;
  }
  const data = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    const v = Math.floor((rank[i] / n) * 256);
    data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = v;
    data[i * 4 + 3] = 255;
  }
  blueNoise = data;
  return data;
};

const vertex = `#version 300 es
in vec2 position;
in vec2 uv;
out vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

const maskFragment = `#version 300 es
precision highp float;
uniform sampler2D tPrev;
uniform vec2 uSize;
uniform vec2 uFrom;
uniform vec2 uTo;
uniform float uRadius;
uniform float uSoftness;
uniform float uStrength;
uniform float uFade;
uniform float uHold;
in vec2 vUv;
out vec4 fragColor;
float strokeDistance(vec2 p, vec2 a, vec2 b) {
  vec2 ab = b - a;
  float h = clamp(dot(p - a, ab) / max(dot(ab, ab), 0.0001), 0.0, 1.0);
  return length(p - a - ab * h);
}
void main() {
  vec2 p = vec2(vUv.x, 1.0 - vUv.y) * uSize;
  float trail = max(texture(tPrev, vUv).r - uFade, 0.0);
  float band = max(uRadius * uSoftness, 1.0) * uHold;
  float d = strokeDistance(p, uFrom, uTo);
  trail = max(trail, clamp((uRadius - d) / band, 0.0, 1.0) * uStrength);
  fragColor = vec4(trail, 0.0, 0.0, 1.0);
}
`;

const viewFragment = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D tSource;
uniform sampler2D tMask;
uniform sampler2D tNoise;
uniform vec2 uResolution;
uniform float uCell;
uniform int uPattern;
uniform float uLevels;
uniform vec3 uInk;
uniform vec3 uPaper;
uniform vec3 uRimColor;
uniform float uRim;
uniform float uContrast;
uniform float uBrightness;
uniform float uIntro;
uniform float uHold;
uniform vec2 uSize;
uniform vec4 uBursts[4];
uniform float uBurstWidth;
in vec2 vUv;
out vec4 fragColor;

float bayer(vec2 cell) {
  ivec2 p = ivec2(mod(cell, 8.0));
  int v = p.x ^ p.y;
  int m = ((v & 1) << 5) | ((p.y & 1) << 4) | ((v & 2) << 2) | ((p.y & 2) << 1) | ((v & 4) >> 1) | ((p.y & 4) >> 2);
  return (float(m) + 0.5) / 64.0;
}
float blueNoise(vec2 cell) {
  return (texelFetch(tNoise, ivec2(mod(cell, 64.0)), 0).r * 255.0 + 0.5) / 256.0;
}
float shockwave(vec2 p) {
  float value = 0.0;
  for (int i = 0; i < 4; i++) {
    vec4 burst = uBursts[i];
    if (burst.w <= 0.0) continue;
    float offset = distance(p, burst.xy) - burst.z;
    float edge = offset > 0.0 ? offset / (uBurstWidth * 0.35) : -offset / uBurstWidth;
    value = max(value, clamp(1.0 - edge, 0.0, 1.0) * burst.w);
  }
  return value;
}
void main() {
  vec2 px = vec2(gl_FragCoord.x, uResolution.y - gl_FragCoord.y);
  vec2 cell = floor(px / uCell);
  vec2 center = (cell + 0.5) * uCell;
  vec2 cellUv = vec2(center.x / uResolution.x, 1.0 - center.y / uResolution.y);

  // the map canvas is transparent where there are no dots: lay it on paper first
  vec4 src = texture(tSource, cellUv);
  vec3 c = mix(uPaper, src.rgb, src.a);
  float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
  // how much ink this spot needs: clean paper stays paper, the pale map dots get a clear print,
  // and the deep blue labels and routes go solid
  float paperLum = dot(uPaper, vec3(0.2126, 0.7152, 0.0722));
  float inkAmount = clamp(abs(lum - paperLum) * uContrast + uBrightness, 0.0, 1.0);
  float graded = 1.0 - inkAmount;
  float t = uPattern == 1 ? blueNoise(cell) : bayer(cell);
  float steps = max(uLevels - 1.0, 1.0);
  float s = graded * steps;
  float level = min(floor(s) + step(t, s - floor(s)), steps) / steps;
  vec3 color = mix(uInk, uPaper, level);

  vec2 point = vec2(cellUv.x, 1.0 - cellUv.y) * uSize;
  float shown = max(clamp(texture(tMask, cellUv).r * uHold, 0.0, 1.0), shockwave(point));
  float order = bayer(cell.yx);
  float low = order * (1.0 - uRim);
  float rim = step(low, shown) * step(0.001, uRim) * (1.0 - step(low + uRim, shown));
  color = mix(color, uRimColor, rim);
  float veil = 1.0 - step(low + uRim, shown);

  // the veil knits itself in from the centre on first sight
  vec2 aspect = vec2(uResolution.x / uResolution.y, 1.0);
  float spread = length((cellUv - 0.5) * aspect) / length(aspect * 0.5);
  veil *= step(spread * 0.72 + bayer(cell + vec2(3.0, 5.0)) * 0.28, uIntro * 1.001);

  fragColor = vec4(color * veil, veil);
}
`;

export default function MapDitherVeil({
  children,
  pattern = 'noise',
  pixelSize = 1,
  levels = 2,
  inkColor = '#A9BCFF',
  paperColor = '#070E2E',
  contrast = 3.4,
  brightness = 0,
  revealRadius = 190,
  softness = 0.6,
  linger = 1,
  rimColor = '#3E5BB0',
  rim = 0.18,
  clickBurst = true,
  className = '',
}) {
  const rootRef = useRef(null);
  const settingsRef = useRef(null);
  settingsRef.current = { pattern, pixelSize, levels, inkColor, paperColor, contrast, brightness, revealRadius, softness, linger, rimColor, rim, clickBurst };

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let renderer;
    try {
      renderer = new Renderer({ dpr: Math.min(window.devicePixelRatio || 1, 2), alpha: true, premultipliedAlpha: true, antialias: false });
    } catch {
      return undefined; // no WebGL: the plain map stays as it is
    }
    const gl = renderer.gl;
    if (!gl) return undefined;
    const canvas = gl.canvas;
    canvas.className = 'map-dither-veil__canvas';
    canvas.setAttribute('aria-hidden', 'true');
    root.appendChild(canvas);
    gl.clearColor(0, 0, 0, 0);

    const floatMask = renderer.isWebgl2 && !!renderer.getExtension('EXT_color_buffer_float');
    const geometry = new Triangle(gl);
    const sourceTexture = new Texture(gl, { generateMipmaps: false, minFilter: gl.LINEAR, magFilter: gl.LINEAR, premultiplyAlpha: false });
    const noiseTexture = new Texture(gl, {
      image: getBlueNoise(),
      width: 64,
      height: 64,
      generateMipmaps: false,
      flipY: false,
      minFilter: gl.NEAREST,
      magFilter: gl.NEAREST,
    });

    const createMask = (w, h) =>
      new RenderTarget(gl, {
        width: w,
        height: h,
        depth: false,
        type: floatMask ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE,
        internalFormat: floatMask ? gl.RGBA16F : gl.RGBA,
        minFilter: gl.LINEAR,
        magFilter: gl.LINEAR,
      });
    const destroyMask = (target) => {
      gl.deleteFramebuffer(target.buffer);
      gl.deleteTexture(target.texture.texture);
    };
    let masks = [createMask(2, 2), createMask(2, 2)];

    const maskUniforms = {
      tPrev: { value: masks[0].texture },
      uSize: { value: [1, 1] },
      uFrom: { value: [0, 0] },
      uTo: { value: [0, 0] },
      uRadius: { value: 1 },
      uSoftness: { value: 0.5 },
      uStrength: { value: 0 },
      uFade: { value: 1 },
      uHold: { value: HOLD },
    };
    const viewUniforms = {
      tSource: { value: sourceTexture },
      tMask: { value: masks[0].texture },
      tNoise: { value: noiseTexture },
      uResolution: { value: [1, 1] },
      uCell: { value: 3 },
      uPattern: { value: 1 },
      uLevels: { value: 2 },
      uInk: { value: [0, 0, 0] },
      uPaper: { value: [1, 1, 1] },
      uRimColor: { value: [1, 1, 1] },
      uRim: { value: 0 },
      uContrast: { value: 1 },
      uBrightness: { value: 0 },
      uIntro: { value: 0 },
      uHold: { value: HOLD },
      uSize: { value: [1, 1] },
      uBursts: { value: Array.from({ length: MAX_BURSTS * 4 }, () => 0) },
      uBurstWidth: { value: 60 },
    };
    const program = (fragment, uniforms) => new Program(gl, { vertex, fragment, uniforms, depthTest: false, depthWrite: false, transparent: false });
    const maskMesh = new Mesh(gl, { geometry, program: program(maskFragment, maskUniforms) });
    const viewMesh = new Mesh(gl, { geometry, program: program(viewFragment, viewUniforms) });

    let width = 1;
    let height = 1;
    let visible = false;
    let raf = 0;
    let last = performance.now();
    let lastDraw = 0;
    let presence = 0;
    let introStart = 0;
    const pointer = { x: 0, y: 0, inside: false, fresh: true };
    const brush = { x: 0, y: 0, px: 0, py: 0 };
    const bursts = [];
    let resizePending = true;

    const source = () => root.querySelector('canvas:not(.map-dither-veil__canvas)');

    const applyLayout = () => {
      width = Math.max(1, root.clientWidth);
      height = Math.max(1, root.clientHeight);
      renderer.setSize(width, height);
      viewUniforms.uResolution.value = [canvas.width, canvas.height];
      maskUniforms.uSize.value = [width, height];
      viewUniforms.uSize.value = [width, height];
      const mw = Math.max(2, Math.round(width * MASK_SCALE));
      const mh = Math.max(2, Math.round(height * MASK_SCALE));
      if (mw !== masks[0].width || mh !== masks[0].height) {
        const previous = masks;
        masks = [createMask(mw, mh), createMask(mw, mh)];
        maskUniforms.tPrev.value = previous[0].texture;
        maskUniforms.uStrength.value = 0;
        maskUniforms.uFade.value = 1;
        renderer.render({ scene: maskMesh, target: masks[0] });
        previous.forEach(destroyMask);
      }
    };

    const frame = (now) => {
      raf = 0;
      if (!visible) return;
      raf = requestAnimationFrame(frame);
      if (now - lastDraw < FRAME_MS) return;
      lastDraw = now;
      if (resizePending) {
        resizePending = false;
        applyLayout();
      }
      const src = source();
      if (!src || !src.width) return;
      if (!introStart) introStart = now;
      const s = settingsRef.current;
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;

      presence += ((pointer.inside ? 1 : 0) - presence) * (1 - Math.exp(-dt / 0.16));
      if (pointer.fresh) {
        brush.x = brush.px = pointer.x;
        brush.y = brush.py = pointer.y;
        pointer.fresh = false;
      } else {
        const follow = 1 - Math.exp(-dt / 0.035);
        brush.x += (pointer.x - brush.x) * follow;
        brush.y += (pointer.y - brush.y) * follow;
      }

      const burstData = viewUniforms.uBursts.value;
      burstData.fill(0);
      for (let i = bursts.length - 1; i >= 0; i--) if ((now - bursts[i].start) / 1000 >= BURST_SECONDS) bursts.splice(i, 1);
      bursts.forEach((b, i) => {
        const k = Math.max(0, (now - b.start) / 1000 / BURST_SECONDS);
        const reach = Math.hypot(Math.max(b.x, width - b.x), Math.max(b.y, height - b.y)) + viewUniforms.uBurstWidth.value;
        burstData[i * 4] = b.x;
        burstData[i * 4 + 1] = b.y;
        burstData[i * 4 + 2] = reach * Math.sin((k * Math.PI) / 2);
        burstData[i * 4 + 3] = 1 - k * k * k;
      });

      const minFade = floatMask ? 0 : 1.5 / 255;
      const fade = s.linger > 0 ? dt / s.linger : 1;
      maskUniforms.tPrev.value = masks[0].texture;
      maskUniforms.uFrom.value = [brush.px, brush.py];
      maskUniforms.uTo.value = [brush.x, brush.y];
      maskUniforms.uRadius.value = s.revealRadius * (0.45 + 0.55 * presence);
      maskUniforms.uSoftness.value = s.softness;
      maskUniforms.uStrength.value = presence;
      maskUniforms.uFade.value = Math.max(fade, minFade);
      viewUniforms.uBurstWidth.value = Math.max(60, s.revealRadius * 0.9);
      renderer.render({ scene: maskMesh, target: masks[1] });
      masks.reverse();
      brush.px = brush.x;
      brush.py = brush.y;

      // re-read the live map
      sourceTexture.image = src;
      sourceTexture.needsUpdate = true;

      viewUniforms.tMask.value = masks[0].texture;
      viewUniforms.uCell.value = Math.max(1, Math.round(s.pixelSize * renderer.dpr));
      viewUniforms.uPattern.value = s.pattern === 'bayer' ? 0 : 1;
      viewUniforms.uLevels.value = Math.max(2, Math.round(s.levels));
      viewUniforms.uInk.value = hexToRgb(s.inkColor);
      viewUniforms.uPaper.value = hexToRgb(s.paperColor);
      viewUniforms.uRimColor.value = hexToRgb(s.rimColor);
      viewUniforms.uRim.value = Math.min(Math.max(s.rim, 0), 0.95);
      viewUniforms.uContrast.value = s.contrast;
      viewUniforms.uBrightness.value = s.brightness;
      const intro = reduced ? 1 : Math.min(1, (now - introStart) / INTRO_MS);
      viewUniforms.uIntro.value = 1 - Math.pow(1 - intro, 2);
      renderer.render({ scene: viewMesh });
    };

    const start = () => {
      if (!raf && visible) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };

    const locate = (e) => {
      const rect = root.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
    };
    const onMove = (e) => {
      locate(e);
      if (!pointer.inside) {
        pointer.inside = true;
        pointer.fresh = true;
      }
    };
    const onLeave = () => {
      pointer.inside = false;
    };
    const onDown = (e) => {
      onMove(e);
      if (!settingsRef.current.clickBurst || (e.pointerType === 'mouse' && e.button !== 0)) return;
      bursts.push({ x: pointer.x, y: pointer.y, start: performance.now() });
      if (bursts.length > MAX_BURSTS) bursts.shift();
    };
    root.addEventListener('pointermove', onMove, { passive: true });
    root.addEventListener('pointerenter', onMove, { passive: true });
    root.addEventListener('pointerdown', onDown, { passive: true });
    root.addEventListener('pointerleave', onLeave, { passive: true });
    root.addEventListener('pointercancel', onLeave, { passive: true });

    const ro = new ResizeObserver(() => {
      resizePending = true;
    });
    ro.observe(root);
    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting && document.visibilityState !== 'hidden';
        if (visible) start();
      },
      { rootMargin: '80px' },
    );
    io.observe(root);
    const onVisibility = () => {
      visible = document.visibilityState !== 'hidden' && root.getBoundingClientRect().bottom > 0 && root.getBoundingClientRect().top < innerHeight;
      if (visible) start();
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      root.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerenter', onMove);
      root.removeEventListener('pointerdown', onDown);
      root.removeEventListener('pointerleave', onLeave);
      root.removeEventListener('pointercancel', onLeave);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.remove();
    };
  }, []);

  return (
    <div ref={rootRef} className={`map-dither-veil ${className}`.trim()}>
      {children}
    </div>
  );
}
