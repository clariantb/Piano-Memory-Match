<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { get } from 'svelte/store';
  import Button from '../components/Button.svelte';
  import Confetti from '../components/Confetti.svelte';
  import {
    currentScreen,
    selectedInstrument,
    selectedDifficulty,
    game,
    newGame,
    endGame
  } from '../lib/stores/gameStore';
  import { playNote, type NoteOptions } from '../lib/stores/audioStore';
  import { getInstrumentMeta } from '../lib/audio/instruments';
  import {
    DIFFICULTIES,
    getDifficulty,
    starRating,
    formatTime,
    findBestScore,
    isBetterScore
  } from '../lib/game/scoring';
  import { loadScores } from '../lib/storage';
  import type { DifficultyId } from '../lib/types';

  $: meta = getInstrumentMeta($selectedInstrument);
  $: config = getDifficulty($selectedDifficulty);
  $: stars = $game ? starRating($game.moves, config.parMoves) : 1;
  $: harder = DIFFICULTIES[DIFFICULTIES.indexOf(config) + 1];

  // The game just finished is already saved, as the newest score.
  const scores = loadScores();
  const result = scores[scores.length - 1];
  const previousBest = findBestScore(
    scores.slice(0, -1),
    get(selectedInstrument),
    get(selectedDifficulty)
  );
  const isNewBest = previousBest !== undefined && isBetterScore(result, previousBest);

  let confettiActive = false;

  onMount(() => {
    confettiActive = true;
    playFanfare();
  });

  let noteTimers: ReturnType<typeof setTimeout>[] = [];

  function stopNotes() {
    noteTimers.forEach(clearTimeout);
  }
  // Notes still to come would otherwise sound over the next game.
  onDestroy(stopNotes);

  function playNotes(notes: string[], gapMs: number, options: (i: number) => NoteOptions) {
    stopNotes();
    noteTimers = notes.map((note, i) =>
      setTimeout(() => void playNote(note, options(i)), i * gapMs)
    );
  }

  function playFanfare() {
    // A chord building up over silence: only the first note cuts off the last card's.
    playNotes(['C4', 'E4', 'G4', 'C5'], 220, (i) => ({ solo: i === 0, length: '4n' }));
  }

  function replayMelody() {
    const state = get(game);
    if (!state) return;
    const melody = state.matchHistory.map(
      (pairId) => state.cards.find((c) => c.pairId === pairId)!.note
    );
    playNotes(melody, 360, () => ({ solo: true }));
  }

  function play(difficulty: DifficultyId) {
    newGame($selectedInstrument, difficulty);
    currentScreen.set('game');
  }

  function home() {
    endGame();
    currentScreen.set('main-menu');
  }
</script>

{#if $game}
  <Confetti bind:active={confettiActive} />
  <section class="screen win">
    <div class="eyebrow">Bravo</div>
    <h1>Encore!</h1>
    <p class="subtitle italic serif">
      You matched all {$game.totalPairs} pairs on the <span style:color={meta.accent}>{meta.name}</span>.
    </p>

    <div class="stars" role="img" aria-label="{stars} of 3 stars">
      {#each Array(3) as _, i}
        <span class="star" class:lit={i < stars}>★</span>
      {/each}
    </div>

    <dl class="stats">
      <div>
        <dt>Time</dt>
        <dd>{formatTime($game.elapsedMs)}</dd>
      </div>
      <div>
        <dt>Moves</dt>
        <dd>{$game.moves} <span class="goal">/ goal {config.parMoves}</span></dd>
      </div>
      <div>
        <dt>Difficulty</dt>
        <dd>{config.label}</dd>
      </div>
    </dl>

    {#if isNewBest}
      <p class="best"><strong>New personal best!</strong></p>
    {:else if previousBest}
      <p class="best">Personal best: <strong>{previousBest.moves}</strong> moves · <strong>{formatTime(previousBest.timeMs)}</strong> · {previousBest.stars}★</p>
    {/if}

    <div class="actions">
      <Button variant="primary" on:click={() => play(config.id)}>Play Again</Button>
      {#if harder}
        <Button variant="secondary" on:click={() => play(harder.id)}>Next: {harder.label} →</Button>
      {/if}
      <Button variant="secondary" on:click={replayMelody}>♪ Replay melody</Button>
      <Button variant="ghost" on:click={home}>Main Menu</Button>
    </div>
  </section>
{/if}

<style>
  .win {
    max-width: 540px;
    margin: 0 auto;
    padding: 56px 24px 80px;
    text-align: center;
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
    flex: 1;
    justify-content: center;
  }
  .eyebrow {
    font-size: 11px; letter-spacing: 4px; text-transform: uppercase;
    color: var(--gold);
  }
  h1 {
    font-size: clamp(48px, 9vw, 72px);
    margin: 0;
    color: var(--gold-bright);
  }
  .subtitle {
    font-size: 18px;
    color: var(--ivory-dim);
    margin: 0;
  }
  .stars {
    display: flex;
    gap: 12px;
    margin: 16px 0;
  }
  .star {
    font-size: 48px;
    color: rgba(201, 165, 92, 0.2);
    transition: all 0.4s ease;
  }
  .star.lit {
    color: var(--gold-bright);
    text-shadow: 0 0 24px rgba(232, 201, 138, 0.6);
    animation: pop 0.5s ease;
  }
  @keyframes pop {
    0% { transform: scale(0.5); opacity: 0; }
    60% { transform: scale(1.2); }
    100% { transform: scale(1); opacity: 1; }
  }

  .stats {
    display: flex;
    gap: 32px;
    background: rgba(15, 9, 5, 0.4);
    border: 1px solid rgba(201, 165, 92, 0.2);
    border-radius: 10px;
    padding: 20px 28px;
    margin: 8px 0;
  }
  .stats > div { display: flex; flex-direction: column; align-items: center; }
  dt {
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 1.5px;
    color: var(--gold);
    margin-bottom: 4px;
  }
  dd {
    font-family: var(--font-serif);
    font-size: 22px;
    font-weight: 600;
    color: var(--ivory);
    margin: 0;
  }
  .goal { color: var(--ivory-dim); font-size: 14px; }

  .best {
    font-family: var(--font-serif);
    font-style: italic;
    color: var(--ivory-dim);
    font-size: 14px;
  }
  .best strong { color: var(--gold-bright); font-weight: 600; }

  .actions {
    display: flex;
    flex-direction: column;
    gap: 10px;
    width: 100%;
    max-width: 280px;
    margin-top: 12px;
  }

  @media (max-width: 480px) {
    .win { padding: 32px 16px 40px; }
    .stats { gap: 18px; padding: 16px 18px; }
    dd { font-size: 19px; }
  }

  /* Most phones: less air, so the buttons show without scrolling. */
  @media (max-height: 800px) {
    h1 { line-height: 1.1; }
    .stars { margin: 4px 0; }
    .star { line-height: 1; }
    .stats, .best { margin: 0; }
  }

  /* Phones in landscape: results on the left, actions on the right. */
  @media (orientation: landscape) and (max-height: 560px) {
    .win {
      max-width: 820px;
      padding: 16px 24px;
      display: grid;
      grid-template-columns: minmax(0, 1fr) 200px;
      column-gap: 20px;
      row-gap: 6px;
      align-content: center;
      justify-items: center;
    }
    .win > :not(.actions) { grid-column: 1; }
    .actions { grid-column: 2; grid-row: 1 / span 6; align-self: center; margin-top: 0; }
    h1 { font-size: 44px; }
    .subtitle { font-size: 16px; }
    .star { font-size: 34px; }
    .stats { padding: 8px 14px; gap: 16px; }
  }
</style>
