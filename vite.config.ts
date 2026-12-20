import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'prompt',
        includeAssets: ['pwa-192.png', 'pwa-512.png', 'apple-touch-icon.png', 'lifeos-logo.svg', 'lifeos-background-high-quality.webp', 'push-events.js'],
        manifest: {
          name: 'LifeOS - Live Smarter. Achieve More.',
          short_name: 'LifeOS',
          description: 'Plan your life, build habits, manage goals, and stay focused with LifeOS.',
          theme_color: '#155dfc',
          background_color: '#0b1020',
          display: 'standalone',
          scope: '/',
          start_url: '/',
          categories: ['productivity', 'lifestyle'],
          icons: [
            { src: '/pwa-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
            { src: '/pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
          ],
        },
        workbox: {
          importScripts: ['push-events.js'],
          globPatterns: ['**/*.{js,css,html,ico,png,svg,webp}'],
          globIgnores: ['**/assets/aistudio/image_7bce2911.png'],
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [/^\/api\//],
        },
      }),
    ],
    server: {
      proxy: {
        '/api': 'http://localhost:4000',
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, './frontend'),
      },
    },
  };
});
