/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// base "./" keeps every path relative, so the game works in a sub-folder
// (GitHub Pages /Claude/v2/puder-und-pickel/) and as a preview page.
export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    // Readable output: the built files are also published as a preview page.
    minify: false,
    assetsInlineLimit: 0,
  },
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Puder & Pickel 2',
        short_name: 'Puder & Pickel 2',
        description: 'Schmink-Spiel: Pickel ausdrücken, Kundinnen schminken, Aufträge erfüllen.',
        lang: 'de',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#1F4743',
        theme_color: '#1F4743',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        navigateFallback: 'index.html',
      },
    }),
  ],
  test: {
    environment: 'node',
    // "*.unit.ts" and not "*.test.ts": the app in the repository root runs every *.test.ts it finds,
    // and its settings stay as they are.
    include: ['tests/**/*.unit.ts'],
  },
});
