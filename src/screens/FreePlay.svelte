<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { get } from 'svelte/store';
  import ScreenHeader from '../components/ScreenHeader.svelte';
  import WaveformViz from '../components/WaveformViz.svelte';
  import { currentScreen, selectedInstrument } from '../lib/stores/gameStore';
  import { selectInstrument, playNote, audioState } from '../lib/stores/audioStore';
  import { INSTRUMENTS, getInstrumentMeta } from '../lib/audio/instruments';
  import { CHROMATIC_2_OCT, noteLabel } from '../lib/audio/notes';
  import type { InstrumentId } from '../lib/types';

  $: meta = getInstrumentMeta($selectedInstrument);

  function pickInstrument(id: InstrumentId) {
    selectedInstrument.set(id);
    void selectInstrument(id);
  }

  function play(note: string) {
    void playNote(note);
  }

  // Fingers and the mouse play on pointerdown. The Enter key and screen readers only
  // send a click, which then has no click count.
  function handleClick(e: MouseEvent, note: string) {
    if (e.detail === 0) play(note);
  }

  const KEY_MAP: Record<string, string> = {
    a: 'C4', w: 'C#4', s: 'D4', e: 'D#4', d: 'E4',
    f: 'F4', t: 'F#4', g: 'G4', y: 'G#4', h: 'A4',
    u: 'A#4', j: 'B4', k: 'C5', o: 'C#5', l: 'D5',
    p: 'D#5'
  };

  function handleKey(e: KeyboardEvent) {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const note = KEY_MAP[e.key.toLowerCase()];
    if (note) {
      e.preventDefault();
      play(note);
    } else if (e.key === 'Escape') {
      currentScreen.set('main-menu');
    }
  }

  let picker: HTMLElement;

  onMount(() => {
    void selectInstrument(get(selectedInstrument));
    window.addEventListener('keydown', handleKey);
    // On phones the picker is one scrolling row, with the last instruments out of view.
    picker.querySelector('.active')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  });
  onDestroy(() => {
    window.removeEventListener('keydown', handleKey);
  });

  $: whites = CHROMATIC_2_OCT.filter((n) => !n.includes('#'));
  // Each sharp sits on the boundary after white key `slot`; the CSS turns
  // that slot into a position, so the keyboard can stretch to any width.
  $: sharps = CHROMATIC_2_OCT
    .filter((note) => note.includes('#'))
    .map((note) => ({ note, slot: whites.indexOf(note.replace(/#/, '')) + 1 }))
    .filter(({ slot }) => slot > 0 && slot < whites.length)
    .map(({ note, slot }) => ({ note, slot, label: noteLabel(note) }));
</script>

<section class="screen page">
  <ScreenHeader eyebrow="Improvise" title="Free Play">
    Tap the keys to play<span class="keyboard-only">, or use your computer keyboard (A–K, white keys)</span>.
  </ScreenHeader>

  <div class="picker" bind:this={picker}>
    {#each INSTRUMENTS as inst}
      <button
        class="chip press"
        class:active={$selectedInstrument === inst.id}
        style:--accent={inst.accent}
        aria-pressed={$selectedInstrument === inst.id}
        on:click={() => pickInstrument(inst.id)}
      >
        <span class="ico">{inst.symbol}</span>
        {inst.name}
      </button>
    {/each}
  </div>

  <div class="viz-wrap">
    <WaveformViz height={80} color={meta.accent} />
  </div>

  {#if $audioState.failed}
    <p class="error" role="alert">
      Couldn't load this instrument. Tap it to try again.
    </p>
  {/if}

  <div class="keyboard" class:tuning={!$audioState.current} style:--whites={whites.length}>
    <div class="keys">
      <div class="naturals">
        {#each whites as note}
          <button
            class="key natural"
            on:pointerdown={() => play(note)}
            on:click={(e) => handleClick(e, note)}
          >
            <span>{noteLabel(note)}</span>
          </button>
        {/each}
      </div>
      {#each sharps as s}
        <button
          class="key sharp"
          style:--slot={s.slot}
          on:pointerdown={() => play(s.note)}
          on:click={(e) => handleClick(e, s.note)}
        >
          <span>{s.label}</span>
        </button>
      {/each}
    </div>
  </div>
</section>

<style>
  .page {
    --side: 24px;
    max-width: 1000px;
    margin: 0 auto;
    padding: 0 var(--side) 80px;
    width: 100%;
  }

  .picker {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    justify-content: center;
    margin-bottom: 28px;
  }
  .chip {
    --accent: var(--gold);
    background: rgba(42, 26, 15, 0.5);
    border: 1px solid rgba(201, 165, 92, 0.25);
    color: var(--ivory-dim);
    padding: 8px 16px;
    border-radius: 999px;
    font-size: 13px;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    transition: var(--transition);
    transition-property: background-color, border-color, color, scale;
  }
  .chip .ico {
    color: var(--accent);
    font-family: var(--font-serif);
    font-size: 16px;
  }
  @media (hover: hover) {
    .chip:hover {
      border-color: var(--accent);
      color: var(--ivory);
    }
  }
  .chip.active {
    background: var(--accent);
    color: var(--walnut-deep);
    border-color: var(--accent);
  }
  .chip.active .ico { color: var(--walnut-deep); }

  .viz-wrap {
    max-width: 700px;
    margin: 0 auto 28px;
    opacity: 0.7;
  }

  .keyboard {
    --gap: 4px;
    --white-w: calc((100% - (var(--whites) - 1) * var(--gap)) / var(--whites));
    background: rgba(15, 9, 5, 0.5);
    border: 1px solid var(--gold-dim);
    border-radius: 10px;
    padding: clamp(8px, 2.5vw, 20px);
    box-shadow: 0 8px 24px var(--shadow);
    width: 100%;
    max-width: 760px;
    margin: 0 auto;
  }
  .keyboard.tuning .keys { opacity: 0.45; }
  .error {
    margin: 0 0 16px;
    font-size: 14px;
    color: var(--gold-bright);
    text-align: center;
  }
  .keys {
    position: relative;
    transition: opacity var(--transition);
  }
  .naturals {
    display: flex;
    gap: var(--gap);
    position: relative;
    z-index: 1;
  }

  .key {
    border-radius: 0 0 6px 6px;
    display: flex;
    align-items: flex-end;
    justify-content: center;
    padding-bottom: 12px;
    font-family: var(--font-serif);
    transition: all 80ms;
    touch-action: none;
  }
  .key.natural {
    background: linear-gradient(180deg, var(--ivory) 0%, #e3d4ad 100%);
    border: 1px solid var(--gold-dim);
    color: var(--walnut);
    flex: 1 1 0;
    min-width: 0;
    height: clamp(120px, 34vh, 200px);
    font-size: 14px;
    box-shadow: 0 4px 0 var(--gold-dim), 0 6px 14px var(--shadow);
  }
  .key.natural:active {
    transform: translateY(2px);
    box-shadow: 0 2px 0 var(--gold-dim);
  }
  .key.sharp {
    --sharp-w: calc(var(--white-w) * 0.66);
    position: absolute;
    top: 0;
    /* Centred on the gap between white key `slot - 1` and `slot`. */
    left: calc(var(--slot) * (var(--white-w) + var(--gap)) - var(--gap) / 2 - var(--sharp-w) / 2);
    width: var(--sharp-w);
    background: linear-gradient(180deg, #2a1a0f 0%, #1a0d04 100%);
    border: 1px solid var(--walnut-deep);
    color: var(--gold-bright);
    height: 62%;
    border-radius: 0 0 4px 4px;
    box-shadow: 0 3px 0 #0a0502, 0 5px 12px var(--shadow);
    font-size: 11px;
    padding-bottom: 8px;
    z-index: 2;
  }
  .key.sharp:active {
    transform: translateY(1px);
    box-shadow: 0 2px 0 #0a0502;
  }

  /* Phones: one scrolling row of instruments, and the keys take the height that is left.
     Dragging on a key plays it, so a keyboard that ran off the screen would be hard to scroll to. */
  @media (max-width: 480px), (max-height: 560px) {
    .page {
      display: flex;
      flex-direction: column;
      height: calc(100dvh - env(safe-area-inset-top) - env(safe-area-inset-bottom));
      padding-bottom: 16px;
    }
    .picker {
      flex-shrink: 0;
      flex-wrap: nowrap;
      justify-content: flex-start;
      overflow-x: auto;
      /* Out to the screen edge, so a chip that is cut off reads as more to come. */
      margin: 0 calc(-1 * var(--side)) 12px;
      padding: 0 var(--side) 4px;
    }
    .chip { flex-shrink: 0; }
    .keyboard { flex: 0 1 222px; min-height: 120px; }
    .keys, .naturals, .key.natural { height: 100%; }
  }

  /* Narrow phones in portrait: tighter keys, smaller labels. */
  @media (max-width: 480px) {
    .page { --side: 12px; }
    .keyboard { --gap: 2px; }
    .key.natural { font-size: 12px; padding-bottom: 8px; }
    .key.sharp { font-size: 9px; padding-bottom: 6px; }
    .chip { padding: 8px 12px; }
  }

  /* Phones in landscape: every bit of height goes to the keys. */
  @media (max-height: 560px) {
    .viz-wrap { display: none; }
    .keyboard { padding: 10px; }
  }
</style>
