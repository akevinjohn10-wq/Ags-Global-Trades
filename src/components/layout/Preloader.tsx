import { useEffect, useState } from 'react';
import DotMap from '@/components/ui/DotMap';
import { LogoMark } from '@/components/ui/Logo';
import { services } from '@/data/siteContent';
import { markReady } from '@/lib/ready';
import { allHubs } from '@/data/globe';

const CITIES = allHubs.map((h) => h.name);
const SERVICES = [...services.map((s) => s.title), 'Shipping & Delivery'];
const DURATION = 3600;
const SESSION_KEY = 'ags-intro-seen';
const ROWS = 9;

function shouldPlay() {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  try {
    return window.sessionStorage.getItem(SESSION_KEY) !== '1';
  } catch {
    return true;
  }
}

/** Rolls a list: the newest line lands at the bottom in full white, older lines fade up the column. */
function rolling(list: string[], step: number) {
  const out: { text: string; age: number; key: string }[] = [];
  for (let a = Math.min(ROWS - 1, step); a >= 0; a--) {
    const i = step - a;
    out.push({ text: list[((i % list.length) + list.length) % list.length], age: a, key: `${i}` });
  }
  return out;
}

/**
 * Intro: one compact band across the middle of a near-black screen. AGS logo top left, counter and a small
 * spinner top right, a dim dotted world map between, and two rolling columns (cities, services) under them.
 * At 100 the columns clear, then the whole band fades into the page. Plays once per visit.
 */
export default function Preloader() {
  const [play] = useState(shouldPlay);
  const [count, setCount] = useState(0);
  const [phase, setPhase] = useState<'in' | 'loading' | 'clearing' | 'leaving' | 'done'>(play ? 'in' : 'done');

  useEffect(() => {
    if (!play) {
      markReady();
      return;
    }
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    const t0 = window.setTimeout(() => setPhase('loading'), 250);
    let start = 0;
    let raf = 0;
    let last = -1;
    const tick = (now: number) => {
      if (!start) start = now + 300;
      const t = Math.min(1, Math.max(0, (now - start) / DURATION));
      const c = Math.round((1 - Math.pow(1 - t, 2.2)) * 100);
      if (c !== last) {
        last = c;
        setCount(c);
      }
      if (t < 1) raf = requestAnimationFrame(tick);
      else {
        setPhase('clearing');
        window.setTimeout(() => {
          setPhase('leaving');
          markReady();
          try {
            window.sessionStorage.setItem(SESSION_KEY, '1');
          } catch {
            /* storage unavailable: the intro plays again next time */
          }
        }, 650);
        window.setTimeout(() => {
          setPhase('done');
          document.documentElement.style.overflow = prevOverflow;
        }, 650 + 900);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      clearTimeout(t0);
      cancelAnimationFrame(raf);
      document.documentElement.style.overflow = prevOverflow;
    };
  }, [play]);

  if (phase === 'done') return null;

  const step = Math.floor(count / 4);
  const cities = rolling(CITIES, step);
  const svc = rolling(SERVICES, step + 3);
  const listsOn = phase === 'loading';
  const Col = ({ items, right }: { items: typeof cities; right?: boolean }) => (
    <ul className={`pl-list ${right ? 'text-right' : ''}`} style={{ opacity: listsOn ? 1 : 0 }}>
      {items.map((it) => (
        <li key={it.key} style={{ opacity: it.age === 0 ? 0.95 : Math.max(0.12, 0.55 - it.age * 0.06) }}>
          {it.text}
        </li>
      ))}
    </ul>
  );

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-[90] flex items-center justify-center bg-[#04060d] text-white transition-opacity duration-[900ms] ease-out"
      style={{ opacity: phase === 'leaving' ? 0 : 1 }}
    >
      <div className="pl-band relative w-full" style={{ opacity: phase === 'in' ? 0 : 1 }}>
        <div className="flex items-center justify-between">
          <LogoMark height={36} tone="light" />
          <div className="pl-mono flex items-center gap-2 tabular-nums">
            <span>{String(count).padStart(2, '0')}</span>
            <span className="pl-spin" />
          </div>
        </div>
        <div className="relative mt-5 grid grid-cols-[1fr_auto_1fr] items-start gap-6">
          <Col items={cities} />
          <div className="pl-map pointer-events-none -mt-8 opacity-70">
            <DotMap theme="dark" hubs={allHubs} labels="none" animated={false} density={5.5} label="Loading" />
          </div>
          <Col items={svc} right />
        </div>
      </div>
    </div>
  );
}
