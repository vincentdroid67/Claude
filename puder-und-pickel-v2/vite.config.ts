/// <reference types="vitest/config" />
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// A phone that has the app only looks for a new icon when the address of the picture changes.
// So the address ends with a fingerprint of the picture: new picture, new address.
const icon = (file: string) => {
  const print = createHash('md5').update(readFileSync(new URL(`./public/${file}`, import.meta.url)));
  return `${file}?v=${print.digest('hex').slice(0, 8)}`;
};

/** The title page, its writing and the game: the phone fetches them side by side and not one after another. */
const sideBySide: Plugin = {
  name: 'side-by-side',
  transformIndexHtml: {
    order: 'post',
    handler(_html, { bundle }) {
      const files = Object.values(bundle ?? {});
      const game = files.filter((f) => f.type === 'chunk' && f.facadeModuleId?.endsWith('/src/play.ts'));
      const fonts = files.filter((f) => /-latin-wght-normal.*\.woff2$/.test(f.fileName));
      const link = (rel: string, file: string, more = {}) => ({ tag: 'link', attrs: { rel, crossorigin: true, href: `./${file}`, ...more }, injectTo: 'head' as const });
      return [...fonts.map((f) => link('preload', f.fileName, { as: 'font', type: 'font/woff2' })), ...game.map((f) => link('modulepreload', f.fileName))];
    },
  },
};

// base "./" keeps every path relative, so the game works in a sub-folder
// (GitHub Pages /Claude/v2/puder-und-pickel/) and as a preview page.
export default defineConfig(({ mode }) => ({
  base: './',
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
    // `build:single` packs everything into one page: there the parts must not be files
    rolldownOptions: mode === 'single' ? { output: { codeSplitting: false } } : {},
  },
  plugins: [
    mode !== 'single' && sideBySide,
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
          { src: icon('icon-192.png'), sizes: '192x192', type: 'image/png' },
          { src: icon('icon-512.png'), sizes: '512x512', type: 'image/png' },
          { src: icon('icon-maskable-512.png'), sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        navigateFallback: 'index.html',
        // a new version starts at once and does not wait until the app was closed completely
        skipWaiting: true,
        importScripts: ['fresh-icon.js'],
      },
    }),
  ],
  test: {
    environment: 'node',
    // "*.unit.ts" and not "*.test.ts": the app in the repository root runs every *.test.ts it finds,
    // and its settings stay as they are.
    include: ['tests/**/*.unit.ts'],
  },
}));
