#!/usr/bin/env node
/**
 * Wrapper-only boot patches. Runs AFTER `bun run build`, ONLY against
 * the build output (.output/public). No app source files are touched,
 * and the hosted website build never runs this script.
 *
 * 1. Entry point check: Capacitor's native asset router serves the
 *    root index.html for every extensionless path, and cap sync
 *    refuses a webDir without one. The wrapper build prerenders every
 *    route (see vite.config.ts), so .output/public/index.html must
 *    exist; if it does not, the prerender did not run and the packaged
 *    app would white-screen. Fail loudly here instead.
 *
 * 2. Viewport patch: the app's bottom tab bar pads with
 *    env(safe-area-inset-bottom), but env() resolves to 0 in the
 *    webview unless the viewport opts into the full safe area with
 *    viewport-fit=cover — without it the home indicator overlaps the
 *    tab bar. The top needs no CSS: capacitor.config.ts sets the
 *    StatusBar plugin to overlaysWebView: false, which starts the
 *    webview below the status bar natively.
 *
 * Usage: node scripts/wrapper-boot.mjs
 */
import { cpSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const outDir = join(process.cwd(), ".output", "public");
const indexPath = join(outDir, "index.html");

if (!existsSync(indexPath)) {
  console.error(
    `wrapper-boot: ${indexPath} not found — the prerendered entry point is missing. ` +
      "Run `bun run build` with the wrapper vite.config.ts (prerender enabled) first.",
  );
  process.exit(1);
}

let html = readFileSync(indexPath, "utf8");

const VIEWPORT_AFTER =
  '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"/>';
if (html.includes("viewport-fit=cover")) {
  console.log("wrapper-boot: viewport already carries viewport-fit=cover.");
} else {
  const before = html;
  html = html.replace(
    /<meta name="viewport" content="width=device-width, initial-scale=1"\s*\/?>/,
    VIEWPORT_AFTER,
  );
  if (html === before) {
    console.error(
      "wrapper-boot: viewport meta not found in expected form — refusing to ship without the safe-area patch.",
    );
    process.exit(1);
  }
  console.log("wrapper-boot: viewport patched with viewport-fit=cover (bottom safe area).");
}

writeFileSync(indexPath, html);

const localizedAssetsSrc = join(process.cwd(), "wrapper", "localized-assets", "__l5e");
const localizedAssetsDest = join(outDir, "__l5e");
if (!existsSync(localizedAssetsSrc)) {
  console.error("wrapper-boot: localized assets not found: " + localizedAssetsSrc);
  process.exit(1);
}
cpSync(localizedAssetsSrc, localizedAssetsDest, { recursive: true });
console.log("wrapper-boot: copied wrapper/localized-assets/__l5e into build output __l5e.");
console.log("wrapper-boot: packaged root index.html verified.");
