<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { get } from 'svelte/store';
  import Card from '../components/Card.svelte';
  import Hud from '../components/Hud.svelte';
  import WaveformViz from '../components/WaveformViz.svelte';
  import PauseMenu from './PauseMenu.svelte';
  import {
    currentScreen,
    selectedInstrument,
    selectedDifficulty,
    game,
    flip,
    resolveBoard,
    pauseGame,
    newGame
  } from '../lib/stores/gameStore';
  import { playNote } from '../lib/stores/audioStore';
  import { settings } from '../lib/stores/settingsStore';
  import { getInstrumentMeta } from '../lib/audio/instruments';
  import { getDifficulty } from '../lib/game/scoring';
  import { saveScore } from '../lib/storage';
  import { starRating } from '../lib/game/scoring';
  import { hapticTap, hapticMatch, hapticWin } from '../lib/native';

  $: meta = getInstrumentMeta($selectedInstrument);
  $: config = getDifficulty($selectedDifficulty);

  // The board area's size is measured so the grid can turn sideways in
  // portrait (e.g. 8×4 becomes 4×8) and the cards can be as large as fit.
  let areaW = 0;
  let areaH = 0;
  $: layout = fitBoard(config.cols, config.rows, areaW, areaH);

  function fitBoard(cols: number, rows: number, w: number, h: number) {
    const gap = Math.min(w, h) < 520 ? 6 : 10;
    // Cards may be a little taller or wider than square to use the space.
    const cell = (c: number, r: number) => {
      let cw = Math.min(180, (w - (c - 1) * gap) / c);
      let ch = Math.min(180, (h - (r - 1) * gap) / r);
      cw = Math.max(36, Math.min(cw, ch * 1.25));
      ch = Math.max(36, Math.min(ch, cw * 1.4));
      return { cols: c, cw: Math.floor(cw), ch: Math.floor(ch) };
    };
    const normal = cell(cols, rows);
    const turned = cell(rows, cols);
    const best = turned.cw * turned.ch > normal.cw * normal.ch ? turned : normal;
    return { ...best, gap };
  }

  let resolveTimer: ReturnType<typeof setTimeout> | null = null;
  let lastReplayPair: number[] | null = null;

  function handleCardClick(index: number) {
    const state = get(game);
    if (!state) return;
    if (state.phase !== 'idle' && state.phase !== 'firstFlipped') return;
    const card = state.cards[index];
    if (card.state !== 'face-down') return;

    flip(index);
    playNote(card.note);
    hapticTap();

    const after = get(game);
    if (after?.phase === 'resolving') {
      lastReplayPair = [after.firstIndex!, after.secondIndex!];
      if (resolveTimer) clearTimeout(resolveTimer);
      const a = after.cards[after.firstIndex!];
      const b = after.cards[after.secondIndex!];
      const isMatch = a.pairId === b.pairId;
      resolveTimer = setTimeout(() => {
        resolveBoard();
        const final = get(game);
        if (isMatch && final?.phase !== 'won') hapticMatch();
        if (final?.phase === 'won') {
          hapticWin();
          const stars = starRating(final.moves, config.parMoves);
          saveScore({
            instrument: $selectedInstrument,
            difficulty: $selectedDifficulty,
            timeMs: final.elapsedMs,
            moves: final.moves,
            stars,
            recordedAt: Date.now()
          });
          currentScreen.set('win');
        }
      }, isMatch ? 700 : 1100);
    }
  }

  function replayLastPair() {
    const state = get(game);
    if (!state || !lastReplayPair) return;
    const [a, b] = lastReplayPair;
    playNote(state.cards[a].note);
    setTimeout(() => playNote(state.cards[b].note), 450);
  }

  function handleKey(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      e.preventDefault();
      pauseGame();
    } else if (e.key.toLowerCase() === 'r') {
      replayLastPair();
    }
  }

  onMount(() => {
    window.addEventListener('keydown', handleKey);
  });
  onDestroy(() => {
    window.removeEventListener('keydown', handleKey);
    if (resolveTimer) clearTimeout(resolveTimer);
  });

  function restart() {
    newGame($selectedInstrument, $selectedDifficulty);
  }
</script>

{#if $game}
  <section class="screen game">
    <header>
      <button class="icon-btn" on:click={pauseGame} aria-label="Pause">⏸</button>
      <Hud
        timeMs={$game.elapsedMs}
        moves={$game.moves}
        matched={$game.matchedPairs}
        total={$game.totalPairs}
      />
      <button class="icon-btn" on:click={restart} aria-label="Restart">↻</button>
    </header>

    <div class="board-area" bind:clientWidth={areaW} bind:clientHeight={areaH}>
      <div
        class="board"
        style:grid-template-columns="repeat({layout.cols}, {layout.cw}px)"
        style:grid-auto-rows="{layout.ch}px"
        style:gap="{layout.gap}px"
      >
        {#each $game.cards as card, i (card.id)}
          <Card
            {card}
            {meta}
            matchByEar={$settings.matchByEar}
            showLabels={$settings.showNoteLabels}
            disabled={$game.phase === 'resolving' || $game.phase === 'paused'}
            on:click={() => handleCardClick(i)}
          />
        {/each}
      </div>
    </div>

    <div class="viz">
      <WaveformViz height={48} color={meta.accent} />
    </div>

    <div class="hint muted serif italic keyboard-only">
      Press <kbd>R</kbd> to replay last pair · <kbd>Esc</kbd> to pause
    </div>
  </section>

  {#if $game.phase === 'paused'}
    <PauseMenu />
  {/if}
{/if}

<style>
  .game {
    max-width: 1200px;
    margin: 0 auto;
    padding: 16px 16px 20px;
    width: 100%;
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
    /* The whole board fits on one screen, so the page itself never scrolls. */
    height: 100vh;
    height: calc(100dvh - env(safe-area-inset-top) - env(safe-area-inset-bottom));
    min-height: 0;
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
    font-size: 18px;
    transition: all var(--transition);
    display: flex; align-items: center; justify-content: center;
  }
  .icon-btn:hover {
    background: rgba(201, 165, 92, 0.18);
    border-color: var(--gold);
    color: var(--gold-bright);
  }

  .board-area {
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
  }

  .viz {
    width: 100%;
    max-width: 1000px;
    opacity: 0.7;
    flex-shrink: 0;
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
</style>
