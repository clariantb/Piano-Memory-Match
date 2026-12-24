<script lang="ts">
  import { onMount } from 'svelte';
  import { get } from 'svelte/store';
  import Button from '../components/Button.svelte';
  import { continueGame, currentScreen, newGame, savedGame } from '../lib/stores/gameStore';
  import { selectInstrument } from '../lib/stores/audioStore';
  import { getInstrumentMeta } from '../lib/audio/instruments';
  import { getDifficulty } from '../lib/game/scoring';
  import { loadSetup } from '../lib/storage';
  import type { Setup } from '../lib/types';

  const lastSetup = loadSetup();

  onMount(() => {
    // The top button goes straight into a game, so have its instrument ready.
    const next = get(savedGame) ?? lastSetup;
    if (next) void selectInstrument(next.instrument);
  });

  function describe({ instrument, difficulty }: Setup): string {
    return `${getInstrumentMeta(instrument).name} · ${getDifficulty(difficulty).label}`;
  }

  function play({ instrument, difficulty }: Setup) {
    newGame(instrument, difficulty);
    currentScreen.set('game');
  }
</script>

<section class="screen menu">
  <header>
    <div class="eyebrow">Curtain Up</div>
    <h1>Piano Memory<br /><em>Match</em></h1>
    <p class="subtitle">
      A music memory game — match pairs of notes by sight or by ear, across ten instruments.
    </p>
    <div class="flourish">𝄞</div>
  </header>

  <nav class="actions">
    {#if $savedGame}
      <Button variant="primary" fullWidth on:click={continueGame}>
        <span class="two-lines">
          Continue Game
          <small>
            {describe($savedGame)} · {$savedGame.state.matchedPairs} of {$savedGame.state.totalPairs} matched
          </small>
        </span>
      </Button>
    {:else if lastSetup}
      <Button variant="primary" fullWidth on:click={() => play(lastSetup)}>
        <span class="two-lines">Play<small>{describe(lastSetup)}</small></span>
      </Button>
    {/if}
    <Button
      variant={$savedGame || lastSetup ? 'secondary' : 'primary'}
      fullWidth
      on:click={() => currentScreen.set('instrument-select')}
    >
      {$savedGame ? 'New Game' : lastSetup ? 'Change Instrument or Level' : 'Play'}
    </Button>
    <Button variant="secondary" fullWidth on:click={() => currentScreen.set('free-play')}>
      Free Play
    </Button>
    <Button variant="secondary" fullWidth on:click={() => currentScreen.set('high-scores')}>
      High Scores
    </Button>
    <Button variant="secondary" fullWidth on:click={() => currentScreen.set('settings')}>
      Settings
    </Button>
    <Button variant="ghost" fullWidth on:click={() => currentScreen.set('how-to-play')}>
      How to Play
    </Button>
  </nav>
</section>

<style>
  .menu {
    max-width: 420px;
    margin: 0 auto;
    padding: 56px 24px 80px;
    display: flex;
    flex-direction: column;
    gap: 48px;
    align-items: stretch;
    text-align: center;
    flex: 1;
    justify-content: center;
    width: 100%;
  }

  header {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14px;
  }

  .eyebrow {
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 4px;
    color: var(--gold);
    margin-bottom: 8px;
  }

  h1 {
    font-size: clamp(40px, 9vw, 56px);
    line-height: 1.05;
    color: var(--ivory);
    letter-spacing: -0.5px;
  }
  h1 em {
    color: var(--gold-bright);
    font-style: italic;
    font-weight: 400;
  }

  .subtitle {
    font-family: var(--font-serif);
    font-style: italic;
    font-size: 17px;
    color: var(--ivory-dim);
    max-width: 32ch;
    margin: 0;
  }

  .flourish {
    font-size: 36px;
    color: var(--gold);
    margin-top: 8px;
  }

  .actions {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .two-lines {
    display: flex;
    flex-direction: column;
    line-height: 1.35;
  }
  .two-lines small {
    font-size: 12px;
    font-weight: 500;
    letter-spacing: 0;
  }

  /* Phones and laptops: less air around the title, so the whole menu shows without scrolling. */
  @media (max-width: 480px), (max-height: 860px) {
    .menu { padding: 24px 24px 32px; gap: min(48px, 5vh); }
  }
  @media (max-height: 740px) {
    .flourish { display: none; }
  }

  /* Phones in landscape: title on the left, buttons on the right. */
  @media (orientation: landscape) and (max-height: 560px) {
    .menu {
      max-width: 760px;
      flex-direction: row;
      align-items: center;
      gap: 40px;
      padding: 16px 24px;
    }
    header { flex: 1; gap: 8px; }
    .eyebrow { margin-bottom: 0; }
    h1 { font-size: 40px; }
    .subtitle { font-size: 15px; }
    .actions { flex: 0 0 260px; gap: 8px; }
  }
</style>
