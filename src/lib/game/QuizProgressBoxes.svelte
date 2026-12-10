<script lang="ts">
  import { isPickCorrect, isRecordGraded, type QuizProgress } from '../quiz/quiz-progress.ts';
  import HandDrawnGradeMark from './HandDrawnGradeMark.svelte';

  let { quiz }: { quiz: QuizProgress } = $props();

  function describeBox(index: number): string {
    const record = quiz.records[index];
    if (!isRecordGraded(record)) {
      return index === quiz.currentIndex ? 'current question' : 'not answered yet';
    }
    return isPickCorrect(record, record.playerPick) ? 'you got it right' : 'you got it wrong';
  }
</script>

<ol class="progress-boxes" aria-label="Your progress">
  {#each quiz.records as record, index (record.presentedQuestion.question.id)}
    {@const graded = isRecordGraded(record)}
    {@const correct = graded && isPickCorrect(record, record.playerPick)}
    <li class="box" class:current={index === quiz.currentIndex}>
      {#if graded}
        <span class="mark" class:correct>
          <HandDrawnGradeMark {correct} />
        </span>
      {/if}
      <span class="visually-hidden">Question {index + 1}: {describeBox(index)}</span>
    </li>
  {/each}
</ol>

<style>
  .progress-boxes {
    --reach-into-page-margin: 1.5rem;

    display: grid;
    grid-template-columns: repeat(20, minmax(0, 1.5rem));
    justify-content: center;
    gap: var(--space-2);
    margin: 0 0 0 calc(-1 * var(--reach-into-page-margin));
    padding: 0;
    list-style: none;
  }

  .box {
    position: relative;
    aspect-ratio: 1;
    border: 2px solid var(--color-pencil);
    border-radius: 3px 5px 2px 4px;
    background: var(--color-paper);
  }

  .box.current {
    border-color: var(--color-accent);
    box-shadow: 0 0 0 2px var(--color-accent);
  }

  .mark {
    position: absolute;
    inset: -20%;
    color: var(--color-red-pen);
    transform: rotate(-6deg);
  }

  .mark.correct {
    color: var(--color-correct);
  }

  @container desk (width < 612px) {
    .progress-boxes {
      grid-template-columns: repeat(10, minmax(0, 1.25rem));
      justify-content: start;
      gap: var(--space-1);
      margin-inline-start: var(--margin-doodle-clearance, 0rem);
    }
  }
</style>
