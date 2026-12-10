<script lang="ts">
  import type { Snippet } from 'svelte';

  type PaperPageProps = {
    children: Snippet;
    marginDoodle?: Snippet;
    marginDoodleSharesFirstRow?: boolean;
    measuring?: boolean;
  };

  let {
    children,
    marginDoodle,
    marginDoodleSharesFirstRow = false,
    measuring = false
  }: PaperPageProps = $props();
</script>

<div class="page-group" class:measuring>
  <div class="sheet-underneath sheet-underneath-back"></div>
  <div class="sheet-underneath sheet-underneath-front"></div>

  <div
    class="notebook-paper"
    class:margin-doodle-shares-first-row={marginDoodle !== undefined && marginDoodleSharesFirstRow}
  >
    {#if marginDoodle}
      <div class="margin-doodle">{@render marginDoodle()}</div>
    {/if}
    <div class="page-content">{@render children()}</div>
  </div>
</div>

<style>
  .page-group {
    --page-fit-width: tan(atan2(100cqi, var(--paper-page-width)));
    --page-fit-height: tan(atan2(100dvh - 2 * var(--desk-gutter), var(--paper-page-height)));

    position: relative;
    width: var(--paper-page-width);
    zoom: min(var(--page-fit-width), max(var(--paper-page-minimum-scale), var(--page-fit-height)));
  }

  .page-group.measuring {
    zoom: 1;
  }

  .sheet-underneath {
    position: absolute;
    inset: 0;
    background: var(--color-paper-underneath);
    box-shadow: 0 2px 8px rgb(0 0 0 / 0.3);
  }

  .sheet-underneath-back {
    transform: translate(-0.5rem, 0.6rem) rotate(-2.5deg);
  }

  .sheet-underneath-front {
    transform: translate(0.4rem, 0.2rem) rotate(1.5deg);
  }

  .notebook-paper {
    --margin-line-offset: 6rem;
    --first-rule-offset: calc(3 * var(--paper-rule-spacing));

    position: relative;
    display: flex;
    flex-direction: column;
    box-sizing: border-box;
    min-height: var(--paper-page-height);
    padding-block: var(--space-4) var(--space-5);
    padding-inline: calc(var(--margin-line-offset) + var(--space-4)) var(--space-4);
    box-shadow:
      0 1px 2px rgb(0 0 0 / 0.2),
      0 10px 28px rgb(0 0 0 / 0.3);
    background-color: var(--color-paper);
    background-image:
      linear-gradient(
        to right,
        transparent calc(var(--margin-line-offset) - 1px),
        var(--color-paper-margin) calc(var(--margin-line-offset) - 1px),
        var(--color-paper-margin) calc(var(--margin-line-offset) + 1px),
        transparent calc(var(--margin-line-offset) + 1px)
      ),
      linear-gradient(var(--color-paper), var(--color-paper)),
      linear-gradient(to bottom, var(--color-paper-rule) 1px, transparent 1px);
    background-repeat: no-repeat, no-repeat, repeat;
    background-size:
      100% 100%,
      100% var(--first-rule-offset),
      100% var(--paper-rule-spacing);
  }

  .measuring .notebook-paper {
    height: var(--paper-page-height);
  }

  .margin-doodle {
    position: absolute;
    top: var(--space-3);
    left: calc((var(--margin-line-offset) - 2.75rem) / 2);
    z-index: 1;
  }

  .page-content {
    position: relative;
    flex: 1 0 auto;
    display: grid;
    align-content: start;
  }

  .measuring .page-content {
    flex: 1 1 0;
    min-height: 0;
  }

  @container desk (width < 612px) {
    .page-group:not(.measuring) {
      display: flex;
      flex-direction: column;
      width: 100%;
      zoom: 1;
    }

    .page-group:not(.measuring) + :global(.page-group:not(.measuring)) {
      border-top: 1px dashed var(--color-paper-margin);
    }

    .page-group:not(.measuring) .sheet-underneath {
      display: none;
    }

    .page-group:not(.measuring) .notebook-paper {
      --margin-line-offset: 1.75rem;

      flex: 1 0 auto;
      min-height: auto;
      padding-block: var(--space-2) var(--space-3);
      padding-inline: calc(var(--margin-line-offset) + var(--space-3)) var(--space-3);
      box-shadow: none;
    }

    .page-group:not(.measuring) .margin-doodle {
      position: static;
      align-self: flex-end;
    }

    .page-group:not(.measuring) .margin-doodle-shares-first-row {
      --margin-doodle-clearance: calc(var(--touch-target-size) + var(--space-2));
    }

    .page-group:not(.measuring) .margin-doodle-shares-first-row .margin-doodle {
      position: absolute;
      top: var(--space-2);
      left: calc(var(--margin-line-offset) + var(--space-3));
    }
  }
</style>
