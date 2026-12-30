/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        clover: {
          obsidian: '#090B0E',
          surface: '#11161F',
          card: '#171E2A',
          elevated: '#1F2837',
          border: '#2A3548',
          gold: '#D4AF37',
          goldLight: '#F0C75E',
          goldDark: '#9A7B1E',
          emerald: '#10B981',
          emeraldLight: '#34D399',
          emeraldDark: '#047857',
          crimson: '#DC2626',
          crimsonDark: '#991B1B',
          arcane: '#6366F1',
        },
      },
      fontFamily: {
        display: ['"Cinzel"', 'Georgia', 'serif'],
        sans: ['"Inter"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        'gold-glow': '0 0 24px rgba(212, 175, 55, 0.25)',
        'emerald-glow': '0 0 18px rgba(16, 185, 129, 0.22)',
        'crimson-glow': '0 0 18px rgba(220, 38, 38, 0.28)',
      },
    },
  },
  plugins: [],
};
