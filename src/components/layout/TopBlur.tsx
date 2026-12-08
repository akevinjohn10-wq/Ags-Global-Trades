import { isLite } from '@/lib/perf';

/**
 * Progressive blur along the top of the screen (as on the ClearPath template): content melts into
 * a soft blur as it scrolls up under the transparent header. Five stacked backdrop blurs, each
 * masked to its own band, strongest at the very top. Kept to five layers and on its own GPU layer
 * so it stays cheap while the page scrolls.
 */
// Each backdrop blur re-samples the page every scroll frame, so keep the stack short (fewer on touch screens).
// On low-power machines (no graphics card) the blur is skipped: the colour wash below still softens the edge.
const LAYERS = isLite() ? [] : [3, 12];
const STEP = 100 / Math.max(1, LAYERS.length);

export default function TopBlur({ tone, hidden }: { tone: 'dark' | 'light'; hidden?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-x-0 top-0 z-[49] h-[120px] transition-opacity duration-500 md:h-[150px] ${hidden ? 'opacity-0' : 'opacity-100'}`}
      style={{ transform: 'translateZ(0)', contain: 'strict' }}
    >
      {LAYERS.map((px, i) => {
        const a = i * STEP;
        const mask =
          i === LAYERS.length - 1
            ? `linear-gradient(to top, transparent ${a}%, #000 ${a + STEP}%)`
            : `linear-gradient(to top, transparent ${a}%, #000 ${a + STEP}%, #000 ${a + STEP * 2}%, transparent ${a + STEP * 3}%)`;
        return (
          <div
            key={px}
            className="absolute inset-0"
            style={{ backdropFilter: `blur(${px}px)`, WebkitBackdropFilter: `blur(${px}px)`, maskImage: mask, WebkitMaskImage: mask }}
          />
        );
      })}
      {/* a faint wash of the page colour behind the links: both are always there and cross-fade */}
      <div
        className={`absolute inset-0 transition-opacity duration-700 ease-out ${tone === 'dark' ? 'opacity-100' : 'opacity-0'}`}
        style={{ background: 'linear-gradient(to bottom, rgba(5,10,34,0.5), rgba(5,10,34,0.15) 55%, rgba(5,10,34,0))' }}
      />
      <div
        className={`absolute inset-0 transition-opacity duration-700 ease-out ${tone === 'light' ? 'opacity-100' : 'opacity-0'}`}
        style={{ background: 'linear-gradient(to bottom, rgba(251,251,251,0.7), rgba(251,251,251,0.22) 55%, rgba(251,251,251,0))' }}
      />
    </div>
  );
}
