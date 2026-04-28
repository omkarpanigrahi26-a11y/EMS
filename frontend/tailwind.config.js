/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#EA580C', // Terracotta / Burnt Orange (orange-600)
          dark: '#C2410C',    // orange-700
          light: '#FFEDD5',   // orange-100
        },
        accent: {
          DEFAULT: '#D97706', // Amber-600
          light: '#FEF3C7',   // Amber-100
        },
        stone: {
          50: '#FAFAF9',
          100: '#F5F5F4',
          200: '#E7E5E4',
          800: '#292524',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        serif: ['Georgia', 'serif'],
      },
      boxShadow: {
        card: '0 4px 6px -1px rgba(120, 113, 108, 0.1), 0 2px 4px -2px rgba(120, 113, 108, 0.05)',
        'soft-warm': '0 10px 15px -3px rgba(120, 113, 108, 0.1), 0 4px 6px -4px rgba(120, 113, 108, 0.05)'
      }
    }
  },
  plugins: []
};
