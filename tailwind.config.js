/** @type {import('tailwindcss').Config} */
const token = (name) => `rgb(var(--c-${name}) / <alpha-value>)`;

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      // Themed through CSS variables (src/index.css) so dark mode is one class on <html>.
      colors: {
        canvas: token('canvas'), surface: token('surface'), surfaceAlt: token('surfaceAlt'),
        line: token('line'), ink: token('ink'), muted: token('muted'), accent: token('accent'),
        mark: token('mark'),
      },
      fontFamily: { sans: ['Inter', 'system-ui', 'Segoe UI', 'Arial', 'sans-serif'] },
      boxShadow: { float: '0 4px 18px rgba(12,20,32,.22)' },
    },
  },
  plugins: [],
};
