/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f0f7f2',
          100: '#dbeee1',
          200: '#b9dcc6',
          300: '#8ac2a2',
          400: '#56a07a',
          500: '#36825d',
          600: '#256848',
          700: '#1d533a',
          800: '#194330',
          900: '#123628',
          950: '#081f17',
        },
        gold: {
          50: '#fdf9eb',
          100: '#faf0c7',
          200: '#f4de8c',
          300: '#eec851',
          400: '#e7b32c',
          500: '#d79a1b',
          600: '#ba7814',
          700: '#945714',
          800: '#7b4618',
          900: '#693a19',
        },
        cream: '#f6f4ee',
        ink: '#14201b',
      },
      fontFamily: {
        sans: ['Inter', 'Segoe UI', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Georgia', 'Cambria', 'serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(16,32,25,0.05), 0 8px 24px -12px rgba(16,32,25,0.18)',
        pop: '0 24px 60px -20px rgba(8,31,23,0.35)',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0', transform: 'translateY(6px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'scale-in': {
          from: { opacity: '0', transform: 'scale(0.97)' },
          to: { opacity: '1', transform: 'scale(1)' },
        },
      },
      animation: {
        'fade-in': 'fade-in .25s ease-out both',
        'scale-in': 'scale-in .18s ease-out both',
      },
    },
  },
  plugins: [],
}
