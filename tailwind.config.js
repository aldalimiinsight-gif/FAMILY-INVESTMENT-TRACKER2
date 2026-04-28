/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'Inter',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'Roboto',
          'Helvetica Neue',
          'Arial',
          'sans-serif',
        ],
        display: ['"Plus Jakarta Sans"', 'Inter', 'sans-serif'],
      },
      colors: {
        brand: {
          50: '#ecfdf5',
          100: '#d1fae5',
          200: '#a7f3d0',
          300: '#6ee7b7',
          400: '#34d399',
          500: '#10b981',
          600: '#059669',
          700: '#047857',
          800: '#065f46',
          900: '#064e3b',
        },
      },
      boxShadow: {
        soft: '0 1px 2px rgba(15,23,42,0.04), 0 8px 24px -8px rgba(15,23,42,0.10)',
        card: '0 1px 3px rgba(15,23,42,0.06), 0 16px 40px -16px rgba(15,23,42,0.18)',
      },
      backgroundImage: {
        'mesh-light':
          'radial-gradient(at 20% 0%, rgba(16,185,129,0.10) 0px, transparent 50%), radial-gradient(at 80% 0%, rgba(14,165,233,0.10) 0px, transparent 50%), radial-gradient(at 100% 100%, rgba(99,102,241,0.08) 0px, transparent 50%)',
        'mesh-dark':
          'radial-gradient(at 20% 0%, rgba(16,185,129,0.18) 0px, transparent 50%), radial-gradient(at 80% 0%, rgba(14,165,233,0.18) 0px, transparent 50%), radial-gradient(at 100% 100%, rgba(99,102,241,0.16) 0px, transparent 50%)',
      },
    },
  },
  plugins: [],
};
