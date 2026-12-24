import { writable, get } from 'svelte/store';
import type { InstrumentId } from '../types';
import { createInstrument, type InstrumentNode } from '../audio/instruments';
import { ensureAudio, setVolume, suspendAudio } from '../audio/engine';

interface AudioStoreState {
  current: InstrumentNode | null;
  loading: boolean;
  /** The instrument asked for last couldn't be loaded. */
  failed: boolean;
}

export const audioState = writable<AudioStoreState>({
  current: null,
  loading: false,
  failed: false
});

let pending: { id: InstrumentId; ready: Promise<boolean> } | null = null;
let latestLoad = 0;

/**
 * Makes `id` the instrument that plays. Resolves to false if it couldn't be
 * loaded, or if another instrument was picked while it was loading.
 */
export function selectInstrument(id: InstrumentId): Promise<boolean> {
  if (pending) {
    if (pending.id === id) return pending.ready;
  } else if (get(audioState).current?.id === id) {
    return Promise.resolve(true);
  }
  const ready = load(id);
  pending = { id, ready };
  return ready;
}

/** The game waits this long for an instrument, then goes on without sound. */
const LOAD_PATIENCE_MS = 10_000;

async function load(id: InstrumentId): Promise<boolean> {
  const thisLoad = ++latestLoad;
  get(audioState).current?.dispose();
  audioState.set({ current: null, loading: true, failed: false });
  // On a bad connection a load can hang without ever failing. If it does
  // finish later, and nothing else was picked, the instrument is still used.
  const patience = setTimeout(() => {
    if (thisLoad !== latestLoad) return;
    pending = null;
    audioState.set({ current: null, loading: false, failed: true });
  }, LOAD_PATIENCE_MS);
  const node = await createInstrument(id).catch(() => null);
  clearTimeout(patience);
  if (thisLoad !== latestLoad) {
    node?.dispose();
    return false;
  }
  pending = null;
  audioState.set({ current: node, loading: false, failed: !node });
  return node !== null;
}

/** A note that couldn't sound within this time of being asked for is dropped. */
const LATE_MS = 250;

export interface NoteOptions {
  /** Fade out whatever is still ringing first, so notes in a row are easy to tell apart. */
  solo?: boolean;
  length?: string;
}

export async function playNote(note: string, { solo, length }: NoteOptions = {}): Promise<void> {
  // The win fanfare, for one, can come due after the player has left the app.
  if (document.hidden) return;
  const asked = performance.now();
  await ensureAudio();
  // While a phone call holds the audio, taps would pile up and all sound at once afterwards.
  if (performance.now() - asked > LATE_MS) return;
  const { current } = get(audioState);
  if (solo) current?.damp();
  current?.play(note, length);
}

/** Longer than any instrument takes to fade out when damped. */
const FADE_OUT_MS = 500;

/**
 * Stops audio while the app is out of sight. Android keeps the processor awake for
 * as long as audio runs, even when it is silent and the screen is off.
 */
export function restAudio(): void {
  // Whatever still rings when audio stops would go on sounding after the return.
  get(audioState).current?.damp();
  setTimeout(() => {
    if (document.hidden) void suspendAudio();
  }, FADE_OUT_MS);
}

export function applyVolume(volume: number, muted: boolean): void {
  setVolume(volume, muted);
}

export function disposeAudio(): void {
  const state = get(audioState);
  state.current?.dispose();
  audioState.set({ current: null, loading: false, failed: false });
}
