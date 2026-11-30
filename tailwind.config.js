/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: '#0B1624', soft: '#13233A', line: '#1F3350' },
        paper: { DEFAULT: '#F5F6F2', card: '#FFFFFF' },
        gain: { DEFAULT: '#0A7F58', bright: '#34D399' },
        spend: { DEFAULT: '#C8412B', bright: '#FF8A75' },
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        body: ['"Instrument Sans"', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        stamp: {
          '0%': { opacity: '0', transform: 'translateY(-8px) scale(1.03)' },
          '100%': { opacity: '1', transform: 'none' },
        },
      },
      animation: { stamp: 'stamp 420ms cubic-bezier(.2,.8,.2,1) both' },
    },
  },
  plugins: [],
};
