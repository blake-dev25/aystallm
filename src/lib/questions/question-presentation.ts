import {
  ANSWER_POSITIONS,
  type AnswerChoices,
  type AnswerPosition,
  type PresentedQuestion,
  type Question
} from './question-types.ts';

export function listQuestionChoices(question: Question): AnswerChoices {
  return [question.correctAnswer, ...question.incorrectAnswers];
}

export function presentQuestionWithChoices(
  question: Question,
  choices: AnswerChoices
): PresentedQuestion {
  const expectedChoices = listQuestionChoices(question).toSorted();
  const givenChoicesMatch = choices
    .toSorted()
    .every((choice, index) => choice === expectedChoices[index]);
  const correctPosition = ANSWER_POSITIONS.find(
    (position) => choices[position] === question.correctAnswer
  );
  if (!givenChoicesMatch || correctPosition === undefined) {
    throw new Error(`The choices given for question ${question.id} are not its four answers.`);
  }
  return { question, choices, correctPosition };
}

export function presentQuestionWithCorrectAnswerAt(
  question: Question,
  correctPosition: AnswerPosition
): PresentedQuestion {
  const correct = question.correctAnswer;
  const [first, second, third] = question.incorrectAnswers;
  const choicesByCorrectPosition: Record<AnswerPosition, AnswerChoices> = {
    0: [correct, first, second, third],
    1: [first, correct, second, third],
    2: [first, second, correct, third],
    3: [first, second, third, correct]
  };
  return { question, choices: choicesByCorrectPosition[correctPosition], correctPosition };
}
