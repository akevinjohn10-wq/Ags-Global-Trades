import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

/**
 * Smooth page scrolling (Lenis), in the spirit of the ClearPath template but a touch silkier:
 * a lower lerp for a longer, liquid glide, smooth wheel, touch left native. Stops itself while something sets overflow:hidden on <html> (menu, modals).
 */
let lenis: Lenis | null = null;

export function initSmoothScroll() {
  if (lenis || typeof window === 'undefined') return lenis;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  lenis = new Lenis({
    lerp: 0.075,
    smoothWheel: true,
    wheelMultiplier: 0.95,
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

/** Jump straight to a y position with no glide (used under the map transition). */
export function jumpTo(top: number) {
  if (lenis) {
    lenis.scrollTo(top, { immediate: true, force: true });
    return;
  }
  window.scrollTo({ top, behavior: 'instant' as ScrollBehavior });
}
