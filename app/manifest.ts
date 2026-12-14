import type { MetadataRoute } from 'next'

// Mobile "Add to Home Screen" app icon + Android launch (splash) screen.
// Uses the square LCA logo; the desktop tab favicon (app/icon.png) stays round.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Learn Computer Academy',
    short_name: 'LCA Docs',
    start_url: '/',
    display: 'standalone',
    background_color: '#ea580b',
    theme_color: '#ea580b',
    icons: [
      { src: '/app-icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/app-icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/app-icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
