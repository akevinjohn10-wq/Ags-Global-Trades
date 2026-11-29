import DitherVeil from '@/components/ui/DitherVeil';

/**
 * The AGS mark printed as a dither (React Bits DitherVeil, with the prompt's settings); the cursor
 * wipes the dots away to show the real logo underneath. The veil's black "ink" is screen-blended (by the parent), so
 * only the light dots show over whatever background the logo sits on.
 */
export default function DitherLogo({ className = '', ink = '#000000' }: { className?: string; ink?: string }) {
  return (
    <div className={`relative ${className}`} style={{ aspectRatio: '540 / 186' }}>
      <DitherVeil
        src="/images/logo-mark-light.svg"
        fit="contain"
        pattern="floyd"
        pixelSize={2}
        inkColor={ink}
        paperColor="#f4f1ea"
        revealRadius={200}
        softness={0.6}
        linger={1}
      />
    </div>
  );
}
