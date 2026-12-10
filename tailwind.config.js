/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        display: ['Manrope', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        accent: 'rgb(var(--accent-rgb) / <alpha-value>)',
        canvas: '#101210',
        panel: '#191D1A',
        panel2: '#222722',
        ink: {
          950: '#0C0E0C',
          900: '#101210',
          850: '#151916',
          800: '#191D1A',
          750: '#1C211E',
          700: '#222722',
          600: '#2A302B',
          500: '#343B35',
        },
        jade: {
          300: '#7BF0C0',
          400: '#00E58A',
          500: '#00C97A',
          600: '#009D61',
          700: '#007A4B',
        },
        gold: {
          300: '#F7DE9B',
          400: '#F2CE74',
          500: '#E5B44C',
          600: '#C69333',
        },
        orchid: {
          300: '#C4B5FD',
          400: '#A78BFA',
          500: '#8B5CF6',
          600: '#7C3AED',
        },
        ruby: {
          400: '#FB7185',
          500: '#F43F5E',
        },
      },
      boxShadow: {
        card: '0 1px 0 0 rgba(255,255,255,0.04) inset, 0 18px 40px -24px rgba(0,0,0,0.9)',
        glow: '0 0 0 1px rgba(52,211,153,0.25), 0 8px 32px -8px rgba(16,185,129,0.45)',
        goldglow: '0 0 0 1px rgba(242,206,116,0.25), 0 8px 32px -8px rgba(229,180,76,0.4)',
        inset: 'inset 0 1px 0 0 rgba(255,255,255,0.05)',
      },
      backgroundImage: {
        'jade-grad': 'linear-gradient(135deg, #00E58A 0%, #009D61 100%)',
        'gold-grad': 'linear-gradient(135deg, #F7DE9B 0%, #C69333 100%)',
        'orchid-grad': 'linear-gradient(135deg, #C4B5FD 0%, #7C3AED 100%)',
        'panel-grad': 'linear-gradient(160deg, rgba(30,42,37,0.9) 0%, rgba(11,16,14,0.9) 100%)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        float: {
          '0%,100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        pulseGlow: {
          '0%,100%': { opacity: '0.45' },
          '50%': { opacity: '1' },
        },
        spinSlow: {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' },
        },
        pop: {
          '0%': { transform: 'scale(0.8)', opacity: '0' },
          '60%': { transform: 'scale(1.08)', opacity: '1' },
          '100%': { transform: 'scale(1)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.5s cubic-bezier(0.22,1,0.36,1) both',
        shimmer: 'shimmer 2.4s linear infinite',
        float: 'float 5s ease-in-out infinite',
        pulseGlow: 'pulseGlow 3s ease-in-out infinite',
        'spin-slow': 'spinSlow 22s linear infinite',
        pop: 'pop 0.35s cubic-bezier(0.22,1,0.36,1) both',
      },
    },
  },
  plugins: [],
}
