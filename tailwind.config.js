/** Design tokens for DailyPlate. */
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['"IBM Plex Sans Arabic"', 'Cairo', 'system-ui', 'sans-serif'] },
      colors: {
        forest: { DEFAULT: '#176B50', dark: '#173F32', deep: '#0F5A40', sel: '#1a4033' },
        lime: '#D6F36A',
        ink: '#17241F',
        label: '#233630',
        muted: '#5A6862',
        canvas: '#F6F4EC',
        line: '#E6E2D6',
        'line-strong': '#CFCBBF',
        'line-food': '#DFDBD0',
        check: '#B7C6BC',
        stepper: '#F1EFE7',
        tile: '#F0EEE5',
        sel: '#1a4033',
        th: '#F8F7F2',
        rowline: '#ECE9DF',
        track: '#E6E4DA',
        'ok-bg': '#E1F2E8',
        'warn-bg': '#FBEFD6',
        'warn-fg': '#7A4B00',
        amber: '#B7791F',
        'amber-track': '#EDE3CE',
        'amber-soft': '#F4B860',
        'dark-muted': '#C5DDD1',
        'hero-sub': '#D3E8DD',
        danger: '#B3261E',
      },
      boxShadow: {
        card: '0 1px 3px rgba(0,0,0,.06), 0 10px 26px -16px rgba(16,40,30,.10)',
        btn: '0 8px 20px -8px rgba(23,107,80,.55)',
        sel: '0 0 0 3px rgba(23,107,80,.14)',
        toast: '0 16px 32px -12px rgba(0,0,0,.35)',
      },
      keyframes: {
        'toast-in': { from: { opacity: '0', transform: 'translateY(8px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
      },
      animation: { 'toast-in': 'toast-in .25s ease-out' },
    },
  },
  plugins: [],
}
