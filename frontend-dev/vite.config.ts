import path from 'node:path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => {
  const rootEnvDir = path.resolve(process.cwd(), '..');
  const env = loadEnv(mode, rootEnvDir, '');
  const proxyTarget = env.VITE_DEV_PROXY_TARGET || 'http://localhost:3000';

  return {
    envDir: rootEnvDir,
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['favicon.svg'],
        manifest: {
          name: 'The Margin — Digital Editorial Platform',
          short_name: 'The Margin',
          description:
            'Independent digital magazine on software architecture, typography, and minimalism.',
          theme_color: '#111215',
          background_color: '#FBFBF9',
          display: 'standalone',
          start_url: '/',
        },
        workbox: {
          maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
          runtimeCaching: [
            {
              urlPattern: ({ url }) => url.pathname.startsWith('/api/v1/posts'),
              handler: 'NetworkFirst',
              options: {
                cacheName: 'margin-articles-cache',
                expiration: {
                  maxEntries: 60,
                  maxAgeSeconds: 7 * 24 * 60 * 60,
                },
              },
            },
            {
              urlPattern: ({ request }) => request.destination === 'image',
              handler: 'CacheFirst',
              options: {
                cacheName: 'margin-images-cache',
                expiration: {
                  maxEntries: 100,
                  maxAgeSeconds: 30 * 24 * 60 * 60,
                },
              },
            },
          ],
        },
      }),
    ],
    server: {
      host: '0.0.0.0',
      port: 5173,
      proxy: {
        '/api': {
          target: proxyTarget,
          changeOrigin: true,
        },
        '/rss.xml': {
          target: proxyTarget,
          changeOrigin: true,
        },
        '/robots.txt': {
          target: proxyTarget,
          changeOrigin: true,
        },
        '^/sitemap(-[a-z0-9-]+)?[.]xml$': {
          target: proxyTarget,
          changeOrigin: true,
        },
        '/health': {
          target: proxyTarget,
          changeOrigin: true,
        },
      },
    },
    preview: {
      host: '0.0.0.0',
      port: 4173,
    },
  };
});
