/** @type {import('tailwindcss').Config} */

// Tokens do design system QUÉX. Documentação: DESIGN.md.
// Cores semânticas leem variáveis CSS (src/index.css), então seguem
// automaticamente o modo escuro e o alto contraste.
const token = name => `rgb(var(--${name}) / <alpha-value>)`

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        quex: {
          navy: '#0D1273',
          indigo: '#5A5FBF',
          orange: '#F29E38',
          coral: '#F2541B',
        },
        // Escala de marca derivada do azul-marinho incumbente.
        // 50–200 e 600 leem variáveis CSS para se adaptarem ao modo escuro.
        navy: {
          50: token('navy-50'),
          100: token('navy-100'),
          200: token('navy-200'),
          300: '#9DA1D6',
          400: '#7176C3',
          500: '#5A5FBF',
          600: token('navy-600'),
          700: '#232888',
          800: '#0D1273',
          900: '#090C52',
        },
        // Coral da marca. 500 é decorativo; 700 é o tom de ação (contraste AA com branco).
        coral: {
          50: '#FFF4EF',
          100: '#FFE4D7',
          200: '#FFC6AD',
          500: '#F2541B',
          600: '#DC4812',
          700: '#BF3C0C',
          800: '#9C310A',
        },
        // Neutros levemente azulados. A partir do 400 todo cinza passa 4,5:1 sobre branco.
        gray: {
          50: '#F7F7FA',
          100: '#EFF0F5',
          200: '#E2E4EC',
          300: '#C8CBD8',
          400: '#6B7085',
          500: '#585D72',
          600: '#454A5F',
          700: '#33374B',
          800: '#22253A',
          900: '#141629',
        },
        canvas: token('canvas'),
        surface: token('surface'),
        'surface-muted': token('surface-muted'),
        ink: token('ink'),
        'ink-muted': token('ink-muted'),
        'ink-subtle': token('ink-subtle'),
        line: token('line'),
        'line-strong': token('line-strong'),
        brand: token('brand'),
        accent: token('accent'),
        'accent-hover': token('accent-hover'),
        success: token('success'),
        'success-soft': token('success-soft'),
        danger: token('danger'),
        'danger-soft': token('danger-soft'),
        warning: token('warning'),
        'warning-soft': token('warning-soft'),
      },
      fontFamily: {
        heading: ['"Playfair Display"', 'Georgia', 'serif'],
        body: ['Inter', 'system-ui', '-apple-system', '"Segoe UI"', 'sans-serif'],
      },
      boxShadow: {
        // Sombras com deslocamento e desfoque suaves, tingidas de azul-marinho.
        sm: '0 1px 2px rgb(13 18 115 / 0.06)',
        DEFAULT: '0 1px 3px rgb(13 18 115 / 0.08), 0 1px 2px rgb(13 18 115 / 0.04)',
        md: '0 4px 12px -2px rgb(13 18 115 / 0.08), 0 2px 4px -1px rgb(13 18 115 / 0.04)',
        lg: '0 12px 28px -8px rgb(13 18 115 / 0.14), 0 4px 8px -4px rgb(13 18 115 / 0.06)',
        xl: '0 20px 40px -12px rgb(13 18 115 / 0.18), 0 6px 12px -6px rgb(13 18 115 / 0.08)',
        '2xl': '0 28px 56px -16px rgb(13 18 115 / 0.24)',
      },
      transitionTimingFunction: {
        out: 'cubic-bezier(0.23, 1, 0.32, 1)',
        'in-out': 'cubic-bezier(0.77, 0, 0.175, 1)',
        drawer: 'cubic-bezier(0.32, 0.72, 0, 1)',
      },
      transitionDuration: {
        press: '140ms',
        fast: '180ms',
        base: '220ms',
        panel: '280ms',
      },
      maxWidth: {
        prose: '68ch',
      },
    },
  },
  plugins: [],
}
