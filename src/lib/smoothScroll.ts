import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * Smooth page scrolling (Lenis driven by GSAP's ticker, synced with ScrollTrigger), in the spirit of the ClearPath template but a touch silkier:
 * a low lerp for a long, liquid glide on wheel and touch alike. Stops itself while something sets overflow:hidden on <html> (menu, modals).
 */
let lenis: Lenis | null = null;

// Lenis 1.3 drops its velocity to 0 every frame while the finger drags (sync-touch lerp of 1), so a
// flick would stop dead on release. We track the finger ourselves and hand Lenis an iOS-style coast.
const samples: { y: number; t: number }[] = [];
function touchMomentum(e: TouchEvent): boolean {
  if (e.type === 'touchstart' || e.type === 'touchmove') {
    const t = e.targetTouches?.[0];
    if (!t) return true;
    if (e.type === 'touchstart') samples.length = 0;
    samples.push({ y: t.clientY, t: performance.now() });
    while (samples.length > 6) samples.shift();
    return true;
  }
  if (e.type !== 'touchend' || !lenis) return true;
  const now = performance.now();
  const recent = samples.filter((p) => now - p.t < 110);
  samples.length = 0;
  if (recent.length < 2) return true;
  const a = recent[0];
  const b = recent[recent.length - 1];
  const v = (a.y - b.y) / Math.max(8, b.t - a.t); // px per ms, + = scrolling down
  if (Math.abs(v) < 0.12) return true;
  const dist = Math.sign(v) * Math.min(Math.abs(v) * 420, window.innerHeight * 5);
  const duration = Math.min(2.6, 1.0 + Math.abs(v) * 0.5);
  lenis.scrollTo(lenis.targetScroll + dist, { duration, easing: (k: number) => 1 - Math.pow(1 - k, 3.4) });
  (lenis as unknown as { isTouching: boolean }).isTouching = false;
  return false; // we handled the release
}

const tick = (time: number) => lenis?.raf(time * 1000);

export function initSmoothScroll() {
  if (lenis || typeof window === 'undefined') return lenis;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  lenis = new Lenis({
    lerp: 0.058, // a longer, more liquid glide
    smoothWheel: true,
    wheelMultiplier: 1,
    touchMultiplier: 1,
    // Touch scrolling runs through Lenis too, so scroll-driven pieces (the flying logo, the films)
    // move in the same frame as the page on iPhone instead of trailing the native scroll.
    syncTouch: true,
    syncTouchLerp: 0.065,
    touchInertiaExponent: 1.5,
    virtualScroll: ({ event }) => (event.type.startsWith('touch') ? touchMomentum(event as TouchEvent) : true),
    // GSAP's ticker drives Lenis, so the page, ScrollTrigger and every scroll-linked piece move in the
    // very same frame (no double requestAnimationFrame loops fighting each other)
    autoRaf: false,
    autoToggle: true,
    anchors: true,
    allowNestedScroll: true,
  });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(tick);
  // never "catch up" after a slow frame with a jump: keep the glide continuous
  gsap.ticker.lagSmoothing(0);
  return lenis;
}

export function destroySmoothScroll() {
  gsap.ticker.remove(tick);
  lenis?.destroy();
  lenis = null;
}

/** Scroll to an element or a y position, smoothly when Lenis is running. */
export function scrollToTarget(target: HTMLElement | number, offset = 0) {
  if (lenis) {
    lenis.scrollTo(target, { offset });
    return;
  }
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const top = typeof target === 'number' ? target : target.getBoundingClientRect().top + window.scrollY + offset;
  window.scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
}

/** Jump straight to a y position with no glide (used under the map transition). */
export function jumpTo(top: number) {
  if (lenis) {
    lenis.scrollTo(top, { immediate: true, force: true });
    return;
  }
  window.scrollTo({ top, behavior: 'instant' as ScrollBehavior });
}

/**
 * Run `cb` on every scroll frame. With Lenis it fires inside Lenis's own animation frame, right after
 * the page moves, so anything positioned from the scroll stays locked to it (no one-frame lag).
 */
export function onScrollFrame(cb: () => void): () => void {
  initSmoothScroll(); // child effects can run before the app's own init
  if (lenis) {
    return lenis.on('scroll', cb);
  }
  let raf = 0;
  const run = () => {
    if (!raf)
      raf = requestAnimationFrame(() => {
        raf = 0;
        cb();
      });
  };
  window.addEventListener('scroll', run, { passive: true });
  return () => {
    if (raf) cancelAnimationFrame(raf);
    window.removeEventListener('scroll', run);
  };
}
