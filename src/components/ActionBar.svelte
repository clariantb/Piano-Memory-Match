<footer>
  <slot />
</footer>

<style>
  footer {
    display: flex;
    justify-content: center;
    padding-bottom: 80px;
  }

  /* Phones and small tablets: the main action stays in reach without scrolling to the end. */
  @media (max-width: 900px), (max-height: 560px) {
    footer {
      position: sticky;
      bottom: 0;
      /* Runs on behind the phone's own navigation bar, with the button above it. */
      padding: 12px 0 calc(12px + env(safe-area-inset-bottom));
      margin-bottom: calc(-1 * env(safe-area-inset-bottom));
    }
    footer::before {
      content: '';
      position: absolute;
      /* Out to the screen edge, or the glow of a selected card would show beside it. */
      inset: -24px -16px 0;
      z-index: -1;
      background: linear-gradient(to top, var(--walnut-deep) calc(100% - 24px), transparent);
      /* What shows through the fade can still be tapped. */
      pointer-events: none;
      /* The scroll timeline only runs on a page that scrolls. On one that fits, nothing passes
         behind the bar and its background would show as a dark patch below the content. */
      opacity: 0;
      animation: backdrop linear both;
      animation-timeline: scroll(root);
    }
  }
  @keyframes backdrop {
    from, to { opacity: 1; }
  }
</style>
