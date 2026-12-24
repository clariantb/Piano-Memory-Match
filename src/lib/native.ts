import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { SplashScreen } from '@capacitor/splash-screen';
import { get } from 'svelte/store';
import { ensureAudio } from './audio/engine';
import { restAudio } from './stores/audioStore';
import { currentScreen, game, pauseGame, togglePause, endGame } from './stores/gameStore';
import type { Screen } from './types';

export const isNative = Capacitor.isNativePlatform();

/** Where the Android back button goes from each screen. `null` leaves the app. */
const BACK_TARGET: Partial<Record<Screen, Screen | null>> = {
  'main-menu': null,
  'instrument-select': 'main-menu',
  'difficulty-select': 'instrument-select',
  settings: 'main-menu',
  'high-scores': 'main-menu',
  'how-to-play': 'main-menu',
  'free-play': 'main-menu'
};

function handleBack(): void {
  const screen = get(currentScreen);
  if (screen === 'game') {
    togglePause();
    return;
  }
  if (screen === 'win') {
    endGame();
    currentScreen.set('main-menu');
    return;
  }
  const target = BACK_TARGET[screen];
  if (target) currentScreen.set(target);
  else void App.exitApp();
}

/** Pause a running game whenever the app or tab goes to the background. */
function pauseIfPlaying(): void {
  if (get(currentScreen) !== 'game') return;
  const phase = get(game)?.phase;
  if (phase && phase !== 'paused' && phase !== 'won') pauseGame();
}

/** Back presses in a row that work before the player has to touch the page again. */
const SPARE_ENTRIES = 3;

/**
 * Makes the browser's Back button work like Android's, instead of leaving the site.
 * Past the main menu there are spare history entries for Back to use up. They are
 * added on a tap: Chrome's Back button skips entries a page adds without one.
 */
function initBrowserBack(): void {
  /** How many of them lie behind the current entry; also kept in the entry itself. */
  let spare: number = history.state ?? 0;

  const refill = () => {
    if (get(currentScreen) === 'main-menu') return;
    while (spare < SPARE_ENTRIES) history.pushState(++spare, '');
  };
  // Cards answer the touch and suppress its click.
  window.addEventListener('click', refill);
  window.addEventListener('touchend', refill);

  currentScreen.subscribe((screen) => {
    if (screen === 'main-menu' && spare > 0) history.go(-spare);
  });

  window.addEventListener('popstate', (e) => {
    const wentBack = (e.state ?? 0) < spare;
    spare = e.state ?? 0;
    if (wentBack && get(currentScreen) !== 'main-menu') handleBack();
  });
}

export function initPlatform(): void {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      pauseIfPlaying();
      restAudio();
    } else {
      void ensureAudio();
    }
  });

  if (!isNative) {
    initBrowserBack();
    return;
  }
  document.documentElement.dataset.native = 'true';
  void App.addListener('backButton', handleBack);
  void App.addListener('pause', pauseIfPlaying);
  void SplashScreen.hide();
}

export function hapticTap(): void {
  if (isNative) void Haptics.impact({ style: ImpactStyle.Light }).catch(() => undefined);
}

export function hapticMatch(): void {
  if (isNative) void Haptics.notification({ type: NotificationType.Success }).catch(() => undefined);
}

export function hapticWin(): void {
  if (isNative) void Haptics.impact({ style: ImpactStyle.Heavy }).catch(() => undefined);
}
