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

// Wrapper build (Capacitor): every route is prerendered to a static
// <route>/index.html in .output/public so the whole app ships as plain
// HTML/JS/CSS with no server runtime. The hosted site keeps its own
// SSR + PWA config in the Lovable project; this file exists only in
// the packaging repo. The PWA plugin is intentionally absent here: in
// the packaged app every asset is already local, and a service worker
// in the webview risks serving a stale shell.
const staticPages = ["/", "/eat", "/learn", "/meds", "/track", "/supporter"].map(
  (path) => ({ path }),
);

export default defineConfig({
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
    prerender: { enabled: true },
    pages: staticPages,
  },
});
