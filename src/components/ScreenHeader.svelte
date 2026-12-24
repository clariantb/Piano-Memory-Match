<script lang="ts">
  import { currentScreen } from '../lib/stores/gameStore';
  import type { Screen } from '../lib/types';

  export let eyebrow: string;
  export let title: string;
  export let back: Screen = 'main-menu';
  export let backLabel = 'Menu';
</script>

<header>
  <button class="back press" on:click={() => currentScreen.set(back)}>← {backLabel}</button>
  <div class="eyebrow">{eyebrow}</div>
  <!-- As wide as the back button, so the line between them stays centred. -->
  <span class="back balance" aria-hidden="true">← {backLabel}</span>
  <h1>{title}</h1>
  {#if $$slots.default}
    <p class="lede"><slot /></p>
  {/if}
</header>

<style>
  header {
    display: grid;
    /* A column of its own for the back button: large text wraps beside it, not over it.
       The balancing column gives way first when the text is too large for all three. */
    grid-template-columns: auto 1fr minmax(0, auto);
    column-gap: 4px;
    padding-top: 32px;
    margin-bottom: 36px;
    text-align: center;
  }

  .back {
    grid-area: 1 / 1;
    align-self: start;
    /* Reaches down beside the title without pushing it lower. */
    margin-bottom: -20px;
    position: relative;
    z-index: 1;
    display: flex;
    align-items: center;
    min-height: 44px;
    padding: 0 0 0 12px;
    color: var(--ivory-dim);
    font-size: 14px;
    line-height: 1.2;
    white-space: nowrap;
    transition: var(--transition);
    transition-property: color, scale;
  }
  .balance {
    grid-column: 3;
    overflow: hidden;
    visibility: hidden;
  }
  @media (hover: hover) {
    .back:hover { color: var(--gold-bright); }
  }

  .eyebrow {
    grid-area: 1 / 2;
    /* The last letter's spacing would push the text off centre. */
    margin: 0 -4px 8px 0;
    font-size: 11px;
    letter-spacing: 4px;
    text-transform: uppercase;
    color: var(--gold);
  }
  h1 {
    grid-area: 2 / 1 / auto / -1;
    font-size: clamp(32px, 5vw, 44px);
  }
  .lede {
    grid-column: 1 / -1;
    margin: 8px 0 0;
    font-family: var(--font-serif);
    font-style: italic;
    color: var(--ivory-dim);
  }

  @media (max-width: 480px) {
    header { padding-top: 20px; }
  }

  /* Short screens (phones in landscape): one line, to leave room for the content. */
  @media (max-height: 560px) {
    header {
      align-items: center;
      padding-top: 12px;
      margin-bottom: 12px;
    }
    .back { margin-bottom: 0; }
    .eyebrow, .lede { display: none; }
    h1 {
      grid-area: 1 / 2;
      font-size: 26px;
    }
  }
</style>
