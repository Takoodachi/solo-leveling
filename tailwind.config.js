/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  // hover: styles only on devices that hover; on a phone a tapped row kept its hover colour
  future: { hoverOnlyWhenSupported: true },
  content: [
    './index.html',
    './src/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      // Tailwind's own sizes, except while the workout screen is up: it has its own (index.css, data-workout)
      fontSize: {
        sm: ['var(--text-sm, 0.875rem)', '1.25rem'],
        base: ['1rem', 'var(--leading-base, 1.5rem)'],
        lg: ['var(--text-lg, 1.125rem)', 'var(--leading-lg, 1.75rem)'],
        xl: ['1.25rem', 'var(--leading-lg, 1.75rem)'],
        '2xl': ['var(--text-2xl, 1.5rem)', 'var(--leading-2xl, 2rem)'],
        '4xl': ['var(--text-4xl, 2.25rem)', 'var(--leading-4xl, 2.5rem)'],
      },
      fontFamily: {
        sans: ['"Inter Variable"', 'system-ui', '-apple-system', 'sans-serif'],
        heading: ['"Outfit Variable"', '"Inter Variable"', 'system-ui', 'sans-serif'],
      },
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        // Macro colours (protein is primary); set per theme.
        carbs: 'hsl(var(--carbs))',
        fat: 'hsl(var(--fat))',
      },
      // Tailwind's own corners times --round (1, or less with Settings → Theme → Corners); pills stay pills
      borderRadius: {
        DEFAULT: 'calc(0.25rem * var(--round))',
        sm: 'calc((var(--radius) - 10px) * var(--round))',
        md: 'calc((var(--radius) - 6px) * var(--round))',
        lg: 'calc(var(--radius) * var(--round))',
        xl: 'calc(0.75rem * var(--round))',
        '2xl': 'calc(1rem * var(--round))',
        '3xl': 'calc(1.5rem * var(--round))',
      },
      keyframes: {
        // Something just ticked off: it lands a touch too big, then settles
        pop: { '0%': { transform: 'scale(0.6)' }, '60%': { transform: 'scale(1.12)' }, '100%': { transform: 'scale(1)' } },
        // Opacity only: unlike tailwindcss-animate's `animate-in`, no transform, so fixed bars inside stay pinned
        'fade-in': { from: { opacity: '0' } },
        // A screen opened comes in from the right, one Back returns to from the left (hooks/useEnterAnimation).
        // `left` on a relative element, not a transform: fixed bars inside stay pinned
        'push-in': { from: { opacity: '0', left: '22%' }, to: { opacity: '1', left: '0' } },
        'pop-in': { from: { opacity: '0', left: '-22%' }, to: { opacity: '1', left: '0' } },
      },
      animation: {
        pop: 'pop 0.35s ease-out',
        'fade-in': 'fade-in 0.22s ease-out',
        'push-in': 'push-in 0.26s cubic-bezier(0.22, 1, 0.36, 1)',
        'pop-in': 'pop-in 0.26s cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [
    require('tailwindcss-animate'),
    // work:… = only on the workout screen, its sheets and dialogs included (index.css, data-workout)
    ({ addVariant }) => addVariant('work', ':root[data-workout] &'),
  ],
}
