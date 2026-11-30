import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.broncdaily.app',
  appName: 'BroncDaily',
  webDir: '.output/public',
  // White shown behind/around the webview (launch flash, overscroll),
  // matching the app's background.
  backgroundColor: '#FFFFFF',
  plugins: {
    StatusBar: {
      // Packaging-layer safe-area fix (wrapper only). In the Capacitor
      // webview nothing reserves the space above the page, so the app's
      // sticky header would render UNDER the phone status bar.
      // overlaysWebView: false makes the native shell start the webview
      // below the status bar on every screen; style LIGHT selects dark
      // glyphs on the light background. Read from this config at load on
      // iOS and Android, so it survives cap sync / CI regeneration.
      overlaysWebView: false,
      style: 'LIGHT',
      backgroundColor: '#FFFFFF'
    }
  }
};

export default config;
