import { useRef, useState } from 'react';
import './FounderCards.css';

/** The two metal business cards (gold for Aditya, platinum for Kevin). They tilt towards the pointer, catch a sweep of light, and flip over to the AGS logo on the back when clicked or tapped. */
const CARDS = [
  { key: 'aditya', name: 'Aditya Dey', role: 'Founder', delay: '0s' },
  { key: 'kevin', name: 'Kevin Johnson', role: 'Co-Founder', delay: '-2.4s' },
];

function FounderCard({ card }: { card: (typeof CARDS)[number] }) {
  const [flipped, setFlipped] = useState(false);
  const tiltRef = useRef<HTMLDivElement>(null);

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || !tiltRef.current) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    tiltRef.current.style.setProperty('--rx', `${(-y * 10).toFixed(2)}deg`);
    tiltRef.current.style.setProperty('--ry', `${(x * 12).toFixed(2)}deg`);
    tiltRef.current.style.setProperty('--gx', `${((x + 0.5) * 100).toFixed(1)}%`);
    tiltRef.current.style.setProperty('--gy', `${((y + 0.5) * 100).toFixed(1)}%`);
    tiltRef.current.classList.add('is-hover');
  };
  const onLeave = () => {
    const t = tiltRef.current;
    if (!t) return;
    t.style.setProperty('--rx', '0deg');
    t.style.setProperty('--ry', '0deg');
    t.classList.remove('is-hover');
  };
  const flip = () => setFlipped((f) => !f);

  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={flipped}
      aria-label={`${card.name}, ${card.role} — ${flipped ? 'show the front of the card' : 'flip the card over'}`}
      className={`fc${flipped ? ' is-flipped' : ''}`}
      style={{ ['--float-delay' as string]: card.delay }}
      onClick={flip}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          flip();
        }
      }}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
    >
      <div className="fc__float">
        <div ref={tiltRef} className="fc__tilt">
          <div className="fc__inner">
            <div className="fc__face fc__front">
              <img src={`/images/cards/${card.key}-front-v2.webp`} alt={`${card.name}, ${card.role}, AGS Global Trade`} draggable={false} />
              <span className="fc__shine" aria-hidden="true" />
              <span className="fc__glare" aria-hidden="true" />
            </div>
            <div className="fc__face fc__back" aria-hidden={!flipped}>
              <img src={`/images/cards/${card.key}-back-v2.webp`} alt="AGS Global Trade — Let's trade together" draggable={false} />
              <span className="fc__shine" aria-hidden="true" />
              <span className="fc__glare" aria-hidden="true" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function FounderCards() {
  return (
    <ul className="mt-4 grid grid-cols-2 gap-3 sm:mt-5 sm:gap-5">
      {CARDS.map((c) => (
        <li key={c.key}>
          <FounderCard card={c} />
        </li>
      ))}
    </ul>
  );
}
