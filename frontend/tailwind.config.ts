import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#FFF3EF',
          100: '#FFE2D8',
          200: '#FFC3AF',
          300: '#FF9B7A',
          400: '#FF7049',
          500: '#FF4423', // asosiy — tomato / fast-food urg'usi
          600: '#EB2F0E',
          700: '#C2240A',
          800: '#8F1B08',
          900: '#5E1205',
        },
        flame: {
          400: '#FFA62B',
          500: '#FF7A18',
          600: '#E85D04',
        },
        amber: {
          400: '#FFD166',
          500: '#FFC43D',
          600: '#F0A500',
        },
        ink: {
          50: '#F7F5F6',
          300: '#A79FA3',
          500: '#5C5156',
          700: '#2E2227',
          900: '#140A0E',
        },
      },
      fontFamily: {
        sans: ['var(--font-app)', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      borderRadius: {
        '4xl': '2rem',
        '5xl': '2.75rem',
      },
      boxShadow: {
        glass: '0 8px 32px -8px rgba(20, 10, 14, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.45)',
        'glass-dark': '0 8px 32px -8px rgba(0, 0, 0, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.08)',
        lift: '0 18px 40px -16px rgba(255, 68, 35, 0.45)',
        sheet: '0 -16px 48px -12px rgba(20, 10, 14, 0.28)',
      },
      backdropBlur: {
        xs: '2px',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'sheet-up': {
          '0%': { transform: 'translateY(100%)' },
          '100%': { transform: 'translateY(0)' },
        },
        pop: {
          '0%': { transform: 'scale(0.86)', opacity: '0' },
          '60%': { transform: 'scale(1.04)', opacity: '1' },
          '100%': { transform: 'scale(1)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0) rotate(0deg)' },
          '50%': { transform: 'translateY(-8px) rotate(2deg)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        'story-progress': {
          '0%': { transform: 'scaleX(0)' },
          '100%': { transform: 'scaleX(1)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.45s cubic-bezier(0.22, 1, 0.36, 1) both',
        'fade-in': 'fade-in 0.3s ease-out both',
        'sheet-up': 'sheet-up 0.38s cubic-bezier(0.22, 1, 0.36, 1) both',
        pop: 'pop 0.35s cubic-bezier(0.22, 1, 0.36, 1) both',
        float: 'float 5s ease-in-out infinite',
        shimmer: 'shimmer 1.6s linear infinite',
      },
    },
  },
  plugins: [],
};

export default config;
