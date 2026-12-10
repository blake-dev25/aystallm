import { ANSWER_POSITIONS, type AnswerPosition, type PresentedQuestion } from './question-types.ts';

export type AnswerLetterScores = readonly [number, number, number, number];

export function pickHighestScoringAnswerPosition(scores: AnswerLetterScores): AnswerPosition {
  if (!scores.every(Number.isFinite)) {
    throw new Error('The model produced a non-finite answer score.');
  }
  return ANSWER_POSITIONS.reduce((best, position) =>
    scores[position] > scores[best] ? position : best
  );
}

export function isCorrectAnswer(
  presentedQuestion: PresentedQuestion,
  pickedPosition: AnswerPosition
): boolean {
  return pickedPosition === presentedQuestion.correctPosition;
}
