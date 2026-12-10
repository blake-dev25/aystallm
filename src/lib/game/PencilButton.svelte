<script lang="ts">
  import type { HTMLButtonAttributes } from 'svelte/elements';

  let { children, ...buttonAttributes }: HTMLButtonAttributes = $props();
</script>

<button type="button" class="pencil-button" {...buttonAttributes}>
  {@render children?.()}
</button>

<style>
  .pencil-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-2);
    min-height: 2.75rem;
    padding: var(--space-1) var(--space-4);
    border: 2px solid var(--color-pencil);
    border-radius: 999px;
    background: var(--color-paper);
    color: var(--color-pencil);
    font-family: var(--font-family-printed);
    font-size: 1.15rem;
    cursor: pointer;
  }

  .pencil-button:hover:not(:disabled) {
    background: color-mix(in srgb, var(--color-paper-rule) 45%, var(--color-paper));
  }

  .pencil-button:disabled {
    border-color: var(--color-pencil-light);
    color: var(--color-pencil-light);
    cursor: not-allowed;
  }

  .pencil-button:focus-visible {
    outline: 3px solid var(--color-accent);
    outline-offset: 3px;
  }
</style>
