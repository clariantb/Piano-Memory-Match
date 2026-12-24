import { describe, it, expect } from 'vitest';
import {
  createGame,
  flipCard,
  resolve,
  pause,
  resume,
  tick
} from '../src/lib/game/engine';

const NOTES = ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'];

function newGame(pairs = 4, seed = 42) {
  return createGame({ notes: NOTES, pairs, seed });
}

function indicesByPair(state: ReturnType<typeof newGame>, pairId: number): [number, number] {
  const idxs = state.cards
    .map((c, i) => ({ c, i }))
    .filter(({ c }) => c.pairId === pairId)
    .map(({ i }) => i);
  return [idxs[0], idxs[1]];
}

describe('createGame', () => {
  it('creates 2N cards for N pairs', () => {
    const s = newGame(4);
    expect(s.cards).toHaveLength(8);
    expect(s.totalPairs).toBe(4);
  });

  it('each pair appears exactly twice', () => {
    const s = newGame(8);
    for (let p = 0; p < 8; p++) {
      expect(s.cards.filter((c) => c.pairId === p)).toHaveLength(2);
    }
  });

  it('is deterministic with a seed', () => {
    const a = newGame(8, 123);
    const b = newGame(8, 123);
    expect(a.cards.map((c) => c.pairId)).toEqual(b.cards.map((c) => c.pairId));
  });

  it('different seeds produce different orderings', () => {
    const a = newGame(8, 1);
    const b = newGame(8, 2);
    expect(a.cards.map((c) => c.pairId)).not.toEqual(b.cards.map((c) => c.pairId));
  });

  it('throws if asking for more pairs than notes', () => {
    expect(() => createGame({ notes: NOTES, pairs: 9 })).toThrow();
  });

  it('starts in idle phase', () => {
    expect(newGame().phase).toBe('idle');
  });
});

describe('flipCard', () => {
  it('moves idle → firstFlipped on first flip', () => {
    const s1 = newGame();
    const s2 = flipCard(s1, 0, 1000);
    expect(s2.phase).toBe('firstFlipped');
    expect(s2.firstIndex).toBe(0);
    expect(s2.cards[0].state).toBe('revealed');
    expect(s2.startedAt).toBe(1000);
  });

  it('moves firstFlipped → resolving on second flip', () => {
    let s = newGame();
    s = flipCard(s, 0, 1000);
    s = flipCard(s, 1, 1100);
    expect(s.phase).toBe('resolving');
    expect(s.secondIndex).toBe(1);
    expect(s.moves).toBe(1);
  });

  it('ignores clicks on the same card twice', () => {
    let s = newGame();
    s = flipCard(s, 0);
    const before = s;
    s = flipCard(s, 0);
    expect(s).toBe(before);
  });

  it('turning a third card settles a miss and starts the next turn', () => {
    let s = newGame();
    const [a] = indicesByPair(s, 0);
    const [b] = indicesByPair(s, 1);
    const [c] = indicesByPair(s, 2);
    s = flipCard(flipCard(s, a), b);
    s = flipCard(s, c);
    expect(s.phase).toBe('firstFlipped');
    expect(s.firstIndex).toBe(c);
    expect(s.secondIndex).toBeNull();
    expect(s.cards.flatMap((card, i) => (card.state === 'face-down' ? [] : [i]))).toEqual([c]);
    expect(s.moves).toBe(1);
  });

  it('turning a third card settles a match and starts the next turn', () => {
    let s = newGame();
    const [a, b] = indicesByPair(s, 0);
    const [c] = indicesByPair(s, 1);
    s = flipCard(flipCard(s, a), b);
    s = flipCard(s, c);
    expect(s.matchedPairs).toBe(1);
    expect(s.cards[a].state).toBe('matched');
    expect(s.cards[b].state).toBe('matched');
    expect(s.firstIndex).toBe(c);
  });

  it('tapping a card of a miss keeps it up as the start of the next turn', () => {
    let s = newGame();
    const [a] = indicesByPair(s, 0);
    const [b, partner] = indicesByPair(s, 1);
    s = flipCard(flipCard(s, a), b);
    s = flipCard(s, b);
    expect(s.phase).toBe('firstFlipped');
    expect(s.firstIndex).toBe(b);
    expect(s.cards[a].state).toBe('face-down');
    expect(s.moves).toBe(1);
    expect(resolve(flipCard(s, partner)).cards[b].state).toBe('matched');
  });

  it('tapping a card of a match just settles the match', () => {
    let s = newGame();
    const [a, b] = indicesByPair(s, 0);
    s = flipCard(flipCard(flipCard(s, a), b), b);
    expect(s.phase).toBe('idle');
    expect(s.matchedPairs).toBe(1);
  });

  it('remembers the last pair turned, matching or not', () => {
    let s = newGame();
    expect(s.lastPair).toBeNull();
    s = flipCard(s, 3);
    expect(s.lastPair).toBeNull();
    s = flipCard(s, 5);
    expect(s.lastPair).toEqual([3, 5]);
    expect(resolve(s).lastPair).toEqual([3, 5]);
  });

  it('ignores clicks on matched cards', () => {
    let s = newGame();
    const [a, b] = indicesByPair(s, 0);
    s = flipCard(s, a);
    s = flipCard(s, b);
    s = resolve(s);
    const matchedIndex = s.cards.findIndex((c) => c.state === 'matched');
    const before = s;
    s = flipCard(s, matchedIndex);
    expect(s).toBe(before);
  });

  it('ignores out-of-range indices', () => {
    const s = newGame();
    expect(flipCard(s, -1)).toBe(s);
    expect(flipCard(s, 100)).toBe(s);
  });
});

describe('resolve', () => {
  it('matches identical pairs and clears guess slots', () => {
    let s = newGame();
    const [a, b] = indicesByPair(s, 0);
    s = flipCard(s, a);
    s = flipCard(s, b);
    s = resolve(s);
    expect(s.cards[a].state).toBe('matched');
    expect(s.cards[b].state).toBe('matched');
    expect(s.firstIndex).toBeNull();
    expect(s.secondIndex).toBeNull();
    expect(s.matchedPairs).toBe(1);
    expect(s.phase).toBe('idle');
  });

  it('flips mismatched cards back to face-down', () => {
    let s = newGame();
    const [a] = indicesByPair(s, 0);
    const [b] = indicesByPair(s, 1);
    s = flipCard(s, a);
    s = flipCard(s, b);
    s = resolve(s);
    expect(s.cards[a].state).toBe('face-down');
    expect(s.cards[b].state).toBe('face-down');
    expect(s.matchedPairs).toBe(0);
    expect(s.phase).toBe('idle');
  });

  it('transitions to won when all pairs matched', () => {
    let s = newGame(2);
    for (let p = 0; p < 2; p++) {
      const [a, b] = indicesByPair(s, p);
      s = flipCard(s, a);
      s = flipCard(s, b);
      s = resolve(s);
    }
    expect(s.phase).toBe('won');
    expect(s.matchedPairs).toBe(2);
  });

  it('records elapsedMs at the moment of winning', () => {
    let s = newGame(1);
    const [a, b] = indicesByPair(s, 0);
    s = flipCard(s, a, 1000);
    s = flipCard(s, b, 1500);
    s = resolve(s, 2000);
    expect(s.phase).toBe('won');
    expect(s.elapsedMs).toBe(1000);
  });

  it('is a no-op when not in resolving phase', () => {
    const s = newGame();
    expect(resolve(s)).toBe(s);
  });
});

describe('pause/resume', () => {
  it('paused state ignores flips', () => {
    let s = pause(flipCard(newGame(), 0));
    expect(s.phase).toBe('paused');
    const before = s;
    s = flipCard(s, 1);
    expect(s).toBe(before);
  });

  it('resume restores phase to idle', () => {
    let s = pause(newGame());
    s = resume(s);
    expect(s.phase).toBe('idle');
  });

  it('resume keeps a half-finished turn', () => {
    let s = pause(flipCard(newGame(), 0));
    s = resume(s);
    expect(s.phase).toBe('firstFlipped');
    expect(s.firstIndex).toBe(0);
    s = flipCard(s, 1);
    expect(s.phase).toBe('resolving');
  });

  it('pausing while resolving settles the pair first', () => {
    let s = newGame();
    const [a] = indicesByPair(s, 0);
    const [b] = indicesByPair(s, 1);
    s = pause(flipCard(flipCard(s, a), b));
    expect(s.phase).toBe('paused');
    expect(s.cards[a].state).toBe('face-down');
    expect(s.cards[b].state).toBe('face-down');
    expect(resume(s).phase).toBe('idle');
  });

  it('pausing on the winning pair finishes the game', () => {
    let s = newGame(1);
    const [a, b] = indicesByPair(s, 0);
    s = pause(flipCard(flipCard(s, a), b));
    expect(s.phase).toBe('won');
  });

  it('time spent paused does not count', () => {
    let s = flipCard(newGame(), 0, 1000);
    s = tick(s, 3000);
    s = pause(s, 3000);
    s = resume(s, 60_000);
    s = tick(s, 61_000);
    expect(s.elapsedMs).toBe(3000);
  });

  it('pausing keeps the time since the last tick', () => {
    let s = flipCard(newGame(), 0, 1000);
    s = tick(s, 3000);
    s = pause(s, 3150);
    expect(s.elapsedMs).toBe(2150);
    expect(tick(resume(s, 60_000), 60_000).elapsedMs).toBe(2150);
  });

  it('a game without a running clock goes on from its time with the next card', () => {
    let s = tick(flipCard(newGame(), 0, 1000), 6000);
    s = { ...resume(pause(s, 6000), 90_000), startedAt: null };
    s = tick(s, 95_000);
    expect(s.elapsedMs).toBe(5000);
    s = tick(flipCard(s, 1, 100_000), 102_000);
    expect(s.elapsedMs).toBe(7000);
  });

  it('resume is a no-op if not paused', () => {
    const s = newGame();
    expect(resume(s)).toBe(s);
  });
});

describe('tick', () => {
  it('updates elapsedMs from startedAt', () => {
    let s = newGame();
    s = flipCard(s, 0, 1000);
    s = tick(s, 3500);
    expect(s.elapsedMs).toBe(2500);
  });

  it('does not advance when paused', () => {
    let s = newGame();
    s = flipCard(s, 0, 1000);
    s = tick(s, 2000);
    expect(s.elapsedMs).toBe(1000);
    s = pause(s, 2000);
    s = tick(s, 5000);
    expect(s.elapsedMs).toBe(1000);
  });

  it('does not advance after winning', () => {
    let s = newGame(1);
    const [a, b] = indicesByPair(s, 0);
    s = flipCard(s, a, 1000);
    s = flipCard(s, b, 1100);
    s = resolve(s, 1500);
    const won = s.elapsedMs;
    s = tick(s, 5000);
    expect(s.elapsedMs).toBe(won);
  });

  it('is a no-op before the first flip', () => {
    const s = newGame();
    expect(tick(s, 9999)).toBe(s);
  });
});
