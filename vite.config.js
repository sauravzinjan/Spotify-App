import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    // Yeh plugin aapke app aur MP3 gaano ko offline chalane ke liye save karega
    VitePWA({
      registerType: 'autoUpdate',
      // Public folder ki saari files (logo, images, aur songs) ko offline cache karne ke liye
      includeAssets: ['logo.jfif', 'images/*', 'songs/*'],
      manifest: {
        name: 'My Spotify',
        short_name: 'My Spotify',
        description: 'Offline & Online Music Player',
        theme_color: '#000000',
        background_color: '#000000',
        display: 'standalone',
        icons: [
          {
            src: '/logo.jfif',
            sizes: '192x192',
            type: 'image/jpeg'
          },
          {
            src: '/logo.jfif',
            sizes: '512x512',
            type: 'image/jpeg'
          }
        ]
      },
      workbox: {
        // Badi MP3 files (up to 15 MB per song) ko bhi offline save karne ki permission
        maximumFileSizeToCacheInBytes: 15 * 1024 * 1024,
        globPatterns: ['**/*.{js,css,html,ico,png,jpg,jfif,mp3,svg}']
      }
    })
  ]
});

