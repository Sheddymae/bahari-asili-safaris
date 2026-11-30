/*
  One typeface for the whole site: Inter, the closest freely licensed match to the
  neutral grotesque look of Apple's SF Pro and Tesla's sans.

  app/layout.tsx:
    import { sans } from '@/lib/fonts'
    import './globals.css'
    import './tokens.css'
    <html lang={locale} className={sans.variable}>
      <body className="font-sans bg-background text-foreground">

  Delete every other next/font import and any @font-face / Google Fonts <link> in the project.
  Arabic, Chinese and other non-Latin locales fall back to the system font stack automatically.
*/
import { Inter } from 'next/font/google';

export const sans = Inter({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-sans',
  display: 'swap',
});
