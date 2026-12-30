/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

// base "./" = relative paths, so the app works on any host path
// (e.g. GitHub Pages at /Claude/).
export default defineConfig({
  base: "./",
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["apple-touch-icon.png", "icon.svg"],
      manifest: {
        name: "Spanisch-Vokabeltrainer",
        short_name: "Vokabeln",
        description: "Spanisch-Vokabeln lernen mit verteilter Wiederholung",
        lang: "de",
        start_url: "./",
        scope: "./",
        display: "standalone",
        background_color: "#15131f",
        theme_color: "#15131f",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,woff,woff2}"],
        navigateFallback: "index.html",
        // The make-up game, the gym log and the IBV trainer are own apps with their own service workers.
        navigateFallbackDenylist: [/\/puder-und-pickel\//, /\/gym\//, /\/ibv\//],
      },
    }),
  ],
  test: {
    environment: "node",
    // The game in puder-und-pickel/ has its own tests and its own packages.
    exclude: ["**/node_modules/**", "**/dist/**", "puder-und-pickel/**"],
  },
});
