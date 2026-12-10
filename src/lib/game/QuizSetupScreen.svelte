<script lang="ts">
  import { ArrowLeft, Download, Play } from '@lucide/svelte';
  import { describeMemoryRequirement } from '../device/device-memory-check.ts';
  import { buildModelPageUrl } from '../inference/candidate-models.ts';
  import {
    QUESTION_SELECTION_LABELS,
    QUESTION_SELECTIONS,
    type QuestionSelection
  } from '../quiz/quiz-question-selection.ts';
  import {
    AI_DIFFICULTY_LABELS,
    MODEL_BY_AI_DIFFICULTY,
    type AiDifficulty,
    type ModelCrashRisk
  } from './ai-difficulty.ts';
  import { formatDownloadSize } from './byte-size-formatting.ts';
  import type { AiOption, GameController } from './game-controller.svelte.ts';
  import GameNotice from './GameNotice.svelte';
  import PencilButton from './PencilButton.svelte';
  import SetupOptionGroup, {
    type SetupOption,
    type SetupOptionInfoLine
  } from './SetupOptionGroup.svelte';
  import ModelRunWarning from './ModelRunWarning.svelte';

  let { game }: { game: GameController } = $props();

  const CRASH_WARNINGS: Record<ModelCrashRisk, string | undefined> = {
    none: undefined,
    crashed: 'This model caused the page to crash previously.',
    'smaller-model-crashed': 'A smaller model caused the page to crash previously.'
  };

  function describeAiOption(option: AiOption): string | undefined {
    if (option.memoryVerdict === 'too-little') {
      return `Needs at least ${option.model.minimumDeviceMemoryGigabytes} GB RAM`;
    }
    return option.needsDownload ? undefined : 'Already downloaded';
  }

  function describeAiModel(option: AiOption): readonly SetupOptionInfoLine[] {
    const { model } = option;
    return [
      { text: `IBM ${model.displayName}`, href: buildModelPageUrl(model) },
      { text: `${model.parameterCountLabel} parameters` },
      { text: '4-bit quantized' },
      { text: formatDownloadSize(model.q4DownloadBytes) }
    ];
  }

  const aiSetupOptions = $derived(
    game.aiOptions.map((option): SetupOption<AiDifficulty> => ({
      value: option.difficulty,
      label: AI_DIFFICULTY_LABELS[option.difficulty],
      detail: describeAiOption(option),
      info: describeAiModel(option),
      warning: CRASH_WARNINGS[option.crashRisk],
      disabled: option.memoryVerdict === 'too-little'
    }))
  );

  const questionSetupOptions = $derived(
    QUESTION_SELECTIONS.map((selection): SetupOption<QuestionSelection> => {
      const isFillable = game.fillableQuestionSelections.includes(selection);
      return {
        value: selection,
        label: QUESTION_SELECTION_LABELS[selection],
        detail: isFillable ? undefined : 'Coming soon',
        disabled: !isFillable
      };
    })
  );

  const selectedAi = $derived(game.selectedAiOption);
  const downloadSize = $derived(formatDownloadSize(selectedAi.model.q4DownloadBytes));
</script>

<section class="setup-screen" aria-labelledby="setup-heading">
  <h1 id="setup-heading">Set up your quiz</h1>

  {#if game.everyModelRisksCrashing}
    <GameNotice tone="danger">
      {describeMemoryRequirement(MODEL_BY_AI_DIFFICULTY.normal)}
    </GameNotice>
  {/if}

  <SetupOptionGroup
    legend="AI"
    options={aiSetupOptions}
    selectedValue={game.selectedAiDifficulty}
    onSelect={(difficulty) => (game.selectedAiDifficulty = difficulty)}
  />

  <SetupOptionGroup
    legend="Questions"
    options={questionSetupOptions}
    selectedValue={game.selectedQuestions}
    onSelect={(selection) => (game.selectedQuestions = selection)}
  />

  {#if game.canStartSelectedQuiz}
    <ModelRunWarning
      model={selectedAi.model}
      unknownMemory={selectedAi.memoryVerdict === 'unknown'}
      touchPrimary={game.deviceReadiness?.isTouchPrimary === true}
    />
  {/if}

  <div class="play">
    <div class="play-buttons">
      {#if game.quizInProgress}
        <PencilButton onclick={() => game.closeSetup()}>
          <ArrowLeft size={22} aria-hidden="true" /> Back
        </PencilButton>
      {/if}
      <PencilButton onclick={() => game.startSelectedQuiz()} disabled={!game.canStartSelectedQuiz}>
        {#if selectedAi.needsDownload}
          <Download size={22} aria-hidden="true" /> Download & Play
        {:else}
          <Play size={22} aria-hidden="true" /> Play
        {/if}
      </PencilButton>
    </div>
    {#if selectedAi.needsDownload}
      <p class="download-note">
        Your browser will download and save the {downloadSize} model. It can be deleted at any time.
      </p>
    {/if}
  </div>
</section>

<style>
  .setup-screen {
    display: grid;
    gap: var(--space-4);
    max-width: 44rem;
  }

  h1 {
    margin: 0;
    font-family: var(--font-family-printed);
    font-size: 2.25rem;
    font-weight: 700;
    line-height: 1.15;
    color: var(--color-pencil);
  }

  @container desk (width < 612px) {
    h1 {
      font-size: 1.5rem;
    }
  }

  .play {
    display: grid;
    justify-items: start;
    gap: var(--space-2);
  }

  .play-buttons {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
  }

  .download-note {
    margin: 0;
    font-family: var(--font-family-printed);
    font-size: 0.95rem;
    line-height: var(--paper-rule-spacing);
    color: var(--color-pencil);
  }
</style>
