import { useEffect, useRef } from 'react';

/**
 * A slow liquid mesh: four soft colour pools (radial gradients, no blur filter) drifting under a
 * section. Transform-only animation on the GPU; paused whenever the section is off screen and
 * still under reduced motion.
 */
export default function LiquidBg({ className = '' }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => el.classList.toggle('is-live', e.isIntersecting), { rootMargin: '100px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} aria-hidden="true" className={`liquid-bg pointer-events-none absolute inset-0 -z-10 overflow-hidden ${className}`}>
      <span className="liquid-blob liquid-a" />
      <span className="liquid-blob liquid-b" />
      <span className="liquid-blob liquid-c" />
      <span className="liquid-blob liquid-d" />
    </div>
  );
}
