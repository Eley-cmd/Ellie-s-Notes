import { MetadataRoute } from 'next'

// This tells the browser how to install the app as a PWA
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Ellie's Personal Notes",
    short_name: 'EllieNotes',
    description: 'A private, minimal space for Ellie to write her thoughts.',
    start_url: '/',
    display: 'standalone',
    background_color: '#fff1f2',
    theme_color: '#f472b6',
    icons: [
      {
        src: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  }
}