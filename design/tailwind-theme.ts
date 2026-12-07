/*
  Usage in tailwind.config.ts:

    import { designTheme } from './design/tailwind-theme'
    export default {
      content: [...],                       // keep yours
      theme: {
        ...designTheme,                     // REPLACES the default palette on purpose
        extend: {
          // keep non-colour extensions only (keyframes, animations, spacing…).
          // Remove any `colors` or `fontFamily` from here, they would re-introduce other colours.
        },
      },
      plugins: [...],                       // keep yours
    }

  Because `colors` is set at the top level, classes like bg-teal-500 or text-blue-600 no longer exist.
  Leftovers show up as missing styles during the sweep, and scripts/check-design-tokens.mjs lists them.
*/
import type { Config } from 'tailwindcss';

const c = (name: string) => `hsl(var(--${name}) / <alpha-value>)`;

export const designTheme: Partial<Config['theme']> = {
  colors: {
    transparent: 'transparent',
    current: 'currentColor',
    white: '#ffffff',
    black: '#000000', // overlays only, e.g. from-black/50 on hero photos

    // shadcn/ui names (components.json is present in the repo)
    background: c('background'),
    foreground: c('foreground'),
    card: { DEFAULT: c('card'), foreground: c('card-foreground') },
    popover: { DEFAULT: c('popover'), foreground: c('popover-foreground') },
    primary: { DEFAULT: c('primary'), hover: c('primary-hover'), foreground: c('primary-foreground') },
    secondary: { DEFAULT: c('secondary'), foreground: c('secondary-foreground') },
    muted: { DEFAULT: c('muted'), foreground: c('muted-foreground') },
    accent: { DEFAULT: c('accent'), hover: c('accent-hover'), foreground: c('accent-foreground') },
    destructive: { DEFAULT: c('destructive'), foreground: c('destructive-foreground') },
    border: c('border'),
    input: c('input'),
    ring: c('ring'),

    // readable aliases used by the new components
    ink: c('foreground'),
    line: c('border'),
    surface: c('secondary'),
  },
  fontFamily: {
    sans: ['var(--font-sans)', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
  },
  borderRadius: {
    none: '0',
    sm: '0.5rem',
    DEFAULT: '0.75rem',
    md: '0.75rem',
    lg: '1rem',
    xl: '1.25rem',
    '2xl': '1.5rem',
    '3xl': '2rem',
    full: '9999px',
  },
};
