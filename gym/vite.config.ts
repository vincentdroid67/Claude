/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

// base "./" keeps every path relative, so the app works in a sub-folder (/Claude/gym/).
export default defineConfig({
  base: "./",
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icon.svg", "apple-touch-icon.png"],
      manifest: {
        name: "Gym-Log",
        short_name: "Gym",
        description: "Training abhaken und sehen, was heute dran ist",
        lang: "de",
        start_url: "./",
        scope: "./",
        display: "standalone",
        background_color: "#000000",
        theme_color: "#000000",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: { globPatterns: ["**/*.{js,css,html,svg,png,woff2}"], navigateFallback: "index.html", importScripts: ["update.js"], globIgnores: ["update.js"] },
    }),
  ],
  // "*.unit.ts": the app in the repository root would also run every "*.test.ts" it finds.
  test: { include: ["tests/**/*.unit.ts"] },
});
