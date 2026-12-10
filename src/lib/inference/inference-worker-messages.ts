import type { AnswerLetterScores } from '../questions/answer-scoring.ts';
import type { AnswerPosition } from '../questions/question-types.ts';
import type { QuestionForModel } from './question-prompt.ts';

export const INFERENCE_DEVICES = ['webgpu', 'wasm'] as const;
export type InferenceDevice = (typeof INFERENCE_DEVICES)[number];

export type ModelLoadReport = {
  loadMilliseconds: number;
  initializationMilliseconds: number;
  wasmThreadCount: number | null;
};

export type ModelLoadProgress = {
  loadedBytes: number;
  totalBytes: number;
};

export type ModelAnswer = {
  letterScores: AnswerLetterScores;
  pickedPosition: AnswerPosition;
  promptTokenCount: number;
  responseMilliseconds: number;
};

export type InferenceWorkerRequest =
  | { type: 'load'; modelId: string; device: InferenceDevice }
  | { type: 'score'; requestId: number; question: QuestionForModel }
  | { type: 'unload' };

export type InferenceWorkerResponse =
  | { type: 'load-progress'; progress: ModelLoadProgress }
  | { type: 'loaded'; report: ModelLoadReport }
  | { type: 'load-failed'; message: string }
  | { type: 'scored'; requestId: number; answer: ModelAnswer }
  | { type: 'score-failed'; requestId: number; message: string }
  | { type: 'unloaded' }
  | { type: 'unload-failed'; message: string };
