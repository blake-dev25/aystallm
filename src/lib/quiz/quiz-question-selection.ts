import {
  listQuestionChoices,
  presentQuestionWithChoices
} from '../questions/question-presentation.ts';
import {
  DIFFICULTIES,
  type Difficulty,
  type PresentedQuestion,
  type Question
} from '../questions/question-types.ts';
import {
  randomFractionFromCrypto,
  shuffleRandomly,
  type RandomFraction
} from './random-shuffle.ts';

export const QUESTION_SELECTIONS = ['mix', 'easy', 'medium', 'hard'] as const;
export type QuestionSelection = (typeof QUESTION_SELECTIONS)[number];

export const QUESTION_SELECTION_LABELS: Record<QuestionSelection, string> = {
  mix: 'Mix',
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard'
};

export const QUIZ_QUESTION_COUNTS: Record<QuestionSelection, Record<Difficulty, number>> = {
  mix: { easy: 7, medium: 7, hard: 5, expert: 1 },
  easy: { easy: 20, medium: 0, hard: 0, expert: 0 },
  medium: { easy: 0, medium: 20, hard: 0, expert: 0 },
  hard: { easy: 0, medium: 0, hard: 15, expert: 5 }
};

export function isQuestionSelection(value: unknown): value is QuestionSelection {
  return QUESTION_SELECTIONS.some((selection) => selection === value);
}

export function questionPoolCanFillQuiz(
  questionPool: readonly Question[],
  selection: QuestionSelection
): boolean {
  return DIFFICULTIES.every(
    (difficulty) =>
      questionPool.filter((question) => question.difficulty === difficulty).length >=
      QUIZ_QUESTION_COUNTS[selection][difficulty]
  );
}

export function presentQuestionInRandomOrder(
  question: Question,
  randomFraction: RandomFraction
): PresentedQuestion {
  const [first, second, third, fourth] = shuffleRandomly(
    listQuestionChoices(question),
    randomFraction
  );
  return presentQuestionWithChoices(question, [first, second, third, fourth]);
}

function selectQuestionsOfDifficulty(
  questionPool: readonly Question[],
  difficulty: Difficulty,
  count: number,
  randomFraction: RandomFraction
): Question[] {
  const candidates = questionPool.filter((question) => question.difficulty === difficulty);
  if (candidates.length < count) {
    throw new Error(
      `The question pool has ${candidates.length} ${difficulty} questions, fewer than the ${count} a quiz needs.`
    );
  }
  return shuffleRandomly(candidates, randomFraction).slice(0, count);
}

export function selectQuizQuestions(
  questionPool: readonly Question[],
  selection: QuestionSelection,
  randomFraction: RandomFraction = randomFractionFromCrypto
): PresentedQuestion[] {
  return DIFFICULTIES.flatMap((difficulty) =>
    selectQuestionsOfDifficulty(
      questionPool,
      difficulty,
      QUIZ_QUESTION_COUNTS[selection][difficulty],
      randomFraction
    )
  ).map((question) => presentQuestionInRandomOrder(question, randomFraction));
}
