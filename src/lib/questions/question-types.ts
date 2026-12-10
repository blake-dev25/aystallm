export const DIFFICULTIES = ['easy', 'medium', 'hard', 'expert'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export const ANSWER_LETTERS = ['A', 'B', 'C', 'D'] as const;
export type AnswerLetter = (typeof ANSWER_LETTERS)[number];

export const ANSWER_POSITIONS = [0, 1, 2, 3] as const;
export type AnswerPosition = (typeof ANSWER_POSITIONS)[number];

export type AnswerChoices = readonly [string, string, string, string];
export type IncorrectAnswers = readonly [string, string, string];

export type Question = {
  id: string;
  difficulty: Difficulty;
  question: string;
  correctAnswer: string;
  incorrectAnswers: IncorrectAnswers;
};

export type PresentedQuestion = {
  question: Question;
  choices: AnswerChoices;
  correctPosition: AnswerPosition;
};
