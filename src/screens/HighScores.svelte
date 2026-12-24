<script lang="ts">
  import Button from '../components/Button.svelte';
  import ScreenHeader from '../components/ScreenHeader.svelte';
  import { currentScreen } from '../lib/stores/gameStore';
  import { loadScores } from '../lib/storage';
  import { INSTRUMENTS } from '../lib/audio/instruments';
  import { DIFFICULTIES, formatTime, findBestScore } from '../lib/game/scoring';

  const scores = loadScores();
</script>

<section class="screen page">
  <ScreenHeader eyebrow="The Programme" title="High Scores">
    Best performance per instrument &amp; difficulty.
  </ScreenHeader>

  {#if scores.length === 0}
    <div class="empty">
      <p class="italic serif muted">No performances recorded yet. Play a game to begin the programme.</p>
      <Button variant="primary" on:click={() => currentScreen.set('instrument-select')}>Begin</Button>
    </div>
  {:else}
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Instrument</th>
            {#each DIFFICULTIES as d}
              <th>{d.label}</th>
            {/each}
          </tr>
        </thead>
        <tbody>
          {#each INSTRUMENTS as inst}
            <tr>
              <td class="inst">
                <span class="symbol" style:color={inst.accent}>{inst.symbol}</span>
                {inst.name}
              </td>
              {#each DIFFICULTIES as d}
                {@const best = findBestScore(scores, inst.id, d.id)}
                <td>
                  {#if best}
                    <div class="cell">
                      <span class="stars">{'★'.repeat(best.stars)}<span class="dim">{'★'.repeat(3 - best.stars)}</span></span>
                      <!-- Moves first: they decide which game was best, time only breaks a tie. -->
                      <span class="moves">{best.moves} <small>moves</small></span>
                      <span class="time">{formatTime(best.timeMs)}</span>
                    </div>
                  {:else}
                    <span class="dash">—</span>
                  {/if}
                </td>
              {/each}
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
</section>

<style>
  .page {
    max-width: 980px;
    margin: 0 auto;
    padding: 0 24px 80px;
    width: 100%;
  }

  .empty {
    text-align: center;
    padding: clamp(12px, 6vh, 60px) 20px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 20px;
  }

  .table-wrap {
    overflow-x: auto;
    background: rgba(15, 9, 5, 0.4);
    border: 1px solid rgba(201, 165, 92, 0.2);
    border-radius: 10px;
  }
  table {
    width: 100%;
    border-collapse: collapse;
  }
  th {
    background: rgba(201, 165, 92, 0.12);
    color: var(--gold-bright);
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 1.5px;
    padding: 14px 16px;
    text-align: left;
    border-bottom: 1px solid var(--gold-dim);
  }
  td {
    padding: 14px 16px;
    border-bottom: 1px solid rgba(201, 165, 92, 0.08);
    color: var(--ivory);
    vertical-align: middle;
  }
  tr:last-child td { border-bottom: none; }

  .inst {
    font-family: var(--font-serif);
    font-size: 16px;
    color: var(--gold-bright);
  }
  .symbol {
    font-family: var(--font-serif);
    font-size: 22px;
    margin-right: 8px;
  }
  .cell {
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: 13px;
  }
  .stars { color: var(--gold-bright); }
  .stars .dim { color: rgba(201, 165, 92, 0.2); }
  .moves { font-family: var(--font-serif); font-size: 16px; color: var(--ivory); }
  .moves small { font-family: var(--font-sans); font-size: 11px; color: var(--ivory-dim); }
  .time { color: var(--ivory-dim); font-size: 12px; }
  .dash { color: var(--ivory-dim); opacity: 0.4; }

  /* All four difficulties fit side by side: a table cut off at the edge of a phone looks complete. */
  @media (max-width: 680px) {
    table { table-layout: fixed; }
    th, td { padding: 10px 0 10px 4px; }
    th {
      font-size: 10px;
      letter-spacing: 0;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    th:first-child { width: 28.5%; }
    th:first-child, .inst { padding-left: 6px; }
    .inst { font-size: 15px; }
    .symbol { display: block; margin: 0; }
  }

  @media (max-width: 480px) {
    .page { padding: 0 12px 40px; }
  }
</style>
