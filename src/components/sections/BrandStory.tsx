import { LogoMark } from '@/components/ui/Logo';
import Reveal from '@/components/ui/Reveal';

/** What the AGS mark means: three family initials, one trade route, and the blue of the sea. */
const LETTERS = [
  { l: 'A', who: 'Aditya', line: 'The founder, who runs the sourcing day to day.' },
  { l: 'G', who: 'His father', line: 'The experience and the name the business is built on.' },
  { l: 'S', who: 'His mother', line: 'The care behind every promise made to a buyer.' },
];

export default function BrandStory() {
  return (
    <div className="container-x relative z-[1] mt-16 sm:mt-24">
      <Reveal>
        <div className="overflow-hidden rounded-[22px] bg-[radial-gradient(120%_140%_at_80%_0%,#21357A_0%,#0F1D4E_45%,#070E27_100%)] px-6 py-10 text-white sm:px-12 sm:py-14">
          <p className="mono-caps text-[#B8C4E6]">What's in the name</p>
          <h3 className="mt-3 max-w-[22ch] font-display text-[30px] font-medium leading-[1.08] tracking-[-0.02em] sm:text-[44px]">
            A family name, carried across the world.
          </h3>

          <div className="mt-10 grid items-end gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <LogoMark height={120} tone="light" className="max-w-full" />
            </div>
            <ul className="grid gap-6 sm:grid-cols-3 lg:col-span-7">
              {LETTERS.map((x) => (
                <li key={x.l} className="border-t border-white/15 pt-4">
                  <span className="font-display text-[40px] font-medium leading-none text-white">{x.l}</span>
                  <p className="mt-3 text-[16px] font-medium text-white">{x.who}</p>
                  <p className="mt-1 text-[15px] leading-[1.6] text-[#B8C4E6]">{x.line}</p>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-12 grid gap-8 border-t border-white/15 pt-8 sm:grid-cols-2">
            <div>
              <p className="flex items-center gap-3 text-[17px] font-medium">
                <svg width="38" height="12" viewBox="0 0 38 12" aria-hidden="true">
                  <path d="M1 11 C12 4 24 2 37 1" fill="none" stroke="#5B7FE0" strokeWidth="3" strokeLinecap="round" />
                </svg>
                The route
              </p>
              <p className="mt-2 max-w-[46ch] text-[15px] leading-[1.65] text-[#B8C4E6]">
                The swoosh is a trade route. It starts low under the A and rises through all three letters, tying the family together and
                carrying their word out to buyers in other markets.
              </p>
            </div>
            <div>
              <p className="flex items-center gap-3 text-[17px] font-medium">
                <span className="flex gap-1" aria-hidden="true">
                  <span className="h-3 w-3 rounded-full bg-[#0A1640] ring-1 ring-white/30" />
                  <span className="h-3 w-3 rounded-full bg-[#23408E]" />
                  <span className="h-3 w-3 rounded-full bg-[#5B7FE0]" />
                </span>
                The blue
              </p>
              <p className="mt-2 max-w-[46ch] text-[15px] leading-[1.65] text-[#B8C4E6]">
                Navy for trust, the first thing a buyer needs from a sourcing partner, and for the sea most of our goods cross. The brighter
                blue on the route is the shipment on its way.
              </p>
            </div>
          </div>
        </div>
      </Reveal>
    </div>
  );
}
