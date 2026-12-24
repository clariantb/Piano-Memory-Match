<script lang="ts">
  import ScreenHeader from '../components/ScreenHeader.svelte';
</script>

<section class="screen page">
  <ScreenHeader eyebrow="Programme Notes" title="How to Play" />

  <div class="content">
    <ol class="steps">
      <li>
        <h3>Choose your instrument</h3>
        <p>Ten voices, each with its own timbre — grand piano, acoustic guitar, violin, cello, silver flute, trumpet, saxophone, concert harp, xylophone, and polysynth.</p>
      </li>
      <li>
        <h3>Pick a difficulty</h3>
        <p>Easy starts you at four pairs, Expert deals sixteen. From Hard on, sharps join in.</p>
      </li>
      <li>
        <h3>Flip two cards</h3>
        <p>Every card plays a note. Find the two that sound the same: they stay face up. Each two cards you turn count as one move, and there's no need to wait for a wrong pair to turn back.</p>
      </li>
      <li>
        <h3>Listen again</h3>
        <p>Tap a face-up card to hear it once more, or the button with two notes to hear your last pair. C<sub>4</sub> and C<sub>5</sub> share a letter, but they are different notes.</p>
      </li>
      <li>
        <h3>Earn stars</h3>
        <p>Each difficulty shows how many moves earn three stars. Up to half as many again earns two, and finishing always earns one. Fewer moves beat a faster time.</p>
      </li>
    </ol>

    <aside class="tip">
      <h3>Try Match by Ear</h3>
      <p>
        Toggle <em>Match by Ear</em> in Settings to hide a note's name until you've found its pair.
        You'll match by listening alone — the standout challenge of a music memory game.
      </p>
    </aside>

    <aside class="tip keyboard-only">
      <h3>Keyboard shortcuts</h3>
      <ul>
        <li><kbd>Tab</kbd> &amp; <kbd>Space</kbd> — navigate and flip cards</li>
        <li><kbd>R</kbd> — replay the most recent pair you flipped</li>
        <li><kbd>Esc</kbd> — pause the game</li>
      </ul>
    </aside>
  </div>
</section>

<style>
  .page {
    max-width: 680px;
    margin: 0 auto;
    padding: 0 24px 80px;
    width: 100%;
  }

  .content {
    display: flex;
    flex-direction: column;
    gap: 24px;
  }

  .steps {
    list-style: none;
    padding: 0;
    margin: 0;
    counter-reset: ord;
    display: flex;
    flex-direction: column;
    gap: 18px;
  }
  .steps li {
    position: relative;
    padding: 20px 24px 20px 70px;
    counter-increment: ord;
    background: rgba(42, 26, 15, 0.5);
    border: 1px solid rgba(201, 165, 92, 0.2);
    border-radius: 10px;
  }
  .steps li::before {
    content: counter(ord, upper-roman);
    position: absolute;
    left: 20px;
    top: 20px;
    font-family: var(--font-serif);
    font-style: italic;
    font-size: 24px;
    color: var(--gold);
    min-width: 32px;
  }
  .steps h3 {
    font-size: 17px;
    margin: 0 0 4px;
    color: var(--gold-bright);
    font-family: var(--font-serif);
  }
  .steps p {
    margin: 0;
    color: var(--ivory-dim);
    font-size: 14px;
  }

  .tip {
    background: rgba(15, 9, 5, 0.5);
    border-left: 3px solid var(--gold);
    padding: 18px 24px;
    border-radius: 6px;
  }
  .tip h3 {
    font-size: 14px;
    text-transform: uppercase;
    letter-spacing: 2px;
    color: var(--gold);
    margin: 0 0 8px;
    font-family: var(--font-sans);
    font-weight: 600;
  }
  .tip p, .tip ul {
    margin: 0;
    color: var(--ivory-dim);
    font-size: 14px;
  }
  .tip ul {
    list-style: none;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .tip ul li::before {
    content: '◆';
    color: var(--gold-dim);
    margin-right: 8px;
    font-size: 10px;
  }
  @media (max-width: 480px) {
    .page { padding: 0 16px 40px; }
    .steps li { padding: 16px 16px 16px 56px; }
    .steps li::before { left: 14px; top: 16px; }
  }

  kbd {
    font-family: var(--font-sans);
    background: rgba(201, 165, 92, 0.12);
    border: 1px solid var(--gold-dim);
    padding: 1px 6px;
    border-radius: 3px;
    font-size: 11px;
    color: var(--gold-bright);
  }
</style>
