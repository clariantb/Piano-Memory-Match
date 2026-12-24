<script lang="ts">
  import { onMount } from 'svelte';
  import { get } from 'svelte/store';
  import ActionBar from '../components/ActionBar.svelte';
  import Button from '../components/Button.svelte';
  import ScreenHeader from '../components/ScreenHeader.svelte';
  import { INSTRUMENTS } from '../lib/audio/instruments';
  import { currentScreen, selectedInstrument } from '../lib/stores/gameStore';
  import { selectInstrument, playNote, audioState } from '../lib/stores/audioStore';
  import type { InstrumentId } from '../lib/types';

  let grid: HTMLElement;

  onMount(() => {
    void selectInstrument(get(selectedInstrument));
    // The remembered instrument can be further down the list. Wait a frame: opening
    // a screen first scrolls it to the top.
    requestAnimationFrame(() => {
      grid?.querySelector('.selected')?.scrollIntoView({ block: 'center' });
    });
  });

  async function pick(id: InstrumentId) {
    selectedInstrument.set(id);
    const loaded = await selectInstrument(id);
    if (loaded && get(currentScreen) === 'instrument-select') void playNote('C4', { solo: true });
  }

  function next() {
    currentScreen.set('difficulty-select');
  }
</script>

<section class="screen">
  <ScreenHeader eyebrow="Choose your Voice" title="Instrument">
    Tap an instrument to hear it.
  </ScreenHeader>

  <div class="grid" bind:this={grid}>
    {#each INSTRUMENTS as inst}
      <button
        class="instrument press"
        class:selected={$selectedInstrument === inst.id}
        on:click={() => pick(inst.id)}
        aria-pressed={$selectedInstrument === inst.id}
      >
        <div class="card-back" style:background={inst.cardBackGradient}>
          <span class="mono" style:color={inst.accent}>{inst.symbol}</span>
        </div>
        <div class="meta">
          <h3 style:color={inst.accent}>{inst.name}</h3>
          <p aria-live="polite">
            {$audioState.failed && $selectedInstrument === inst.id
              ? "Couldn't load. Tap to try again."
              : inst.tagline}
          </p>
        </div>
        {#if $selectedInstrument === inst.id}
          <span class="check">✓</span>
        {/if}
      </button>
    {/each}
  </div>

  <ActionBar>
    <Button variant="primary" on:click={next} disabled={!$audioState.current}>
      {$audioState.loading ? 'Tuning…' : 'Continue →'}
    </Button>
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
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    gap: 16px;
    margin-bottom: 36px;
  }

  .instrument {
    position: relative;
    display: flex;
    gap: 16px;
    align-items: center;
    padding: 16px;
    background: rgba(42, 26, 15, 0.5);
    border: 1px solid rgba(201, 165, 92, 0.2);
    border-radius: 10px;
    text-align: left;
    color: var(--ivory);
    transition: var(--transition);
    transition-property: background-color, border-color, box-shadow, scale, transform;
  }
  @media (hover: hover) {
    .instrument:hover {
      border-color: var(--gold);
      transform: translateY(-2px);
      background: rgba(42, 26, 15, 0.7);
    }
  }
  .instrument.selected {
    border-color: var(--gold-bright);
    box-shadow: 0 0 0 1px var(--gold-bright), 0 8px 24px rgba(201, 165, 92, 0.25);
  }

  .card-back {
    width: 64px; height: 84px;
    border-radius: 6px;
    border: 1px solid var(--gold-dim);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    box-shadow: 0 4px 12px var(--shadow);
  }
  .mono {
    font-family: var(--font-serif);
    font-size: 28px;
  }
  .meta { flex: 1; }
  .meta h3 {
    font-size: 18px;
    margin: 0 0 4px;
    /* Keeps a long name clear of the tick in the corner. */
    padding-right: 0.6em;
    font-family: var(--font-serif);
  }
  .meta p {
    margin: 0;
    font-size: 13px;
    color: var(--ivory-dim);
  }
  .check {
    position: absolute;
    top: 10px; right: 10px;
    color: var(--gold-bright);
    font-size: 14px;
  }

  @media (max-width: 480px) {
    .screen { padding: 0 16px; }
    .grid { grid-template-columns: 1fr; gap: 10px; margin-bottom: 20px; }
    .instrument { padding: 12px; }
    .card-back { width: 48px; height: 64px; }
  }

  /* Phones in landscape: more instruments per row. */
  @media (orientation: landscape) and (max-height: 560px) {
    .grid { grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 10px; margin-bottom: 8px; }
    .instrument { padding: 10px 12px; }
    .card-back { width: 40px; height: 52px; }
    .mono { font-size: 22px; }
  }
</style>
