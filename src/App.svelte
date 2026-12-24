<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { currentScreen, game } from './lib/stores/gameStore';
  import { settings } from './lib/stores/settingsStore';
  import { effectiveReducedMotion } from './lib/stores/prefsStore';
  import { applyVolume } from './lib/stores/audioStore';
  import { ensureAudio } from './lib/audio/engine';
  import type { Screen } from './lib/types';

  import MainMenu from './screens/MainMenu.svelte';
  import InstrumentSelect from './screens/InstrumentSelect.svelte';
  import DifficultySelect from './screens/DifficultySelect.svelte';
  import Game from './screens/Game.svelte';
  import WinScreen from './screens/WinScreen.svelte';
  import Settings from './screens/Settings.svelte';
  import HighScores from './screens/HighScores.svelte';
  import HowToPlay from './screens/HowToPlay.svelte';
  import FreePlay from './screens/FreePlay.svelte';

  onMount(() => {
    applyVolume($settings.volume, $settings.muted);
    currentScreen.set('main-menu');
  });

  $: if (typeof document !== 'undefined') {
    document.documentElement.dataset.reducedMotion = String($effectiveReducedMotion);
    document.documentElement.dataset.theme = $settings.theme;
  }

  let main: HTMLElement;
  $: void open($currentScreen);

  async function open(_screen: Screen) {
    await tick();
    // Screen readers and the Tab key carry on from the new screen, not from the button that is gone.
    main?.focus({ preventScroll: true });
    // A new screen would otherwise open scrolled as far as the last one was.
    window.scrollTo(0, 0);
  }

  // The second half of a double tap must not hit whatever has just appeared under the finger.
  const SETTLE_MS = 400;
  let settling = false;
  let settleTimer: ReturnType<typeof setTimeout> | undefined;
  $: paused = $game?.phase === 'paused';
  $: settle($currentScreen, paused);

  function settle(_screen: Screen, _paused: boolean) {
    settling = true;
    clearTimeout(settleTimer);
    settleTimer = setTimeout(() => (settling = false), SETTLE_MS);
  }
</script>

<!-- Sound may only start from a tap. Doing it on any tap has it running before the first card. -->
<svelte:window on:pointerup={() => void ensureAudio()} />

<main class:settling tabindex="-1" bind:this={main}>
  {#if $currentScreen === 'main-menu'}
    <MainMenu />
  {:else if $currentScreen === 'instrument-select'}
    <InstrumentSelect />
  {:else if $currentScreen === 'difficulty-select'}
    <DifficultySelect />
  {:else if $currentScreen === 'game'}
    <Game />
  {:else if $currentScreen === 'win'}
    <WinScreen />
  {:else if $currentScreen === 'settings'}
    <Settings />
  {:else if $currentScreen === 'high-scores'}
    <HighScores />
  {:else if $currentScreen === 'how-to-play'}
    <HowToPlay />
  {:else if $currentScreen === 'free-play'}
    <FreePlay />
  {/if}
</main>

<style>
  main {
    width: 100%;
    flex: 1;
    display: flex;
    flex-direction: column;
    outline: none;
  }
  .settling, .settling :global(*) { pointer-events: none !important; }
</style>
