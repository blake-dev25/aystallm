import type { Difficulty } from '#lib/questions/question-types.ts';
import type { TestHarnessAnswer } from './test-harness-questions.ts';

export const RESPONSE_TIME_TARGET_SECONDS = 10;

export type AccuracyTally = {
  correct: number;
  total: number;
};

export type LetterPickCounts = readonly [number, number, number, number];

export type TestHarnessSummary = {
  overallAccuracy: AccuracyTally;
  accuracyByDifficulty: Record<Difficulty, AccuracyTally>;
  medianResponseSeconds: number;
  slowestResponseSeconds: number;
  responsesOverTarget: number;
  letterPickCounts: LetterPickCounts;
};

function tallyAccuracy(answers: readonly TestHarnessAnswer[]): AccuracyTally {
  return {
    correct: answers.filter((answer) => answer.isCorrect).length,
    total: answers.length
  };
}

function tallyAccuracyForDifficulty(
  answers: readonly TestHarnessAnswer[],
  difficulty: Difficulty
): AccuracyTally {
  return tallyAccuracy(answers.filter((answer) => answer.difficulty === difficulty));
}

function median(values: readonly number[]): number {
  if (values.length === 0) {
    return 0;
  }
  const sorted = values.toSorted((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function countLetterPicks(answers: readonly TestHarnessAnswer[]): LetterPickCounts {
  const counts: [number, number, number, number] = [0, 0, 0, 0];
  for (const answer of answers) {
    counts[answer.pickedPosition] += 1;
  }
  return counts;
}

export function summarizeTestHarnessAnswers(
  answers: readonly TestHarnessAnswer[]
): TestHarnessSummary {
  const responseSeconds = answers.map((answer) => answer.responseMilliseconds / 1000);
  return {
    overallAccuracy: tallyAccuracy(answers),
    accuracyByDifficulty: {
      easy: tallyAccuracyForDifficulty(answers, 'easy'),
      medium: tallyAccuracyForDifficulty(answers, 'medium'),
      hard: tallyAccuracyForDifficulty(answers, 'hard'),
      expert: tallyAccuracyForDifficulty(answers, 'expert')
    },
    medianResponseSeconds: median(responseSeconds),
    slowestResponseSeconds: Math.max(0, ...responseSeconds),
    responsesOverTarget: responseSeconds.filter((seconds) => seconds > RESPONSE_TIME_TARGET_SECONDS)
      .length,
    letterPickCounts: countLetterPicks(answers)
  };
}
