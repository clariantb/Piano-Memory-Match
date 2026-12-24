<script lang="ts">
  import { formatTime } from '../lib/game/scoring';

  export let timeMs: number;
  export let moves: number;
  export let matched: number;
  export let total: number;
</script>

<div class="hud">
  <div class="stat">
    <span class="label">Time</span>
    <span class="value">{formatTime(timeMs)}</span>
  </div>
  <div class="divider"></div>
  <div class="stat">
    <span class="label">Moves</span>
    <span class="value">{moves}</span>
  </div>
  <div class="divider"></div>
  <div class="stat">
    <span class="label">Matched</span>
    <span class="value">{matched} <span class="of">/ {total}</span></span>
  </div>
</div>

<style>
  .hud {
    /* Shares out whatever room there is: fixed padding pushed the buttons beside it
       off narrow phones once Android enlarged the text. */
    flex: 0 1 300px;
    display: flex;
    align-items: center;
    justify-content: space-evenly;
    background: rgba(15, 9, 5, 0.5);
    border: 1px solid rgba(201, 165, 92, 0.3);
    border-radius: 999px;
    padding: 12px 8px;
    box-shadow: 0 6px 20px var(--shadow-soft), inset 0 1px 0 rgba(255, 255, 255, 0.04);
  }

  .stat {
    display: flex;
    flex-direction: column;
    align-items: center;
    white-space: nowrap;
  }

  .label {
    font-family: var(--font-sans);
    font-size: 10px;
    text-transform: uppercase;
    letter-spacing: 1.5px;
    color: var(--gold);
    margin-bottom: 2px;
  }

  .value {
    font-family: var(--font-serif);
    font-size: 22px;
    font-weight: 600;
    font-variant-numeric: lining-nums tabular-nums;
    color: var(--ivory);
  }

  .value .of {
    color: var(--ivory-dim);
    font-size: 16px;
  }

  .divider {
    width: 1px;
    height: 28px;
    background: rgba(201, 165, 92, 0.3);
  }

  @media (max-width: 560px) {
    .hud { flex-basis: 240px; padding: 12px 4px; }
    .label { letter-spacing: 1px; }
    .value { font-size: 18px; }
  }

  /* Phones in landscape: stacked, as part of the column beside the board. */
  @media (orientation: landscape) and (max-height: 560px) {
    .hud {
      flex: 1 1 0;
      max-height: 170px;
      flex-direction: column;
      padding: 4px 8px;
      border-radius: 22px;
    }
    .label { line-height: 1.3; margin: 0; }
    .value { font-size: 20px; line-height: 1.1; }
    .divider { width: 28px; height: 1px; }
  }
</style>
