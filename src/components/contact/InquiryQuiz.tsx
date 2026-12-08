import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  Boxes,
  Building2,
  CircleCheck,
  Cog,
  Factory,
  Globe2,
  HelpCircle,
  Layers,
  Loader2,
  Package,
  Ship,
  ShoppingBag,
  Sprout,
  Truck,
  Warehouse,
} from 'lucide-react';
import Button from '@/components/ui/Button';
import { productCategories } from '@/data/siteContent';
import { ENQUIRY_EVENT, type EnquiryDetail } from '@/lib/enquiry';
import { emptyInquiry, submitInquiry, validateInquiry, type InquiryErrors } from '@/lib/inquiries';

/** The quote request as a short set of questions: tap an answer and the next question slides in. */

const ICONS: Record<string, typeof Package> = {
  'General Trading': ShoppingBag,
  'Cross-Border Supply': Globe2,
  'Global Sourcing': Layers,
  'Wholesale Trading': Warehouse,
  'Industrial Machinery': Cog,
  'Agricultural Commodities': Sprout,
  'Metals & Minerals': Boxes,
  'Consumer Goods': Package,
  'Construction Materials': Building2,
  'OEM & ODM Procurement': Factory,
  'Shipping Coordination': Ship,
};

const QUANTITIES = ['Samples first', 'Small batch', 'Full container (20/40 ft)', 'Regular monthly supply', 'Not sure yet'];
const DESTINATIONS = ['India', 'UAE & Middle East', 'Europe', 'USA & Canada', 'Africa', 'Rest of Asia', 'Somewhere else'];
const TIMING = ['As soon as possible', 'Within 1–2 months', 'In 3 months or more', 'Just comparing prices'];

type Step = 0 | 1 | 2 | 3 | 4 | 5;
const QUESTIONS = [
  'What are you looking to source?',
  'Roughly how much do you need?',
  'Where should it be delivered?',
  'When do you need it?',
  'Anything specific about the product?',
  'Where should we send your quote?',
];

type Answers = { product: string; quantity: string; destination: string; timing: string; details: string };
const emptyAnswers: Answers = { product: '', quantity: '', destination: '', timing: '', details: '' };

function Choice({ selected, onClick, children, icon }: { selected: boolean; onClick: () => void; children: ReactNode; icon?: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`group flex w-full items-center gap-3 rounded-lg border px-4 py-3.5 text-left text-[15px] leading-snug transition-all duration-300 ease-expo sm:text-[16px] ${
        selected
          ? 'border-accent bg-accent text-white shadow-[0_14px_30px_-16px_rgba(35,64,142,0.8)]'
          : 'border-line bg-paper text-ink hover:-translate-y-0.5 hover:border-accent2 hover:shadow-[0_14px_30px_-20px_rgba(35,64,142,0.55)]'
      }`}
    >
      {icon && (
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md transition-colors duration-300 ${
            selected ? 'bg-white/15 text-white' : 'bg-mist text-accent group-hover:bg-accent group-hover:text-white'
          }`}
        >
          {icon}
        </span>
      )}
      <span className="min-w-0">{children}</span>
    </button>
  );
}

export default function InquiryQuiz() {
  const [step, setStep] = useState<Step>(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const [a, setA] = useState<Answers>(emptyAnswers);
  const [otherPlace, setOtherPlace] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [phone, setPhone] = useState('');
  const [errors, setErrors] = useState<InquiryErrors>({});
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const timer = useRef<number>();

  const go = (to: Step) => {
    setDir(to > step ? 1 : -1);
    setStep(to);
  };
  // a tap answers and moves on after a beat, so the choice is seen to land
  const pick = (key: keyof Answers, value: string, next?: Step) => {
    setA((cur) => ({ ...cur, [key]: value }));
    window.clearTimeout(timer.current);
    if (next !== undefined) timer.current = window.setTimeout(() => go(next), 260);
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);

  // "Enquire about this" buttons elsewhere on the page answer the first question for you
  useEffect(() => {
    const onEnquire = (event: Event) => {
      const detail = (event as CustomEvent<EnquiryDetail | string>).detail;
      const product = typeof detail === 'string' ? detail : detail?.product;
      const message = typeof detail === 'string' ? undefined : detail?.message;
      if (!product) return;
      setStatus('idle');
      setA((cur) => ({ ...cur, product, details: message ?? cur.details }));
      setDir(1);
      setStep(1);
    };
    window.addEventListener(ENQUIRY_EVENT, onEnquire);
    return () => window.removeEventListener(ENQUIRY_EVENT, onEnquire);
  }, []);

  const place = a.destination === 'Somewhere else' ? otherPlace.trim() || 'Somewhere else' : a.destination;
  const message = useMemo(() => {
    const lines = [`Quantity: ${a.quantity || 'Not given'}`, `Deliver to: ${place || 'Not given'}`, `Timing: ${a.timing || 'Not given'}`];
    if (phone.trim()) lines.push(`Phone / WhatsApp: ${phone.trim()}`);
    return `${lines.join('\n')}\n\n${a.details.trim() || 'No further details given.'}`;
  }, [a, place, phone]);

  async function send() {
    const values = { ...emptyInquiry, name, email, company, productInterest: a.product, message };
    const errs = validateInquiry(values);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setStatus('submitting');
    try {
      await submitInquiry(values);
      setStatus('success');
    } catch {
      setStatus('error');
    }
  }

  if (status === 'success') {
    return (
      <div className="flex flex-col items-start gap-6 py-8" role="status">
        <CircleCheck size={44} strokeWidth={1.5} className="text-accent" aria-hidden="true" />
        <div>
          <h3 className="font-display text-2xl text-ink">Thanks{name.trim() ? `, ${name.trim().split(' ')[0]}` : ''}. Your request is in.</h3>
          <p className="mt-3 text-[16px] leading-[1.7] text-muted lg:text-[18px]">
            We'll look at {a.product.toLowerCase()} suppliers for you and reply to {email.trim()} within one business day.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => {
            setA(emptyAnswers);
            setOtherPlace('');
            setStatus('idle');
            setDir(-1);
            setStep(0);
          }}
        >
          Start another request
        </Button>
      </div>
    );
  }

  const total = QUESTIONS.length;
  const summary = [a.product, a.quantity, place, a.timing].filter(Boolean);

  return (
    <div>
      {/* progress */}
      <div className="mb-7">
        <div className="mb-3 flex items-center justify-between">
          <button
            type="button"
            onClick={() => go((step - 1) as Step)}
            disabled={step === 0}
            className="flex items-center gap-1.5 text-sm text-muted transition-opacity disabled:pointer-events-none disabled:opacity-0 hover:text-ink"
          >
            <ArrowLeft size={16} aria-hidden="true" /> Back
          </button>
          <span className="mono-caps text-soft">
            {step + 1} of {total}
          </span>
        </div>
        <div className="flex gap-1.5" aria-hidden="true">
          {QUESTIONS.map((_, i) => (
            <span key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-line">
              <span
                className="block h-full rounded-full bg-accent transition-transform duration-500 ease-expo"
                style={{ transform: `scaleX(${i <= step ? 1 : 0})`, transformOrigin: 'left' }}
              />
            </span>
          ))}
        </div>
        {summary.length > 0 && step > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {summary.map((s) => (
              <span key={s} className="rounded-full bg-mist px-3 py-1 text-[13px] text-accent">
                {s}
              </span>
            ))}
          </div>
        )}
      </div>

      <div key={step} className={dir > 0 ? 'quiz-in-next' : 'quiz-in-prev'}>
        <h3 className="mb-5 font-display text-[22px] font-medium leading-tight text-ink sm:text-[26px]">{QUESTIONS[step]}</h3>

        {step === 0 && (
          <div className="grid gap-2.5 sm:grid-cols-2">
            {[...productCategories.map((c) => c.name), 'Something else / Not sure'].map((n) => {
              const Icon = ICONS[n] ?? HelpCircle;
              return (
                <Choice key={n} selected={a.product === n} onClick={() => pick('product', n, 1)} icon={<Icon size={18} strokeWidth={1.6} />}>
                  {n}
                </Choice>
              );
            })}
          </div>
        )}

        {step === 1 && (
          <div className="grid gap-2.5 sm:grid-cols-2">
            {QUANTITIES.map((q) => (
              <Choice key={q} selected={a.quantity === q} onClick={() => pick('quantity', q, 2)} icon={<Package size={18} strokeWidth={1.6} />}>
                {q}
              </Choice>
            ))}
          </div>
        )}

        {step === 2 && (
          <div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {DESTINATIONS.map((d) => (
                <Choice
                  key={d}
                  selected={a.destination === d}
                  onClick={() => pick('destination', d, d === 'Somewhere else' ? undefined : 3)}
                  icon={<Truck size={18} strokeWidth={1.6} />}
                >
                  {d}
                </Choice>
              ))}
            </div>
            {a.destination === 'Somewhere else' && (
              <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                <input
                  autoFocus
                  value={otherPlace}
                  onChange={(e) => setOtherPlace(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && go(3)}
                  placeholder="City, country"
                  className="field-input flex-1"
                  aria-label="Delivery city and country"
                />
                <Button variant="accent" onClick={() => go(3)} arrow>
                  Next
                </Button>
              </div>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="grid gap-2.5 sm:grid-cols-2">
            {TIMING.map((t) => (
              <Choice key={t} selected={a.timing === t} onClick={() => pick('timing', t, 4)} icon={<Truck size={18} strokeWidth={1.6} />}>
                {t}
              </Choice>
            ))}
          </div>
        )}

        {step === 4 && (
          <div>
            <textarea
              rows={5}
              value={a.details}
              onChange={(e) => setA((cur) => ({ ...cur, details: e.target.value }))}
              placeholder="Specification, size, colour, target price, packing… or a link to a product you like."
              className="field-input resize-y"
              aria-label="Product details"
            />
            <div className="mt-5 flex flex-wrap items-center gap-4">
              <Button variant="accent" onClick={() => go(5)} arrow>
                {a.details.trim() ? 'Next' : 'Skip for now'}
              </Button>
              <span className="text-sm text-soft">Optional, but it makes the quote sharper.</span>
            </div>
          </div>
        )}

        {step === 5 && (
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
            className="space-y-5"
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="q-name" className="mono-caps mb-2 block text-ink">Your name</label>
                <input id="q-name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className="field-input" aria-invalid={Boolean(errors.name)} />
                {errors.name && <p className="mt-2 text-sm font-medium text-signal">{errors.name}</p>}
              </div>
              <div>
                <label htmlFor="q-email" className="mono-caps mb-2 block text-ink">Email</label>
                <input id="q-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="field-input" aria-invalid={Boolean(errors.email)} />
                {errors.email && <p className="mt-2 text-sm font-medium text-signal">{errors.email}</p>}
              </div>
              <div>
                <label htmlFor="q-company" className="mono-caps mb-2 block text-ink">
                  Company <span className="text-soft">(optional)</span>
                </label>
                <input id="q-company" autoComplete="organization" value={company} onChange={(e) => setCompany(e.target.value)} className="field-input" />
              </div>
              <div>
                <label htmlFor="q-phone" className="mono-caps mb-2 block text-ink">
                  WhatsApp <span className="text-soft">(optional)</span>
                </label>
                <input id="q-phone" type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="field-input" />
              </div>
            </div>
            {status === 'error' && (
              <p role="alert" className="rounded-md border border-signal bg-signal/5 px-4 py-3 text-sm font-medium text-ink">
                We could not send your request. Please try again, or email us directly.
              </p>
            )}
            <Button type="submit" variant="accent" disabled={status === 'submitting'} arrow={status !== 'submitting'} className="w-full sm:w-auto">
              {status === 'submitting' ? (
                <span className="flex items-center gap-2">
                  <Loader2 size={18} className="animate-spin" aria-hidden="true" /> Sending
                </span>
              ) : (
                'Get my quote'
              )}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
