<script lang="ts">
  import type { Snippet } from 'svelte';

  let { children }: { children: Snippet } = $props();
</script>

<div class="sticky-note">
  <div class="sticky-note-paper">{@render children()}</div>
</div>

<style>
  .sticky-note {
    position: absolute;
    top: -0.25rem;
    bottom: -1.25rem;
    left: -0.5rem;
    z-index: 1;
    aspect-ratio: 1;
    transform: rotate(-1.5deg);
  }

  .sticky-note::before {
    content: '';
    position: absolute;
    inset: 0.5rem 0.25rem -0.35rem;
    z-index: -1;
    background: linear-gradient(to bottom, transparent, rgb(0 0 0 / 0.3));
    filter: blur(5px);
  }

  .sticky-note-paper {
    box-sizing: border-box;
    display: grid;
    place-items: center;
    height: 100%;
    padding: var(--space-3);
    text-align: center;
    line-height: 1.1;
    background: linear-gradient(
      to bottom,
      var(--color-sticky-note-adhesive),
      var(--color-sticky-note) 2.5rem
    );
    font-family: var(--font-family-handwriting);
    font-size: 2.5rem;
    color: var(--color-pencil);
  }
</style>
