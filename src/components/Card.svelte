<script lang="ts">
  import type { Card } from '../lib/types';
  import type { InstrumentMeta } from '../lib/types';
  import { noteLabel } from '../lib/audio/notes';

  export let card: Card;
  export let meta: InstrumentMeta;
  export let matchByEar = false;
  export let showLabels = true;
  export let disabled = false;

  $: revealed = card.state === 'revealed';
  $: matched = card.state === 'matched';
  $: hideFace = matchByEar && !matched;
  $: faceText = hideFace ? meta.symbol : showLabels ? noteLabel(card.note) : '·';
</script>

<button
  class="card"
  class:flipped={revealed || matched}
  class:matched
  class:hide-face={hideFace}
  disabled={disabled || matched}
  aria-label={`Card ${card.id + 1}${matched ? ', matched' : revealed ? ', revealed' : ''}`}
  on:click
  on:keydown
>
  <div class="inner">
    <div class="face back" style:background={meta.cardBackGradient}>
      <span class="monogram" style:color={meta.accent}>{meta.cardBackMonogram}</span>
      <span class="filigree tl">◆</span>
      <span class="filigree tr">◆</span>
      <span class="filigree bl">◆</span>
      <span class="filigree br">◆</span>
    </div>
    <div class="face front">
      <span class="note">{faceText}</span>
      {#if matched}
        <span class="match-mark">✓</span>
      {/if}
    </div>
  </div>
</button>

<style>
  .card {
    width: 100%;
    height: 100%;
    padding: 0;
    background: none;
    perspective: 1000px;
    border-radius: 10px;
    cursor: pointer;
    display: block;
    transition: transform var(--transition);
    /* Sizes inside the card scale with the card itself (cqmin units). */
    container-type: size;
  }
  .card:disabled { cursor: default; }
  @media (hover: hover) {
    .card:not(:disabled):not(.flipped):hover .inner { transform: translateY(-2px) scale(1.01); }
  }
  .card.flipped .inner { transform: rotateY(180deg); }

  .inner {
    position: relative;
    width: 100%;
    height: 100%;
    transition: transform var(--flip-duration) cubic-bezier(0.4, 0, 0.2, 1);
    transform-style: preserve-3d;
  }

  .face {
    position: absolute;
    inset: 0;
    backface-visibility: hidden;
    border-radius: 10px;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 6px 16px var(--shadow), inset 0 1px 0 rgba(255, 255, 255, 0.06);
  }

  .back {
    border: 1px solid var(--gold-dim);
    overflow: hidden;
  }

  .back::before {
    content: '';
    position: absolute;
    inset: clamp(4px, 6cqmin, 8px);
    border: 1px solid rgba(201, 165, 92, 0.3);
    border-radius: 5px;
    pointer-events: none;
  }

  .back::after {
    content: '';
    position: absolute;
    inset: clamp(7px, 11cqmin, 14px);
    border: 1px solid rgba(201, 165, 92, 0.12);
    border-radius: 3px;
    pointer-events: none;
  }

  .monogram {
    font-family: var(--font-serif);
    font-size: clamp(18px, 42cqmin, 60px);
    text-shadow: 0 2px 10px rgba(0, 0, 0, 0.65);
    z-index: 1;
    line-height: 1;
  }

  .filigree {
    position: absolute;
    font-size: clamp(5px, 6cqmin, 9px);
    color: var(--gold);
    opacity: 0.55;
    z-index: 1;
  }
  .filigree { --edge: clamp(6px, 10cqmin, 14px); }
  .filigree.tl { top: var(--edge); left: var(--edge); }
  .filigree.tr { top: var(--edge); right: var(--edge); }
  .filigree.bl { bottom: var(--edge); left: var(--edge); }
  .filigree.br { bottom: var(--edge); right: var(--edge); }
  @container (max-width: 64px) {
    .filigree, .back::after { display: none; }
  }

  .front {
    background: linear-gradient(180deg, var(--ivory) 0%, #ede0c2 100%);
    color: var(--walnut);
    border: 1px solid var(--gold);
    transform: rotateY(180deg);
    flex-direction: column;
    gap: 4px;
  }

  .front .note {
    font-family: var(--font-serif);
    font-weight: 600;
    font-size: clamp(16px, 38cqmin, 52px);
    line-height: 1;
  }

  .hide-face.flipped .front {
    background: linear-gradient(180deg, #2a1a0f 0%, #1a0f08 100%);
    color: var(--gold-bright);
    border-color: var(--gold);
  }
  .hide-face .front .note { font-family: var(--font-serif); }

  .matched .front {
    background: linear-gradient(180deg, #f5ecd9 0%, #d4c894 100%);
    border-color: var(--gold-bright);
    box-shadow: 0 0 0 2px var(--gold-bright), 0 8px 24px rgba(201, 165, 92, 0.35);
  }

  .match-mark {
    position: absolute;
    top: clamp(3px, 5cqmin, 8px);
    right: clamp(4px, 7cqmin, 10px);
    color: var(--emerald);
    font-size: clamp(10px, 12cqmin, 16px);
    font-weight: 600;
  }
</style>
