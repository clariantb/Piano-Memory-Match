<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { getAnalyser } from '../lib/audio/engine';

  export let height = 80;
  export let color = '#c9a55c';

  let canvas: HTMLCanvasElement | undefined;
  let raf: number | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let flat = false;
  // A flat line isn't repainted, so a new instrument's colour would wait for its first note.
  $: if (color) flat = false;

  function draw() {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    // Phones often have a fractional pixel ratio, but canvas sizes are whole
    // numbers; without rounding the canvas would be rebuilt on every frame.
    const pixelW = Math.round(w * dpr);
    const pixelH = Math.round(h * dpr);
    const resized = canvas.width !== pixelW || canvas.height !== pixelH;

    const data = getAnalyser().getValue() as Float32Array;
    const silent = data.every((v) => Math.abs(v) < 0.001);
    // Repainting a flat line at full speed would drain the battery all through the game
    // for nothing, so while it is silent only listen now and then for the next note.
    if (silent && flat && !resized) {
      timer = setTimeout(draw, 50);
      return;
    }
    flat = silent;

    if (resized) {
      canvas.width = pixelW;
      canvas.height = pixelH;
      ctx.scale(dpr, dpr);
    }
    ctx.clearRect(0, 0, w, h);

    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, 'rgba(201,165,92,0)');
    grad.addColorStop(0.5, color);
    grad.addColorStop(1, 'rgba(201,165,92,0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const mid = h / 2;
    for (let i = 0; i < data.length; i++) {
      const x = (i / (data.length - 1)) * w;
      const y = mid + data[i] * mid * 0.85;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    raf = requestAnimationFrame(draw);
  }

  onMount(() => {
    raf = requestAnimationFrame(draw);
  });
  onDestroy(() => {
    if (raf !== undefined) cancelAnimationFrame(raf);
    clearTimeout(timer);
  });
</script>

<canvas bind:this={canvas} style:height="{height}px"></canvas>

<style>
  canvas {
    display: block;
    width: 100%;
  }
</style>
