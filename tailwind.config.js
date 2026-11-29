/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        base: '#050807',
        surface: '#0A100E',
        'surface-2': '#0E1714',
        phosphor: '#63F58B',
        'phosphor-dim': '#2f7a48',
        terminal: '#9CFFB0',
        amber: '#FFB45C',
        alert: '#FF5454',
        text: '#D6E4DA',
        muted: '#72847A',
        grid: '#12211c',
      },
      fontFamily: {
        mono: ['IBM Plex Mono', 'JetBrains Mono', 'Space Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
      },
    },
  },
  plugins: [],
};
