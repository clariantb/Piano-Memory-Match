import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { get } from 'svelte/store';
import {
  currentScreen,
  endGame,
  game,
  newGame,
  pauseGame,
  resumeGame,
  savedGame,
  tapCard
} from '../src/lib/stores/gameStore';
import { loadSavedGame, loadScores, loadSetup } from '../src/lib/storage';

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  currentScreen.set('game');
});

afterEach(() => {
  endGame();
  vi.useRealTimers();
});

function pairs(): [number, number][] {
  const { cards, totalPairs } = get(game)!;
  return Array.from({ length: totalPairs }, (_, pairId) => {
    const found = cards.flatMap((card, i) => (card.pairId === pairId ? [i] : []));
    return [found[0], found[1]];
  });
}

/** Plays every pair but the last, tapping as fast as the game allows. */
function playUpToLastPair(): [number, number] {
  const all = pairs();
  for (const [a, b] of all.slice(0, -1)) {
    tapCard(a);
    tapCard(b);
  }
  return all[all.length - 1];
}

describe('turns', () => {
  it('turns a miss back over by itself', () => {
    newGame('piano', 'easy');
    const [[a], [b]] = pairs();
    tapCard(a);
    tapCard(b);
    vi.advanceTimersByTime(2000);
    expect(get(game)!.phase).toBe('idle');
    expect(get(game)!.cards.every((c) => c.state === 'face-down')).toBe(true);
  });

  it('a skipped reveal does not cut the next one short', () => {
    newGame('piano', 'easy');
    const [[a], [b], [c], [d]] = pairs();
    tapCard(a);
    tapCard(b);
    vi.advanceTimersByTime(1000);
    tapCard(c);
    tapCard(d);
    vi.advanceTimersByTime(1000);
    expect(get(game)!.phase).toBe('resolving');
  });

  it('ignores a double tap, but a later tap on the same card counts', () => {
    newGame('piano', 'easy');
    const [[a], [b]] = pairs();
    tapCard(a);
    tapCard(b);
    vi.advanceTimersByTime(100);
    expect(tapCard(b)).toBe(false);
    expect(get(game)!.phase).toBe('resolving');
    vi.advanceTimersByTime(500);
    expect(tapCard(b)).toBe(true);
    expect(get(game)!.phase).toBe('firstFlipped');
    expect(get(game)!.firstIndex).toBe(b);
  });

  it('restarting during a reveal leaves the new game alone', () => {
    newGame('piano', 'easy');
    const [[a], [b]] = pairs();
    tapCard(a);
    tapCard(b);
    newGame('piano', 'easy');
    tapCard(0);
    vi.advanceTimersByTime(5000);
    expect(get(game)!.phase).toBe('firstFlipped');
    expect(get(game)!.lastPair).toBeNull();
  });
});

describe('winning', () => {
  it('saves one score, shows the finished board, then the win screen', () => {
    newGame('harp', 'easy');
    const [a, b] = playUpToLastPair();
    tapCard(a);
    tapCard(b);
    vi.advanceTimersByTime(750);
    expect(get(game)!.phase).toBe('won');
    expect(get(currentScreen)).toBe('game');
    vi.advanceTimersByTime(5000);
    expect(get(currentScreen)).toBe('win');
    expect(loadScores()).toHaveLength(1);
    expect(loadScores()[0]).toMatchObject({ instrument: 'harp', difficulty: 'easy', moves: 4, stars: 3 });
  });

  it('counts when the game is paused during the last reveal', () => {
    newGame('piano', 'easy');
    const [a, b] = playUpToLastPair();
    tapCard(a);
    tapCard(b);
    pauseGame();
    pauseGame();
    resumeGame();
    vi.advanceTimersByTime(5000);
    expect(get(currentScreen)).toBe('win');
    expect(loadScores()).toHaveLength(1);
  });
});

describe('leaving a game', () => {
  /** What the app sees after Android closed it and the player opens it again. */
  async function relaunch() {
    vi.resetModules();
    return import('../src/lib/stores/gameStore');
  }

  it('a paused game can be continued after the app was closed', async () => {
    newGame('cello', 'easy');
    const [[a, b], [c, d]] = pairs();
    tapCard(a);
    tapCard(b);
    vi.advanceTimersByTime(1000);
    tapCard(c);
    vi.advanceTimersByTime(3000);
    pauseGame();
    const left = get(game)!;

    const app = await relaunch();
    vi.advanceTimersByTime(3_600_000);
    // Looked at for a new game, but not started.
    app.selectedInstrument.set('harp');
    app.selectedDifficulty.set('expert');
    app.continueGame();
    expect(get(app.currentScreen)).toBe('game');
    expect(get(app.selectedInstrument)).toBe('cello');
    expect(get(app.selectedDifficulty)).toBe('easy');
    expect(get(app.game)!.cards).toEqual(left.cards);
    expect(get(app.game)!.phase).toBe('firstFlipped');

    // Looking at the board again is free; the clock goes on with the next card.
    vi.advanceTimersByTime(60_000);
    expect(get(app.game)!.elapsedMs).toBe(left.elapsedMs);
    app.tapCard(d);
    vi.advanceTimersByTime(1000);
    expect(get(app.game)!.elapsedMs).toBe(left.elapsedMs + 1000);
    app.endGame();
  });

  it('a game can be continued when the app was closed without pausing first', async () => {
    newGame('piano', 'easy');
    const [[a, b], [c]] = pairs();
    tapCard(a);
    tapCard(b);
    tapCard(c);
    vi.advanceTimersByTime(5000);

    const app = await relaunch();
    app.continueGame();
    expect(get(app.game)).toMatchObject({ phase: 'firstFlipped', firstIndex: c, moves: 1, matchedPairs: 1 });
    app.endGame();
  });

  it('a pair that turned back by itself is saved without pausing', () => {
    newGame('piano', 'easy');
    const [[a], [b]] = pairs();
    tapCard(a);
    tapCard(b);
    vi.advanceTimersByTime(2000);
    expect(loadSavedGame()!.state).toMatchObject({ moves: 1, resumePhase: 'idle' });
  });

  it('a saved game for an instrument that no longer exists is dropped', async () => {
    newGame('piano', 'easy');
    tapCard(0);
    const saved = localStorage.getItem('piano-memory-match:game:v1')!;
    localStorage.setItem('piano-memory-match:game:v1', saved.replace('"piano"', '"marimba"'));
    expect(get((await relaunch()).savedGame)).toBeNull();
  });

  it('a continued game that is left again before a card is turned is still there', async () => {
    newGame('piano', 'easy');
    tapCard(0);
    pauseGame();
    const app = await relaunch();
    app.continueGame();
    app.pauseGame();
    app.endGame();
    expect(get(app.savedGame)).not.toBeNull();
    const again = await relaunch();
    again.continueGame();
    expect(get(again.game)!.firstIndex).toBe(0);
    again.endGame();
  });

  it('there is nothing to continue before the first card, after a win or after restarting', () => {
    newGame('piano', 'easy');
    pauseGame();
    expect(get(savedGame)).toBeNull();

    resumeGame();
    const [a, b] = playUpToLastPair();
    pauseGame();
    expect(get(savedGame)).not.toBeNull();
    resumeGame();
    tapCard(a);
    tapCard(b);
    vi.advanceTimersByTime(5000);
    expect(get(savedGame)).toBeNull();

    newGame('piano', 'easy');
    tapCard(0);
    pauseGame();
    newGame('piano', 'easy');
    expect(get(savedGame)).toBeNull();
    expect(loadSavedGame()).toBeNull();
  });
});

describe('newGame', () => {
  it('remembers the setup for next time', () => {
    newGame('flute', 'hard');
    expect(loadSetup()).toEqual({ instrument: 'flute', difficulty: 'hard' });
  });
});
