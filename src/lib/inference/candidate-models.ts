export type CandidateModel = {
  id: string;
  displayName: string;
  parameterCountLabel: string;
  huggingFaceRepository: string;
  revision: string;
  q4DownloadBytes: number;
  minimumDeviceMemoryGigabytes: number;
  approximateLoadingMemoryGigabytes: number;
};

export const GRANITE_4_0_H_1B = {
  id: 'granite-4.0-h-1b',
  displayName: 'Granite 4.0 H 1B',
  parameterCountLabel: '1.5B',
  huggingFaceRepository: 'onnx-community/granite-4.0-h-1b-ONNX',
  revision: 'ca08f6f525ee61e1f75fd9b2686464eea0a713ce',
  q4DownloadBytes: 1_021_336_558,
  minimumDeviceMemoryGigabytes: 8,
  approximateLoadingMemoryGigabytes: 3
} as const satisfies CandidateModel;

export const GRANITE_4_0_H_350M = {
  id: 'granite-4.0-h-350m',
  displayName: 'Granite 4.0 H 350M',
  parameterCountLabel: '340M',
  huggingFaceRepository: 'onnx-community/granite-4.0-h-350m-ONNX',
  revision: '06653818ebf090337d196df49a805d83ec0d211b',
  q4DownloadBytes: 260_709_616,
  minimumDeviceMemoryGigabytes: 4,
  approximateLoadingMemoryGigabytes: 1
} as const satisfies CandidateModel;

export const CANDIDATE_MODELS = [
  GRANITE_4_0_H_1B,
  GRANITE_4_0_H_350M
] as const satisfies readonly CandidateModel[];

export type CandidateModelId = (typeof CANDIDATE_MODELS)[number]['id'];

export const HUGGING_FACE_URL = 'https://huggingface.co/';

export function buildModelPageUrl(model: CandidateModel): string {
  return `${HUGGING_FACE_URL}${model.huggingFaceRepository}`;
}

export function findCandidateModel(id: string): CandidateModel | undefined {
  return CANDIDATE_MODELS.find((candidate) => candidate.id === id);
}
