import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Bab-ul-Fatah - Islamic Books',
    short_name: 'Bab-ul-Fatah',
    description: "Pakistan's Largest Online Islamic Store",
    start_url: '/',
    display: 'standalone',
    orientation: 'portrait',
    theme_color: '#1D333B',
    background_color: '#ffffff',
    icons: [
      {
        src: '/logo.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/logo.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/logo.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
