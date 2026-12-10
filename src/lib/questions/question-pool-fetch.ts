import { parseQuestionPool } from './question-pool-parsing.ts';
import type { Question } from './question-types.ts';

export async function fetchQuestionPool(questionPoolUrl: string): Promise<Question[]> {
  const response = await fetch(questionPoolUrl);
  if (!response.ok) {
    throw new Error(`The question pool could not be downloaded (HTTP ${response.status}).`);
  }
  return parseQuestionPool(await response.json());
}
