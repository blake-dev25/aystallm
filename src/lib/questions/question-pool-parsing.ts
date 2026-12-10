import {
  DIFFICULTIES,
  type Difficulty,
  type IncorrectAnswers,
  type Question
} from './question-types.ts';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isDifficulty(value: unknown): value is Difficulty {
  return DIFFICULTIES.some((difficulty) => difficulty === value);
}

function isIncorrectAnswers(value: unknown): value is IncorrectAnswers {
  return Array.isArray(value) && value.length === 3 && value.every(isNonEmptyString);
}

function parseQuestion(value: unknown, index: number): Question {
  if (!isRecord(value)) {
    throw new Error(`Question at index ${index} is not an object.`);
  }
  const { id, difficulty, question, correctAnswer, incorrectAnswers } = value;
  if (!isNonEmptyString(id)) {
    throw new Error(`Question at index ${index} has no id.`);
  }
  if (!isDifficulty(difficulty)) {
    throw new Error(`Question ${id} has an unknown difficulty.`);
  }
  if (!isNonEmptyString(question)) {
    throw new Error(`Question ${id} has no question text.`);
  }
  if (!isNonEmptyString(correctAnswer)) {
    throw new Error(`Question ${id} has no correct answer.`);
  }
  if (!isIncorrectAnswers(incorrectAnswers)) {
    throw new Error(`Question ${id} does not have exactly three incorrect answers.`);
  }
  if (new Set([correctAnswer, ...incorrectAnswers]).size !== 4) {
    throw new Error(`Question ${id} has duplicate answer choices.`);
  }
  return { id, difficulty, question, correctAnswer, incorrectAnswers };
}

export function parseQuestionPool(value: unknown): Question[] {
  if (!Array.isArray(value)) {
    throw new Error('The question pool is not an array.');
  }
  const questions = value.map(parseQuestion);
  if (new Set(questions.map((question) => question.id)).size !== questions.length) {
    throw new Error('The question pool has duplicate question ids.');
  }
  return questions;
}
