<script lang="ts">
  import { findCurrentRecord } from '../quiz/quiz-progress.ts';
  import type { GameController } from './game-controller.svelte.ts';
  import QuestionRound from './QuestionRound.svelte';
  import QuizProgressBoxes from './QuizProgressBoxes.svelte';
  import { fitSpacingToViewport } from './viewport-fit-spacing.ts';

  let { game }: { game: GameController } = $props();

  const quiz = $derived(game.quiz);
  const record = $derived(quiz && findCurrentRecord(quiz));
</script>

{#if quiz && record}
  <div class="question-screen" {@attach fitSpacingToViewport}>
    <QuizProgressBoxes {quiz} />
    {#key quiz.currentIndex}
      <QuestionRound
        {record}
        questionNumber={quiz.currentIndex + 1}
        questionCount={quiz.records.length}
        llmTokenScoreDisplay={game.llmTokenScoreDisplay}
        onGrade={(playerPick) => game.gradePlayerAnswer(playerPick)}
        onNext={() => game.goToNextQuestion()}
      />
    {/key}
  </div>
{/if}

<style>
  .question-screen {
    display: grid;
    gap: var(--space-4);
  }

  @container desk (width < 612px) {
    .question-screen {
      --viewport-fit-spacing-scale: clamp(
        0,
        tan(
          atan2(
            100svh - var(--space-3) - var(--viewport-fit-tight-bottom, 0px),
            var(--viewport-fit-roomy-bottom, 0px) - var(--viewport-fit-tight-bottom, 0px)
          )
        ),
        1
      );
      --quiz-gap: calc(
        var(--space-2) + (var(--space-3) - var(--space-2)) * var(--viewport-fit-spacing-scale)
      );
      --quiz-choice-height: calc(
        var(--paper-rule-spacing) + (var(--touch-target-size) - var(--paper-rule-spacing)) *
          var(--viewport-fit-spacing-scale)
      );

      gap: var(--quiz-gap);
    }
  }
</style>
