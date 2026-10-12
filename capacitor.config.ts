import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  // The Play Store ties the app to this ID forever, so don't change it after the first release.
  appId: 'id.my.iant.piano',
  appName: 'Piano Memory Match',
  webDir: 'dist',
  backgroundColor: '#1f140a',
  android: {
    // Web audio and samples load from the bundled files; nothing needs cleartext HTTP.
    allowMixedContent: false
  },
  plugins: {
    // Draw edge-to-edge behind the status and navigation bars (light icons on
    // the dark theme); the CSS pads content with env(safe-area-inset-*).
    SystemBars: {
      style: 'DARK',
      initialViewportFitValueHint: 'cover'
    },
    SplashScreen: {
      launchAutoHide: false,
      backgroundColor: '#1f140a',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false
    }
  }
};

export default config;
