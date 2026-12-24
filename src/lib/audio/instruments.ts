import * as Tone from 'tone';
import type { InstrumentId, InstrumentMeta } from '../types';
import { getMasterNode } from './engine';

export interface InstrumentNode {
  id: InstrumentId;
  play(note: string, length?: string): void;
  /** Quickly fades out every note still ringing. */
  damp(): void;
  dispose(): void;
}

export const INSTRUMENTS: readonly InstrumentMeta[] = [
  {
    id: 'piano',
    name: 'Grand Piano',
    tagline: 'Warm samples from a recital hall',
    symbol: '𝄞',
    accent: '#c9a55c',
    cardBackGradient: 'linear-gradient(135deg, #2a1605 0%, #1a0d04 100%)',
    cardBackMonogram: '𝄞'
  },
  {
    id: 'guitar',
    name: 'Acoustic Guitar',
    tagline: 'Plucked nylon strings',
    symbol: '𝄢',
    accent: '#c07d40',
    cardBackGradient: 'linear-gradient(135deg, #3a2410 0%, #1f1306 100%)',
    cardBackMonogram: '♪'
  },
  {
    id: 'violin',
    name: 'Violin',
    tagline: 'Singing strings with vibrato',
    symbol: '𝅘𝅥',
    accent: '#c47a5e',
    cardBackGradient: 'linear-gradient(135deg, #2a1208 0%, #180a04 100%)',
    cardBackMonogram: '♬'
  },
  {
    id: 'cello',
    name: 'Cello',
    tagline: 'Deep bowed resonance',
    symbol: '𝅗𝅥',
    accent: '#cc7272',
    cardBackGradient: 'linear-gradient(135deg, #2a1010 0%, #180808 100%)',
    cardBackMonogram: '♬'
  },
  {
    id: 'flute',
    name: 'Silver Flute',
    tagline: 'Pure breath, floating tone',
    symbol: '𝄐',
    accent: '#a8c6d4',
    cardBackGradient: 'linear-gradient(135deg, #1a2a30 0%, #0d1518 100%)',
    cardBackMonogram: '♭'
  },
  {
    id: 'trumpet',
    name: 'Trumpet',
    tagline: 'Bright brass call',
    symbol: '♫',
    accent: '#e0a04d',
    cardBackGradient: 'linear-gradient(135deg, #3a2208 0%, #1f1204 100%)',
    cardBackMonogram: '♫'
  },
  {
    id: 'saxophone',
    name: 'Saxophone',
    tagline: 'Smoky reed, jazz at midnight',
    symbol: '♬',
    accent: '#d49b5a',
    cardBackGradient: 'linear-gradient(135deg, #2e1a08 0%, #1a0e04 100%)',
    cardBackMonogram: '♫'
  },
  {
    id: 'harp',
    name: 'Concert Harp',
    tagline: 'Plucked strings, ethereal',
    symbol: '𝄐',
    accent: '#c9b8d4',
    cardBackGradient: 'linear-gradient(135deg, #1d1830 0%, #100c1a 100%)',
    cardBackMonogram: '♪'
  },
  {
    id: 'xylophone',
    name: 'Xylophone',
    tagline: 'Bright wooden bars',
    symbol: '𝅗𝅥',
    accent: '#d4b074',
    cardBackGradient: 'linear-gradient(135deg, #2a1c0d 0%, #1a1108 100%)',
    cardBackMonogram: '♩'
  },
  {
    id: 'synth',
    name: 'Polysynth',
    tagline: 'Bright modern timbre',
    symbol: '⏦',
    accent: '#b89bd4',
    cardBackGradient: 'linear-gradient(135deg, #1a142e 0%, #0d0a18 100%)',
    cardBackMonogram: '※'
  }
];

export function getInstrumentMeta(id: InstrumentId): InstrumentMeta {
  const meta = INSTRUMENTS.find((i) => i.id === id);
  if (!meta) throw new Error(`Unknown instrument: ${id}`);
  return meta;
}

const PIANO_RECORDINGS: Record<string, string> = {
  C4: '/sounds/piano/C.mp3',
  D4: '/sounds/piano/D.mp3',
  E4: '/sounds/piano/E.mp3',
  F4: '/sounds/piano/F.mp3',
  G4: '/sounds/piano/G.mp3',
  A4: '/sounds/piano/A.mp3',
  B4: '/sounds/piano/B.mp3',
  C5: '/sounds/piano/C2.mp3'
};

// Only the recordings nearest to the notes the game plays (C4 to D#5). The packages
// hold many more, which would just slow loading and more than double the app's size.
const PACKAGE_RECORDINGS = import.meta.glob<string>(
  [
    '/node_modules/tonejs-instrument-*-mp3/{C4,Cs4,D4,Ds4,E4,F4,Fs4,G4,Gs4,A4,As4,B4,C5,Cs5,D5,Ds5}.mp3',
    '/node_modules/tonejs-instrument-{flute,harp,violin}-mp3/E5.mp3',
    '/node_modules/tonejs-instrument-harp-mp3/B3.mp3',
    '/node_modules/tonejs-instrument-trumpet-mp3/{C3,As3}.mp3',
    // Really a second B4.
    '!/node_modules/tonejs-instrument-cello-mp3/As4.mp3'
  ],
  { eager: true, query: '?url', import: 'default' }
);

/** Files that hold a different note than their name says. */
const MISNAMED: Record<string, string> = {
  'trumpet/C3': 'C4',
  'trumpet/As3': 'A#4'
};

function recordingsOf(pack: string): Record<string, string> {
  const folder = `/node_modules/tonejs-instrument-${pack}-mp3/`;
  const urls: Record<string, string> = {};
  for (const [path, url] of Object.entries(PACKAGE_RECORDINGS)) {
    if (!path.startsWith(folder)) continue;
    // Files are named "Cs4.mp3" for C#4.
    const name = path.slice(folder.length, -'.mp3'.length);
    urls[MISNAMED[`${pack}/${name}`] ?? name.replace('s', '#')] = url;
  }
  return urls;
}

/** Longer than any note is held, including its release. */
const MAX_SECONDS = 3.5;
/** Loudness (RMS of the loudest 200 ms) every recording is brought to: -18 dB. */
const TARGET_LOUDNESS = 0.126;

function loudness(samples: Float32Array, sampleRate: number): number {
  const size = Math.round(sampleRate * 0.2);
  let loudest = 0;
  for (let start = 0; start + size <= samples.length; start += size >> 1) {
    let sum = 0;
    for (let i = start; i < start + size; i++) sum += samples[i] * samples[i];
    loudest = Math.max(loudest, sum / size);
  }
  return Math.sqrt(loudest);
}

/**
 * Loads a recording and makes it ready to answer a tap: without the 25 to 125 ms
 * of silence they all start with, and as loud as every other recording.
 */
async function loadRecording(url: string): Promise<Tone.ToneAudioBuffer> {
  const audio = await Tone.ToneAudioBuffer.load(url);
  const { sampleRate, numberOfChannels } = audio;
  const opening = audio.getChannelData(0).subarray(0, sampleRate * 1.2);
  const peak = opening.reduce((max, v) => Math.max(max, Math.abs(v)), 0);
  // Below 5% it is breath or bow noise, which on the flute goes on for over 100 ms.
  const firstSound = opening.findIndex((v) => Math.abs(v) > peak * 0.05);
  // Start a moment early so the attack itself stays intact.
  const start = Math.max(0, firstSound - Math.round(sampleRate * 0.002));
  const end = Math.min(audio.length, start + Math.round(sampleRate * MAX_SECONDS));
  const gain = TARGET_LOUDNESS / loudness(opening.subarray(start), sampleRate);

  const ready = Tone.getContext().createBuffer(numberOfChannels, end - start, sampleRate);
  for (let channel = 0; channel < numberOfChannels; channel++) {
    const samples = audio.getChannelData(channel).slice(start, end);
    for (let i = 0; i < samples.length; i++) samples[i] *= gain;
    ready.copyToChannel(samples, channel);
  }
  return new Tone.ToneAudioBuffer(ready);
}

/** Fade when a new note cuts off the last one: quick, but without a click. */
const DAMP_SECONDS = 0.15;

// Tone.Sampler can't fade out a note once its end is scheduled, so notes are played here directly.
async function sampledNode(
  id: InstrumentId,
  recordings: Record<string, string>,
  { length = '2n', release = 0.1 } = {}
): Promise<InstrumentNode> {
  const samples = await Promise.all(
    Object.entries(recordings).map(async ([note, url]) => ({
      midi: Tone.Frequency(note).toMidi(),
      buffer: await loadRecording(url)
    }))
  );
  // Notes are faded by hand, never with stop(), which first cancels what is already scheduled.
  // That makes a fading note swell up again, and right after start() it now and then cancels
  // the start as well, so the note stays silent.
  /** Every note still sounding, with the time its own fade ends. */
  const ringing = new Map<Tone.ToneBufferSource, number>();
  const damp = () => {
    ringing.forEach((end, source) => {
      const left = Math.max(0.01, end - Tone.now());
      source.output.gain.linearRampTo(0, Math.min(DAMP_SECONDS, left));
    });
    ringing.clear();
  };
  return {
    id,
    play(note, noteLength = length) {
      const midi = Tone.Frequency(note).toMidi();
      const nearest = samples.reduce((best, sample) =>
        Math.abs(sample.midi - midi) < Math.abs(best.midi - midi) ? sample : best
      );
      const source = new Tone.ToneBufferSource({
        url: nearest.buffer,
        playbackRate: Tone.intervalToFrequencyRatio(midi - nearest.midi),
        onended: () => ringing.delete(source)
      }).connect(getMasterNode());
      const end = Tone.now() + Tone.Time(noteLength).toSeconds();
      source.start().output.gain.setValueAtTime(1, end).linearRampToValueAtTime(0, end + release);
      ringing.set(source, end + release);
    },
    damp,
    // Notes clean up after themselves when they end; cutting them dead would click.
    dispose: damp
  };
}

function polysynthNode(): InstrumentNode {
  const synth = new Tone.PolySynth(Tone.Synth, {
    oscillator: { type: 'fatsawtooth', count: 3, spread: 30 },
    envelope: { attack: 0.05, decay: 0.2, sustain: 0.6, release: 0.4 },
    // As loud as the recordings, see TARGET_LOUDNESS.
    volume: -6
  }).connect(getMasterNode());
  return {
    id: 'synth',
    play: (note, length = '4n') => synth.triggerAttackRelease(note, length),
    damp: () => synth.releaseAll(),
    dispose: () => synth.dispose()
  };
}

const FACTORIES: Record<InstrumentId, () => InstrumentNode | Promise<InstrumentNode>> = {
  piano: () => sampledNode('piano', PIANO_RECORDINGS, { release: 1.2 }),
  guitar: () => sampledNode('guitar', recordingsOf('guitar-acoustic')),
  violin: () => sampledNode('violin', recordingsOf('violin')),
  cello: () => sampledNode('cello', recordingsOf('cello')),
  flute: () => sampledNode('flute', recordingsOf('flute')),
  trumpet: () => sampledNode('trumpet', recordingsOf('trumpet')),
  saxophone: () => sampledNode('saxophone', recordingsOf('saxophone')),
  harp: () => sampledNode('harp', recordingsOf('harp'), { length: '1n' }),
  xylophone: () => sampledNode('xylophone', recordingsOf('xylophone'), { length: '4n' }),
  synth: polysynthNode
};

/** Resolves once every note can play; rejects if any recording couldn't be loaded. */
export async function createInstrument(id: InstrumentId): Promise<InstrumentNode> {
  return FACTORIES[id]();
}
