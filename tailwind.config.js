/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        mint: { 50: '#effcf6', 100: '#d9f7ea', 200: '#b3eed5', 300: '#7fdfba', 400: '#4cc99c', 500: '#26ae82', 600: '#188c6a', 700: '#166f57', 800: '#155846', 900: '#13493b' },
        teal: { 50: '#effefb', 100: '#c8fff4', 200: '#92fee9', 300: '#53f5dc', 400: '#20e0c8', 500: '#07c4b0', 600: '#029e91', 700: '#077e75', 800: '#0b645e', 900: '#0e524e' },
        sky: { 50: '#f0f9ff', 100: '#e0f2fe', 200: '#bae6fd', 300: '#7dd3fc', 400: '#38bdf8', 500: '#0ea5e9' },
        cream: { 50: '#fffdf8', 100: '#fdf8ec', 200: '#f9eed3', 300: '#f3dfae' },
        ink: { 900: '#0f2a2a', 700: '#2c4a4a', 500: '#5b7676' },
      },
      fontFamily: {
        sans: ['"Nunito"', '"Noto Sans Kannada"', '"Noto Sans Devanagari"', 'system-ui', 'sans-serif'],
        display: ['"Baloo 2"', '"Nunito"', '"Noto Sans Kannada"', '"Noto Sans Devanagari"', 'sans-serif'],
      },
      borderRadius: { '4xl': '2rem' },
      boxShadow: {
        soft: '0 10px 30px -12px rgba(15, 82, 78, 0.25)',
        glow: '0 0 0 4px rgba(32, 224, 200, 0.25)',
      },
      keyframes: {
        floaty: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-6px)' } },
        pop: { '0%': { transform: 'scale(.9)', opacity: 0 }, '100%': { transform: 'scale(1)', opacity: 1 } },
        splashIcon: { '0%': { transform: 'scale(.6) rotate(-8deg)', opacity: 0 }, '70%': { transform: 'scale(1.06) rotate(2deg)', opacity: 1 }, '100%': { transform: 'scale(1) rotate(0)', opacity: 1 } },
        splashUp: { '0%': { transform: 'translateY(16px)', opacity: 0 }, '100%': { transform: 'translateY(0)', opacity: 1 } },
        splashDot: { '0%,100%': { transform: 'translateY(0)', opacity: '.5' }, '50%': { transform: 'translateY(-8px)', opacity: '1' } },
        pulseRing: { '0%': { boxShadow: '0 0 0 0 rgba(220,38,38,.55)' }, '100%': { boxShadow: '0 0 0 22px rgba(220,38,38,0)' } },
      },
      animation: { floaty: 'floaty 4s ease-in-out infinite', pop: 'pop .25s ease-out', pulseRing: 'pulseRing 1.8s infinite', splashIcon: 'splashIcon .7s ease-out both', splashUp: 'splashUp .5s ease-out both', splashDot: 'splashDot .9s ease-in-out infinite' },
    },
  },
  plugins: [],
};
