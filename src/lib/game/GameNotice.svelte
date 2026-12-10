<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';

  type GameNoticeProps = HTMLAttributes<HTMLParagraphElement> & {
    tone: 'danger' | 'caution';
    children: Snippet;
  };

  let { tone, children, ...paragraphAttributes }: GameNoticeProps = $props();
</script>

<p class="notice {tone}" {...paragraphAttributes}>{@render children()}</p>

<style>
  .notice {
    margin: 0;
    padding-inline-start: var(--space-3);
    border-inline-start: 4px solid currentColor;
    font-family: var(--font-family-printed);
    font-size: 1.1rem;
    line-height: var(--paper-rule-spacing);
  }

  .danger {
    color: var(--color-red-pen);
  }

  .caution {
    color: var(--color-warning);
  }
</style>
