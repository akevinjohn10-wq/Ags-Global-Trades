import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

/**
 * Smooth page scrolling (Lenis), tuned like the ClearPath template: lerp 0.1, smooth wheel,
 * touch left native. Stops itself while something sets overflow:hidden on <html> (menu, modals).
 */
let lenis: Lenis | null = null;

export function initSmoothScroll() {
  if (lenis || typeof window === 'undefined') return lenis;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  lenis = new Lenis({
    lerp: 0.1,
    smoothWheel: true,
    wheelMultiplier: 1,
    touchMultiplier: 1,
    syncTouch: false,
    autoRaf: true,
    autoToggle: true,
    anchors: true,
    allowNestedScroll: true,
  });
  return lenis;
}

export function destroySmoothScroll() {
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
