/**
 * Progressive blur along the top of the screen (as on the ClearPath template): content melts
 * into a soft blur as it scrolls up under the transparent header. Eight stacked backdrop blurs,
 * each masked to its own band, from 20px at the very top down to almost nothing.
 */
const LAYERS = [0.15625, 0.3125, 0.625, 1.25, 2.5, 5, 10, 20];

export default function TopBlur({ tone, hidden }: { tone: 'dark' | 'light'; hidden?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-x-0 top-0 z-[49] h-[150px] transition-opacity duration-500 md:h-[200px] ${hidden ? 'opacity-0' : 'opacity-100'}`}
    >
      {LAYERS.map((px, i) => {
        const a = i * 12.5;
        const mask =
          i === LAYERS.length - 1
            ? `linear-gradient(to top, transparent ${a}%, #000 ${a + 12.5}%)`
            : `linear-gradient(to top, transparent ${a}%, #000 ${a + 12.5}%, #000 ${a + 25}%, transparent ${a + 37.5}%)`;
        return (
          <div
            key={px}
            className="absolute inset-0"
            style={{ backdropFilter: `blur(${px}px)`, WebkitBackdropFilter: `blur(${px}px)`, maskImage: mask, WebkitMaskImage: mask }}
          />
        );
      })}
      {/* a faint wash of the page colour so the links stay readable */}
      <div
        className="absolute inset-0 transition-[background] duration-500"
        style={{
          background:
            tone === 'dark'
              ? 'linear-gradient(to bottom, rgba(5,10,34,0.55), rgba(5,10,34,0.18) 45%, rgba(5,10,34,0))'
              : 'linear-gradient(to bottom, rgba(251,251,251,0.7), rgba(251,251,251,0.25) 45%, rgba(251,251,251,0))',
        }}
      />
    </div>
  );
}
