<script lang="ts">
  import { Download, Play, Square, Trash2 } from '@lucide/svelte';
  import { onDestroy } from 'svelte';
  import questionPoolJson from '../../static/question-pool.json';
  import { CANDIDATE_MODELS, type CandidateModel } from '#lib/inference/candidate-models.ts';
  import { createInferenceClient, type InferenceClient } from '#lib/inference/inference-client.ts';
  import {
    INFERENCE_DEVICES,
    type InferenceDevice,
    type ModelLoadProgress
  } from '#lib/inference/inference-worker-messages.ts';
  import { deleteCachedModel, isModelCached } from '#lib/inference/model-cache.ts';
  import { parseQuestionPool } from '#lib/questions/question-pool-parsing.ts';
  import { ANSWER_LETTERS, ANSWER_POSITIONS } from '#lib/questions/question-types.ts';
  import { readBrowserEnvironment, type BrowserEnvironment } from './test-harness-environment.ts';
  import {
    presentTestHarnessQuestions,
    selectTestHarnessQuestions
  } from './test-harness-questions.ts';
  import { runTestHarnessForModel, type TestHarnessReport } from './test-harness-report.ts';
  import { RESPONSE_TIME_TARGET_SECONDS, type AccuracyTally } from './test-harness-summary.ts';

  type RunPhase =
    | { name: 'idle' }
    | {
        name: 'loading';
        model: CandidateModel;
        modelWasCached: boolean;
        progress: ModelLoadProgress | null;
      }
    | { name: 'answering'; model: CandidateModel; answerCount: number };

  const DEFAULT_QUESTION_COUNT = 20;
  const BYTES_PER_MEGABYTE = 1_000_000;
  const SUMMARY_COLUMN_COUNT = 8 + ANSWER_POSITIONS.length;
  const RESULT_COLUMN_COUNT = 5 + SUMMARY_COLUMN_COUNT;
  const DEVICE_LABELS: Record<InferenceDevice, string> = {
    webgpu: 'WebGPU',
    wasm: 'WebAssembly'
  };

  const questionPool = parseQuestionPool(questionPoolJson);
  const environmentPromise = readBrowserEnvironment();

  let selectedModelId = $state<string>(CANDIDATE_MODELS[0].id);
  let selectedDevice = $state<InferenceDevice>('webgpu');
  let questionCount = $state<number | null>(Math.min(DEFAULT_QUESTION_COUNT, questionPool.length));
  let askEveryAnswerOrder = $state(false);
  let phase = $state<RunPhase>({ name: 'idle' });
  let reports = $state<TestHarnessReport[]>([]);
  let cachedModelIds = $state<readonly string[]>([]);
  let deletingModelId = $state<string | null>(null);
  let deletionFailedModelId = $state<string | null>(null);
  let activeClient: InferenceClient | null = null;
  let stopController: AbortController | null = null;

  const isRunning = $derived(phase.name !== 'idle');
  const validQuestionCount = $derived(readValidQuestionCount(questionCount));
  const questions = $derived(
    validQuestionCount === null ? [] : selectTestHarnessQuestions(questionPool, validQuestionCount)
  );
  const presentedQuestions = $derived(presentTestHarnessQuestions(questions, askEveryAnswerOrder));
  const canRun = $derived(!isRunning && validQuestionCount !== null);

  void refreshCachedModels();

  function readValidQuestionCount(count: number | null): number | null {
    const isValid =
      count !== null && Number.isInteger(count) && count >= 1 && count <= questionPool.length;
    return isValid ? count : null;
  }

  async function refreshCachedModels(): Promise<void> {
    const cachedFlags = await Promise.all(CANDIDATE_MODELS.map((model) => isModelCached(model)));
    cachedModelIds = CANDIDATE_MODELS.filter((_, index) => cachedFlags[index]).map(
      (model) => model.id
    );
  }

  async function deleteModel(model: CandidateModel): Promise<void> {
    deletingModelId = model.id;
    deletionFailedModelId = null;
    try {
      await deleteCachedModel(model);
    } catch {
      deletionFailedModelId = model.id;
    }
    deletingModelId = null;
    await refreshCachedModels();
  }

  async function runModels(models: readonly CandidateModel[]): Promise<void> {
    const device = selectedDevice;
    const askedEveryAnswerOrder = askEveryAnswerOrder;
    const runQuestions = presentedQuestions;
    const controller = new AbortController();
    stopController = controller;
    for (const model of models) {
      if (controller.signal.aborted) {
        break;
      }
      const modelWasCached = await isModelCached(model);
      const client = createInferenceClient();
      activeClient = client;
      phase = { name: 'loading', model, modelWasCached, progress: null };
      const report = await runTestHarnessForModel({
        client,
        model,
        device,
        askedEveryAnswerOrder,
        presentedQuestions: runQuestions,
        stopSignal: controller.signal,
        onLoadProgress: (progress) => {
          phase = { name: 'loading', model, modelWasCached, progress };
        },
        onAnsweringStarted: () => {
          phase = { name: 'answering', model, answerCount: 0 };
        },
        onAnswer: (answerCount) => {
          phase = { name: 'answering', model, answerCount };
        }
      });
      client.terminate();
      activeClient = null;
      reports.push(report);
      await refreshCachedModels();
    }
    stopController = null;
    phase = { name: 'idle' };
  }

  function runSelectedModel(): Promise<void> {
    return runModels(CANDIDATE_MODELS.filter((model) => model.id === selectedModelId));
  }

  function runEveryModel(): Promise<void> {
    return runModels(CANDIDATE_MODELS);
  }

  function stopRunning(): void {
    stopController?.abort();
    activeClient?.terminate();
  }

  function downloadReports(): void {
    const json = JSON.stringify($state.snapshot(reports), null, 2);
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `test-harness-results-${new Date().toISOString().replaceAll(':', '-')}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function formatMegabytes(bytes: number): string {
    return `${(bytes / BYTES_PER_MEGABYTE).toFixed(0)} MB`;
  }

  function formatSeconds(seconds: number): string {
    return `${seconds.toFixed(2)} s`;
  }

  function formatAccuracy({ correct, total }: AccuracyTally): string {
    const percent = total === 0 ? 0 : Math.round((correct / total) * 100);
    return `${percent}% (${correct}/${total})`;
  }

  function describeLoading(progress: ModelLoadProgress | null, modelWasCached: boolean): string {
    if (!progress) {
      return 'Starting';
    }
    if (progress.loadedBytes < progress.totalBytes) {
      const action = modelWasCached ? 'Reading from cache' : 'Downloading';
      return `${action} ${formatMegabytes(progress.loadedBytes)} of ${formatMegabytes(progress.totalBytes)}`;
    }
    return 'Initializing';
  }

  function describeWebGpu({ webGpuAvailable, webGpuAdapter }: BrowserEnvironment): string {
    if (!webGpuAvailable) {
      return 'Unavailable';
    }
    if (!webGpuAdapter) {
      return 'No adapter';
    }
    const { vendor, architecture, description, isFallbackAdapter } = webGpuAdapter;
    const adapterName =
      [vendor, architecture, description].filter(Boolean).join(' ') || 'Unnamed adapter';
    return isFallbackAdapter ? `${adapterName} (fallback)` : adapterName;
  }

  onDestroy(stopRunning);
</script>

<main>
  <h1>Test harness</h1>

  <section aria-labelledby="environment-heading">
    <h2 id="environment-heading">This browser</h2>
    {#await environmentPromise then environment}
      <dl>
        <div>
          <dt>WebGPU</dt>
          <dd>{describeWebGpu(environment)}</dd>
        </div>
        <div>
          <dt>Cross-origin isolated</dt>
          <dd class:warning={!environment.crossOriginIsolated}>
            {environment.crossOriginIsolated ? 'Yes' : 'No, WebAssembly runs single-threaded'}
          </dd>
        </div>
        <div>
          <dt>Logical processors</dt>
          <dd>{environment.logicalProcessorCount}</dd>
        </div>
        <div>
          <dt>Reported memory</dt>
          <dd>
            {environment.deviceMemoryGigabytes === null
              ? 'Not reported'
              : `${environment.deviceMemoryGigabytes} GB`}
          </dd>
        </div>
      </dl>
    {/await}
  </section>

  <section aria-labelledby="models-heading">
    <h2 id="models-heading">Downloaded models</h2>
    <ul class="cached-models">
      {#each CANDIDATE_MODELS as model (model.id)}
        {@const isCached = cachedModelIds.includes(model.id)}
        <li>
          {model.displayName} ({formatMegabytes(model.q4DownloadBytes)}): {isCached
            ? 'Downloaded'
            : 'Not downloaded'}
          {#if isCached}
            <button
              type="button"
              onclick={() => deleteModel(model)}
              disabled={isRunning || deletingModelId !== null}
            >
              <Trash2 size={16} aria-hidden="true" /> Delete
            </button>
          {/if}
          {#if deletionFailedModelId === model.id}
            <span class="warning">Could not be deleted.</span>
          {/if}
        </li>
      {/each}
    </ul>
  </section>

  <section aria-labelledby="run-heading">
    <h2 id="run-heading">Run</h2>
    <div class="controls">
      <label>
        Model
        <select bind:value={selectedModelId} disabled={isRunning}>
          {#each CANDIDATE_MODELS as model (model.id)}
            <option value={model.id}>
              {model.displayName} ({formatMegabytes(model.q4DownloadBytes)})
            </option>
          {/each}
        </select>
      </label>

      <fieldset disabled={isRunning}>
        <legend>Execution path</legend>
        {#each INFERENCE_DEVICES as device (device)}
          <label>
            <input type="radio" name="device" value={device} bind:group={selectedDevice} />
            {DEVICE_LABELS[device]}
          </label>
        {/each}
      </fieldset>

      <label>
        Questions (pool has {questionPool.length})
        <input
          type="number"
          min="1"
          max={questionPool.length}
          step="1"
          required
          bind:value={questionCount}
          disabled={isRunning}
        />
      </label>

      <label class="checkbox">
        <input type="checkbox" bind:checked={askEveryAnswerOrder} disabled={isRunning} />
        Ask each question in all {ANSWER_POSITIONS.length} answer orders ({ANSWER_POSITIONS.length}×
        prompts)
      </label>

      <div class="buttons">
        <button type="button" onclick={runSelectedModel} disabled={!canRun}>
          <Play size={16} aria-hidden="true" /> Run selected model
        </button>
        <button type="button" onclick={runEveryModel} disabled={!canRun}>
          <Play size={16} aria-hidden="true" /> Run every model
        </button>
        <button type="button" onclick={stopRunning} disabled={!isRunning}>
          <Square size={16} aria-hidden="true" /> Stop
        </button>
      </div>
    </div>

    <p class="status" role="status">
      {#if phase.name === 'loading'}
        {phase.model.displayName}: {describeLoading(phase.progress, phase.modelWasCached)}
        {#if phase.progress}
          <progress value={phase.progress.loadedBytes} max={phase.progress.totalBytes}></progress>
        {/if}
      {:else if phase.name === 'answering'}
        {phase.model.displayName}: answered {phase.answerCount} of {presentedQuestions.length}
        <progress value={phase.answerCount} max={presentedQuestions.length}></progress>
      {:else if validQuestionCount === null}
        <span class="warning">
          Enter a whole number of questions from 1 to {questionPool.length}.
        </span>
      {:else}
        Idle. Each run asks {questions.length} questions {askEveryAnswerOrder
          ? `in ${ANSWER_POSITIONS.length} answer orders`
          : 'once each'}, {presentedQuestions.length} prompts in total.
      {/if}
    </p>
  </section>

  <section aria-labelledby="results-heading">
    <h2 id="results-heading">Results</h2>
    <button type="button" onclick={downloadReports} disabled={reports.length === 0}>
      <Download size={16} aria-hidden="true" /> Download results as JSON
    </button>

    <div class="table-scroller">
      <table>
        <thead>
          <tr>
            <th scope="col">Model</th>
            <th scope="col">Path</th>
            <th scope="col">Initialization</th>
            <th scope="col">Threads</th>
            <th scope="col">Answer orders</th>
            <th scope="col">Overall</th>
            <th scope="col">Easy</th>
            <th scope="col">Medium</th>
            <th scope="col">Hard</th>
            <th scope="col">Expert</th>
            <th scope="col">Median response</th>
            <th scope="col">Slowest response</th>
            <th scope="col">Over {RESPONSE_TIME_TARGET_SECONDS} s</th>
            {#each ANSWER_LETTERS as letter (letter)}
              <th scope="col">Picked {letter}</th>
            {/each}
          </tr>
        </thead>
        <tbody>
          {#each reports as report (report.recordedAt)}
            <tr>
              <th scope="row">{report.model.displayName}</th>
              <td>{DEVICE_LABELS[report.device]}</td>
              <td>
                {report.load
                  ? formatSeconds(report.load.initializationMilliseconds / 1000)
                  : 'Did not load'}
              </td>
              <td>{report.load?.wasmThreadCount ?? 'Not reported'}</td>
              <td>{report.askedEveryAnswerOrder ? `All ${ANSWER_POSITIONS.length}` : '1'}</td>
              {#if report.summary}
                <td>{formatAccuracy(report.summary.overallAccuracy)}</td>
                <td>{formatAccuracy(report.summary.accuracyByDifficulty.easy)}</td>
                <td>{formatAccuracy(report.summary.accuracyByDifficulty.medium)}</td>
                <td>{formatAccuracy(report.summary.accuracyByDifficulty.hard)}</td>
                <td>{formatAccuracy(report.summary.accuracyByDifficulty.expert)}</td>
                <td>{formatSeconds(report.summary.medianResponseSeconds)}</td>
                <td>{formatSeconds(report.summary.slowestResponseSeconds)}</td>
                <td class:warning={report.summary.responsesOverTarget > 0}>
                  {report.summary.responsesOverTarget}
                </td>
                {#each ANSWER_POSITIONS as position (position)}
                  <td>{report.summary.letterPickCounts[position]}</td>
                {/each}
              {:else}
                <td colspan={SUMMARY_COLUMN_COUNT}></td>
              {/if}
            </tr>
            {#if report.stopped}
              <tr>
                <td class="stopped" colspan={RESULT_COLUMN_COUNT}>
                  Stopped after {report.answers.length} answers.
                </td>
              </tr>
            {:else if report.failureMessage}
              <tr>
                <td class="failure" colspan={RESULT_COLUMN_COUNT}>
                  Failed after {report.answers.length} answers: {report.failureMessage}
                </td>
              </tr>
            {/if}
          {:else}
            <tr>
              <td colspan={RESULT_COLUMN_COUNT}>No runs yet.</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </section>
</main>

<style>
  main {
    padding: var(--space-4);
  }

  section {
    margin-block-end: var(--space-5);
  }

  dl {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-4);
    margin: 0;
  }

  dt {
    color: var(--color-text-muted);
    font-size: 0.875rem;
  }

  dd {
    margin: 0;
  }

  .controls {
    display: flex;
    flex-wrap: wrap;
    align-items: end;
    gap: var(--space-4);
  }

  .controls > label {
    display: grid;
    gap: var(--space-1);
  }

  .controls > label.checkbox {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  .cached-models {
    display: grid;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .cached-models li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-3);
  }

  fieldset {
    display: flex;
    gap: var(--space-3);
    margin: 0;
    border: 1px solid var(--color-border);
    border-radius: var(--radius);
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  button {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-2) var(--space-3);
    border: 1px solid var(--color-border);
    border-radius: var(--radius);
    background: var(--color-surface);
    color: var(--color-text);
    font: inherit;
    cursor: pointer;
  }

  button:disabled {
    color: var(--color-text-muted);
    cursor: not-allowed;
  }

  select,
  input[type='number'] {
    padding: var(--space-2);
    font: inherit;
  }

  .status {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-3);
  }

  .table-scroller {
    overflow-x: auto;
    margin-block-start: var(--space-3);
  }

  table {
    border-collapse: collapse;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  th,
  td {
    padding: var(--space-2) var(--space-3);
    border: 1px solid var(--color-border);
    text-align: start;
  }

  thead th {
    background: var(--color-surface);
  }

  .warning {
    color: var(--color-warning);
  }

  .failure {
    color: var(--color-incorrect);
    white-space: normal;
  }

  .stopped {
    color: var(--color-text-muted);
  }
</style>
