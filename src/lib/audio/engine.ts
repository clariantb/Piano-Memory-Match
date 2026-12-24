import * as Tone from 'tone';

interface AudioEngineState {
  gain: Tone.Gain;
  analyser: Tone.Analyser;
}

declare global {
  // eslint-disable-next-line no-var
  var __pmmAudio: AudioEngineState | undefined;
}

function ensureState(): AudioEngineState {
  if (globalThis.__pmmAudio) return globalThis.__pmmAudio;
  // Every note answers a tap, so play it at once. By default Tone.js schedules
  // 100 ms ahead, which is for sequenced music and makes the keys feel slow.
  // Setting lookAhead also speeds up Tone's internal timer; put that back.
  const context = Tone.getContext();
  context.lookAhead = 0;
  if (context instanceof Tone.Context) context.updateInterval = 0.05;
  // The limiter only acts on big Free Play chords, which would otherwise distort.
  const gain = new Tone.Gain(0.7).connect(new Tone.Limiter(-1).toDestination());
  const analyser = new Tone.Analyser('waveform', 256);
  gain.connect(analyser);
  const state: AudioEngineState = { gain, analyser };
  globalThis.__pmmAudio = state;
  return state;
}

/** Starts audio, or restarts it: the system can suspend it at any time, e.g. for a phone call. */
export async function ensureAudio(): Promise<void> {
  ensureState();
  if (Tone.getContext().state !== 'running') await Tone.start();
}

/** Stops audio until the next `ensureAudio()`. */
export async function suspendAudio(): Promise<void> {
  const { rawContext } = Tone.getContext();
  // Tells a real context from an offline one, whose suspend() is something else.
  if ('close' in rawContext) await rawContext.suspend();
}

export function getMasterNode(): Tone.Gain {
  return ensureState().gain;
}

export function getAnalyser(): Tone.Analyser {
  return ensureState().analyser;
}

export function setVolume(volume: number, muted: boolean): void {
  const state = ensureState();
  state.gain.gain.rampTo(muted ? 0 : Math.max(0, Math.min(1, volume)), 0.05);
}
