<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { get } from 'svelte/store';
  import Card from '../components/Card.svelte';
  import Hud from '../components/Hud.svelte';
  import WaveformViz from '../components/WaveformViz.svelte';
  import PauseMenu from './PauseMenu.svelte';
  import {
    selectedInstrument,
    selectedDifficulty,
    game,
    deal,
    tapCard,
    pauseGame,
    togglePause
  } from '../lib/stores/gameStore';
  import { audioState, playNote, selectInstrument } from '../lib/stores/audioStore';
  import { settings } from '../lib/stores/settingsStore';
  import { getInstrumentMeta } from '../lib/audio/instruments';
  import { needOctaves, notesForPairs, spokenNote } from '../lib/audio/notes';
  import { isMatch } from '../lib/game/engine';
  import { getDifficulty } from '../lib/game/scoring';
  import { hapticTap, hapticMatch, hapticWin } from '../lib/native';

  $: meta = getInstrumentMeta($selectedInstrument);
  $: config = getDifficulty($selectedDifficulty);
  $: showOctave = needOctaves(notesForPairs(config.pairs));
  // Without sound, the names are all there is to match by.
  $: silent = $settings.muted || $settings.volume === 0 || $audioState.failed;
  $: matchByEar = $settings.matchByEar && !silent;
  $: showLabels = $settings.showNoteLabels || silent;

  // The board area's size is measured so the grid can turn sideways in
  // portrait (e.g. 8×4 becomes 4×8) and the cards can be as large as fit.
  // A turned board fills column by column: every row becomes a column, so cards
  // keep their neighbours when the phone rotates in the middle of a game.
  let areaW = 0;
  let areaH = 0;
  $: layout = fitBoard(config.cols, config.rows, areaW, areaH);

  function fitBoard(cols: number, rows: number, w: number, h: number) {
    const gap = Math.min(w, h) < 520 ? 6 : 10;
    // Cards may be a little taller or wider than square to use the space.
    const cell = (c: number, r: number) => {
      const maxW = Math.min(180, (w - (c - 1) * gap) / c);
      const maxH = Math.min(180, (h - (r - 1) * gap) / r);
      return {
        cw: Math.floor(Math.min(maxW, maxH * 1.25)),
        ch: Math.floor(Math.min(maxH, maxW * 1.4))
      };
    };
    const normal = { ...cell(cols, rows), cols, rows, turned: false };
    const turned = { ...cell(rows, cols), cols: rows, rows: cols, turned: true };
    const best = turned.cw * turned.ch > normal.cw * normal.ch ? turned : normal;
    return { ...best, gap };
  }

  /** What a screen reader says after a card is turned. */
  let announcement = '';

  function turnCard(index: number) {
    // A card turned before its note can sound would be a wasted move.
    if ($audioState.loading) return;
    const before = get(game);
    if (!tapCard(index)) return;
    stopReplay();
    const after = get(game)!;
    const { note } = after.cards[index];

    // A card that is already face up just plays its note again.
    void playNote(note, { solo: true });
    if (after === before || !isMatch(after)) hapticTap();
    else if (after.matchedPairs + 1 < after.totalPairs) hapticMatch();
    else hapticWin();

    const name = matchByEar || !showLabels ? '' : spokenNote(note, showOctave);
    const result = after.phase !== 'resolving' ? '' : isMatch(after) ? 'match' : 'no match';
    announcement = [name, result].filter(Boolean).join(', ');
  }

  // Browsers drop the click when a second finger lands before the first one lifts,
  // which is how people play fast with two thumbs. So cards answer the touch itself.
  function handleCardTouch(e: TouchEvent, index: number) {
    const { clientX, clientY } = e.changedTouches[0];
    const under = document.elementFromPoint(clientX, clientY);
    const slidOff = !(e.currentTarget as HTMLElement).contains(under);
    if (slidOff) return;
    // Otherwise a click would follow and turn the card a second time.
    e.preventDefault();
    turnCard(index);
  }

  let replayTimer: ReturnType<typeof setTimeout> | undefined;

  function stopReplay() {
    clearTimeout(replayTimer);
  }
  $: paused = $game?.phase === 'paused';
  $: if (paused) stopReplay();

  function replayLastPair() {
    const state = get(game);
    if (!state?.lastPair || state.phase === 'paused') return;
    const [first, second] = state.lastPair.map((index) => state.cards[index].note);
    stopReplay();
    void playNote(first, { solo: true });
    replayTimer = setTimeout(() => void playNote(second, { solo: true }), 450);
  }

  function handleKey(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      e.preventDefault();
      if (!e.repeat) togglePause();
    } else if (e.key.toLowerCase() === 'r') {
      replayLastPair();
    }
  }

  onMount(() => {
    // Usually loaded by now, unless the game was opened straight from the menu.
    void selectInstrument(get(selectedInstrument));
    window.addEventListener('keydown', handleKey);
  });
  onDestroy(() => {
    window.removeEventListener('keydown', handleKey);
    stopReplay();
  });
</script>

{#if $game}
  <section class="screen game" inert={paused}>
    <header>
      <!-- Drawn icons: Android shows text symbols like ⏸ as coloured emoji. -->
      <button class="icon-btn press" on:click={pauseGame} aria-label="Pause">
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 3.5h3.4v13H5zM11.6 3.5H15v13h-3.4z" /></svg>
      </button>
      <Hud
        timeMs={$game.elapsedMs}
        moves={$game.moves}
        matched={$game.matchedPairs}
        total={$game.totalPairs}
      />
      <button
        class="icon-btn press"
        on:click={replayLastPair}
        disabled={!$game.lastPair}
        aria-label="Hear the last pair again"
      >
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d="M7 4.6 16.5 3v9.9a2.5 2.1 0 1 1-1.6-1.9V6.3L8.6 7.4v7.4A2.5 2.1 0 1 1 7 12.9z" />
        </svg>
      </button>
    </header>

    <div class="board-area" bind:clientWidth={areaW} bind:clientHeight={areaH}>
      <!-- Not drawn until its room is known, or the cards would show at a wrong size first. -->
      {#if areaW > 0}
        <div
          class="board"
          class:tuning={$audioState.loading}
          class:won={$game.phase === 'won'}
          style:grid-template-columns="repeat({layout.cols}, {layout.cw}px)"
          style:grid-template-rows="repeat({layout.rows}, {layout.ch}px)"
          style:grid-auto-flow={layout.turned ? 'column' : 'row'}
          style:gap="{layout.gap}px"
        >
          {#key $deal}
            {#each $game.cards as card, i (card.id)}
              <Card
                {card}
                {meta}
                position={i + 1}
                {matchByEar}
                {showLabels}
                {showOctave}
                on:click={() => turnCard(i)}
                on:touchend={(e) => handleCardTouch(e, i)}
              />
            {/each}
          {/key}
        </div>
      {/if}
      {#if $audioState.loading}
        <p class="wait serif italic">Tuning the {meta.name}…</p>
      {/if}
    </div>

    <p class="sr-only" aria-live="polite">{announcement}</p>

    {#if $audioState.failed}
      <button class="retry" on:click={() => void selectInstrument($selectedInstrument)}>
        No sound: the {meta.name} couldn't be loaded. Tap to try again.
      </button>
    {:else}
      <div class="viz">
        <WaveformViz height={48} color={meta.accent} />
      </div>
    {/if}

    <div class="hint muted serif italic keyboard-only">
      Press <kbd>R</kbd> to replay last pair · <kbd>Esc</kbd> to pause
    </div>
  </section>

  {#if paused}
    <PauseMenu />
  {/if}
{/if}

<style>
  .game {
    max-width: 1200px;
    margin: 0 auto;
    padding: 16px 16px 20px;
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
    /* The whole board fits on one screen, so the page itself never scrolls. A fixed height,
       or a tall board would hold its own space open when the phone turns to landscape. */
    flex: none;
    height: 100vh;
    height: calc(100dvh - env(safe-area-inset-top) - env(safe-area-inset-bottom));
    /* Two thumbs drifting apart while playing would otherwise zoom the page. */
    touch-action: none;
  }

  header {
    display: flex;
    align-items: center;
    gap: 16px;
    width: 100%;
    justify-content: space-between;
    max-width: 700px;
    flex-shrink: 0;
  }

  .icon-btn {
    width: 44px; height: 44px;
    flex-shrink: 0;
    border-radius: 50%;
    background: rgba(201, 165, 92, 0.08);
    border: 1px solid var(--gold-dim);
    color: var(--gold);
    transition: var(--transition);
    transition-property: background-color, border-color, color, opacity, scale;
    display: flex; align-items: center; justify-content: center;
  }
  .icon-btn svg { width: 20px; height: 20px; fill: currentColor; }
  @media (hover: hover) {
    .icon-btn:not(:disabled):hover {
      background: rgba(201, 165, 92, 0.18);
      border-color: var(--gold);
      color: var(--gold-bright);
    }
  }
  .icon-btn:disabled { opacity: 0.4; cursor: default; }

  .board-area {
    position: relative;
    flex: 1 1 0;
    min-height: 0;
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .board {
    display: grid;
    justify-content: center;
    transition: opacity var(--transition);
  }
  .board.tuning { opacity: 0.45; }
  .wait {
    position: absolute;
    margin: 0;
    padding: 10px 20px;
    font-size: 20px;
    color: var(--gold-bright);
    background: var(--walnut-deep);
    border-radius: 999px;
    /* Usually over in a blink; only a slow connection gets to see it. */
    animation: appear 200ms 500ms backwards;
  }
  @keyframes appear {
    from { opacity: 0; }
  }
  /* The finished board lights up again. */
  .board.won {
    --matched-opacity: 1;
    --matched-delay: 0ms;
  }

  .viz {
    width: 100%;
    max-width: 1000px;
    opacity: 0.7;
    flex-shrink: 0;
  }

  .retry {
    flex-shrink: 0;
    min-height: 48px;
    font-size: 14px;
    color: var(--gold-bright);
  }

  .hint { font-size: 13px; flex-shrink: 0; }
  kbd {
    font-family: var(--font-sans);
    background: rgba(201, 165, 92, 0.12);
    border: 1px solid var(--gold-dim);
    padding: 1px 6px;
    border-radius: 3px;
    font-size: 11px;
    color: var(--gold-bright);
    margin: 0 2px;
  }

  @media (max-width: 560px) {
    .game { padding: 12px 10px 14px; gap: 12px; }
    header { gap: 8px; }
  }

  /* Short screens (phones in landscape): give every pixel to the board. */
  @media (max-height: 560px) {
    .game { padding-top: 8px; padding-bottom: 8px; gap: 8px; }
    .viz, .hint { display: none; }
  }
  @media (orientation: landscape) and (max-height: 560px) {
    .game { flex-direction: row; align-items: stretch; gap: 12px; }
    header { flex-direction: column; width: auto; gap: 8px; }
    .retry { width: 110px; }
    .board-area { min-width: 0; }
  }
</style>
