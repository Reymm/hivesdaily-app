// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { VitePWA } from "vite-plugin-pwa";
import type { ManifestTransform } from "workbox-build";

// The client build nests its files under a client/ folder, but hosting serves
// them from the site root, so strip that prefix from the offline file list or
// every offline lookup 404s and the app never opens without a connection.
const stripClientPrefix: ManifestTransform = (entries) => ({
  manifest: entries.map((entry) => ({
    ...entry,
    url: entry.url.replace(/^\.?\/?client\//, ""),
  })),
  warnings: [],
});

export default defineConfig({
  vite: {
    // Pre-bundle router packages at startup; discovering them mid-session made Vite reload and hang the preview.
    optimizeDeps: {
      include: ["@tanstack/history", "@tanstack/router-core", "@tanstack/router-core/isServer", "@tanstack/router-core/ssr/client", "@tanstack/router-core/ssr/server", "h3-v2", "seroval"],
    },
    plugins: [VitePWA({
      strategies: "generateSW",
      filename: "sw.js",
      registerType: "autoUpdate",
      injectRegister: null,
      manifest: false,
      devOptions: { enabled: false },
      workbox: {
        globPatterns: ["**/*.{js,css,png,webp,webmanifest}"], maximumFileSizeToCacheInBytes: 3000000,
        navigateFallback: null,
        manifestTransforms: [stripClientPrefix],
        runtimeCaching: [
          {
            urlPattern: ({ request, url }) => request.mode === "navigate" && url.origin === self.location.origin && !url.pathname.startsWith("/~oauth"),
            handler: "NetworkFirst",
            options: { cacheName: "aerd-pages", networkTimeoutSeconds: 5, expiration: { maxEntries: 12 } },
          },
          {
            urlPattern: ({ url }) => url.origin === self.location.origin && /\/assets\/.*[-.][a-zA-Z0-9_-]{8,}\.(js|css|png|woff2)$/.test(url.pathname),
            handler: "CacheFirst",
            options: { cacheName: "aerd-assets", expiration: { maxEntries: 100 } },
          },
        ],
      },
    })],
  },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
