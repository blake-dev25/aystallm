<script lang="ts">
  import type { Snippet } from 'svelte';

  let { children }: { children: Snippet } = $props();
</script>

<div class="desk-surface" aria-hidden="true"></div>

<main class="desk">
  {@render children()}
</main>

<style>
  .desk-surface {
    position: fixed;
    inset: 0;
    z-index: -1;
    background-color: var(--color-desk-wood);
    background-image:
      radial-gradient(ellipse at 50% 35%, transparent 45%, var(--color-desk-shadow) 100%),
      image-set(
        url('../assets/desk-teak-wood.avif') type('image/avif'),
        url('../assets/desk-teak-wood.webp') type('image/webp')
      );
    background-size:
      100% 100%,
      1024px 1024px;
  }

  .desk {
    --desk-gutter: clamp(0.5rem, 3vw, 2.5rem);

    container: desk / inline-size;
    position: relative;
    display: grid;
    justify-items: center;
    align-content: center;
    gap: var(--space-5);
    box-sizing: border-box;
    min-height: 100dvh;
    padding: var(--desk-gutter);
    overflow-x: clip;
  }

  @media (width < 612px) {
    .desk-surface {
      display: none;
    }

    .desk {
      --desk-gutter: 0px;

      align-content: normal;
      gap: 0;
    }
  }
</style>
