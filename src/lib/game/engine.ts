import type { Card, GameState } from '../types';
import { mulberry32, shuffle } from './shuffle';

export interface CreateGameInput {
  notes: readonly string[];
  pairs: number;
  seed?: number;
}

export function createGame({ notes, pairs, seed }: CreateGameInput): GameState {
  if (pairs > notes.length) {
    throw new Error(`Need at least ${pairs} unique notes, got ${notes.length}`);
  }
  const rng = seed === undefined ? Math.random : mulberry32(seed);
  const chosen = shuffle(notes, rng).slice(0, pairs);
  const deck: Card[] = chosen.flatMap((note, pairId) => [
    { id: pairId * 2, note, pairId, state: 'face-down' as const },
    { id: pairId * 2 + 1, note, pairId, state: 'face-down' as const }
  ]);
  return {
    cards: shuffle(deck, rng),
    phase: 'idle',
    firstIndex: null,
    secondIndex: null,
    moves: 0,
    matchedPairs: 0,
    totalPairs: pairs,
    startedAt: null,
    elapsedMs: 0,
    lastPair: null,
    matchHistory: []
  };
}

/** Whether the two cards on show belong together. */
export function isMatch(state: GameState): boolean {
  if (state.firstIndex === null || state.secondIndex === null) return false;
  return state.cards[state.firstIndex].pairId === state.cards[state.secondIndex].pairId;
}

export function flipCard(state: GameState, index: number, now: number = Date.now()): GameState {
  if (index < 0 || index >= state.cards.length) return state;
  if (state.phase === 'won' || state.phase === 'paused') return state;
  // Tapping while a pair is on show settles that pair at once and starts the
  // next turn, so a quick player never has to wait. After a miss that includes
  // the two cards on show: the tapped one simply stays up.
  if (state.phase === 'resolving') return flipCard(resolve(state, now), index, now);
  const card = state.cards[index];
  if (card.state !== 'face-down') return state;

  const cards = state.cards.map((c, i) => (i === index ? { ...c, state: 'revealed' as const } : c));
  // The clock starts with the first card, or goes on with it in a saved game.
  const startedAt = state.startedAt ?? now - state.elapsedMs;

  if (state.phase === 'idle') {
    return { ...state, cards, phase: 'firstFlipped', firstIndex: index, startedAt };
  }
  if (state.phase === 'firstFlipped') {
    if (state.firstIndex === index) return state;
    return {
      ...state,
      cards,
      phase: 'resolving',
      secondIndex: index,
      lastPair: [state.firstIndex!, index],
      moves: state.moves + 1,
      startedAt
    };
  }
  return state;
}

export function resolve(state: GameState, now: number = Date.now()): GameState {
  if (state.phase !== 'resolving' || state.firstIndex === null) return state;

  if (isMatch(state)) {
    const cards = state.cards.map((c, i) =>
      i === state.firstIndex || i === state.secondIndex ? { ...c, state: 'matched' as const } : c
    );
    const matchedPairs = state.matchedPairs + 1;
    const won = matchedPairs === state.totalPairs;
    return {
      ...state,
      cards,
      phase: won ? 'won' : 'idle',
      firstIndex: null,
      secondIndex: null,
      matchedPairs,
      matchHistory: [...state.matchHistory, state.cards[state.firstIndex].pairId],
      elapsedMs: won && state.startedAt !== null ? now - state.startedAt : state.elapsedMs
    };
  }

  const cards = state.cards.map((c, i) =>
    i === state.firstIndex || i === state.secondIndex ? { ...c, state: 'face-down' as const } : c
  );
  return {
    ...state,
    cards,
    phase: 'idle',
    firstIndex: null,
    secondIndex: null
  };
}

export function pause(state: GameState, now: number = Date.now()): GameState {
  if (state.phase === 'won' || state.phase === 'paused') return state;
  // Settle a pending pair first so it isn't left stuck face-up while paused.
  const settled = state.phase === 'resolving' ? resolve(state, now) : state;
  if (settled.phase === 'won') return settled;
  const resumePhase = settled.phase === 'firstFlipped' ? 'firstFlipped' : 'idle';
  // Bring the clock up to date first: resuming continues from elapsedMs.
  return { ...tick(settled, now), phase: 'paused', resumePhase };
}

export function resume(state: GameState, now: number = Date.now()): GameState {
  if (state.phase !== 'paused') return state;
  // Shift the start time forward so time spent paused isn't counted.
  const startedAt = state.startedAt === null ? null : now - state.elapsedMs;
  return { ...state, phase: state.resumePhase ?? 'idle', resumePhase: undefined, startedAt };
}

export function tick(state: GameState, now: number = Date.now()): GameState {
  if (state.startedAt === null) return state;
  if (state.phase === 'won' || state.phase === 'paused') return state;
  return { ...state, elapsedMs: now - state.startedAt };
}
