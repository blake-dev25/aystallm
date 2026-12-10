<script lang="ts">
  import type { Snippet } from 'svelte';
  import {
    ANSWER_LETTERS,
    ANSWER_POSITIONS,
    type AnswerPosition,
    type PresentedQuestion
  } from '../questions/question-types.ts';
  import GradeMark from './GradeMark.svelte';
  import PencilScribble from './PencilScribble.svelte';

  type AnswerSheetProps = {
    presentedQuestion: PresentedQuestion;
    heading: string;
    questionTextId: string;
    radioGroupName: string;
    filledPosition: AnswerPosition | null;
    revealed: boolean;
    onSelect?: (position: AnswerPosition) => void;
    choicesCover?: Snippet;
    describeChoiceScore?: (position: AnswerPosition) => string;
  };

  let {
    presentedQuestion,
    heading,
    questionTextId,
    radioGroupName,
    filledPosition,
    revealed,
    onSelect,
    choicesCover,
    describeChoiceScore
  }: AnswerSheetProps = $props();

  const interactive = $derived(onSelect !== undefined);
</script>

<fieldset class="answer-sheet" disabled={!interactive} aria-describedby={questionTextId}>
  <legend class="sheet-legend"><h3 class="sheet-heading">{heading}</h3></legend>
  <div class="choices">
    {#each ANSWER_POSITIONS as position (position)}
      {@const isFilled = filledPosition === position}
      {@const isCorrectAnswer = position === presentedQuestion.correctPosition}
      <label class="choice" class:interactive>
        <input
          class="visually-hidden"
          type="radio"
          name={radioGroupName}
          value={position}
          checked={isFilled}
          onchange={() => onSelect?.(position)}
        />
        <span class="bubble" aria-hidden="true">
          {ANSWER_LETTERS[position]}
          {#if isFilled}
            <PencilScribble {position} />
          {/if}
        </span>
        <span class="choice-text">{presentedQuestion.choices[position]}</span>
        {#if revealed && describeChoiceScore}
          <span class="choice-score">({describeChoiceScore(position)})</span>
        {/if}
        {#if revealed && isFilled}
          <GradeMark correct={isCorrectAnswer} />
        {:else if revealed && isCorrectAnswer}
          <span class="right-answer">← right answer</span>
        {/if}
      </label>
    {/each}
    {@render choicesCover?.()}
  </div>
</fieldset>

<style>
  .answer-sheet {
    display: grid;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    border: none;
    min-width: 0;
  }

  .sheet-legend {
    display: block;
    padding: 0;
  }

  .sheet-heading {
    margin: 0;
    font-family: var(--font-family-handwriting);
    font-size: 1.6rem;
    font-weight: 400;
    color: var(--color-red-pen);
  }

  .choices {
    position: relative;
    display: grid;
    gap: var(--space-2);
  }

  .choice {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-height: var(--quiz-choice-height, var(--touch-target-size));
    padding-inline: var(--space-2);
    border-radius: var(--radius);
    font-family: var(--font-family-printed);
    font-size: 1.1rem;
    color: var(--color-pencil);
  }

  .choice.interactive {
    cursor: pointer;
  }

  .choice.interactive:hover {
    background: color-mix(in srgb, var(--color-paper-rule) 35%, transparent);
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

  .choice-text {
    flex: 0 1 auto;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .choice-score {
    flex-shrink: 0;
  }

  .right-answer {
    flex-shrink: 0;
    font-family: var(--font-family-handwriting);
    font-size: 1.15rem;
    color: var(--color-correct);
  }

  @container desk (width < 612px) {
    .answer-sheet {
      gap: var(--space-1);
    }

    .sheet-heading {
      line-height: 1.1;
    }

    .choices {
      gap: 0;
    }
  }
</style>
