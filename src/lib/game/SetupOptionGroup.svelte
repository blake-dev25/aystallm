<script lang="ts" module>
  export type SetupOptionInfoLine = {
    text: string;
    href?: string;
  };

  export type SetupOption<Value extends string> = {
    value: Value;
    label: string;
    detail?: string;
    info?: readonly SetupOptionInfoLine[];
    warning?: string;
    disabled?: boolean;
  };
</script>

<script lang="ts" generics="Value extends string">
  import { Info } from '@lucide/svelte';
  import { ANSWER_LETTERS, ANSWER_POSITIONS } from '../questions/question-types.ts';
  import PencilScribble from './PencilScribble.svelte';

  type SetupOptionGroupProps = {
    legend: string;
    options: readonly SetupOption<Value>[];
    selectedValue: Value;
    onSelect: (value: Value) => void;
  };

  let { legend, options, selectedValue, onSelect }: SetupOptionGroupProps = $props();

  const groupId = $props.id();
  const selectedWarning = $derived(
    options.find((option) => option.value === selectedValue)?.warning
  );
</script>

<fieldset class="option-group">
  <legend><h2>{legend}</h2></legend>
  {#each options as option, index (option.value)}
    {@const isSelected = option.value === selectedValue}
    {@const warningId = `${groupId}-warning-${option.value}`}
    <div class="option-row">
      <label
        class="option"
        class:grey={option.disabled || option.warning !== undefined}
        class:disabled={option.disabled}
        title={option.warning}
      >
        <input
          class="visually-hidden"
          type="radio"
          name={groupId}
          value={option.value}
          checked={isSelected}
          disabled={option.disabled}
          aria-describedby={option.warning === undefined ? undefined : warningId}
          onchange={() => onSelect(option.value)}
        />
        <span class="bubble" aria-hidden="true">
          {ANSWER_LETTERS[index]}
          {#if isSelected}
            <PencilScribble position={ANSWER_POSITIONS[index]} />
          {/if}
        </span>
        <span class="label">{option.label}</span>
        {#if option.detail}
          <span class="detail">{option.detail}</span>
        {/if}
      </label>
      {#if option.info !== undefined}
        {@const infoId = `${groupId}-info-${option.value}`}
        {@const infoAnchorName = `--${infoId}`}
        <button
          type="button"
          class="info-button"
          popovertarget={infoId}
          aria-label={`More about ${option.label}`}
          style:anchor-name={infoAnchorName}
        >
          <Info size={18} aria-hidden="true" />
        </button>
        <div id={infoId} class="info-popover" popover="auto" style:position-anchor={infoAnchorName}>
          <ul class="info-list">
            {#each option.info as infoLine (infoLine.text)}
              <li>
                {#if infoLine.href === undefined}
                  {infoLine.text}
                {:else}
                  <a href={infoLine.href} target="_blank" rel="external noopener">
                    {infoLine.text}
                  </a>
                {/if}
              </li>
            {/each}
          </ul>
        </div>
      {/if}
    </div>
    {#if option.warning !== undefined}
      <span id={warningId} class="visually-hidden">{option.warning}</span>
    {/if}
  {/each}
  {#if selectedWarning !== undefined}
    <p class="selected-warning" aria-hidden="true">{selectedWarning}</p>
  {/if}
</fieldset>

<style>
  .option-group {
    position: relative;
    display: grid;
    gap: var(--space-2);
    min-width: 0;
    margin: 0;
    padding: 0;
    border: none;
  }

  legend {
    padding: 0;
  }

  h2 {
    margin: 0;
    font-family: var(--font-family-printed);
    font-size: 1.35rem;
    font-weight: 700;
    color: var(--color-pencil);
  }

  .option-row {
    display: flex;
    align-items: center;
    gap: var(--space-1);
  }

  .option {
    position: relative;
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-height: 2.75rem;
    padding-inline: var(--space-2);
    border-radius: var(--radius);
    font-family: var(--font-family-printed);
    font-size: 1.1rem;
    color: var(--color-pencil);
    cursor: pointer;
  }

  .option:hover:not(.disabled) {
    background: color-mix(in srgb, var(--color-paper-rule) 35%, transparent);
  }

  .option.grey {
    color: var(--color-pencil-light);
  }

  .option.grey .bubble {
    opacity: 0.5;
  }

  .option.disabled {
    cursor: not-allowed;
  }

  .bubble {
    position: relative;
    display: inline-grid;
    place-items: center;
    flex-shrink: 0;
    width: 2.25rem;
    height: 1.4rem;
    border: 1.5px solid var(--color-red-pen);
    border-radius: 50%;
    font-family: var(--font-family-answer-sheet);
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--color-red-pen);
    background: var(--color-paper);
  }

  input:focus-visible + .bubble {
    outline: 3px solid var(--color-accent);
    outline-offset: 3px;
  }

  .detail {
    font-size: 0.95rem;
    color: var(--color-pencil-light);
  }

  .info-button {
    display: inline-grid;
    place-items: center;
    flex-shrink: 0;
    width: 2rem;
    height: 2rem;
    padding: 0;
    border: none;
    border-radius: 50%;
    color: var(--color-pencil-light);
    background: transparent;
    cursor: pointer;
  }

  .info-button:hover {
    color: var(--color-pencil);
  }

  .info-button:focus-visible {
    outline: 3px solid var(--color-accent);
    outline-offset: 2px;
  }

  .info-popover {
    max-width: min(20rem, 90vw);
    padding: var(--space-2) var(--space-3);
    border: 1px solid var(--color-paper-rule);
    border-radius: var(--radius);
    font-family: var(--font-family-printed);
    font-size: 0.95rem;
    line-height: 1.4;
    color: var(--color-pencil);
    background: var(--color-paper);
    box-shadow: 0 0.25rem 0.75rem var(--color-desk-shadow);
  }

  .info-list {
    margin: 0;
    padding-inline-start: var(--space-4);
  }

  .info-list a {
    color: var(--color-accent);
  }

  .info-list a:focus-visible {
    outline: 3px solid var(--color-accent);
    outline-offset: 2px;
  }

  @supports (position-area: bottom) {
    .info-popover {
      inset: auto;
      margin: var(--space-1) 0 0;
      position-area: bottom span-right;
      position-try-fallbacks: flip-block, flip-inline;
    }
  }

  .selected-warning {
    margin: 0;
    padding-inline-start: var(--space-2);
    font-family: var(--font-family-printed);
    font-size: 0.95rem;
    color: var(--color-red-pen);
  }
</style>
