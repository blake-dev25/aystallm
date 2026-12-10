import type { AnswerLetterScores } from '../questions/answer-scoring.ts';
import type { AnswerPosition } from '../questions/question-types.ts';
import { accessLocalStorage } from '../storage/local-storage-access.ts';

export const LLM_TOKEN_SCORE_DISPLAYS = ['off', 'percentages', 'logits'] as const;
export type LlmTokenScoreDisplay = (typeof LLM_TOKEN_SCORE_DISPLAYS)[number];

export const LLM_TOKEN_SCORE_DISPLAY_LABELS: Record<LlmTokenScoreDisplay, string> = {
  off: 'Off',
  percentages: 'Show Probability Percentages',
  logits: 'Show Logits'
};

const STORAGE_KEY = 'aystallm:llm-token-score-display';

function isLlmTokenScoreDisplay(value: unknown): value is LlmTokenScoreDisplay {
  return LLM_TOKEN_SCORE_DISPLAYS.some((display) => display === value);
}

export function readSavedLlmTokenScoreDisplay(): LlmTokenScoreDisplay {
  const saved = accessLocalStorage((storage) => storage.getItem(STORAGE_KEY), null);
  return isLlmTokenScoreDisplay(saved) ? saved : 'off';
}

export function saveLlmTokenScoreDisplay(display: LlmTokenScoreDisplay): void {
  accessLocalStorage((storage) => storage.setItem(STORAGE_KEY, display), undefined);
}

function computeProbability(scores: AnswerLetterScores, position: AnswerPosition): number {
  const highestScore = Math.max(...scores);
  const weights = scores.map((score) => Math.exp(score - highestScore));
  const totalWeight = weights.reduce((total, weight) => total + weight, 0);
  return weights[position] / totalWeight;
}

export function formatLlmTokenScore(
  scores: AnswerLetterScores,
  position: AnswerPosition,
  display: Exclude<LlmTokenScoreDisplay, 'off'>
): string {
  return display === 'percentages'
    ? `${Math.round(computeProbability(scores, position) * 100)}%`
    : scores[position].toFixed(1);
}
