const plugin = require('tailwindcss/plugin')

/** @type {import('tailwindcss').Config} */
const token = (name) => `rgb(var(--c-${name}) / <alpha-value>)`

module.exports = {
  content: ['./src/renderer/index.html', './src/renderer/src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg: token('bg'),
        panel: token('panel'),
        raised: token('raised'),
        line: token('line'),
        fg: token('fg'),
        muted: token('muted'),
        faint: token('faint'),
        accent: token('accent'),
        warn: token('warn'),
        danger: token('danger'),
        ok: token('ok'),
        loop: token('loop'),
        end: token('end')
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace']
      },
      fontSize: {
        '2xs': ['0.6875rem', { lineHeight: '1rem' }]
      },
      boxShadow: {
        pop: '0 0 0 1px rgb(var(--c-line) / 0.9), 0 12px 32px -12px rgb(0 0 0 / 0.7)'
      }
    }
  },
  plugins: [
    plugin(({ addVariant }) => {
      // Phones: one pane at a time. Keep in step with COMPACT_QUERY in src/renderer/src/hooks/useCompact.ts.
      addVariant('compact', ['@media (max-width: 767px)', '@media (max-height: 499px) and (pointer: coarse)'])
      // No hover to reveal things with (phones and tablets).
      addVariant('touch', '@media (hover: none)')
    })
  ]
}
