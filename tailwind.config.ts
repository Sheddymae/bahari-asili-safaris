import type { Config } from 'tailwindcss';

const orangeRamp = {
  50: '#FFF0E5',
  100: '#FFE0CC',
  200: '#FED7AA',
  300: '#FDBA74',
  400: '#F97316',
  500: '#F97316',
  600: '#EA580C',
  700: '#C2410C',
  800: '#9A3412',
  900: '#7C2D12',
};

const config: Config = {
  darkMode: ['class'],
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        poppins: ['Poppins', 'sans-serif'],
        inter: ['Inter', 'sans-serif'],
      },
      colors: {
        /* Legacy families point at the single orange ramp so existing
           presentation keeps working while the design system is adopted. */
        book: { DEFAULT: '#F97316', ...orangeRamp },
        safari: { DEFAULT: '#F97316', ...orangeRamp },
        ember: { 600: '#EA580C', 700: '#C2410C' },
        /* Teal is no longer a public accent: the old ocean ramp now resolves
           to neutral ink steps for text, surfaces and focus contexts. */
        ocean: {
          50: '#F7F9F8',
          100: '#E9EEF0',
          200: '#CBD5D9',
          300: '#94A3B8',
          400: '#52616B',
          500: '#334155',
          600: '#1F2937',
          700: '#1F2937',
          800: '#111827',
          900: '#0B1220',
        },
        sand: {
          50: '#F5F1E8',
          100: '#F5F1E8',
          200: '#EAE2D2',
          300: '#EAE2D2',
          400: '#52616B',
          500: '#52616B',
          600: '#52616B',
          700: '#1F2937',
          800: '#1F2937',
          900: '#1F2937',
        },
        ink: {
          50: '#F7F9F8',
          100: '#E9EEF0',
          200: '#CBD5D9',
          300: '#94A3B8',
          400: '#52616B',
          500: '#334155',
          600: '#1F2937',
          700: '#1F2937',
          800: '#111827',
          900: '#0B1220',
          950: '#050914',
        },
        cyan: {
          50: '#E7F1F2',
          100: '#CDE2E4',
          200: '#9CC5C9',
          300: '#66A3AA',
          400: '#2F7F88',
          500: '#0F5560',
          600: '#0C4852',
          700: '#0A3B44',
          800: '#072D34',
          900: '#051F24',
          950: '#031417',
        },
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        surface: 'hsl(var(--background))',
        line: 'hsl(var(--border))',
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        'primary-hover': 'hsl(var(--primary-hover))',
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
      },
      borderRadius: {
        lg: '16px',
        md: '12px',
        sm: '6px',
        card: '16px',
        pill: '9999px',
        '2xl': '20px',
        '3xl': '24px',
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'gradient-conic': 'conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))',
      },
      keyframes: {
        'accordion-down': {
          from: { height: '0' },
          to: { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: '0' },
        },
        'fade-up': {
          from: { opacity: '0', transform: 'translateY(20px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        'slide-in-right': {
          from: { opacity: '0', transform: 'translateX(20px)' },
          to: { opacity: '1', transform: 'translateX(0)' },
        },
        tide: {
          from: { transform: 'translateX(0)' },
          to: { transform: 'translateX(-50%)' },
        },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
        'fade-up': 'fade-up 0.6s ease-out forwards',
        'fade-in': 'fade-in 0.4s ease-out forwards',
        'slide-in-right': 'slide-in-right 0.5s ease-out forwards',
        tide: 'tide 18s linear infinite',
      },
      boxShadow: {
        card: '0 1px 2px rgb(31 41 55 / .06), 0 8px 24px -12px rgb(31 41 55 / .18)',
        'card-hover': '0 8px 32px -12px rgb(31 41 55 / .18)',
        hero: '0 20px 60px rgb(31 41 55 / .24)',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};
export default config;
