import { useEffect, useRef, useState } from 'react';
import { isLite } from '@/lib/perf';
import { RotateCcw, X } from 'lucide-react';
import SpecularButton from '@/components/ui/SpecularButton';
import { transitionTo } from '@/components/layout/PageTransition';
import { onScrollFrame } from '@/lib/smoothScroll';
import Globe from '@/components/ui/Globe';
import ShinyText from '@/components/ui/ShinyText';
import { LogoMark } from '@/components/ui/Logo';
import SideRays from '@/components/ui/SideRays';
import Particles from '@/components/ui/Particles';
import { corridors, globeRegions, homeHub, type Hub } from '@/data/globe';
import type { GlobeHandle } from '@/lib/globeEngine';
import { onReady } from '@/lib/ready';

// Which regions light up as the visitor scrolls through the hero
const STAGES = [['east-asia', 'asia-pacific'], ['europe', 'africa'], corridors.map((c) => c.id)];
const STAGE_LABELS = ['Sourcing across Asia-Pacific', 'Supplying Europe & Africa', 'Delivering worldwide'];

/**
 * Dark hero over an interactive dotted world map. Scrolling lights up new sourcing routes,
 * then zooms towards New Delhi while a blue atmosphere rises into the white page below.
 */
const easeInOutQuad = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

export default function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const skyRef = useRef<HTMLDivElement>(null);
  const hzRef = useRef<HTMLDivElement>(null);
  const flyRef = useRef<HTMLDivElement>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const enteredRef = useRef(false);
  const settledRef = useRef(false);
  const liftRef = useRef(0); // the copy's current scroll lift (px), as last set
  // cached geometry for the flying logo, so scrolling does no layout reads
  const geo = useRef<{ sx: number; sy: number; sh: number; nx: number; ny: number; nh: number } | null>(null);
  const raysRef = useRef<HTMLDivElement>(null);
  const dustRef = useRef<HTMLDivElement>(null);
  const [entered, setEntered] = useState(false);
  const [settled, setSettled] = useState(false);
  const [stage, setStage] = useState(0);
  const stageRef = useRef(0);
  const [pinned, setPinned] = useState<Hub | null>(null);
  const controls = useRef<GlobeHandle | null>(null);
  const coveredRef = useRef(false);
  const globeWrapRef = useRef<HTMLDivElement>(null);
  const pinnedRegion = pinned ? (pinned.name === homeHub.name ? 'Home base' : 'Sourcing & delivery') : '';

  const closePin = () => {
    setPinned(null);
    controls.current?.reset();
  };
  // Whole world on wide screens; cropped around New Delhi on narrow ones
  const [wide] = useState(() => typeof window !== 'undefined' && window.innerWidth >= 1024);
  const [lite] = useState(() => isLite()); // laptops without a graphics card, budget phones
  const [reduce] = useState(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  useEffect(
    () =>
      onReady(() => {
        setEntered(true);
        enteredRef.current = true;
        window.setTimeout(() => {
          setSettled(true);
          settledRef.current = true;
          geo.current = null;
        }, 2000);
        requestAnimationFrame(() => flyLogo());
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  // The big AGS logo above the headline flies up into the header's logo spot as you scroll.
  const flyLogo = () => {
    const fly = flyRef.current;
    const slot = slotRef.current;
    const nav = document.querySelector<HTMLElement>('#nav-logo');
    const navSvg = nav?.querySelector('svg');
    if (!fly || !slot || !nav || !navSvg) return;
    if (!enteredRef.current) {
      fly.style.opacity = '0';
      nav.style.opacity = '0';
      return;
    }
    // where the slot sits with the copy at rest (page coords), and the header logo (fixed); measured
    // once and reused, so each scroll frame is pure math. Live-measured during the entrance.
    let g = geo.current;
    // measure only while the hero is pinned on screen (past it, the slot has scrolled away)
    const heroEl = document.getElementById('home');
    const pinned = !heroEl || window.scrollY <= heroEl.offsetTop + heroEl.offsetHeight - window.innerHeight;
    if (!g && !pinned) return;
    if (!g || (!settledRef.current && pinned)) {
      const a = slot.getBoundingClientRect();
      const b = navSvg.getBoundingClientRect();
      g = { sx: a.left, sy: a.top - liftRef.current, sh: a.height || 1, nx: b.left, ny: b.top, nh: b.height || 1 };
      if (settledRef.current) geo.current = g;
    }
    // the hero is sticky, so the slot keeps its place on screen (only the copy's own lift moves it)
    const a = { left: g.sx, top: g.sy, height: g.sh };
    const b = { left: g.nx, top: g.ny, height: g.nh };
    const lift = 0;
    const raw = Math.min(1, Math.max(0, window.scrollY / (window.innerHeight * 0.5)));
    const m = raw * raw * (3 - 2 * raw);
    const x = a.left + (b.left - a.left) * m;
    const y = a.top - lift + (b.top - (a.top - lift)) * m;
    const k = 1 + (b.height / a.height - 1) * m;
    const done = raw >= 1;
    fly.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale(${k.toFixed(4)})`;
    fly.style.opacity = done ? '0' : '1';
    // the dither reveal follows the cursor while the logo sits in place
    fly.style.pointerEvents = raw < 0.02 ? 'auto' : 'none';
    nav.style.opacity = done ? '' : '0';
  };

  useEffect(() => {
    if (reduce) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = sectionRef.current;
      if (!el) return;
      const span = el.offsetHeight - window.innerHeight;
      const p = span > 0 ? Math.min(1, Math.max(0, (window.scrollY - el.offsetTop) / span)) : 0;
      // the copy fades over the first 12% and the dive starts straight after (no pause on a still globe)
      const st = Math.min(STAGES.length - 1, Math.floor((p / 0.12) * STAGES.length));
      if (st !== stageRef.current) {
        stageRef.current = st; // re-render only when the stage actually changes
        setStage(st);
      }
      const d = Math.min(1, Math.max(0, (p - 0.1) / 0.9));
      // 1) the globe turns and flies in to New Delhi (inside the WebGL scene, so it stays sharp)
      const z = Math.min(1, d / 0.75);
      controls.current?.setDive(z * z * (3 - 2 * z));
      if (copyRef.current) {
        // the copy eases out over the first part of the scroll: fades, lifts and softens
        const t = Math.min(1, Math.max(0, (p - 0.005) / 0.11));
        const c = t * t * (3 - 2 * t);
        copyRef.current.style.opacity = String(1 - c);
        liftRef.current = -c * 48;
        copyRef.current.style.transform = `translate3d(0, ${(-c * 48).toFixed(1)}px, 0)`;
        copyRef.current.style.visibility = c >= 0.999 ? 'hidden' : '';
      }
      flyLogo();
      if (dustRef.current) dustRef.current.style.opacity = String(Math.max(0, 1 - d / 0.5));
      if (raysRef.current) raysRef.current.style.opacity = String(Math.max(0, 1 - d / 0.5));
      // 2) after the zoom settles, a glow opens out from Delhi into the white page below
      // 3) the horizon wipe: a curved blue "planet edge" rises from the bottom over the flash, slows near the
      //    top and hands over to the white About section scrolling up underneath (it turns pure white exactly
      //    where About begins, so the hand-over has no seam)
      const hz = hzRef.current;
      if (hz) {
        const vh = window.innerHeight;
        const vw = window.innerWidth;
        const aboutTop = el.offsetTop + el.offsetHeight - window.scrollY;
        // the band leads About by a quarter screen and is pure white by the time it reaches About's top,
        // so About slides in under plain white (no edge); it starts once the flash has covered the globe
        const e = aboutTop / vh - 0.25;
        if (e > 1.04 || e < -0.5) hz.style.display = 'none';
        else {
          const rx = Math.max(0.75 * vw, 0.9 * vh);
          const ry = 0.34 * vh;
          const cy = e * vh - ry;
          const st = (k: number) => `${(k * rx).toFixed(1)}px`;
          hz.style.display = '';
          // only the rising bottom arc: the ellipse's top half (a second band higher up) is masked away
          const m = `linear-gradient(to bottom, transparent ${cy.toFixed(1)}px, #000 ${(cy + ry * 0.6).toFixed(1)}px)`;
          hz.style.maskImage = m;
          hz.style.webkitMaskImage = m;
          // a soft, light AGS blue (no deep cobalt), fully white well before About's top edge
          hz.style.background = `radial-gradient(${rx.toFixed(1)}px ${ry.toFixed(1)}px at 50% ${cy.toFixed(1)}px, rgba(255,255,255,0) 0px, rgba(240,244,255,0) ${st(0.97)}, rgba(226,233,255,0.75) ${st(1)}, #cfdafc ${st(1.06)}, #b4c4f6 ${st(1.14)}, #9fb3f0 ${st(1.22)}, #b8c7f6 ${st(1.32)}, #d9e2fc ${st(1.44)}, #f1f5fe ${st(1.56)}, #ffffff ${st(1.66)})`;
        }
      }
      if (skyRef.current) {
        const g = Math.min(1, Math.max(0, (d - 0.5) / 0.25)); // fully white by 3/4 of the dive
        const k = g * g * (3 - 2 * g);
        skyRef.current.style.opacity = String(Math.min(1, k * 1.6));
        skyRef.current.style.transform = `translate(-50%, -50%) scale(${(0.02 + k * 1.7).toFixed(4)})`;
      }
      // once the flash covers the screen, nothing behind it is visible: stop the globe, rays and dust
      // drawing (display:none also tells their own observers to pause), and start them again on the way back
      const covered = d > 0.78;
      if (covered !== coveredRef.current) {
        coveredRef.current = covered;
        controls.current?.setRunning(!covered);
        for (const r of [raysRef, dustRef]) if (r.current) r.current.style.display = covered ? 'none' : '';
        if (globeWrapRef.current) globeWrapRef.current.style.visibility = covered ? 'hidden' : '';
      }
    };
    const onResize = () => {
      geo.current = null;
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    const off = onScrollFrame(update);
    window.addEventListener('resize', onResize);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      off();
      window.removeEventListener('resize', onResize);
    };
  }, [reduce]);


  return (
    <section id="home" ref={sectionRef} aria-label="Introduction" className={`relative bg-space text-white ${reduce ? '' : 'h-[220vh] md:h-[290vh]'}`}>
      <div className={`${reduce ? 'relative' : 'sticky top-0'} isolate h-[100svh] min-h-[640px] overflow-hidden`}>
        {/* Interactive globe */}
        <div
          ref={globeWrapRef}
          className={`absolute inset-0 transition-opacity duration-[1400ms] ${entered ? 'opacity-100' : 'opacity-0'} ${wide ? '' : 'pointer-events-none'}`}
        >
          <div ref={mapRef} className="h-full w-full origin-[66%_50%] will-change-transform">
            {entered && (
              <Globe
                home={homeHub}
                hubs={globeRegions}
                interactive={wide}
                reduce={reduce}
                centerX={0.66}
                controlsRef={controls}
                onSelect={(h) => setPinned(h as Hub | null)}
                label="Interactive globe with routes from New Delhi to Asia, Europe, Africa and America"
              />
            )}
          </div>
        </div>
        {/* React Bits Particles: a slow drifting starfield in AGS blues, kept behind the globe
            (a soft hole is cut where the globe sits, so the dots float around it, not over it) */}
        <div
          ref={dustRef}
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 z-[4] transition-opacity duration-[1600ms] ${entered ? '' : 'opacity-0'}`}
          style={
            wide
              ? {
                  maskImage: 'radial-gradient(circle 47vh at 66% 50%, transparent 90%, #000 100%)',
                  WebkitMaskImage: 'radial-gradient(circle 47vh at 66% 50%, transparent 90%, #000 100%)',
                }
              : undefined
          }
        >
          {entered && (
            <Particles
              particleColors={['#FFFFFF', '#A9BCFF', '#7F9BEA']}
              particleCount={lite ? (wide ? 110 : 60) : wide ? 220 : 110}
              particleSpread={10}
              speed={0.1}
              particleBaseSize={90}
              glow={0.5}
              twinkle={0.35}
              alphaParticles
              moveParticlesOnHover={wide}
              hoverEffect="parallax"
              clickBurst={false}
              pixelRatio={lite ? 0.9 : wide ? 1.25 : 1}
            />
          )}
        </div>
        {/* React Bits Side Rays: soft beams of light in the AGS blues, leaning toward the cursor */}
        <div
          ref={raysRef}
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 z-[5] mix-blend-screen transition-opacity duration-[1400ms] ${entered ? '' : 'opacity-0'}`}
        >
          {entered && (
            <SideRays
              rayColor1="#A9BCFF"
              rayColor2="#3E5BB0"
              blend={0.55}
              origin="top-left"
              speed={1.6}
              intensity={wide ? 2.6 : 1.5}
              spread={2.8}
              density={5}
              sharpness={0.45}
              falloff={1.1}
              glow={1.3}
              dust={0.25}
              followMouse={wide}
              mouseInfluence={0.4}
              maxDevicePixelRatio={lite ? 0.4 : 0.6} /* soft rays: a third of the pixels, looks the same */
            />
          )}
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 hidden w-[44%] bg-gradient-to-r from-space via-space/70 to-transparent lg:block" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[55%] bg-gradient-to-b from-space via-space/70 to-transparent lg:hidden" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-space to-transparent" />

        {/* Copy */}
        <div
          ref={copyRef}
          className="container-x pointer-events-none relative z-10 flex h-full flex-col justify-start pb-10 pt-32 will-change-[transform,opacity] lg:justify-center lg:pb-0 lg:pt-24"
        >
          {/* space for the big logo (drawn by the fixed flying layer below, so it can travel to the header) */}
          <div ref={slotRef} aria-hidden="true" className="mb-6 h-[64px] w-[186px] sm:h-[88px] sm:w-[256px] lg:mb-8 lg:h-[104px] lg:w-[302px]" />
          <h1
            aria-label="Sourced. Checked. Delivered."
            className={`font-apple text-[10.5vw] font-semibold leading-[1.04] tracking-[-0.01em] ${settled ? '' : 'transition-all duration-1000 ease-expo'} sm:text-[7vw] lg:text-[3.8vw] 2xl:text-[72px] ${entered ? 'translate-y-0 opacity-100' : 'translate-y-5 opacity-0'}`}
          >
            {['Sourced.', 'Checked.', 'Delivered.'].map((w, i) => (
              <span key={w} aria-hidden="true" className="block">
                <ShinyText
                  text={w}
                  color="#ffffff"
                  shineColor="#78a1e3"
                  speed={3.4}
                  shineWidth={55}
                  softness={1}
                  trigger="loop"
                  angle={95}
                  glow={0.3}
                  easing="linear"
                />
              </span>
            ))}
          </h1>
          <div className={`mt-7 max-w-md ${settled ? '' : 'transition-all delay-700 duration-1000 ease-expo'} ${entered ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'}`}>
            <p className="font-apple-text text-[16px] font-light leading-[1.55] tracking-[-0.01em] text-white/75 sm:text-[18px]">
              Tell us the product and the quantity. We find verified suppliers, check the goods and ship them to your door.
            </p>
            <div className="pointer-events-auto mt-8">
              <span className="cta-glow-orange inline-block rounded-[18px]">
              <SpecularButton
                size="lg"
                radius={18}
                tint="#ff7a1a"
                tintOpacity={0.14}
                textColor="#fff4ea"
                lineColor="#ffb070"
                baseColor="#525252"
                intensity={1}
                idleIntensity={0.35}
                shineSize={10}
                shineFade={34}
                thickness={1.2}
                glow={1}
                followMouse
                proximity={250}
                onClick={() => {
                  // land on the carousel with the plane already gone (it has faded out by the time the section's top
                  // reaches the top of the screen)
                  const el = document.getElementById('catalogue');
                  if (el) transitionTo(el, 60, 'catalogue');
                }}
              >
                What we source
              </SpecularButton>
              </span>
            </div>
          </div>
        </div>

        {/* Bottom strip: current route stage */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 hidden lg:block [@media(max-height:860px)]:!hidden">
          <div className="container-x flex items-center justify-between gap-6 pb-6">
            <div className="flex items-center gap-4">
              <span className="mono-caps text-white/80">{String(stage + 1).padStart(2, '0')}</span>
              <span className="flex gap-1.5" aria-hidden="true">
                {STAGES.map((_, i) => (
                  <span key={i} className="h-[2px] w-10 overflow-hidden bg-white/15">
                    <span className={`block h-full origin-left bg-white transition-transform duration-700 ease-expo ${i <= stage ? 'scale-x-100' : 'scale-x-0'}`} />
                  </span>
                ))}
              </span>
              <span key={stage} className="mono-caps animate-panelin text-white/60" aria-live="polite">
                {STAGE_LABELS[stage]}
              </span>
            </div>
            <span className="mono-caps hidden items-center gap-3 text-white/60 md:flex">
              Drag the globe · click a pin
              <span aria-hidden="true" className="relative block h-5 w-px overflow-hidden bg-white/20">
                <span className="absolute inset-0 animate-scrollcue bg-white" />
              </span>
            </span>
          </div>
        </div>

        {/* Map controls */}
        <div
          className={`absolute bottom-5 right-4 z-[15] hidden lg:flex flex-col overflow-hidden rounded-md border border-white/15 bg-space/70 backdrop-blur transition-opacity duration-700 lg:bottom-24 lg:right-8 ${
            entered ? 'opacity-100' : 'opacity-0'
          } ${pinned ? 'max-lg:hidden' : ''}`}
        >
          {[
            { label: 'Centre on New Delhi', Icon: RotateCcw, run: closePin },
          ].map(({ label, Icon, run }, i) => (
            <button
              key={label}
              type="button"
              aria-label={label}
              title={label}
              onClick={run}
              className={`flex h-9 w-9 items-center justify-center text-white/80 transition-colors hover:bg-white hover:text-ink ${i ? 'border-t border-white/15' : ''}`}
            >
              <Icon size={16} strokeWidth={1.75} />
            </button>
          ))}
        </div>

        {/* Pinned city card */}
        {pinned && (
          <div
            key={pinned.name}
            role="dialog"
            aria-label={`${pinned.name} details`}
            className="absolute inset-x-4 bottom-4 z-[15] animate-panelin rounded-lg border border-white/15 bg-space/80 p-5 backdrop-blur-md sm:inset-x-auto sm:right-6 sm:w-[320px] lg:bottom-auto lg:right-8 lg:top-28"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="mono-caps text-sky">{pinnedRegion}</p>
                <p className="mt-2 font-display text-[26px] font-medium leading-none">{pinned.name}</p>
                {pinned.country && <p className="mt-1.5 text-[15px] lg:text-[16px] text-white/60">{pinned.country}</p>}
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={closePin}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-white/15 text-white/70 transition-colors hover:bg-white hover:text-ink"
              >
                <X size={16} strokeWidth={1.75} />
              </button>
            </div>
            {pinned.note && <p className="mt-4 text-[16px] lg:text-[17px] leading-[1.6] text-white/80">{pinned.note}</p>}
            <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/10 pt-4">
              <span className="mono-caps text-white/50">
                {pinned.name === homeHub.name ? 'AGS Trade HQ' : `Route from ${homeHub.name}`}
              </span>
              <a href="#contact" className="mono-caps text-white underline-offset-4 hover:underline">
                Enquire →
              </a>
            </div>
          </div>
        )}

        {/* Glow that opens out from New Delhi into the page below */}
        <div
          ref={skyRef}
          aria-hidden="true"
          style={{ opacity: 0, transform: 'translate(-50%, -50%) scale(0.02)' }}
          className="pointer-events-none absolute left-1/2 top-1/2 z-20 h-[260vmax] w-[260vmax] rounded-full will-change-transform bg-[radial-gradient(circle,#FFFFFF_0%,#FFFFFF_34%,#FFF3E4_40%,#D3DAEE_46%,rgba(93,120,194,0.55)_56%,rgba(35,64,142,0)_68%)]"
        />
      </div>
      <div
        ref={flyRef}
        aria-hidden="true"
        className={`hero-fly pointer-events-none fixed left-0 top-0 z-[60] origin-top-left transition-[opacity] duration-700 ${entered ? '' : 'opacity-0'}`}
        style={{ willChange: 'transform', opacity: 0 }}
      >
        <div className="h-[64px] sm:h-[88px] lg:h-[104px]">
          <LogoMark tone="light" className="!h-full !w-auto" />
        </div>
      </div>
      {/* the horizon wipe (fixed, over the hero, under the About section) */}
      <div ref={hzRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[4]" style={{ display: 'none' }} />
    </section>
  );
}
