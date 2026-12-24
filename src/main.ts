import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import '@fontsource/cormorant-garamond/latin-400.css';
import '@fontsource/cormorant-garamond/latin-400-italic.css';
import '@fontsource/cormorant-garamond/latin-600.css';
import '@fontsource/cormorant-garamond/latin-700.css';
import './app.css';
import App from './App.svelte';
import { inject } from '@vercel/analytics';
import { initPlatform, isNative } from './lib/native';
import { currentScreen } from './lib/stores/gameStore';

const target = document.getElementById('app');
if (!target) throw new Error('Missing #app root element');

new App({ target });
initPlatform();

if (!isNative) {
  // Vercel Analytics only exists on the hosted site; the Android app collects no data.
  inject();

  // The service worker makes the website installable and playable offline.
  // The Android app already bundles every file, so it doesn't need one.
  if (import.meta.env.PROD) {
    void import('virtual:pwa-register').then(({ registerSW }) =>
      registerSW({
        immediate: true,
        // A new version needs a reload. Wait for the main menu, or it would wipe a game.
        onNeedReload: () =>
          currentScreen.subscribe((screen) => {
            if (screen === 'main-menu') location.reload();
          })
      })
    );
  }
}
