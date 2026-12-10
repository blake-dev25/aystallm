import type { AiDifficulty } from '../game/ai-difficulty.ts';
import { isCorrectAnswer, type AnswerLetterScores } from '../questions/answer-scoring.ts';
import type { AnswerPosition, PresentedQuestion } from '../questions/question-types.ts';
import type { QuestionSelection } from './quiz-question-selection.ts';

export type QuizSettings = {
  aiDifficulty: AiDifficulty;
  questionSelection: QuestionSelection;
};

export type QuizQuestionRecord = {
  presentedQuestion: PresentedQuestion;
  playerPick: AnswerPosition | null;
  llmPick: AnswerPosition | null;
  llmLetterScores: AnswerLetterScores | null;
};

export type LlmAnswer = {
  pickedPosition: AnswerPosition;
  letterScores: AnswerLetterScores;
};

export type QuizProgress = {
  settings: QuizSettings;
  records: readonly QuizQuestionRecord[];
  currentIndex: number;
};

export type QuizOutcome = 'player-wins' | 'llm-wins' | 'tie';

export function startQuiz(
  presentedQuestions: readonly PresentedQuestion[],
  settings: QuizSettings
): QuizProgress {
  return {
    settings,
    records: presentedQuestions.map((presentedQuestion) => ({
      presentedQuestion,
      playerPick: null,
      llmPick: null,
      llmLetterScores: null
    })),
    currentIndex: 0
  };
}

export function findCurrentRecord(quiz: QuizProgress): QuizQuestionRecord | null {
  return quiz.records[quiz.currentIndex] ?? null;
}

export function isQuizFinished(quiz: QuizProgress): boolean {
  return quiz.currentIndex >= quiz.records.length;
}

export function isRecordGraded(record: QuizQuestionRecord): boolean {
  return record.playerPick !== null && record.llmPick !== null;
}

function updateCurrentRecord(
  quiz: QuizProgress,
  update: Partial<Pick<QuizQuestionRecord, 'playerPick' | 'llmPick' | 'llmLetterScores'>>
): QuizProgress {
  return {
    ...quiz,
    records: quiz.records.map((record, index) =>
      index === quiz.currentIndex ? { ...record, ...update } : record
    )
  };
}

export function recordPlayerPick(quiz: QuizProgress, playerPick: AnswerPosition): QuizProgress {
  return updateCurrentRecord(quiz, { playerPick });
}

export function recordLlmAnswer(quiz: QuizProgress, answer: LlmAnswer): QuizProgress {
  return updateCurrentRecord(quiz, {
    llmPick: answer.pickedPosition,
    llmLetterScores: answer.letterScores
  });
}

export function advanceToNextQuestion(quiz: QuizProgress): QuizProgress {
  const current = findCurrentRecord(quiz);
  if (!current || !isRecordGraded(current)) {
    throw new Error('The current question has not been graded yet.');
  }
  return { ...quiz, currentIndex: quiz.currentIndex + 1 };
}

export function isPickCorrect(record: QuizQuestionRecord, pick: AnswerPosition | null): boolean {
  return pick !== null && isCorrectAnswer(record.presentedQuestion, pick);
}

export function countPlayerCorrect(quiz: QuizProgress): number {
  return quiz.records.filter((record) => isPickCorrect(record, record.playerPick)).length;
}

export function countLlmCorrect(quiz: QuizProgress): number {
  return quiz.records.filter((record) => isPickCorrect(record, record.llmPick)).length;
}

export function decideQuizOutcome(quiz: QuizProgress): QuizOutcome {
  const playerCorrect = countPlayerCorrect(quiz);
  const llmCorrect = countLlmCorrect(quiz);
  if (playerCorrect === llmCorrect) {
    return 'tie';
  }
  return playerCorrect > llmCorrect ? 'player-wins' : 'llm-wins';
}
