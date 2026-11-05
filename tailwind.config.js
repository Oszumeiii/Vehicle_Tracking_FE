import forms from '@tailwindcss/forms'

/**
 * One neutral palette (slate) + one accent (blue-600); red / amber / emerald only for status.
 * Type scale: xs 12 · sm 13 · base 14 · lg 16 · xl 20. Radius: md 6 (controls) · lg 8 (cards).
 */
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Consolas', 'monospace'],
      },
      fontSize: {
        xs: ['12px', '16px'],
        sm: ['13px', '18px'],
        base: ['14px', '20px'],
        lg: ['16px', '24px'],
        xl: ['20px', '28px'],
      },
      borderRadius: {
        DEFAULT: '4px',
        sm: '4px',
        md: '6px',
        lg: '8px',
        xl: '8px',
        '2xl': '8px',
      },
      boxShadow: {
        sm: '0 1px 2px rgb(15 23 42 / 0.05)',
        DEFAULT: '0 1px 2px rgb(15 23 42 / 0.05)',
        md: '0 4px 12px rgb(15 23 42 / 0.08)',
        lg: '0 8px 24px rgb(15 23 42 / 0.12)',
        xl: '0 8px 24px rgb(15 23 42 / 0.12)',
        '2xl': '0 12px 32px rgb(15 23 42 / 0.16)',
      },
      transitionDuration: { DEFAULT: '120ms' },
    },
  },
  plugins: [forms],
}
