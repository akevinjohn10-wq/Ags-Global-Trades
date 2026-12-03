import { useEffect, useState } from 'react';
import Reveal from '@/components/ui/Reveal';
import FounderCards from '@/components/ui/FounderCards';
import ScrubText from '@/components/ui/ScrubText';
import { useInView } from '@/hooks/useInView';
import { productCategories, services } from '@/data/siteContent';
import './Statement.css';

const FACTS = [
  { value: productCategories.length, suffix: '', label: 'Product categories we source' },
  { value: services.length, suffix: '', label: 'Services under one roof' },
  { value: 1, suffix: '', label: 'Point of contact for every order' },
];

function CountUp({ to, play }: { to: number; play: boolean }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!play) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setN(to);
      return;
    }
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 1400);
      setN(Math.round((1 - Math.pow(1 - t, 3)) * to));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [play, to]);
  return <>{n}</>;
}

/** White statement block right after the hero dive: scroll-lit headline, mission and quick facts. */
export default function Statement() {
  const { ref, isInView } = useInView<HTMLDivElement>(0.3);

  return (
    <section id="about" className="about-lux relative isolate z-[5] scroll-mt-24 bg-paper pb-20 pt-10 sm:pb-28 lg:pb-36">
      {/* gold and platinum light across the section, to match the metal cards */}
      <div className="about-lux__bg" aria-hidden="true">
        <span className="about-lux__glow about-lux__glow--gold" />
        <span className="about-lux__glow about-lux__glow--gold2" />
        <span className="about-lux__glow about-lux__glow--plat" />
        <span className="about-lux__glow about-lux__glow--plat2" />
        <span className="about-lux__flare about-lux__flare--gold" />
        <span className="about-lux__flare about-lux__flare--plat" />
        <span className="about-lux__spark about-lux__spark--1" />
        <span className="about-lux__spark about-lux__spark--2" />
        <span className="about-lux__spark about-lux__spark--3" />
        <span className="about-lux__spark about-lux__spark--4" />
        <span className="about-lux__spark about-lux__spark--5" />
      </div>
      <div className="container-x relative z-[1] grid gap-10 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-7 lg:col-start-1 lg:row-start-1">
          <Reveal>
            <p className="eyebrow">About AGS Trade</p>
          </Reveal>
          <ScrubText
            text="You name it. We source it. We own the outcome."
            highlight={['source', 'outcome']}
            className="mt-8 font-display text-[44px] font-medium leading-[0.95] tracking-display text-ink sm:text-[72px] lg:text-[92px]"
          />
          <div className="mt-10 grid gap-6 sm:mt-12 sm:grid-cols-2">
            <Reveal className="border-t border-ink/10 pt-5">
              <h3 className="font-display text-[22px] font-medium tracking-[-0.02em] text-ink sm:text-[26px]">Our mission</h3>
              <p className="mt-3 text-[17px] leading-[1.65] text-muted lg:text-[18px]">
                To make sourcing simple, transparent, and reliable for businesses of every size.
              </p>
            </Reveal>
            <Reveal delay={100} className="border-t border-ink/10 pt-5">
              <h3 className="font-display text-[22px] font-medium tracking-[-0.02em] text-ink sm:text-[26px]">Our values</h3>
              <p className="mt-3 text-[17px] leading-[1.65] text-muted lg:text-[18px]">
                Integrity, precision, and long-term partnerships guide every order we handle.
              </p>
            </Reveal>
          </div>

        </div>

        <div ref={ref} className="flex flex-col justify-end lg:col-span-4 lg:col-start-9 lg:row-span-2 lg:row-start-1">
          <Reveal>
            <p className="text-[18px] leading-[1.7] text-ink">
              AGS Trade is a sourcing and supply company based in New Delhi. You tell us what you need and how many; we find
              verified suppliers, negotiate the price, check the goods and arrange shipping through established shipping lines
              and courier partners.
            </p>
            <p className="mt-4 text-[16px] lg:text-[18px] leading-[1.7] text-muted">
              No chasing multiple vendors, no surprises at delivery. Just one team, accountable from enquiry to your door.
            </p>
          </Reveal>
          <ul className="mt-8 grid grid-cols-3 gap-3 lg:mt-10 lg:block">
            {FACTS.map((fact, i) => (
              <Reveal as="li" key={fact.label} delay={i * 120} className="border-t border-ink/10 pt-4 lg:py-6">
                <p className="font-display text-[40px] font-medium leading-none text-ink sm:text-[64px] lg:text-[80px]">
                  <CountUp to={fact.value} play={isInView} />
                  {fact.suffix}
                </p>
                <p className="mt-2 text-[13px] leading-snug text-muted sm:text-[16px] lg:text-[17px]">{fact.label}</p>
              </Reveal>
            ))}
          </ul>
        </div>

        {/* Leadership: below all the text on phones (cards side by side), under the mission on desktop */}
        <Reveal delay={150} className="border-t border-ink/10 pt-5 lg:col-span-7 lg:col-start-1 lg:row-start-2 lg:-mt-0">
          <h3 className="font-display text-[22px] font-medium tracking-[-0.02em] text-ink sm:text-[26px]">Leadership</h3>
          <FounderCards />
        </Reveal>
      </div>
    </section>
  );
}
