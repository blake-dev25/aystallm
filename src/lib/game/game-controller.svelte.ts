import { canRunModelInThisBrowser } from '../device/browser-capability-check.ts';
import {
  judgeDeviceMemory,
  readReportedDeviceMemoryGigabytes,
  type DeviceMemoryVerdict
} from '../device/device-memory-check.ts';
import {
  detectWebGpuAvailability,
  type WebGpuAvailability
} from '../device/inference-device-selection.ts';
import {
  markModelActivityEnded,
  markModelActivityStarted,
  recordCrashOfPreviousPage
} from '../device/model-crash-tracking.ts';
import { isTouchPrimaryDevice } from '../device/touch-primary-device.ts';
import type { CandidateModel } from '../inference/candidate-models.ts';
import type { InferenceClient } from '../inference/inference-client.ts';
import type { ModelLoadProgress } from '../inference/inference-worker-messages.ts';
import { deleteCachedModel, isModelCached } from '../inference/model-cache.ts';
import { fetchQuestionPool } from '../questions/question-pool-fetch.ts';
import type { AnswerPosition, Question } from '../questions/question-types.ts';
import {
  advanceToNextQuestion,
  findCurrentRecord,
  isQuizFinished,
  recordLlmAnswer,
  recordPlayerPick,
  startQuiz,
  type QuizProgress,
  type QuizSettings
} from '../quiz/quiz-progress.ts';
import {
  QUESTION_SELECTIONS,
  questionPoolCanFillQuiz,
  selectQuizQuestions,
  type QuestionSelection
} from '../quiz/quiz-question-selection.ts';
import {
  clearSavedQuizProgress,
  readSavedQuizProgress,
  saveQuizProgress
} from '../quiz/quiz-session-storage.ts';
import {
  AI_DIFFICULTIES_BY_MODEL_SIZE,
  judgeModelCrashRisk,
  MODEL_BY_AI_DIFFICULTY,
  type AiDifficulty,
  type ModelCrashRisk
} from './ai-difficulty.ts';
import { describeError, loadGameModel } from './game-model-loading.ts';
import {
  readSavedLlmTokenScoreDisplay,
  saveLlmTokenScoreDisplay,
  type LlmTokenScoreDisplay
} from './llm-token-score-display.ts';
import { PromiseTimeoutError, settleWithinMilliseconds } from './promise-timeout.ts';
import { waitMilliseconds } from './wait-milliseconds.ts';

export type LoadingModelScreen = {
  name: 'loading-model';
  modelWasCached: boolean;
  progress: ModelLoadProgress | null;
  webGpuFailed: boolean;
};

export type GameScreen =
  | { name: 'preparing' }
  | { name: 'start' }
  | { name: 'setup' }
  | LoadingModelScreen
  | { name: 'quiz' }
  | { name: 'results' };

export type DeviceReadiness = {
  browserCanRunModel: boolean;
  reportedMemoryGigabytes: number | null;
  isTouchPrimary: boolean;
  webGpuAvailability: WebGpuAvailability | null;
  previousPageCrashed: boolean;
  crashedModelIds: readonly string[];
};

export type AiOption = {
  difficulty: AiDifficulty;
  model: CandidateModel;
  memoryVerdict: DeviceMemoryVerdict;
  crashRisk: ModelCrashRisk;
  needsDownload: boolean;
};

export type ModelDeletionStatus = 'idle' | 'deleting' | 'deleted' | 'failed';

type LoadedAi = {
  difficulty: AiDifficulty;
  client: InferenceClient;
};

type QuestionBeingAnswered = {
  quizGeneration: number;
  questionIndex: number;
};

const MINIMUM_THINKING_MILLISECONDS = 1000;

const LLM_ANSWER_TIMEOUT_SECONDS = 60;

const DEFAULT_AI_DIFFICULTY_ORDER: readonly AiDifficulty[] = ['normal', 'easy'];

const NO_MODEL_DELETIONS: Record<AiDifficulty, ModelDeletionStatus> = {
  easy: 'idle',
  normal: 'idle'
};

export class GameController {
  screen = $state<GameScreen>({ name: 'preparing' });
  quiz = $state.raw<QuizProgress | null>(null);
  deviceReadiness = $state.raw<DeviceReadiness | null>(null);
  startError = $state<string | null>(null);
  selectedAiDifficulty = $state<AiDifficulty>('normal');
  selectedQuestions = $state<QuestionSelection>('mix');
  modelDeletionStatuses = $state.raw(NO_MODEL_DELETIONS);
  llmTokenScoreDisplay = $state<LlmTokenScoreDisplay>('off');

  readonly #questionPoolUrl: string;
  #questionPool = $state.raw<readonly Question[]>([]);
  #cachedAiDifficulties = $state.raw<readonly AiDifficulty[]>([]);
  #loadedAi = $state.raw<LoadedAi | null>(null);
  #quizGeneration = 0;
  #questionBeingAnswered: QuestionBeingAnswered | null = null;

  constructor(questionPoolUrl: string) {
    this.#questionPoolUrl = questionPoolUrl;
  }

  get aiOptions(): AiOption[] {
    return AI_DIFFICULTIES_BY_MODEL_SIZE.map((difficulty) => this.findAiOption(difficulty));
  }

  get selectedAiOption(): AiOption {
    return this.findAiOption(this.selectedAiDifficulty);
  }

  get fillableQuestionSelections(): QuestionSelection[] {
    return QUESTION_SELECTIONS.filter((selection) =>
      questionPoolCanFillQuiz(this.#questionPool, selection)
    );
  }

  get questionPoolSize(): number {
    return this.#questionPool.length;
  }

  get shouldSuggestHardwareAcceleration(): boolean {
    return (
      this.deviceReadiness !== null &&
      !this.deviceReadiness.isTouchPrimary &&
      this.deviceReadiness.webGpuAvailability === 'no-hardware-adapter'
    );
  }

  get questionsAreLoaded(): boolean {
    return this.#questionPool.length > 0;
  }

  get everyModelLacksMemory(): boolean {
    return this.aiOptions.every((option) => option.memoryVerdict === 'too-little');
  }

  get everyModelRisksCrashing(): boolean {
    return this.aiOptions.every((option) => option.crashRisk !== 'none');
  }

  get quizInProgress(): QuizProgress | null {
    return this.quiz && !isQuizFinished(this.quiz) ? this.quiz : null;
  }

  get canContinueQuiz(): boolean {
    const quiz = this.quizInProgress;
    if (!quiz) {
      return false;
    }
    const option = this.findAiOption(quiz.settings.aiDifficulty);
    return this.#canLoadModelOf(option) && option.crashRisk !== 'crashed';
  }

  get canStartSelectedQuiz(): boolean {
    return (
      this.#canLoadModelOf(this.selectedAiOption) &&
      this.fillableQuestionSelections.includes(this.selectedQuestions)
    );
  }

  findAiOption(difficulty: AiDifficulty): AiOption {
    const model = MODEL_BY_AI_DIFFICULTY[difficulty];
    return {
      difficulty,
      model,
      memoryVerdict: judgeDeviceMemory(
        this.deviceReadiness?.reportedMemoryGigabytes ?? null,
        model
      ),
      crashRisk: judgeModelCrashRisk(difficulty, this.deviceReadiness?.crashedModelIds ?? []),
      needsDownload: !this.modelIsCached(difficulty) && this.#loadedAi?.difficulty !== difficulty
    };
  }

  modelIsCached(difficulty: AiDifficulty): boolean {
    return this.#cachedAiDifficulties.includes(difficulty);
  }

  async initialize(): Promise<void> {
    this.llmTokenScoreDisplay = readSavedLlmTokenScoreDisplay();
    const deviceReadiness: DeviceReadiness = {
      browserCanRunModel: canRunModelInThisBrowser(),
      reportedMemoryGigabytes: readReportedDeviceMemoryGigabytes(),
      isTouchPrimary: isTouchPrimaryDevice(),
      webGpuAvailability: null,
      ...recordCrashOfPreviousPage()
    };
    this.deviceReadiness = deviceReadiness;
    this.selectedAiDifficulty = this.#chooseDefaultAiDifficulty();
    void this.#detectWebGpuAvailability();
    try {
      this.#questionPool = await fetchQuestionPool(this.#questionPoolUrl);
    } catch (error) {
      this.#returnToStart(`The questions could not be loaded. ${describeError(error)}`);
      return;
    }
    await this.#refreshCachedModels();

    this.quiz = readSavedQuizProgress(this.#questionPool);
    if (this.quiz && isQuizFinished(this.quiz)) {
      this.screen = { name: 'results' };
      return;
    }
    this.screen = { name: 'start' };
  }

  async #detectWebGpuAvailability(): Promise<void> {
    const webGpuAvailability = await detectWebGpuAvailability();
    if (this.deviceReadiness) {
      this.deviceReadiness = { ...this.deviceReadiness, webGpuAvailability };
    }
  }

  openSetup(): void {
    this.startError = null;
    this.screen = { name: 'setup' };
  }

  closeSetup(): void {
    if (this.screen.name === 'setup' && this.quizInProgress) {
      this.screen = { name: 'start' };
    }
  }

  async continueQuiz(): Promise<void> {
    if (!this.quiz || !this.canContinueQuiz) {
      return;
    }
    await this.#loadModelAndShowQuiz(this.quiz.settings);
  }

  async startSelectedQuiz(): Promise<void> {
    if (!this.canStartSelectedQuiz) {
      return;
    }
    this.#clearQuiz();
    await this.#loadModelAndShowQuiz({
      aiDifficulty: this.selectedAiDifficulty,
      questionSelection: this.selectedQuestions
    });
  }

  playAgain(): void {
    if (this.quiz) {
      this.selectedAiDifficulty = this.quiz.settings.aiDifficulty;
      this.selectedQuestions = this.quiz.settings.questionSelection;
    }
    this.#clearQuiz();
    this.openSetup();
  }

  gradePlayerAnswer(playerPick: AnswerPosition): void {
    const record = this.quiz && findCurrentRecord(this.quiz);
    if (!this.quiz || !record || record.playerPick !== null) {
      return;
    }
    this.#setQuiz(recordPlayerPick(this.quiz, playerPick));
  }

  goToNextQuestion(): void {
    if (!this.quiz) {
      return;
    }
    this.#setQuiz(advanceToNextQuestion(this.quiz));
    if (isQuizFinished(this.quiz)) {
      this.screen = { name: 'results' };
      return;
    }
    this.#askLlmIfUnanswered();
  }

  exitQuiz(): void {
    if (this.screen.name === 'quiz') {
      this.startError = null;
      this.screen = { name: 'start' };
    }
  }

  chooseLlmTokenScoreDisplay(display: LlmTokenScoreDisplay): void {
    this.llmTokenScoreDisplay = display;
    saveLlmTokenScoreDisplay(display);
  }

  async deleteDownloadedModel(difficulty: AiDifficulty): Promise<void> {
    if (this.modelDeletionStatuses[difficulty] === 'deleting') {
      return;
    }
    this.#setModelDeletionStatus(difficulty, 'deleting');
    if (this.#loadedAi?.difficulty === difficulty) {
      this.#releaseModel();
      if (this.screen.name === 'quiz') {
        this.#clearQuiz();
        this.screen = { name: 'start' };
      }
    }
    try {
      await deleteCachedModel(MODEL_BY_AI_DIFFICULTY[difficulty]);
      this.#setModelDeletionStatus(difficulty, 'deleted');
    } catch {
      this.#setModelDeletionStatus(difficulty, 'failed');
    }
    await this.#refreshCachedModels();
  }

  destroy(): void {
    this.#releaseModel();
  }

  async #loadModelAndShowQuiz(settings: QuizSettings): Promise<void> {
    this.startError = null;
    this.modelDeletionStatuses = NO_MODEL_DELETIONS;
    if (this.#loadedAi?.difficulty !== settings.aiDifficulty) {
      this.#releaseModel();
      this.screen = {
        name: 'loading-model',
        modelWasCached: this.modelIsCached(settings.aiDifficulty),
        progress: null,
        webGpuFailed: false
      };
      try {
        const { client } = await loadGameModel(MODEL_BY_AI_DIFFICULTY[settings.aiDifficulty], {
          onProgress: (progress) => this.#updateLoadingScreen({ progress }),
          onWebGpuFailed: () => this.#updateLoadingScreen({ webGpuFailed: true })
        });
        this.#loadedAi = { difficulty: settings.aiDifficulty, client };
        if (this.deviceReadiness) {
          this.deviceReadiness = { ...this.deviceReadiness, previousPageCrashed: false };
        }
        await this.#refreshCachedModels();
      } catch (error) {
        this.#returnToStart(`The model could not be loaded. ${describeError(error)}`);
        return;
      }
    }
    if (!this.quiz) {
      try {
        const questions = selectQuizQuestions(this.#questionPool, settings.questionSelection);
        this.#setQuiz(startQuiz(questions, settings));
      } catch (error) {
        this.#returnToStart(`A quiz could not be put together. ${describeError(error)}`);
        return;
      }
    }
    this.screen = { name: 'quiz' };
    this.#askLlmIfUnanswered();
  }

  #updateLoadingScreen(changes: Partial<Omit<LoadingModelScreen, 'name'>>): void {
    if (this.screen.name === 'loading-model') {
      this.screen = { ...this.screen, ...changes };
    }
  }

  #askLlmIfUnanswered(): void {
    const quiz = this.quiz;
    const record = quiz && findCurrentRecord(quiz);
    const loadedAi = this.#loadedAi;
    if (!quiz || !record || record.llmPick !== null || !loadedAi) {
      return;
    }
    const quizGeneration = this.#quizGeneration;
    const questionIndex = quiz.currentIndex;
    const isStillCurrent = () =>
      quizGeneration === this.#quizGeneration && this.quiz?.currentIndex === questionIndex;
    if (
      this.#questionBeingAnswered?.quizGeneration === quizGeneration &&
      this.#questionBeingAnswered.questionIndex === questionIndex
    ) {
      return;
    }
    this.#questionBeingAnswered = { quizGeneration, questionIndex };
    const { question, choices } = record.presentedQuestion;
    markModelActivityStarted(MODEL_BY_AI_DIFFICULTY[loadedAi.difficulty].id);
    const answering = settleWithinMilliseconds(
      loadedAi.client.answerQuestion({ questionText: question.question, choices }),
      LLM_ANSWER_TIMEOUT_SECONDS * 1000,
      `The LLM took longer than ${LLM_ANSWER_TIMEOUT_SECONDS} seconds to answer, so it was stopped. Press Continue to try again.`
    ).then((answer) => {
      if (isStillCurrent()) {
        markModelActivityEnded();
      }
      return answer;
    });
    Promise.all([answering, waitMilliseconds(MINIMUM_THINKING_MILLISECONDS)]).then(
      ([answer]) => {
        if (isStillCurrent() && this.quiz) {
          this.#setQuiz(recordLlmAnswer(this.quiz, answer));
        }
      },
      (error: unknown) => {
        if (!isStillCurrent()) {
          return;
        }
        this.#releaseModel();
        if (error instanceof PromiseTimeoutError) {
          this.#reportLlmFailure(error.message);
          return;
        }
        this.#clearQuiz();
        this.#reportLlmFailure(
          `The LLM stopped working, so the quiz ended. ${describeError(error)}`
        );
      }
    );
  }

  #reportLlmFailure(message: string): void {
    if (this.screen.name === 'quiz' || this.screen.name === 'start') {
      this.#returnToStart(message);
    }
  }

  #canLoadModelOf(option: AiOption): boolean {
    return (
      this.deviceReadiness !== null &&
      this.deviceReadiness.browserCanRunModel &&
      option.memoryVerdict !== 'too-little'
    );
  }

  #chooseDefaultAiDifficulty(): AiDifficulty {
    const safeDifficulty = DEFAULT_AI_DIFFICULTY_ORDER.find((difficulty) => {
      const { memoryVerdict, crashRisk } = this.findAiOption(difficulty);
      return memoryVerdict === 'enough' && crashRisk === 'none';
    });
    return safeDifficulty ?? 'easy';
  }

  async #refreshCachedModels(): Promise<void> {
    const cachedFlags = await Promise.all(
      AI_DIFFICULTIES_BY_MODEL_SIZE.map((difficulty) =>
        isModelCached(MODEL_BY_AI_DIFFICULTY[difficulty])
      )
    );
    this.#cachedAiDifficulties = AI_DIFFICULTIES_BY_MODEL_SIZE.filter(
      (_, index) => cachedFlags[index]
    );
  }

  #setModelDeletionStatus(difficulty: AiDifficulty, status: ModelDeletionStatus): void {
    this.modelDeletionStatuses = { ...this.modelDeletionStatuses, [difficulty]: status };
  }

  #setQuiz(quiz: QuizProgress): void {
    this.quiz = quiz;
    saveQuizProgress(quiz);
  }

  #clearQuiz(): void {
    this.#quizGeneration++;
    this.quiz = null;
    clearSavedQuizProgress();
  }

  #releaseModel(): void {
    this.#quizGeneration++;
    this.#loadedAi?.client.terminate();
    this.#loadedAi = null;
    markModelActivityEnded();
  }

  #returnToStart(message: string): void {
    this.startError = message;
    this.screen = { name: 'start' };
  }
}
