import { useEffect, useRef, type ReactNode } from 'react';
import { onScrollFrame } from '@/lib/smoothScroll';

interface ParallaxProps {
  children: ReactNode;
  /** Positive moves slower than the page (drifts up as you scroll), negative faster */
  speed?: number;
  className?: string;
}

/** Gentle scroll-linked drift for images and headings. */
export default function Parallax({ children, speed = 0.1, className = '' }: ParallaxProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;

    const update = () => {
      raf = 0;
      const rect = el.getBoundingClientRect();
      if (rect.bottom < -200 || rect.top > window.innerHeight + 200) return;
      const offset = rect.top + rect.height / 2 - window.innerHeight / 2;
      el.style.transform = `translate3d(0, ${(offset * speed).toFixed(1)}px, 0)`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    update();
    const offScroll = onScrollFrame(update); // runs inside Lenis's frame, locked to the page
    window.addEventListener('resize', onScroll);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      offScroll();
      window.removeEventListener('resize', onScroll);
    };
  }, [speed]);

  return (
    <div ref={ref} className={className} style={{ willChange: 'transform' }}>
      {children}
    </div>
  );
}
