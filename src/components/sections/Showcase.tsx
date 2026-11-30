import { useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';

/**
 * "What we supply" showcase: one category at a time, each with its own endless, draggable strip of
 * photos (an rAF marquee with drag, momentum and a seamless loop, after the Bespoke Architecture
 * Studio reference). "Next" swaps to the following category.
 *
 * It sits right under the services film's plane (pulled up by -100vh); the plane wipes straight onto
 * it, so there is no white gap. As the content fades in behind the wings, the strip gets a push and
 * coasts in after the plane before settling into its slow crawl.
 */

interface Slide {
  src: string;
  title: string;
  line: string;
  pos?: string; // object-position for wide photos
}
interface Category {
  id: string;
  eyebrow: string;
  title: string;
  accent: string;
  intro: string;
  slides: Slide[];
}

const I = (n: string) => `/images/showcase/${n}.webp`;

const CATEGORIES: Category[] = [
  {
    id: 'hms',
    eyebrow: 'Metal scrap · HMS 1 & 2',
    title: 'HMS 1',
    accent: 'scrap.',
    intro: 'HMS 1 in turnings, shredded chips and fines. Sourced, checked and loaded for you.',
    slides: [
      { src: I('hms1-turnings'), title: 'HMS 1 turnings', line: '98% iron (Fe), sorted at the yard.' },
      { src: I('hms-heavy-melting'), title: 'Heavy melting steel', line: 'Channels, pipe, plate and rail cuttings.' },
      { src: I('hms-strip'), title: 'Strip & offcut steel scrap', line: 'Flat bar and plate offcuts, sorted at the yard.' },
      { src: I('hms-pipe'), title: 'Pipe & bushing offcuts', line: 'Thick-wall steel pieces for melting.' },
      { src: I('hms-mixed-iron'), title: 'Mixed iron scrap', line: 'Rings, gears and fabrication offcuts.' },
      { src: I('hms-plate'), title: 'Plate, sections & springs', line: 'Graded and separated before loading.' },
      { src: I('hms-structural'), title: 'Structural steel cuttings', line: 'Angles, flats and tube, truck-loaded.' },
      { src: I('hms-machinery'), title: 'Machinery & cast steel', line: 'Heavy parts, cylinders and frames.' },
      { src: I('hms-ring'), title: 'Steel ring & strap scrap', line: 'Bundled and ready for the furnace.' },
      { src: I('hms-drum'), title: 'Drum scrap', line: 'Emptied steel drums, cut and stacked.' },
      { src: I('hms-skeleton'), title: 'Skeleton bundles', line: 'Pressed punching scrap, baled for loading.' },
      { src: I('hms-sorted'), title: 'Sorted, bagged and loaded', line: 'Every grade kept apart, so your load arrives the way you ordered it.' },
    ],
  },
  {
    id: 'granite',
    eyebrow: 'Now supplying · Granite',
    title: 'Granite',
    accent: 'slabs.',
    intro: 'Blue Pearl, Tan Brown, Sapphire Blue and Black. Sourced, checked and shipped for you.',
    slides: [
      { src: I('granite-blue-pearl'), title: 'Blue Pearl', line: 'Silver sparkle, polished surface.' },
      { src: I('granite-tan-brown'), title: 'Tan Brown', line: 'Deep red-brown, rich red crystals.' },
      { src: I('granite-sapphire'), title: 'Sapphire Blue', line: 'Dark with blue sapphire flecks.' },
      { src: I('granite-black'), title: 'Black', line: 'Deep, even black granite.' },
      { src: I('granite-black-close'), title: 'Black close-up', line: 'Fine, even grain.' },
    ],
  },
  {
    id: 'quarry',
    eyebrow: 'On site · Granite quarry',
    title: 'At the',
    accent: 'quarry.',
    intro: 'Where our granite starts. We go to the source and check every block in person.',
    slides: [
      { src: I('quarry-site'), title: 'At the quarry', line: 'We go to the source so you don’t have to.' },
      { src: I('quarry-blocks'), title: 'Raw granite blocks', line: 'Cut and lifted on the quarry floor.' },
      { src: I('quarry-inspect'), title: 'Every block, inspected', line: 'Checked in person, on site.' },
      { src: I('quarry-walk'), title: 'Walking the quarry', line: 'Site visits before anything is loaded.' },
    ],
  },
  {
    id: 'fe-granular',
    eyebrow: 'Metal scrap · 98% Fe',
    title: 'Granular',
    accent: 'HMS.',
    intro: '98% iron (Fe) granular HMS in chips, turnings and fines. Sorted, checked and loaded for you.',
    slides: [
      { src: I('fe-granular-chips'), title: 'Granular chips', line: '98% Fe, clean and dry.' },
      { src: I('fe-granular-turnings'), title: 'Granular turnings', line: 'Even, short-cut pieces.' },
      { src: I('fe-granular-fines'), title: 'Granular fines', line: 'Fine grade, kept apart from the rest.' },
      { src: I('fe-granular-loading'), title: 'Bagged and loaded', line: 'Every grade kept separate at the yard.' },
    ],
  },
  {
    id: 'cutter',
    eyebrow: 'Equipment · Stone cutting',
    title: 'Precision',
    accent: 'cutter.',
    intro: 'A handheld stone cutting tool, cooled by water and built for stone.',
    slides: [
      { src: I('cutter-tool'), title: 'Precision stone cutter', line: 'Handheld, with a long cutting bar.', pos: '22% 50%' },
      { src: I('cutter-water'), title: 'Cooled by water', line: 'Built for stone.', pos: '60% 50%' },
      { src: I('cutter-site'), title: 'Handheld power', line: 'Real-world results, on site.', pos: '55% 50%' },
      { src: I('cutter-closeup'), title: 'Built to last', line: 'Solid housing, steady cut.', pos: '62% 50%' },
    ],
  },
  {
    id: 'packed',
    eyebrow: 'Packing · Dispatch',
    title: 'Packed &',
    accent: 'delivered.',
    intro: 'Crated, boxed and labelled for shipment, so every unit arrives the way it left.',
    slides: [
      { src: I('packed-crates'), title: 'Secure crates', line: 'Every unit protected.' },
      { src: I('packed-boxed'), title: 'Boxed and ready', line: 'Ready for dispatch.', pos: '55% 50%' },
      { src: I('packed-labelled'), title: 'Crated and labelled', line: 'Marked for shipment.', pos: '45% 50%' },
      { src: I('packed-bar'), title: 'Wrapped and strapped', line: 'Sealed before it leaves.' },
    ],
  },
];

const SPEED = 0.8; // px per frame at 60fps

function Marquee({ slides, push }: { slides: Slide[]; push: React.MutableRefObject<number> }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [grabbing, setGrabbing] = useState(false);
  const st = useRef({ offset: 0, velocity: 0, dragging: false, startX: 0, startOffset: 0, lastX: 0, lastT: 0 });

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const s = st.current;
    s.offset = 0;
    s.velocity = 0;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let visible = true;
    let last = performance.now();
    let half = track.scrollWidth / 2;
    const ro = new ResizeObserver(() => (half = track.scrollWidth / 2));
    ro.observe(track);
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!visible) {
        last = now;
        return;
      }
      const k = Math.min(3, (now - last) / 16.667); // frame-rate independent
      last = now;
      if (push.current) {
        s.velocity += push.current;
        push.current = 0;
      }
      if (!s.dragging) {
        if (Math.abs(s.velocity) > 0.1) {
          s.offset += s.velocity * k;
          s.velocity *= Math.pow(0.95, k);
        } else {
          s.velocity = 0;
          if (!reduce) s.offset -= SPEED * k;
        }
      }
      if (half > 0) {
        while (s.offset <= -half) s.offset += half;
        while (s.offset > 0) s.offset -= half;
      }
      track.style.transform = `translate3d(${s.offset.toFixed(2)}px,0,0)`;
    };
    raf = requestAnimationFrame(tick);
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { rootMargin: '100px' });
    io.observe(track);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [slides, push]);

  const onDown = (e: React.PointerEvent) => {
    const s = st.current;
    s.dragging = true;
    s.velocity = 0;
    s.startX = s.lastX = e.clientX;
    s.startOffset = s.offset;
    s.lastT = performance.now();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setGrabbing(true);
  };
  const onMove = (e: React.PointerEvent) => {
    const s = st.current;
    if (!s.dragging) return;
    const now = performance.now();
    const dt = Math.max(1, now - s.lastT);
    s.velocity = ((e.clientX - s.lastX) / dt) * 16;
    s.lastX = e.clientX;
    s.lastT = now;
    s.offset = s.startOffset + (e.clientX - s.startX);
  };
  const onUp = () => {
    st.current.dragging = false;
    setGrabbing(false);
  };

  const all = [...slides, ...slides];
  return (
    <div className="relative overflow-hidden py-4">
      {/* curved white masks, top and bottom */}
      <svg aria-hidden="true" viewBox="0 0 1440 100" preserveAspectRatio="none" className="pointer-events-none absolute left-0 right-0 top-0 z-10 h-[60px] w-full sm:h-[90px]">
        <path d="M0 0H1440V50C1440 50 1200 100 720 100C240 100 0 50 0 50V0Z" fill="#FFFFFF" />
      </svg>
      <svg aria-hidden="true" viewBox="0 0 1440 100" preserveAspectRatio="none" className="pointer-events-none absolute bottom-0 left-0 right-0 z-10 h-[60px] w-full sm:h-[90px]">
        <path d="M0 100H1440V50C1440 50 1200 0 720 0C240 0 0 50 0 50V100Z" fill="#FFFFFF" />
      </svg>
      <div
        ref={trackRef}
        data-lenis-prevent-touch
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        className={`flex w-max select-none gap-3 py-4 sm:gap-4 ${grabbing ? 'cursor-grabbing' : 'cursor-grab'}`}
        style={{ willChange: 'transform', touchAction: 'pan-y' }}
      >
        {all.map((s, i) => (
          <figure key={`${s.src}-${i}`} aria-hidden={i >= slides.length} className="relative h-80 w-56 flex-shrink-0 overflow-hidden rounded-2xl bg-mist sm:h-[30rem] sm:w-80">
            <img src={s.src} alt={i < slides.length ? s.title : ''} loading={i < 6 ? "eager" : "lazy"} decoding="async" draggable={false} className="pointer-events-none h-full w-full object-cover" style={s.pos ? { objectPosition: s.pos } : undefined} />
            <figcaption className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#070E2E]/90 via-[#070E2E]/45 to-transparent px-4 pb-4 pt-16 text-white sm:px-5 sm:pb-5">
              <p className="font-apple text-[17px] font-semibold leading-tight tracking-[-0.01em] sm:text-[19px]">{s.title}</p>
              <p className="font-apple-text mt-1 text-[13px] leading-snug text-white/75 sm:text-[14px]">{s.line}</p>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}

export default function Showcase() {
  const [index, setIndex] = useState(0);
  const [shown, setShown] = useState(0); // category on screen (lags index during the swap)
  const [fading, setFading] = useState(false);
  const push = useRef(0);
  const swipe = useRef(0);
  const innerRef = useRef<HTMLDivElement>(null);
  const cat = CATEGORIES[shown];
  const next = CATEGORIES[(index + 1) % CATEGORIES.length];

  // when the plane uncovers this section (the film fades our content in), fling the strip in after it
  useEffect(() => {
    const el = innerRef.current;
    if (!el) return;
    let raf = 0;
    let was = 1;
    const watch = () => {
      raf = requestAnimationFrame(watch);
      const o = el.style.opacity === '' ? 1 : Number(el.style.opacity);
      if (was < 0.4 && o >= 0.4) push.current -= 26;
      was = o;
    };
    // only watch while the section is near the screen (no idle loop elsewhere on the page)
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !raf) raf = requestAnimationFrame(watch);
        else if (!e.isIntersecting && raf) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
      },
      { rootMargin: '200px' },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  // As the section comes near, fetch and decode every category's photos in idle time, so switching
  // categories shows them at once instead of popping in.
  useEffect(() => {
    const el = innerRef.current;
    if (!el) return;
    let done = false;
    const idle = (fn: () => void) =>
      'requestIdleCallback' in window ? (window as any).requestIdleCallback(fn, { timeout: 2000 }) : window.setTimeout(fn, 200);
    const warm = () => {
      if (done) return;
      done = true;
      const srcs = [...new Set(CATEGORIES.flatMap((c) => c.slides.map((sl) => sl.src)))];
      let i = 0;
      const step = () => {
        const batch = srcs.slice(i, i + 4);
        i += 4;
        batch.forEach((src) => {
          const im = new Image();
          im.decoding = 'async';
          im.src = src;
          im.decode?.().catch(() => {});
        });
        if (i < srcs.length) idle(step);
      };
      idle(step);
    };
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (warm(), io.disconnect()), { rootMargin: '150% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const go = (to: number) => {
    if (fading) return;
    setIndex(to);
    setFading(true);
    window.setTimeout(() => {
      setShown(to);
      push.current -= 18;
      setFading(false);
    }, 380);
  };

  return (
    <section id="catalogue" aria-label="What we supply" className="relative isolate z-10 -mt-[100vh] scroll-mt-24 overflow-hidden bg-paper pb-16 pt-28 sm:pb-24 sm:pt-32">
      <div ref={innerRef} className="container-x !max-w-none !px-0">
        <div className={`transition-all duration-[380ms] ease-out ${fading ? 'translate-y-3 opacity-0' : 'translate-y-0 opacity-100'}`}>
          <div
            className="mx-auto max-w-3xl touch-pan-y px-4 text-center sm:px-6"
            onPointerDown={(e) => (swipe.current = e.clientX)}
            onPointerUp={(e) => {
              const dx = e.clientX - swipe.current;
              if (Math.abs(dx) > 60) go((index + (dx < 0 ? 1 : CATEGORIES.length - 1)) % CATEGORIES.length);
            }}
          >
            <p className="font-apple-text text-[12px] font-medium uppercase tracking-[0.22em] text-accent sm:text-[13px]">{cat.eyebrow}</p>
            <h2 className="font-apple mt-4 text-[44px] font-semibold leading-[1.04] tracking-[-0.02em] text-ink sm:text-[60px] md:text-[72px]">
              {cat.title} <span className="text-accent2">{cat.accent}</span>
            </h2>
            <p className="font-apple-text mx-auto mt-4 max-w-xl text-[16px] leading-relaxed text-muted sm:mt-5 sm:text-[19px]">{cat.intro}</p>
          </div>

          <div className="mt-6 sm:mt-8">
            <Marquee key={cat.id} slides={cat.slides} push={push} />
          </div>
        </div>

        {/* swipe to the next category */}
        <div className="mx-auto mt-4 flex max-w-2xl flex-col items-center gap-5 px-4 sm:mt-6">
          <div className="flex items-center gap-2" role="tablist" aria-label="Categories">
            {CATEGORIES.map((c, i) => (
              <button
                key={c.id}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`${c.title} ${c.accent}`}
                onClick={() => i !== index && go(i)}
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
          <div className="mt-2 flex flex-col items-center gap-4 sm:flex-row sm:gap-8">
            <a href="#contact" className="font-semibold text-ink underline decoration-ink/30 underline-offset-4 transition-colors hover:decoration-ink">
              Request a quote
            </a>
            <a href="#catalogues" className="font-semibold text-ink underline decoration-ink/30 underline-offset-4 transition-colors hover:decoration-ink">
              See catalogues
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
