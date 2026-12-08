/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        bg: 'var(--color-bg)',
        surface: 'var(--color-surface)',
        'surface-elevated': 'var(--color-surface-elevated)',
        border: 'var(--color-border)',
        text: 'var(--color-text)',
        'text-muted': 'var(--color-text-muted)',
        accent: 'var(--color-accent)',
        'accent-ink': 'var(--color-accent-ink)',
        'accent-text': 'var(--color-accent-text)',
        violet: 'var(--color-violet)',
        'violet-text': 'var(--color-violet-text)',
        success: 'var(--color-success)',
        warning: 'var(--color-warning)',
        danger: 'var(--color-danger)',
      },
      borderRadius: {
        '2xl': 'var(--radius-card)',
        xl: 'var(--radius-control)',
      },
      boxShadow: {
        vault: 'var(--shadow-vault)',
        'glow-accent': 'var(--shadow-glow-accent)',
        'glow-violet': 'var(--shadow-glow-violet)',
        'inner-focus': 'var(--shadow-inner-focus)',
      },
    },
  },
  plugins: [],
};
