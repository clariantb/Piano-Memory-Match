<script lang="ts" context="module">
  const ruler = document.createElement('canvas').getContext('2d')!;
  ruler.font = '100px serif';
</script>

<script lang="ts">
  export let symbol: string;

  // These symbols come from whichever font the device has, each with its own size and
  // position. Measuring the ink lets every one of them fill its box and sit in the middle.
  // SVG text also ignores Android's font size setting, so it never outgrows the card.
  $: ink = ruler.measureText(symbol);
  $: viewBox = [
    -ink.actualBoundingBoxLeft,
    -ink.actualBoundingBoxAscent,
    ink.actualBoundingBoxLeft + ink.actualBoundingBoxRight,
    ink.actualBoundingBoxAscent + ink.actualBoundingBoxDescent
  ].join(' ');
</script>

<svg {viewBox} aria-hidden="true"><text>{symbol}</text></svg>

<style>
  svg {
    width: 100%;
    height: 100%;
    fill: currentColor;
    font: 100px serif;
  }
</style>
