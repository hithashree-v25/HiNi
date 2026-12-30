/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        ivory: {
          50: '#FAF7F0',
          100: '#F4EDE0',
          200: '#EAE0CE',
          300: '#DCCBB0',
        },
        navy: {
          700: '#243554',
          800: '#1A2842',
          900: '#121D33',
          950: '#0B1324',
        },
        gold: {
          50: '#FCF8EE',
          100: '#F6EBD2',
          200: '#EDD7A3',
          300: '#E1BE6F',
          400: '#D1A447',
          500: '#BA892C',
          600: '#9A6D1F',
          700: '#7B541A',
        },
        surface: {
          50: '#F8F7F4',
          100: '#F1EFEA',
          200: '#E5E1D8',
          800: '#1F2937',
          850: '#182234',
          900: '#0F172A',
          950: '#0B0F17',
        }
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
        serif: ['Cormorant Garamond', 'Georgia', 'serif'],
      },
      boxShadow: {
        soft: '0 8px 30px -12px rgba(11, 19, 36, 0.10)',
        card: '0 2px 12px -2px rgba(11, 19, 36, 0.06)',
      }
    },
  },
  plugins: [],
};
