<script lang="ts">
  let { correct }: { correct: boolean } = $props();
</script>

<svg class="hand-drawn-grade-mark" viewBox="0 0 32 32" aria-hidden="true">
  {#if correct}
    <path
      class="pen-stroke"
      d="M4.5 16.8 Q7.2 17.4 9 20.2 Q10.6 22.6 11.9 25.8 Q14.2 18.4 19 11.6 Q23 6.2 29 2.6"
    />
  {:else}
    <path class="pen-stroke" d="M6.2 5.4 Q11.5 10.2 16.4 16.3 Q21.2 22.1 26.8 27.4" />
    <path
      class="pen-stroke lighter-stroke"
      d="M25.4 4.6 Q19.8 10.5 15.2 16.8 Q11.2 22.2 7.4 27.9"
    />
  {/if}
</svg>

<style>
  .hand-drawn-grade-mark {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
  }

  .pen-stroke {
    fill: none;
    stroke: currentColor;
    stroke-width: 3.6;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .lighter-stroke {
    stroke-width: 3;
  }
</style>
