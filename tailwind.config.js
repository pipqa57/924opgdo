/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Onest', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        display: ['Tektur', 'Onest', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        accent: 'rgb(var(--accent-rgb) / <alpha-value>)',
        canvas: '#13151F',
        panel: '#1B1E2B',
        panel2: '#232738',
        bone: '#F5F7FC',
        fox: {
          300: '#FFC65C',
          400: '#FFA200',
          500: '#FF8400',
          600: '#DF6400',
        },
        ink: {
          950: '#0E1018',
          900: '#13151F',
          850: '#171A26',
          800: '#1B1E2B',
          750: '#232738',
          700: '#2B3045',
          600: '#39405B',
          500: '#535C80',
        },
        jade: {
          300: '#4ADEA4',
          400: '#10D981',
          500: '#0CB86D',
          600: '#079155',
          700: '#046A3E',
        },
        gold: {
          100: '#FFF7DF',
          200: '#FFE49E',
          300: '#FFC65C',
          400: '#FFA200',
          500: '#E57200',
          600: '#B85400',
          700: '#7D3700',
        },
        orchid: {
          300: '#C7B8FF',
          400: '#9F88FF',
          500: '#7D61F2',
          600: '#6242D6',
        },
        ruby: {
          400: '#FF5C75',
          500: '#EF4444',
        },
      },
      boxShadow: {
        card: '0 14px 32px -16px rgba(0, 0, 0, 0.72), inset 0 1px 0 0 rgba(255, 255, 255, 0.06)',
        glow: '0 0 24px -6px rgba(var(--accent-rgb), 0.48), 0 0 0 1px rgba(var(--accent-rgb), 0.45)',
        goldglow: '0 0 26px -6px rgba(255, 162, 0, 0.4), 0 0 0 1px rgba(255, 162, 0, 0.4)',
        inset: 'inset 0 1px 0 0 rgba(255, 255, 255, 0.07)',
      },
      backgroundImage: {
        'jade-grad': 'linear-gradient(135deg, #10D981 0%, #079155 100%)',
        'fox-grad': 'linear-gradient(135deg, #FFB830 0%, #FF7700 100%)',
        'gold-grad': 'linear-gradient(135deg, #FFB830 0%, #E57200 100%)',
        'orchid-grad': 'linear-gradient(135deg, #C7B8FF 0%, #6242D6 100%)',
        'panel-grad': 'linear-gradient(180deg, rgba(31, 35, 50, 0.96) 0%, rgba(23, 26, 38, 0.98) 100%)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        float: {
          '0%,100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-5px)' },
        },
        pulseGlow: {
          '0%,100%': { opacity: '0.6' },
          '50%': { opacity: '1' },
        },
        spinSlow: {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' },
        },
        pop: {
          '0%': { transform: 'scale(0.92)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        marquee: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.32s cubic-bezier(0.22,1,0.36,1) both',
        shimmer: 'shimmer 2.4s linear infinite',
        float: 'float 4.2s ease-in-out infinite',
        pulseGlow: 'pulseGlow 2.8s ease-in-out infinite',
        'spin-slow': 'spinSlow 22s linear infinite',
        pop: 'pop 0.24s cubic-bezier(0.22,1,0.36,1) both',
        marquee: 'marquee 38s linear infinite',
      },
    },
  },
  plugins: [],
}
