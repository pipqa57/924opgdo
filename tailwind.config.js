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
        /* акцент управляется CSS-переменной (темы в настройках) */
        accent: 'rgb(var(--accent-rgb) / <alpha-value>)',
        /* базовая палитра: глубокий графит с холодным подтоном */
        canvas: '#07080C',
        panel: '#0F1118',
        panel2: '#161925',
        ink: {
          950: '#06070B',
          900: '#090A11',
          850: '#0C0E16',
          800: '#0F1118',
          750: '#13161F',
          700: '#191C28',
          600: '#212533',
          500: '#2B3040',
          400: '#3A4052',
        },
        jade: {
          200: '#C4FFE7',
          900: '#03251A',
          300: '#7DF3C6',
          400: '#1FE39B',
          500: '#0DCB87',
          600: '#05A26D',
          700: '#047A52',
        },
        gold: {
          200: '#FBEBBE',
          300: '#F6DC9C',
          400: '#EECB7A',
          500: '#DDAE4F',
          600: '#B98A32',
        },
        orchid: {
          200: '#DDD6FE',
          300: '#C3B8FD',
          400: '#A795FB',
          500: '#8B7CF6',
          600: '#7059E0',
        },
        ruby: {
          200: '#FECDD3',
          300: '#FDA4AF',
          400: '#FB7185',
          500: '#F43F5E',
          600: '#DA2B48',
          700: '#B01F38',
          900: '#4A0D1B',
          950: '#2B0710',
        },
        sky: {
          300: '#7DD3FC',
          400: '#38BDF8',
          500: '#0EA5E9',
        },
      },
      borderRadius: {
        DEFAULT: '14px',
        xs: '8px',
        sm: '10px',
        md: '14px',
        lg: '18px',
        xl: '22px',
        '2xl': '26px',
        '3xl': '32px',
        '4xl': '40px',
      },
      boxShadow: {
        /* три уровня глубины + свечения */
        e1: '0 1px 0 0 rgba(255,255,255,0.04) inset, 0 1px 2px rgba(0,0,0,0.4)',
        e2: '0 1px 0 0 rgba(255,255,255,0.05) inset, 0 10px 24px -16px rgba(0,0,0,0.9)',
        e3: '0 1px 0 0 rgba(255,255,255,0.06) inset, 0 26px 60px -32px rgba(0,0,0,0.95)',
        feather: '0 -1px 0 0 rgba(255,255,255,0.05) inset',
        card: '0 1px 0 0 rgba(255,255,255,0.04) inset, 0 18px 40px -24px rgba(0,0,0,0.9)',
        glow: '0 0 0 1px rgba(31,227,155,0.28), 0 10px 34px -10px rgba(31,227,155,0.5)',
        goldglow: '0 0 0 1px rgba(238,203,122,0.3), 0 10px 34px -10px rgba(221,174,79,0.45)',
        violetglow: '0 0 0 1px rgba(139,124,246,0.3), 0 10px 34px -10px rgba(139,124,246,0.5)',
        inset: 'inset 0 1px 0 0 rgba(255,255,255,0.06)',
        'inner-deep': 'inset 0 2px 10px rgba(0,0,0,0.5)',
      },
      backgroundImage: {
        'jade-grad': 'linear-gradient(140deg, #7DF3C6 0%, #1FE39B 45%, #05A26D 100%)',
        'gold-grad': 'linear-gradient(140deg, #FBEBBE 0%, #EECB7A 42%, #B98A32 100%)',
        'orchid-grad': 'linear-gradient(140deg, #C3B8FD 0%, #8B7CF6 45%, #7059E0 100%)',
        'panel-grad':
          'linear-gradient(160deg, rgba(28,33,46,0.9) 0%, rgba(9,10,17,0.92) 100%)',
        'sheen':
          'linear-gradient(115deg, transparent 18%, rgba(255,255,255,0.16) 42%, transparent 66%)',
      },
      spacing: {
        gutter: 'var(--gutter)',
        tabbar: 'var(--tabbar-total)',
      },
      transitionTimingFunction: {
        premium: 'cubic-bezier(0.22, 1, 0.36, 1)',
        snap: 'cubic-bezier(0.4, 0, 0.2, 1)',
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
        sheen: {
          '0%': { transform: 'translateX(-130%)' },
          '100%': { transform: 'translateX(130%)' },
        },
        'rise-in': {
          '0%': { transform: 'translateY(18px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        'glow-breathe': {
          '0%,100%': { opacity: '0.34', transform: 'scale(1)' },
          '50%': { opacity: '0.6', transform: 'scale(1.06)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.5s cubic-bezier(0.22,1,0.36,1) both',
        shimmer: 'shimmer 2.2s linear infinite',
        float: 'float 5s ease-in-out infinite',
        pulseGlow: 'pulseGlow 3s ease-in-out infinite',
        'spin-slow': 'spinSlow 22s linear infinite',
        pop: 'pop 0.35s cubic-bezier(0.22,1,0.36,1) both',
        sheen: 'sheen 1.1s cubic-bezier(0.22,1,0.36,1)',
        'rise-in': 'rise-in 0.45s cubic-bezier(0.22,1,0.36,1) both',
        'glow-breathe': 'glow-breathe 6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
