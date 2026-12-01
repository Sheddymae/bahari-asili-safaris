import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Bahari Asili Safaris',
    short_name: 'Bahari Asili',
    description: 'Kenya safaris, coastal excursions and transfers from Watamu.',
    start_url: '/',
    display: 'standalone',
    // Mirrors --background and --foreground in app/tokens.css. A manifest is
    // JSON, so it cannot reference the CSS variables.
    background_color: '#FFFFFF',
    theme_color: '#111111',
    icons: [
      { src: '/images/logo/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/images/logo/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
}
