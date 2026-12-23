import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      // Ab gaane aur photos Cloudinary par hain, isliye yahan sirf app ka icon rakha hai
      includeAssets: ['app-icon.jfif'],
      manifest: {
        name: 'My Spotify',
        short_name: 'My Spotify',
        description: 'Offline & Online Music Player',
        theme_color: '#000000',
        background_color: '#000000',
        display: 'standalone',
        start_url: '/',
        icons: [
          {
            src: '/app-icon.jfif',
            sizes: '192x192',
            type: 'image/jpeg',
            purpose: 'any maskable'
          },
          {
            src: '/app-icon.jfif',
            sizes: '512x512',
            type: 'image/jpeg',
            purpose: 'any maskable'
          }
        ]
      },
      workbox: {
        maximumFileSizeToCacheInBytes: 50 * 1024 * 1024,
        globPatterns: ['**/*.{js,css,html,ico,png,jpg,jfif,svg}'],
        // Cloudinary ke gaano aur photos ko offline support dene ka rule
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.hostname.includes('cloudinary.com'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'cloudinary-media-cache',
              rangeRequests: true,
              expiration: {
                maxEntries: 100,
                maxAgeSeconds: 60 * 60 * 24 * 30 // 30 din tak save rahega
              }
            }
          }
        ]
      }
    })
  ]
});
