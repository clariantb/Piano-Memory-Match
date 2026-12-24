import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { get } from 'svelte/store';
import type { InstrumentId } from '../src/lib/types';

/** Loads that were started, for a test to finish when it wants. */
const loads: { id: InstrumentId; finish: () => void }[] = [];

vi.mock('../src/lib/audio/engine', () => ({}));
vi.mock('../src/lib/audio/instruments', () => ({
  createInstrument: (id: InstrumentId) =>
    new Promise((resolve) => {
      loads.push({ id, finish: () => resolve({ id, dispose: () => undefined }) });
    })
}));

import { audioState, selectInstrument } from '../src/lib/stores/audioStore';

beforeEach(() => {
  vi.useFakeTimers();
  loads.length = 0;
  audioState.set({ current: null, loading: false, failed: false });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('an instrument whose recordings never arrive', () => {
  it('stops holding up the game and can be tried again', async () => {
    void selectInstrument('violin');
    expect(get(audioState)).toMatchObject({ loading: true, failed: false });
    vi.advanceTimersByTime(10_000);
    expect(get(audioState)).toMatchObject({ loading: false, failed: true });

    const again = selectInstrument('violin');
    expect(get(audioState)).toMatchObject({ loading: true, failed: false });
    loads[1].finish();
    expect(await again).toBe(true);
    vi.advanceTimersByTime(60_000);
    expect(get(audioState)).toMatchObject({ current: { id: 'violin' }, loading: false, failed: false });
  });

  it('does not use up the wait of the next pick', async () => {
    void selectInstrument('harp');
    vi.advanceTimersByTime(6_000);
    const flute = selectInstrument('flute');
    vi.advanceTimersByTime(6_000);
    expect(get(audioState)).toMatchObject({ loading: true, failed: false });
    loads[1].finish();
    expect(await flute).toBe(true);
  });

  it('is still used when they arrive late, unless another was picked', async () => {
    const violin = selectInstrument('violin');
    vi.advanceTimersByTime(30_000);
    loads[0].finish();
    expect(await violin).toBe(true);
    expect(get(audioState)).toMatchObject({ current: { id: 'violin' }, failed: false });

    const harp = selectInstrument('harp');
    vi.advanceTimersByTime(30_000);
    const flute = selectInstrument('flute');
    loads[2].finish();
    loads[1].finish();
    expect(await harp).toBe(false);
    expect(await flute).toBe(true);
    expect(get(audioState)).toMatchObject({ current: { id: 'flute' }, loading: false, failed: false });
  });
});
