# Piano Memory Match

A music memory match game. Flip pairs of cards and match them by sound — across ten sampled instruments, four difficulties, and an optional ear-training mode where labels are hidden and you match by listening alone.


## Features

- **Ten instruments** — piano, guitar, violin, cello, flute, trumpet, saxophone, harp and xylophone recordings, plus a synth
- **Four difficulties** — 4, 8, 12, or 16 pairs (Hard and Expert include sharps)
- **Main menu** with Play, Free Play, High Scores, Settings, and How to Play
- **Match by Ear mode** — note names stay hidden; identify pairs by sound
- **Free Play** — virtual keyboard with the chosen instrument, no game loop
- **Waveform visualization** synced to the master audio output
- **Star rating** (3/2/1) based on moves vs. par, with personal-best tracking per instrument + difficulty
- **3D card flip** that respects `prefers-reduced-motion`
- **Pause menu** with resume/restart/main menu, Esc-bindable; an unfinished game can be continued later, even after the app was closed
- **Confetti + fanfare** on win, with a "replay matched notes" melody button
- **Keyboard navigation** — Tab/Space to flip, R to hear the last pair again, Esc to pause
- **Persistent settings + scores** via `localStorage`
- **Portrait and landscape** layouts: the board turns sideways to fit the screen, with ≥44px touch targets
- **Installable and offline**: a PWA on the web, plus an **Android app** built with Capacitor (see [ANDROID.md](ANDROID.md))

## Development

```bash
npm install
npm run dev          # vite dev server at http://localhost:5173
npm run test         # vitest unit tests (engine / game store / shuffle / scoring / storage)
npm run check        # svelte-check + typescript
npm run build        # type-check + production build to dist/
npm run preview      # preview the production build
npm run android:sync # build + copy into the Android project (then: npm run android:open)
```

Android builds, signing and releases are covered in [ANDROID.md](ANDROID.md).

## Architecture

```
src/
├── lib/
│   ├── game/      — pure FSM, scoring, seeded shuffle (unit-tested)
│   ├── audio/     — Tone.js engine singleton, instrument factory, note tables
│   ├── stores/    — Svelte stores for game / audio / settings / prefs
│   ├── storage.ts — localStorage facade with schema versioning
│   ├── native.ts  — Android back button, haptics, auto-pause (Capacitor)
│   └── types.ts
├── screens/       — one Svelte component per top-level screen
├── components/    — Card, Hud, Button, ScreenHeader, ActionBar, MusicSymbol, WaveformViz, Confetti
└── App.svelte     — store-driven screen router
```

The match logic lives in `src/lib/game/engine.ts` as a pure finite state machine (`idle → firstFlipped → resolving → won`), which is what makes it unit-testable and what eliminates the race-condition bug in the v1 click handler.

Timing and saving live in `src/lib/stores/gameStore.ts`: it settles revealed pairs, saves the score once, and keeps an unfinished game so it can be continued.

Audio is a single Tone.js `AudioContext` unlocked on first interaction. The piano uses the original mp3s and the other instruments the recordings from the `tonejs-instrument-*-mp3` packages, pitch-shifted to fill gaps; only the synth is generated. Recordings are prepared as they load (`src/lib/audio/instruments.ts`): leading silence is cut so a note answers a tap at once, and every note is brought to the same loudness.

## Tech

- [Svelte 4](https://svelte.dev) + TypeScript
- [Vite 5](https://vitejs.dev)
- [Tone.js 15](https://tonejs.github.io) for audio
- [canvas-confetti](https://www.kirilv.com/canvas-confetti/) for the win effect
- [Vitest](https://vitest.dev) for unit tests

## License

MIT.
