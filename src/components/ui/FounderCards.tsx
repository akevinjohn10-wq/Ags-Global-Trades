import { useState } from "react";
import ReflectiveCard from "@/components/ui/ReflectiveCard";
import "./FounderCards.css";

/** The two business cards from the AGS company profile, as tilting metal cards; click or tap one to flip it
 *  over to the AGS logo on its back. */
const CARDS = [
  {
    key: "aditya",
    tone: "light" as const,
    name: "Aditya Dey",
    role: "Founder",
    phone: "+91 90131 65871",
    address: "RZC 57A Mahavir Enclave, New Delhi 110045",
  },
  {
    key: "kevin",
    tone: "navy" as const,
    name: "Kevin Johnson",
    role: "Co-Founder",
    phone: "+91 81229 88208",
    address: "ZION - 2 Nanganallur, Chennai - 600027",
  },
];

export default function FounderCards() {
  const [flipped, setFlipped] = useState<Record<string, boolean>>({});
  const flip = (key: string) => setFlipped((f) => ({ ...f, [key]: !f[key] }));
  return (
    <>
      <ul className="mt-5 grid gap-4 sm:grid-cols-2">
        {CARDS.map((c) => (
          <li key={c.key}>
            <div
              role="button"
              tabIndex={0}
              aria-pressed={!!flipped[c.key]}
              aria-label={`${c.name}'s card — ${flipped[c.key] ? "show the front" : "flip to the back"}`}
              className={`founder-flip${flipped[c.key] ? " is-flipped" : ""}`}
              onClick={() => flip(c.key)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  flip(c.key);
                }
              }}
            >
              <div className="founder-flip__inner">
                <div className="founder-flip__face founder-flip__front">
                  <ReflectiveCard
                    className={`founder-card founder-card--${c.tone}`}
                    theme={c.tone === "light" ? "light" : "dark"}
                    tint={c.tone === "light" ? "#e9ecf3" : "#8FB0FF"}
                    metalness={1}
                    roughness={0.3}
                    blurStrength={6}
                    shine={c.tone === "light" ? 1.2 : 1}
                    glare={0.5}
                    tiltStrength={10}
                    width={"100%" as unknown as number}
                    height={"auto" as unknown as number}
                    radius={18}
                  >
                    <img
                      src={
                        c.tone === "navy"
                          ? "/images/cards/world-dots.webp"
                          : "/images/cards/world-dots-navy.webp"
                      }
                      alt=""
                      aria-hidden="true"
                      className="founder-card__map"
                    />
                    <img
                      src={
                        c.tone === "light"
                          ? "/images/cards/logo-navy.png"
                          : "/images/cards/logo-white.png"
                      }
                      alt="AGS Global Trade"
                      className="founder-card__logo"
                    />
                    <div className="founder-card__who">
                      <p className="founder-card__name">{c.name}</p>
                      <p className="founder-card__role">{c.role}</p>
                    </div>
                    <p className="founder-card__line">
                      {c.phone} · info@agsglobaltrades.in
                      <br />
                      {c.address}
                    </p>
                  </ReflectiveCard>
                </div>
                <div
                  className={`founder-flip__face founder-back founder-back--${c.tone}`}
                  aria-hidden={!flipped[c.key]}
                >
                  <img
                    src={
                      c.tone === "navy"
                        ? "/images/cards/world-dots.webp"
                        : "/images/cards/world-dots-navy.webp"
                    }
                    alt=""
                    aria-hidden="true"
                    className="founder-back__map"
                  />
                  <img
                    src={
                      c.tone === "light"
                        ? "/images/cards/logo-navy.png"
                        : "/images/cards/logo-white.png"
                    }
                    alt="AGS Global Trade"
                    className="founder-back__logo"
                  />
                  <p className="founder-back__url">agsglobaltrades.in</p>
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <p className="founder-flip__hint">Tap a card to flip it</p>
    </>
  );
}
