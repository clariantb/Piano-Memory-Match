import { writable, derived, get } from 'svelte/store';
import type { DifficultyId, GameState, InstrumentId, SavedGame, Screen } from '../types';
import { createGame, flipCard, isMatch, resolve, pause, resume, tick } from '../game/engine';
import { getDifficulty, starRating } from '../game/scoring';
import { notesForPairs } from '../audio/notes';
import {
  DEFAULT_SETUP,
  loadSavedGame,
  loadSetup,
  saveScore,
  saveSetup,
  storeSavedGame
} from '../storage';

/** How long a turned pair stays on show before the game moves on by itself. */
const MATCH_REVEAL_MS = 700;
const MISS_REVEAL_MS = 1100;
/** How long the finished board stays on show before the win screen. */
const WIN_REVEAL_MS = 900;
/** Two taps on one card this close together are a slip of the finger, not two moves. */
const DOUBLE_TAP_MS = 350;

export const currentScreen = writable<Screen>('loading');

const lastSetup = loadSetup() ?? DEFAULT_SETUP;
export const selectedInstrument = writable<InstrumentId>(lastSetup.instrument);
export const selectedDifficulty = writable<DifficultyId>(lastSetup.difficulty);

export const game = writable<GameState | null>(null);

/**
 * Goes up with every new game. The board is rebuilt for each deal: cards turning
 * over from the last game would show the new game's notes on their way down.
 */
export const deal = writable(0);

/** The unfinished game the player can go back to. */
export const savedGame = writable<SavedGame | null>(loadSavedGame());

function keepGame(next: SavedGame | null): void {
  if (next === get(savedGame)) return;
  savedGame.set(next);
  storeSavedGame(next);
}

export const elapsedMs = derived(game, ($g) => $g?.elapsedMs ?? 0);

let tickHandle: ReturnType<typeof setInterval> | null = null;

function startTicker(): void {
  if (tickHandle !== null) return;
  tickHandle = setInterval(() => {
    game.update((g) => (g ? tick(g) : g));
  }, 200);
}

function stopTicker(): void {
  if (tickHandle !== null) {
    clearInterval(tickHandle);
    tickHandle = null;
  }
}

/** The one pending step of the current game: settling a pair, or showing the win screen. */
let stepHandle: ReturnType<typeof setTimeout> | undefined;

/** Publishes the next state and schedules whatever should follow it. */
function advance(next: GameState): void {
  if (next === get(game)) return;
  clearTimeout(stepHandle);
  game.set(next);
  if (next.phase === 'resolving') {
    stepHandle = setTimeout(settlePair, isMatch(next) ? MATCH_REVEAL_MS : MISS_REVEAL_MS);
  } else if (next.phase === 'won') {
    finishGame(next);
  } else if (next.startedAt !== null) {
    // After every card, not only when pausing: Android closes an app that is swiped
    // away from the recent apps before a save made at that moment reaches the disk.
    keepGame({
      instrument: get(selectedInstrument),
      difficulty: get(selectedDifficulty),
      state: pause(next)
    });
  }
}

function settlePair(): void {
  const current = get(game);
  if (current) advance(resolve(current));
}

function finishGame(won: GameState): void {
  stopTicker();
  keepGame(null);
  const difficulty = get(selectedDifficulty);
  saveScore({
    instrument: get(selectedInstrument),
    difficulty,
    timeMs: won.elapsedMs,
    moves: won.moves,
    stars: starRating(won.moves, getDifficulty(difficulty).parMoves),
    recordedAt: Date.now()
  });
  stepHandle = setTimeout(() => currentScreen.set('win'), WIN_REVEAL_MS);
}

export function newGame(instrument: InstrumentId, difficulty: DifficultyId, seed?: number): void {
  const config = getDifficulty(difficulty);
  const notes = notesForPairs(config.pairs);
  clearTimeout(stepHandle);
  lastTap = { index: -1, at: 0 };
  selectedInstrument.set(instrument);
  selectedDifficulty.set(difficulty);
  saveSetup({ instrument, difficulty });
  keepGame(null);
  deal.update((n) => n + 1);
  game.set(createGame({ notes, pairs: config.pairs, seed }));
  startTicker();
}

/** Goes back to the saved game. Its clock waits for the next card, so there is time to look first. */
export function continueGame(): void {
  const saved = get(savedGame);
  if (!saved) return;
  selectedInstrument.set(saved.instrument);
  selectedDifficulty.set(saved.difficulty);
  deal.update((n) => n + 1);
  game.set({ ...resume(saved.state), startedAt: null });
  startTicker();
  currentScreen.set('game');
}

let lastTap = { index: -1, at: 0 };

/** Handles a tap on a card. Returns false if the tap should be ignored altogether. */
export function tapCard(index: number): boolean {
  const current = get(game);
  if (!current || current.phase === 'paused') return false;
  const now = Date.now();
  const doubleTap = index === lastTap.index && now - lastTap.at < DOUBLE_TAP_MS;
  lastTap = { index, at: now };
  if (doubleTap) return false;
  advance(flipCard(current, index, now));
  return true;
}

export function pauseGame(): void {
  const current = get(game);
  if (!current) return;
  stopTicker();
  advance(pause(current));
}

export function resumeGame(): void {
  const current = get(game);
  if (current?.phase !== 'paused') return;
  advance(resume(current));
  startTicker();
}

export function togglePause(): void {
  if (get(game)?.phase === 'paused') resumeGame();
  else pauseGame();
}

export function endGame(): void {
  clearTimeout(stepHandle);
  stopTicker();
  game.set(null);
}
