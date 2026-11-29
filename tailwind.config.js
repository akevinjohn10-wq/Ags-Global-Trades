/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      // Palette taken from bluesqx.com: white, cool mist, near-black ink and the deep electric blue accent.
      colors: {
        // Theme tokens live in CSS variables (src/index.css): deep navy by default, light inside .theme-light
        paper: 'rgb(var(--c-paper) / <alpha-value>)',
        space: '#05070F',
        navy: '#0A1640',
        night: '#050A22',
        mist: 'rgb(var(--c-mist) / <alpha-value>)',
        haze: 'rgb(var(--c-haze) / <alpha-value>)',
        line: 'rgb(var(--c-line) / <alpha-value>)',
        ink: 'rgb(var(--c-ink) / <alpha-value>)',
        ink2: 'rgb(var(--c-ink2) / <alpha-value>)',
        muted: 'rgb(var(--c-muted) / <alpha-value>)',
        soft: 'rgb(var(--c-soft) / <alpha-value>)',
        accent: 'rgb(var(--c-accent) / <alpha-value>)',
        accent2: 'rgb(var(--c-accent2) / <alpha-value>)',
        sky: '#B8C4E6',
        signal: '#F73636',
      },
      fontFamily: {
        // Apple's type (awesome-design-md/apple): SF Pro on Apple devices, Inter everywhere else
        sans: ['-apple-system', 'BlinkMacSystemFont', '"SF Pro Text"', 'Inter', 'system-ui', 'sans-serif'],
        display: ['-apple-system', 'BlinkMacSystemFont', '"SF Pro Display"', 'Inter', 'system-ui', 'sans-serif'],
        // labels set in SF Pro Text too (Apple has no mono voice); still uppercase and tracked
        mono: ['-apple-system', 'BlinkMacSystemFont', '"SF Pro Text"', 'Inter', 'system-ui', 'sans-serif'],
      },
      letterSpacing: {
        tightest: '-0.02em',
        display: '-0.022em', // Apple-tight headlines, adjusted for Inter
        eyebrow: '0.12em',
      },
      borderRadius: {
        md: '4px',
        lg: '6px',
      },
      maxWidth: {
        content: '1440px',
      },
      transitionTimingFunction: {
        out: 'cubic-bezier(0.2, 0.7, 0.2, 1)',
        expo: 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
      keyframes: {
        kenburns: {
          '0%': { transform: 'scale(1.02) translate(0, 0)' },
          '100%': { transform: 'scale(1.16) translate(-3%, -2%)' },
        },
        marquee: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        'marquee-rev': {
          '0%': { transform: 'translateX(-50%)' },
          '100%': { transform: 'translateX(0)' },
        },
        scrollcue: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100%)' },
        },
        blink: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.25' },
        },
        progress: {
          '0%': { transform: 'scaleX(0)' },
          '100%': { transform: 'scaleX(1)' },
        },
        panelin: {
          '0%': { opacity: '0', transform: 'translateY(18px)' },
          '100%': { opacity: '1', transform: 'none' },
        },
        imgin: {
          '0%': { opacity: '0', transform: 'scale(1.06)', clipPath: 'inset(0 0 100% 0)' },
          '100%': { opacity: '1', transform: 'scale(1)', clipPath: 'inset(0 0 0 0)' },
        },
      },
      animation: {
        kenburns: 'kenburns 16s ease-in-out infinite alternate',
        marquee: 'marquee 40s linear infinite',
        'marquee-fast': 'marquee 24s linear infinite',
        'marquee-rev': 'marquee-rev 48s linear infinite',
        scrollcue: 'scrollcue 2.2s ease-in-out infinite',
        blink: 'blink 1.6s ease-in-out infinite',
        panelin: 'panelin 0.7s cubic-bezier(0.16, 1, 0.3, 1) both',
        imgin: 'imgin 0.9s cubic-bezier(0.16, 1, 0.3, 1) both',
      },
    },
  },
  plugins: [],
};
