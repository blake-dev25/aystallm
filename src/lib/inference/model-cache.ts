import { buildModelPageUrl, HUGGING_FACE_URL, type CandidateModel } from './candidate-models.ts';

export const MODEL_CACHE_NAME = 'aystallm-model-cache';

export const Q4_MODEL_FILE_PATHS = ['onnx/model_q4.onnx', 'onnx/model_q4.onnx_data'] as const;

function buildModelRepositoryUrl(model: CandidateModel): string {
  return `${buildModelPageUrl(model)}/`;
}

export function buildModelFileUrl(model: CandidateModel, filePath: string): string {
  return `${buildModelRepositoryUrl(model)}resolve/${model.revision}/${filePath}`;
}

export async function isModelCached(model: CandidateModel): Promise<boolean> {
  if (typeof caches === 'undefined') {
    return false;
  }
  try {
    if (!(await caches.has(MODEL_CACHE_NAME))) {
      return false;
    }
    const cache = await caches.open(MODEL_CACHE_NAME);
    const cachedFiles = await Promise.all(
      Q4_MODEL_FILE_PATHS.map((filePath) => cache.match(buildModelFileUrl(model, filePath)))
    );
    return cachedFiles.every((cachedFile) => cachedFile !== undefined);
  } catch {
    return false;
  }
}

export async function deleteCachedModel(model: CandidateModel): Promise<void> {
  if (typeof caches === 'undefined' || !(await caches.has(MODEL_CACHE_NAME))) {
    return;
  }
  const cache = await caches.open(MODEL_CACHE_NAME);
  const repositoryUrl = buildModelRepositoryUrl(model);
  const requests = await cache.keys();
  const anotherModelIsCached = requests.some(
    ({ url }) => url.startsWith(HUGGING_FACE_URL) && !url.startsWith(repositoryUrl)
  );
  if (!anotherModelIsCached) {
    await caches.delete(MODEL_CACHE_NAME);
    return;
  }
  await Promise.all(
    requests
      .filter(({ url }) => url.startsWith(repositoryUrl))
      .map((request) => cache.delete(request, { ignoreVary: true }))
  );
}
