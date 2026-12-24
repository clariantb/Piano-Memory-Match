import { INSTRUMENT_IDS } from './types';
import type { PersistedData, SavedGame, ScoreEntry, Settings, Setup } from './types';
import { DIFFICULTIES } from './game/scoring';

const KEY = 'piano-memory-match:v1';
/**
 * Apart from the rest, because it is written again with every card. Raise the version
 * when GameState changes shape: an old board is then dropped instead of breaking the menu.
 */
const GAME_KEY = 'piano-memory-match:game:v1';
const CURRENT_SCHEMA = 1;

export const DEFAULT_SETTINGS: Settings = {
  volume: 0.7,
  muted: false,
  reducedMotion: 'auto',
  matchByEar: false,
  showNoteLabels: true,
  theme: 'concert-hall'
};

export const DEFAULT_SETUP: Setup = { instrument: 'piano', difficulty: 'medium' };

const EMPTY: PersistedData = {
  schemaVersion: CURRENT_SCHEMA,
  settings: DEFAULT_SETTINGS,
  setup: null,
  scores: []
};

function safeStorage(): Storage | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage;
  } catch {
    return null;
  }
}

export function loadAll(): PersistedData {
  const storage = safeStorage();
  if (!storage) return { ...EMPTY };
  try {
    const raw = storage.getItem(KEY);
    if (!raw) return { ...EMPTY };
    const parsed = JSON.parse(raw) as Partial<PersistedData>;
    return migrate(parsed);
  } catch {
    return { ...EMPTY };
  }
}

export function migrate(data: Partial<PersistedData>): PersistedData {
  const scores = Array.isArray(data.scores) ? data.scores : [];
  const settings: Settings = { ...DEFAULT_SETTINGS, ...(data.settings ?? {}) };
  return {
    schemaVersion: CURRENT_SCHEMA,
    settings,
    setup: data.setup ? validSetup(data.setup) : null,
    scores
  };
}

// An instrument or difficulty can be dropped in an update, so check a saved one still exists.
function validSetup(saved: Setup): Setup {
  return {
    instrument: INSTRUMENT_IDS.find((id) => id === saved.instrument) ?? DEFAULT_SETUP.instrument,
    difficulty:
      DIFFICULTIES.find((d) => d.id === saved.difficulty)?.id ?? DEFAULT_SETUP.difficulty
  };
}

export function saveAll(data: PersistedData): void {
  const storage = safeStorage();
  if (!storage) return;
  try {
    storage.setItem(KEY, JSON.stringify(data));
  } catch {
    // quota exceeded or denied; ignore
  }
}

export function loadSettings(): Settings {
  return loadAll().settings;
}

export function saveSettings(settings: Settings): void {
  const data = loadAll();
  saveAll({ ...data, settings });
}

export function loadSetup(): Setup | null {
  return loadAll().setup;
}

export function saveSetup(setup: Setup): void {
  const data = loadAll();
  saveAll({ ...data, setup });
}

export function loadSavedGame(): SavedGame | null {
  try {
    const saved = JSON.parse(safeStorage()?.getItem(GAME_KEY) ?? 'null') as SavedGame | null;
    if (!saved) return null;
    const { instrument, difficulty } = validSetup(saved);
    return instrument === saved.instrument && difficulty === saved.difficulty ? saved : null;
  } catch {
    return null;
  }
}

export function storeSavedGame(savedGame: SavedGame | null): void {
  try {
    if (savedGame) safeStorage()?.setItem(GAME_KEY, JSON.stringify(savedGame));
    else safeStorage()?.removeItem(GAME_KEY);
  } catch {
    // quota exceeded or denied; ignore
  }
}

export function loadScores(): ScoreEntry[] {
  return loadAll().scores;
}

export function saveScore(entry: ScoreEntry): void {
  const data = loadAll();
  saveAll({ ...data, scores: [...data.scores, entry] });
}

export function clearScores(): void {
  const data = loadAll();
  saveAll({ ...data, scores: [] });
}
