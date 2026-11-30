import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { Linkedin, Mail, Phone } from 'lucide-react';
import { LogoMark } from '@/components/ui/Logo';
import Button from '@/components/ui/Button';
import DotMap from '@/components/ui/DotMap';
import { allHubs } from '@/data/globe';
import { contactDetails, navLinks } from '@/data/siteContent';
import Scramble from '@/components/ui/Scramble';
import TopBlur from '@/components/layout/TopBlur';
import { onReady } from '@/lib/ready';

const MEDIA = new Set(['IMG', 'VIDEO', 'CANVAS', 'svg', 'SVG', 'PICTURE']);

/**
 * Is the page right under the header dark or light? Looks at three points just under the bar and
 * reads the first solid section background there. Pictures, videos and canvases moving through
 * (the plane, the forklift) are looked through, so they can't make the bar flick; a layer can
 * state its own tone with data-nav-tone (the sea does).
 */
function toneUnderHeader(header: HTMLElement | null): 'dark' | 'light' {
  let dark = 0;
  let light = 0;
  for (const fx of [0.2, 0.5, 0.8]) {
    const stack = document.elementsFromPoint(window.innerWidth * fx, 26);
    let found: 'dark' | 'light' | null = null;
    for (const start of stack) {
      if (header && header.contains(start)) continue;
      const forced = (start as HTMLElement).dataset?.navTone;
      if (forced === 'dark' || forced === 'light') {
        found = forced;
        break;
      }
      if (MEDIA.has(start.tagName) || start.closest('svg')) continue;
      for (let el: Element | null = start; el && !found; el = el.parentElement) {
        const own = (el as HTMLElement).dataset?.navTone;
        if (own === 'dark' || own === 'light') {
          found = own;
          break;
        }
        const m = getComputedStyle(el).backgroundColor.match(/[\d.]+/g);
        if (m && (m[3] === undefined || Number(m[3]) > 0.5)) {
          const [r, g, b] = m.slice(0, 3).map((v) => Number(v) / 255);
          found = 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.5 ? 'dark' : 'light';
        }
      }
      if (found) break;
    }
    if (found === 'light') light++;
    else dark++;
  }
  return light > dark ? 'light' : 'dark';
}

/** Header: Apple-style global nav bar, and a full-screen "Menu" overlay. */
export default function Navbar() {
  const [open, setOpen] = useState(false);
  // tell the page the menu is open (the big hero logo fades out so it never sits over the menu)
  useEffect(() => {
    document.documentElement.toggleAttribute('data-menu-open', open);
    return () => document.documentElement.removeAttribute('data-menu-open');
  }, [open]);
  const [tone, setTone] = useState<'dark' | 'light'>('dark');
  const [shown, setShown] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    // The header stays put (transparent over the page, like ClearPath); only its colour follows
    // the section underneath. A new colour has to hold for a moment before the bar switches, so
    // it never flickers while things move past under it.
    let timer = 0;
    let seen: 'dark' | 'light' = 'dark';
    let since = 0;
    let current: 'dark' | 'light' = 'dark';
    const check = () => {
      timer = 0;
      const t = toneUnderHeader(headerRef.current);
      const now = performance.now();
      if (t !== seen) {
        seen = t;
        since = now;
      }
      if (t !== current && now - since >= 220) {
        current = t;
        setTone(t);
      } else if (t !== current) {
        timer = window.setTimeout(check, 240);
      }
    };
    const onScroll = () => {
      if (!armed) return;
      if (!timer) timer = window.setTimeout(check, 90);
    };
    // the page opens on the dark hero: stay on the light-on-dark bar until the intro has finished and the
    // page has settled, so nothing under the header (the preloader, unstyled first paint) can flick it
    let armed = false;
    const arm = window.setTimeout(() => {
      armed = true;
      check();
    }, 900);
    const offReady = onReady(() => setShown(true));
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (timer) clearTimeout(timer);
      clearTimeout(arm);
      offReady?.();
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.documentElement.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const tel = `tel:${contactDetails.phone.replace(/\s/g, '')}`;

  return (
    <>
      <TopBlur tone={tone} hidden={open || !shown} />
      <header
        ref={headerRef}
        className={`fixed inset-x-0 top-0 z-50 transition-opacity duration-700 ease-out ${shown ? 'opacity-100' : 'opacity-0'}`}
      >
        {/* Apple's global nav (awesome-design-md/apple, global-nav): a 44px translucent bar, 12px links
            spread evenly across a 1024px row, logo at the left end, two icons at the right end */}
        <div className="bg-transparent">
          <nav
            aria-label="Primary"
            className={`mx-auto flex h-11 max-w-[1024px] items-center justify-end px-4 md:justify-between md:pl-[max(22px,calc(170px_-_(100vw_-_1024px)/2))] text-[14px] leading-none tracking-[-0.01em] antialiased transition-colors duration-700 ease-out sm:px-[22px] ${tone === 'light' && !open ? 'text-[#1d1d1f]' : 'text-[#e8e8ed]'}`}
            style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", Inter, system-ui, sans-serif' }}
          >
            {navLinks.slice(1).map((link) => (
              <a key={link.href} href={link.href} className="hidden h-11 items-center whitespace-nowrap px-2 opacity-80 transition-opacity hover:opacity-100 md:flex">
                <Scramble text={link.label} />
              </a>
            ))}
            <div className="mr-[76px] flex items-center gap-1 md:mr-0 md:contents">
              <a href={tel} aria-label={`Call ${contactDetails.phone}`} className="flex h-11 w-9 items-center justify-center opacity-80 transition-opacity hover:opacity-100 md:w-auto md:px-2">
                <Phone size={17} strokeWidth={1.4} aria-hidden="true" />
              </a>
            </div>
          </nav>
        </div>
        {/* the menu toggle sits in the top-right corner: Menu / Close rolls over, the plus turns into a cross */}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="site-menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
          className={`sm-toggle2 absolute right-4 top-0 z-10 flex h-11 items-center gap-2 text-[14px] leading-none tracking-[-0.01em] opacity-90 transition-[color,opacity] duration-700 hover:opacity-100 sm:right-6 lg:right-9 ${tone === 'light' && !open ? 'text-[#1d1d1f]' : 'text-[#e8e8ed]'}`}
          data-open={open || undefined}
          style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", Inter, system-ui, sans-serif' }}
        >
          <span className="sm-roll" aria-hidden="true">
            <span>Menu</span>
            <span>Close</span>
          </span>
          <span className="sm-plus" aria-hidden="true">
            <i />
            <i />
          </span>
        </button>
        {/* the logo stands on its own at the top left, lined up with the page content */}
        <div className="container-x pointer-events-none absolute inset-x-0 top-0 flex h-11 items-center">
          <a id="nav-logo" href="#home" aria-label="AGS Global Trade home" className="pointer-events-auto mt-2 opacity-95 hover:opacity-100">
            <LogoMark height={32} tone={tone === 'light' && !open ? 'dark' : 'light'} />
          </a>
        </div>
      </header>

      {/* Full-screen menu */}
      <div
        id="site-menu"
        role="dialog"
        aria-modal="true"
        aria-label="Site menu"
        aria-hidden={!open}
        data-lenis-prevent
        data-open={open || undefined}
        className="sm-menu fixed inset-0 z-40 text-white"
      >
        <div aria-hidden="true" className="sm-layer" style={{ background: '#3E5BB0' }} />
        <div aria-hidden="true" className="sm-layer" style={{ background: '#23408E' }} />
        <div className="sm-panel overflow-y-auto" data-lenis-prevent>
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%] opacity-70 [mask-image:linear-gradient(to_bottom,transparent,#000_30%)]">
          {open && <DotMap theme="night" hubs={allHubs} labels="none" density={8} label="World map with live routes from New Delhi" />}
        </div>
        <div className="container-x relative grid min-h-full gap-12 pb-12 pt-40 lg:grid-cols-12 lg:items-center lg:pt-28">
          <ul className="lg:col-span-6">
            {navLinks.map((link, i) => (
              <li key={link.href} className="overflow-hidden border-b border-white/10" style={{ ['--i' as string]: i } as React.CSSProperties}>
                <a
                  href={link.href}
                  tabIndex={open ? 0 : -1}
                  onClick={() => setOpen(false)}
                  className="sm-item group flex items-baseline gap-5 py-2.5 sm:gap-8 sm:py-3 lg:gap-6 lg:py-2.5"
                >
                  <span className="sm-num font-mono text-[13px] lg:text-[14px] text-[#78a1e3] transition-colors group-hover:text-white">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="font-display text-[40px] font-normal leading-none lg:font-light transition-[transform,color] duration-500 ease-expo group-hover:translate-x-3 group-hover:text-[#a9bcff] sm:text-[60px] lg:text-[54px] xl:text-[62px]">
                    <Scramble text={link.label} />
                  </span>
                </a>
              </li>
            ))}
          </ul>
          <div
            className="flex flex-col justify-end gap-8 lg:col-span-3 lg:col-start-10"
            style={{ opacity: open ? 1 : 0, transform: open ? 'none' : 'translateY(25px)', transition: `opacity 0.55s ease ${open ? 520 : 0}ms, transform 0.55s cubic-bezier(0.16,1,0.3,1) ${open ? 520 : 0}ms` }}
          >
            <div>
              <p className="eyebrow eyebrow-light">Get in touch</p>
              <ul className="mt-5 space-y-3 text-[16px] lg:text-[17px] text-white/80">
                <li>
                  <a tabIndex={open ? 0 : -1} href={`mailto:${contactDetails.email}`} className="flex items-center gap-3 hover:text-white">
                    <Mail size={16} strokeWidth={1.5} aria-hidden="true" /> {contactDetails.email}
                  </a>
                </li>
                <li>
                  <a tabIndex={open ? 0 : -1} href={tel} className="flex items-center gap-3 hover:text-white">
                    <Phone size={16} strokeWidth={1.5} aria-hidden="true" /> {contactDetails.phone}
                  </a>
                </li>
                <li>
                  <a tabIndex={open ? 0 : -1} href={contactDetails.linkedin} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 hover:text-white">
                    <Linkedin size={16} strokeWidth={1.5} aria-hidden="true" /> LinkedIn
                  </a>
                </li>
              </ul>
            </div>
            <Button href="#contact" variant="light" onClick={() => setOpen(false)} className="self-start">
              Request a quote
            </Button>
          </div>
        </div>
        </div>
      </div>
    </>
  );
}
