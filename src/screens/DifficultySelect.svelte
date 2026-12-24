<script lang="ts">
  import ActionBar from '../components/ActionBar.svelte';
  import Button from '../components/Button.svelte';
  import ScreenHeader from '../components/ScreenHeader.svelte';
  import { DIFFICULTIES } from '../lib/game/scoring';
  import { currentScreen, selectedDifficulty, selectedInstrument, newGame } from '../lib/stores/gameStore';
  import { get } from 'svelte/store';
  import type { DifficultyId } from '../lib/types';

  function pick(id: DifficultyId) {
    selectedDifficulty.set(id);
  }

  function start() {
    newGame(get(selectedInstrument), get(selectedDifficulty));
    currentScreen.set('game');
  }
</script>

<section class="screen">
  <ScreenHeader
    eyebrow="Set the Stage"
    title="Difficulty"
    back="instrument-select"
    backLabel="Back"
  >
    More pairs, more notes, more memory.
  </ScreenHeader>

  <div class="grid">
    {#each DIFFICULTIES as d}
      <button
        class="diff press"
        class:selected={$selectedDifficulty === d.id}
        on:click={() => pick(d.id)}
        aria-pressed={$selectedDifficulty === d.id}
      >
        <div class="num">{d.pairs}</div>
        <div class="label">{d.label}</div>
        <div class="grid-preview" style:--cols={d.cols} style:--rows={d.rows}>
          {#each Array(d.cols * d.rows) as _, i (i)}
            <span></span>
          {/each}
        </div>
        <div class="goal">★★★ in {d.parMoves} moves</div>
      </button>
    {/each}
  </div>

  <ActionBar>
    <Button variant="primary" on:click={start}>Begin →</Button>
  </ActionBar>
</section>

<style>
  .screen {
    max-width: 980px;
    margin: 0 auto;
    padding: 0 24px;
    width: 100%;
  }

  .grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 16px;
    margin-bottom: 36px;
  }

  .diff {
    background: rgba(42, 26, 15, 0.5);
    border: 1px solid rgba(201, 165, 92, 0.2);
    border-radius: 10px;
    padding: 24px 20px;
    color: var(--ivory);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    transition: var(--transition);
    transition-property: border-color, box-shadow, scale, transform;
  }
  @media (hover: hover) {
    .diff:hover {
      border-color: var(--gold);
      transform: translateY(-2px);
    }
  }
  .diff.selected {
    border-color: var(--gold-bright);
    box-shadow: 0 0 0 1px var(--gold-bright), 0 8px 24px rgba(201, 165, 92, 0.25);
  }

  .num {
    font-family: var(--font-serif);
    font-size: 48px;
    font-weight: 600;
    color: var(--gold-bright);
    line-height: 1;
  }
  .label {
    font-size: 16px;
    font-family: var(--font-sans);
    font-weight: 500;
    letter-spacing: 1px;
    text-transform: uppercase;
    color: var(--gold);
  }
  .grid-preview {
    display: grid;
    grid-template-columns: repeat(var(--cols), 1fr);
    grid-template-rows: repeat(var(--rows), 1fr);
    gap: 2px;
    width: 64px;
    height: 64px;
    margin: 8px 0;
  }
  .grid-preview span {
    background: rgba(201, 165, 92, 0.35);
    border-radius: 1px;
  }
  /* Like the board itself, which turns sideways on a screen held upright. */
  @media (orientation: portrait) {
    .grid-preview {
      grid-template-columns: repeat(var(--rows), 1fr);
      grid-template-rows: repeat(var(--cols), 1fr);
    }
  }
  .goal {
    font-size: 11px;
    color: var(--ivory-dim);
    font-family: var(--font-sans);
    letter-spacing: 1px;
  }

  @media (max-width: 700px) {
    .grid { grid-template-columns: repeat(2, 1fr); }
  }

  @media (max-width: 480px) {
    .screen { padding: 0 16px; }
    .grid { gap: 10px; margin-bottom: 20px; }
    .diff { padding: 16px 10px; }
    .num { font-size: 40px; }
  }

  /* Phones in landscape: all four difficulties in one row. */
  @media (orientation: landscape) and (max-height: 560px) {
    .grid { grid-template-columns: repeat(4, 1fr); margin-bottom: 14px; }
    .diff { padding: 12px 10px; gap: 4px; }
    .num { font-size: 34px; }
    .grid-preview { width: 44px; height: 44px; margin: 4px 0; }
  }
</style>
