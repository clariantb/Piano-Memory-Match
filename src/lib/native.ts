import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { SplashScreen } from '@capacitor/splash-screen';
import { get } from 'svelte/store';
import { currentScreen, game, pauseGame, resumeGame, endGame } from './stores/gameStore';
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
    const phase = get(game)?.phase;
    if (phase === 'paused') resumeGame();
    else pauseGame();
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

export function initPlatform(): void {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseIfPlaying();
  });

  if (!isNative) return;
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
