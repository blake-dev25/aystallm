import { isAiDifficulty } from '../game/ai-difficulty.ts';
import type { AnswerLetterScores } from '../questions/answer-scoring.ts';
import { presentQuestionWithChoices } from '../questions/question-presentation.ts';
import {
  ANSWER_POSITIONS,
  type AnswerChoices,
  type AnswerPosition,
  type Question
} from '../questions/question-types.ts';
import { accessSessionStorage } from '../storage/session-storage-access.ts';
import type { QuizProgress, QuizQuestionRecord, QuizSettings } from './quiz-progress.ts';
import { isQuestionSelection } from './quiz-question-selection.ts';

type SavedQuizRecord = {
  questionId: string;
  choices: AnswerChoices;
  playerPick: AnswerPosition | null;
  llmPick: AnswerPosition | null;
  llmLetterScores: AnswerLetterScores | null;
};

type SavedQuiz = {
  version: typeof SAVED_QUIZ_VERSION;
  settings: QuizSettings;
  currentIndex: number;
  records: SavedQuizRecord[];
};

const SAVED_QUIZ_STORAGE_KEY = 'aystallm:quiz-progress';
const SAVED_QUIZ_VERSION = 3;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isAnswerPositionOrNull(value: unknown): value is AnswerPosition | null {
  return value === null || ANSWER_POSITIONS.some((position) => position === value);
}

function isAnswerChoices(value: unknown): value is AnswerChoices {
  return (
    Array.isArray(value) &&
    value.length === ANSWER_POSITIONS.length &&
    value.every((choice) => typeof choice === 'string')
  );
}

function isAnswerLetterScoresOrNull(value: unknown): value is AnswerLetterScores | null {
  return (
    value === null ||
    (Array.isArray(value) &&
      value.length === ANSWER_POSITIONS.length &&
      value.every((score) => Number.isFinite(score)))
  );
}

function restoreSettings(value: unknown): QuizSettings | null {
  if (!isRecord(value)) {
    return null;
  }
  const { aiDifficulty, questionSelection } = value;
  return isAiDifficulty(aiDifficulty) && isQuestionSelection(questionSelection)
    ? { aiDifficulty, questionSelection }
    : null;
}

function restoreRecord(
  value: unknown,
  questionsById: ReadonlyMap<string, Question>
): QuizQuestionRecord | null {
  if (!isRecord(value)) {
    return null;
  }
  const { questionId, choices, playerPick, llmPick, llmLetterScores } = value;
  const question = typeof questionId === 'string' ? questionsById.get(questionId) : undefined;
  if (
    !question ||
    !isAnswerChoices(choices) ||
    !isAnswerPositionOrNull(playerPick) ||
    !isAnswerPositionOrNull(llmPick) ||
    !isAnswerLetterScoresOrNull(llmLetterScores) ||
    (llmPick === null) !== (llmLetterScores === null)
  ) {
    return null;
  }
  try {
    return {
      presentedQuestion: presentQuestionWithChoices(question, choices),
      playerPick,
      llmPick,
      llmLetterScores
    };
  } catch {
    return null;
  }
}

function picksMatchPosition(record: QuizQuestionRecord, index: number, currentIndex: number) {
  if (index < currentIndex) {
    return record.playerPick !== null && record.llmPick !== null;
  }
  if (index > currentIndex) {
    return record.playerPick === null && record.llmPick === null;
  }
  return true;
}

export function serializeQuizProgress(quiz: QuizProgress): string {
  const saved: SavedQuiz = {
    version: SAVED_QUIZ_VERSION,
    settings: quiz.settings,
    currentIndex: quiz.currentIndex,
    records: quiz.records.map(({ presentedQuestion, playerPick, llmPick, llmLetterScores }) => ({
      questionId: presentedQuestion.question.id,
      choices: presentedQuestion.choices,
      playerPick,
      llmPick,
      llmLetterScores
    }))
  };
  return JSON.stringify(saved);
}

export function restoreQuizProgress(
  json: string,
  questionPool: readonly Question[]
): QuizProgress | null {
  let saved: unknown;
  try {
    saved = JSON.parse(json);
  } catch {
    return null;
  }
  if (!isRecord(saved) || saved.version !== SAVED_QUIZ_VERSION) {
    return null;
  }
  const { currentIndex, records } = saved;
  const settings = restoreSettings(saved.settings);
  if (
    !settings ||
    !Array.isArray(records) ||
    records.length === 0 ||
    typeof currentIndex !== 'number' ||
    !Number.isInteger(currentIndex) ||
    currentIndex < 0 ||
    currentIndex > records.length
  ) {
    return null;
  }
  const questionsById = new Map(questionPool.map((question) => [question.id, question]));
  const restoredRecords: QuizQuestionRecord[] = [];
  for (const [index, value] of records.entries()) {
    const record = restoreRecord(value, questionsById);
    if (!record || !picksMatchPosition(record, index, currentIndex)) {
      return null;
    }
    restoredRecords.push(record);
  }
  return { settings, records: restoredRecords, currentIndex };
}

export function saveQuizProgress(quiz: QuizProgress): void {
  accessSessionStorage(
    (storage) => storage.setItem(SAVED_QUIZ_STORAGE_KEY, serializeQuizProgress(quiz)),
    undefined
  );
}

export function readSavedQuizProgress(questionPool: readonly Question[]): QuizProgress | null {
  const json = accessSessionStorage((storage) => storage.getItem(SAVED_QUIZ_STORAGE_KEY), null);
  return json === null ? null : restoreQuizProgress(json, questionPool);
}

export function clearSavedQuizProgress(): void {
  accessSessionStorage((storage) => storage.removeItem(SAVED_QUIZ_STORAGE_KEY), undefined);
}
