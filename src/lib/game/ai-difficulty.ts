import {
  GRANITE_4_0_H_1B,
  GRANITE_4_0_H_350M,
  type CandidateModel
} from '../inference/candidate-models.ts';

export const AI_DIFFICULTIES_BY_MODEL_SIZE = ['easy', 'normal'] as const;
export type AiDifficulty = (typeof AI_DIFFICULTIES_BY_MODEL_SIZE)[number];

export type ModelCrashRisk = 'none' | 'crashed' | 'smaller-model-crashed';

export const MODEL_BY_AI_DIFFICULTY: Record<AiDifficulty, CandidateModel> = {
  easy: GRANITE_4_0_H_350M,
  normal: GRANITE_4_0_H_1B
};

export const AI_DIFFICULTY_LABELS: Record<AiDifficulty, string> = {
  easy: 'Easy',
  normal: 'Normal'
};

export function isAiDifficulty(value: unknown): value is AiDifficulty {
  return AI_DIFFICULTIES_BY_MODEL_SIZE.some((difficulty) => difficulty === value);
}

export function judgeModelCrashRisk(
  difficulty: AiDifficulty,
  crashedModelIds: readonly string[]
): ModelCrashRisk {
  if (crashedModelIds.includes(MODEL_BY_AI_DIFFICULTY[difficulty].id)) {
    return 'crashed';
  }
  const smallerDifficulties = AI_DIFFICULTIES_BY_MODEL_SIZE.slice(
    0,
    AI_DIFFICULTIES_BY_MODEL_SIZE.indexOf(difficulty)
  );
  return smallerDifficulties.some((smaller) =>
    crashedModelIds.includes(MODEL_BY_AI_DIFFICULTY[smaller].id)
  )
    ? 'smaller-model-crashed'
    : 'none';
}
