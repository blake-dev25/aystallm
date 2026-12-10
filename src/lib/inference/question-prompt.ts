import { ANSWER_LETTERS, type AnswerChoices } from '../questions/question-types.ts';

export type QuestionForModel = {
  questionText: string;
  choices: AnswerChoices;
};

export function buildQuestionPrompt({ questionText, choices }: QuestionForModel): string {
  const choiceLines = ANSWER_LETTERS.map((letter, position) => `${letter}. ${choices[position]}`);
  return [
    `Question: ${questionText}`,
    ...choiceLines,
    'Answer with the letter of the correct choice.'
  ].join('\n');
}
