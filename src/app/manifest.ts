import type { MetadataRoute } from 'next';

/**
 * Web App Manifest, served at /manifest.webmanifest and linked automatically by Next.js.
 * The "any" icons are the squircle as drawn; the "maskable" ones are full-bleed with the emblem inside the
 * safe zone. They are separate files on purpose: one file flagged "any maskable" gets cropped on Android
 * or shows with a visible plate on other launchers.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'ReflectHQ Diary & Work Journal',
    short_name: 'ReflectHQ',
    description: 'A private diary and an official work log in one place, with summaries for any date range.',
    start_url: '/dashboard',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#0a0f0d',
    theme_color: '#10b981',
    lang: 'en',
    categories: ['productivity', 'lifestyle'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
    ],
    shortcuts: [
      { name: 'Write a log', short_name: 'Write', url: '/journal/new', description: 'Start a new entry' },
      { name: 'AI Insights', short_name: 'Insights', url: '/insights', description: 'Summarize a date range' },
    ],
  };
}
