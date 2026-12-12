/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        display: ['Manrope', 'Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
        serif: ['Cormorant Garamond', 'Georgia', 'serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        accent: 'rgb(var(--accent-rgb) / <alpha-value>)',
        canvas: '#090A0F',
        panel: '#10121A',
        panel2: '#161924',
        ink: {
          950: '#06070B',
          900: '#090A0F',
          850: '#0E1017',
          800: '#131620',
          750: '#181B27',
          700: '#1E2231',
          600: '#2A2F42',
          500: '#394058',
        },
        jade: {
          300: '#7BF0C0',
          400: '#00E58A',
          500: '#00C97A',
          600: '#009D61',
          700: '#007A4B',
        },
        gold: {
          100: '#FEF9EC',
          200: '#FBF0D1',
          300: '#F3DBA2',
          400: '#E5BF73',
          500: '#C99B44',
          600: '#9E7324',
          700: '#6D4D16',
        },
        orchid: {
          300: '#C4B5FD',
          400: '#A78BFA',
          500: '#8B5CF6',
          600: '#7C3AED',
        },
        ruby: {
          400: '#FB7185',
          500: '#E11D48',
        },
      },
      boxShadow: {
        card: '0 1px 0 0 rgba(251,240,209,0.06) inset, 0 28px 60px -32px rgba(0,0,0,0.98)',
        glow: '0 0 0 1px rgba(var(--accent-rgb),0.28), 0 12px 34px -10px rgba(var(--accent-rgb),0.4)',
        goldglow: '0 0 0 1px rgba(229,191,115,0.34), 0 14px 36px -12px rgba(201,155,68,0.45)',
        inset: 'inset 0 1px 0 0 rgba(251,240,209,0.07)',
      },
      backgroundImage: {
        'jade-grad': 'linear-gradient(135deg, #00E58A 0%, #009D61 100%)',
        'gold-grad': 'linear-gradient(135deg, #FBF0D1 0%, #E5BF73 48%, #B5832B 100%)',
        'orchid-grad': 'linear-gradient(135deg, #C4B5FD 0%, #7C3AED 100%)',
        'panel-grad': 'linear-gradient(165deg, rgba(24,21,32,0.94) 0%, rgba(7,6,9,0.96) 100%)',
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
          '0%': { transform: 'scale(0.84)', opacity: '0' },
          '60%': { transform: 'scale(1.06)', opacity: '1' },
          '100%': { transform: 'scale(1)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.45s cubic-bezier(0.22,1,0.36,1) both',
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
