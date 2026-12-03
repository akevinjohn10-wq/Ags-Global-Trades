import { useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import ChromaGrid from '@/components/ui/ChromaGrid';

/** Photo gallery (React Bits ChromaGrid): photos sit in grey and come into colour under the cursor. */
const I = (n: string) => `/images/showcase/${n}.webp`;

const CATEGORIES = [
  {
    id: 'cutter',
    title: 'Precision',
    accent: 'cutter.',
    intro: 'A handheld stone cutting tool, cooled by water and built for stone.',
    items: [
      { image: I('cutter-tool'), title: 'Precision stone cutter' },
      { image: I('cutter-water'), title: 'Cooled by water' },
      { image: I('cutter-site'), title: 'Handheld power, on site' },
      { image: I('cutter-closeup'), title: 'Built to last' },
    ],
  },
  {
    id: 'packed',
    title: 'Packed &',
    accent: 'delivered.',
    intro: 'Crated, boxed and labelled for shipment, so every unit arrives the way it left.',
    items: [
      { image: I('packed-crates'), title: 'Secure crates' },
      { image: I('packed-boxed'), title: 'Boxed and ready' },
      { image: I('packed-labelled'), title: 'Crated and labelled' },
      { image: I('packed-bar'), title: 'Wrapped and strapped' },
    ],
  },
];

const ACCENTS = ['#3E5BB0', '#78A1E3', '#23408E', '#A9BCFF'];

export default function Gallery() {
  const [index, setIndex] = useState(0);
  const [fading, setFading] = useState(false);
  const cat = CATEGORIES[index];
  const next = CATEGORIES[(index + 1) % CATEGORIES.length];
  // swipe left/right on the photos to change category (phones)
  const touch = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    touch.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const s = touch.current;
    touch.current = null;
    if (!s) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - s.x;
    const dy = t.clientY - s.y;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      go((index + (dx < 0 ? 1 : CATEGORIES.length - 1)) % CATEGORIES.length);
    }
  };
  const go = (to: number) => {
    if (to === index) return;
    setFading(true);
    window.setTimeout(() => {
      setIndex(to);
      setFading(false);
    }, 320);
  };

  return (
    <section id="gallery" aria-label="Gallery" className="section-y scroll-mt-24 bg-paper">
      <div className="container-x">
        <div className={`transition-all duration-300 ease-out ${fading ? 'translate-y-3 opacity-0' : 'opacity-100'}`}>
          <div className="mx-auto max-w-3xl text-center">
            <h2 className="font-apple text-[40px] font-semibold leading-[1.04] tracking-[-0.02em] text-ink sm:text-[56px] md:text-[64px]">
              {cat.title} <span className="text-accent2">{cat.accent}</span>
            </h2>
            <p className="font-apple-text mx-auto mt-4 max-w-xl text-[16px] leading-relaxed text-muted sm:text-[19px]">{cat.intro}</p>
          </div>
          <div className="mt-10 sm:mt-14" style={{ touchAction: 'pan-y' }} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
            <ChromaGrid
              key={cat.id}
              items={cat.items.map((it, i) => ({ ...it, alt: it.title, accent: ACCENTS[i % ACCENTS.length] }))}
              theme="light"
              columns={4}
              minCardWidth={120}
              radius={180}
              aspectRatio="4 / 3"
              cardRadius={0}
              showInfo={false}
              damping={0.85}
              fadeOut={1.9}
              glow={0.6}
            />
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center gap-5">
          <div className="flex items-center gap-2" role="tablist" aria-label="Gallery categories">
            {CATEGORIES.map((c, i) => (
              <button
                key={c.id}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`${c.title} ${c.accent}`}
                onClick={() => go(i)}
                className={`h-1.5 rounded-full transition-all duration-500 ${i === index ? 'w-8 bg-accent' : 'w-1.5 bg-ink/20 hover:bg-ink/40'}`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => go((index + 1) % CATEGORIES.length)}
            className="group inline-flex items-center gap-3 rounded-full border border-ink/15 bg-paper py-2.5 pl-5 pr-2.5 text-[15px] text-ink transition-colors hover:border-ink"
          >
            <span className="font-medium">
              {next.title} {next.accent.replace('.', '')}
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink text-white transition-transform duration-300 group-hover:translate-x-0.5">
              <ArrowRight size={16} strokeWidth={1.75} />
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}
