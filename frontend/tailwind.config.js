/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        paris: {
          navy: '#102A43',
          dark: '#071827',
          midnight: '#0B2239',
          slate: '#243B53',
          gold: '#D4AF37',
          'gold-light': '#E6C866',
          'gold-dark': '#B39022',
          amber: '#F59E0B',
          light: '#F5F7FA',
          muted: '#627D98',
        },
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        ui: ['Poppins', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        luxury: '0 20px 50px -15px rgba(7, 24, 39, 0.16)',
        card: '0 8px 30px -12px rgba(16, 42, 67, 0.12)',
        gold: '0 10px 30px -10px rgba(212, 175, 55, 0.35)',
      },
    },
  },
  plugins: [],
};
