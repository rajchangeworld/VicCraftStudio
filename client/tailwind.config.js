/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#080808', // primary black
        slab: '#111111', // secondary black
        card: '#181818',
        line: '#292929',
        mute: '#B5B5B5',
        brand: { DEFAULT: '#006994', light: '#087FAF' },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Manrope', 'Inter', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        // Brief: hero 64–80 desktop / 38–48 mobile; sections 42–52 / 30–36; titles 24–30 / 21–24; body 17–19 / 16–18
        hero: ['clamp(2.5rem, 1.6rem + 4.2vw, 5rem)', { lineHeight: '1.04', letterSpacing: '-0.03em' }],
        h2: ['clamp(1.95rem, 1.45rem + 2.1vw, 3.25rem)', { lineHeight: '1.1', letterSpacing: '-0.025em' }],
        h3: ['clamp(1.35rem, 1.2rem + 0.6vw, 1.875rem)', { lineHeight: '1.2', letterSpacing: '-0.015em' }],
        sub: ['clamp(1.2rem, 1.1rem + 0.35vw, 1.5rem)', { lineHeight: '1.4' }],
        body: ['clamp(1rem, 0.96rem + 0.2vw, 1.1875rem)', { lineHeight: '1.7' }],
      },
      maxWidth: { site: '1440px' },
      transitionTimingFunction: { lux: 'cubic-bezier(.22,.7,.12,1)' },
    },
  },
  plugins: [],
};
