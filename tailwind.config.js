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
      /* 7 размеров текста + display для множителя и баланса. */
      fontSize: {
        caption: ['12px', { lineHeight: '16px' }],
        'body-sm': ['13px', { lineHeight: '18px' }],
        body: ['14px', { lineHeight: '20px' }],
        title: ['16px', { lineHeight: '22px' }],
        h3: ['18px', { lineHeight: '24px' }],
        h2: ['22px', { lineHeight: '28px' }],
        h1: ['30px', { lineHeight: '36px' }],
        display: ['44px', { lineHeight: '48px' }],
      },
      borderRadius: {
        sm: '8px',
        md: '12px',
        lg: '20px',
      },
      spacing: {
        tabbar: 'var(--tabbar-h)',
      },
      colors: {
        /* Поверхности: холодный нейтральный сланец */
        base: 'rgb(var(--bg-base-rgb) / <alpha-value>)',
        surface: 'rgb(var(--bg-surface-rgb) / <alpha-value>)',
        raised: 'rgb(var(--bg-raised-rgb) / <alpha-value>)',
        overlay: 'rgb(var(--bg-overlay-rgb) / <alpha-value>)',
        /* Линии */
        line: {
          subtle: 'rgb(var(--line-subtle-rgb) / <alpha-value>)',
          strong: 'rgb(var(--line-strong-rgb) / <alpha-value>)',
        },
        /* Текст */
        'text-1': 'rgb(var(--text-1-rgb) / <alpha-value>)',
        'text-2': 'rgb(var(--text-2-rgb) / <alpha-value>)',
        'text-3': 'rgb(var(--text-3-rgb) / <alpha-value>)',
        /* Роли цвета: один цвет = один смысл */
        brand: 'rgb(var(--brand-rgb) / <alpha-value>)',
        win: 'rgb(var(--win-rgb) / <alpha-value>)',
        loss: 'rgb(var(--loss-rgb) / <alpha-value>)',
        money: 'rgb(var(--money-rgb) / <alpha-value>)',
        info: 'rgb(var(--info-rgb) / <alpha-value>)',
      },
      boxShadow: {
        e1: '0 1px 2px rgba(0,0,0,0.35), 0 1px 0 rgba(255,255,255,0.03) inset',
        e2: '0 8px 24px -12px rgba(0,0,0,0.7)',
        e3: '0 24px 64px -24px rgba(0,0,0,0.85)',
      },
      keyframes: {
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        'pop': {
          '0%': { transform: 'scale(0.94)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.2s ease both',
        shimmer: 'shimmer 1.5s linear infinite',
        pop: 'pop 0.18s cubic-bezier(0.22,1,0.36,1) both',
      },
    },
  },
  plugins: [],
}
